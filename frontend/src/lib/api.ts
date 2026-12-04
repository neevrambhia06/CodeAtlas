export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Sample mode (lib/dev-mock.ts): `next dev` with NEXT_PUBLIC_DEV_MOCK_API=1
 * answers API calls with canned data, so signed-in screens can be viewed
 * without a backend or a login. Both values are inlined at build time, so a
 * production build is always false here and drops the mock module.
 */
const DEV_MOCK_API =
  process.env.NODE_ENV === 'development' &&
  process.env.NEXT_PUBLIC_DEV_MOCK_API === '1';

export class ApiError extends Error {
  status: number;
  /** The backend's `detail` string, when it sent one. */
  detail?: string;
  constructor(message: string, status: number, detail?: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
    this.detail = detail;
  }
}

async function readDetail(res: Response): Promise<string | undefined> {
  const body = await res.json().catch(() => null);
  if (typeof body?.detail === 'string') return body.detail;
  if (typeof body?.error?.message === 'string') return body.error.message;
  return undefined;
}

function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Whether a session might exist. Login sets the readable csrf_token cookie
 * alongside the HttpOnly session cookies (same 7-day life as the refresh
 * token) and logout clears it, so without it there is nothing to refresh.
 * Lets public pages skip a /users/me call that could only answer 401.
 */
export function mightHaveSession(): boolean {
  if (DEV_MOCK_API) return true;
  return getCsrfToken() !== null;
}

/**
 * Enhanced fetch wrapper with:
 *  - Pure HttpOnly cookie authentication (credentials: 'include')
 *  - Zero client-side token storage (XSS theft elimination)
 *  - Automatic refresh token rotation on HTTP 401
 *  - Double-Submit Cookie CSRF protection (X-CSRF-Token header)
 *
 * Pass `silentAuth: true` to probe the session from public pages: a failed
 * refresh then throws ApiError(401) without clearing state or redirecting
 * to /login.
 */
export type FetchApiOptions = RequestInit & {
  silentAuth?: boolean;
  /** Abort after this long. Default 15s; scan starts clone the repo first, so they pass more. */
  timeoutMs?: number;
};

export async function fetchApi(
  endpoint: string,
  fetchOptions: FetchApiOptions = {},
  isRetry: boolean = false
): Promise<Response> {
  const { silentAuth = false, timeoutMs = 15000, ...options } = fetchOptions;

  if (DEV_MOCK_API) {
    const mocked = (await import('./dev-mock')).mockFetch(endpoint, options);
    if (mocked) {
      if (mocked.ok) return mocked;
      const detail = await readDetail(mocked);
      throw new ApiError(
        detail ?? 'Sample mode: request failed.',
        mocked.status,
        detail
      );
    }
  }
  const headers = new Headers(options.headers || {});

  const csrfToken = getCsrfToken();
  if (csrfToken && !headers.has('X-CSRF-Token')) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  // Set timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = endpoint.startsWith('http')
      ? endpoint
      : `${API_BASE_URL}${endpoint}`;
    const res = await fetch(url, {
      ...options,
      credentials: 'include', // Exclusively send HttpOnly SameSite=Strict cookies
      headers,
      signal: controller.signal,
    });

    // If access token expired (401), attempt seamless refresh token rotation via HttpOnly cookie
    if (
      res.status === 401 &&
      !isRetry &&
      !endpoint.includes('/auth/login') &&
      !endpoint.includes('/auth/refresh')
    ) {
      try {
        const refreshHeaders = new Headers({
          'Content-Type': 'application/json',
        });
        if (csrfToken) {
          refreshHeaders.set('X-CSRF-Token', csrfToken);
        }
        const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: refreshHeaders,
        });

        if (refreshRes.ok) {
          // Retry original request with newly set HttpOnly cookie
          return await fetchApi(endpoint, fetchOptions, true);
        }
      } catch {
        // Fall through to logout handling below
      }

      if (typeof window !== 'undefined' && !silentAuth) {
        localStorage.removeItem('role');
        localStorage.removeItem('name');
        localStorage.removeItem('email');
        localStorage.removeItem('organization_id');
        window.location.href = '/login?expired=true';
      }
      throw new ApiError('Authentication expired. Please log in again.', 401);
    }

    if (!res.ok) {
      const detail = await readDetail(res);
      if (res.status >= 500) {
        throw new ApiError(
          'Backend server encountered an error. Please try again later.',
          res.status,
          detail
        );
      }
      throw new ApiError(
        'An error occurred while fetching data.',
        res.status,
        detail
      );
    }

    return res;
  } catch (error: any) {
    // Already classified above; without this, every 4xx ("...while fetching data.")
    // matched the 'fetch' test below and was reported as a 503 network error.
    if (error instanceof ApiError) throw error;
    if (error.name === 'AbortError') {
      throw new ApiError(
        'Request timed out. The server might be busy or offline.',
        408
      );
    }
    if (error.message.includes('fetch') || error.message.includes('network')) {
      throw new ApiError(
        'Network error. Backend server is offline or unreachable.',
        503
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Securely log out the user by clearing server HttpOnly cookies and client state.
 */
export async function logoutUser(): Promise<void> {
  try {
    const headers = new Headers();
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers,
    });
  } catch {
    // Proceed with client cleanup even if network fails
  }

  if (typeof window !== 'undefined') {
    localStorage.removeItem('role');
    localStorage.removeItem('name');
    localStorage.removeItem('email');
    localStorage.removeItem('organization_id');
    window.location.href = '/';
  }
}
