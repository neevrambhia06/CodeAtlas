import { API_BASE_URL } from '@/lib/api';

/**
 * Email/password auth against the FastAPI backend (HttpOnly cookie
 * sessions). Same requests and client state as the original pages.
 */

export const googleSignInHref = `${API_BASE_URL}/auth/google/login`;

/** sessionStorage key: when the last verification email was sent (ms). */
export const VERIFY_SENT_AT_KEY = 'codeatlas:verify-email-sent-at';

export class AuthError extends Error {
  status: number;
  /** Which field the message belongs to, when it's about one field. */
  field?: 'email' | 'password';
  constructor(message: string, status: number, field?: AuthError['field']) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
    this.field = field;
  }
}

async function post(path: string, body: unknown): Promise<Response> {
  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthError(
      'Can’t reach CodeAtlas right now. Check your connection and try again.',
      0
    );
  }
}

async function detail(res: Response): Promise<string> {
  const data = await res.json().catch(() => ({}));
  return typeof data.detail === 'string' ? data.detail : '';
}

export async function logIn(email: string, password: string): Promise<void> {
  const res = await post('/auth/login', { email, password });
  if (!res.ok) {
    const message = await detail(res);
    if (res.status === 401)
      throw new AuthError(
        'That email and password don’t match an account.',
        401
      );
    if (res.status === 429)
      throw new AuthError(
        'Too many attempts for this email. Wait a few minutes, then try again.',
        429
      );
    throw new AuthError(
      message || 'Log in failed. Try again in a moment.',
      res.status
    );
  }

  const data = await res.json();
  localStorage.setItem('role', data.role || 'Developer');
  localStorage.setItem('name', data.name || email.split('@')[0]);
  localStorage.setItem('email', data.email || email);
  if (data.organization_id)
    localStorage.setItem('organization_id', data.organization_id);
}

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
}): Promise<void> {
  const res = await post('/auth/register', {
    ...input,
    consent_given: true,
    consent_version: 'v1.0',
  });
  if (!res.ok) {
    const message = await detail(res);
    if (res.status === 400 && /already registered/i.test(message))
      throw new AuthError(
        'An account with this email already exists. Log in instead.',
        400,
        'email'
      );
    if (res.status === 400 && /^password/i.test(message))
      throw new AuthError(message, 400, 'password');
    throw new AuthError(
      message || 'Sign up failed. Try again in a moment.',
      res.status
    );
  }
}
