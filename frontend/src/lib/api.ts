export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Enhanced fetch wrapper with:
 *  - Pure HttpOnly cookie authentication (credentials: 'include')
 *  - Zero client-side token storage (XSS theft elimination)
 *  - Automatic refresh token rotation on HTTP 401
 *  - Double-Submit Cookie CSRF protection (X-CSRF-Token header)
 */
export async function fetchApi(endpoint: string, options: RequestInit = {}, isRetry: boolean = false): Promise<Response> {
  const headers = new Headers(options.headers || {});

  const csrfToken = getCsrfToken();
  if (csrfToken && !headers.has('X-CSRF-Token')) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  // Set timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout
  
  try {
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
    const res = await fetch(url, {
      ...options,
      credentials: 'include', // Exclusively send HttpOnly SameSite=Strict cookies
      headers,
      signal: controller.signal
    });
    
    // If access token expired (401), attempt seamless refresh token rotation via HttpOnly cookie
    if (res.status === 401 && !isRetry && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
      try {
        const refreshHeaders = new Headers({ 'Content-Type': 'application/json' });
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
          return await fetchApi(endpoint, options, true);
        }
      } catch {
        // Fall through to logout handling below
      }

      if (typeof window !== 'undefined') {
        localStorage.removeItem('role');
        localStorage.removeItem('name');
        localStorage.removeItem('email');
        localStorage.removeItem('organization_id');
        window.location.href = '/login?expired=true';
      }
      throw new ApiError('Authentication expired. Please log in again.', 401);
    }
    
    if (!res.ok) {
      if (res.status >= 500) {
        throw new ApiError('Backend server encountered an error. Please try again later.', res.status);
      }
      throw new ApiError('An error occurred while fetching data.', res.status);
    }
    
    return res;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new ApiError('Request timed out. The server might be busy or offline.', 408);
    }
    if (error.message.includes('fetch') || error.message.includes('network')) {
      throw new ApiError('Network error. Backend server is offline or unreachable.', 503);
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
