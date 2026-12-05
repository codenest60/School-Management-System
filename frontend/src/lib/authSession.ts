export const AUTH_SESSION_KEY = 'bornomala_auth_session';
export const AUTH_TOKEN_KEY = 'bornomala_token';

function purgePersistentLocalAuth(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  purgePersistentLocalAuth();
  try {
    return sessionStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getAuthSessionRaw(): string | null {
  if (typeof window === 'undefined') return null;
  purgePersistentLocalAuth();
  try {
    return sessionStorage.getItem(AUTH_SESSION_KEY);
  } catch {
    return null;
  }
}

export function getAuthSession<T = any>(): T | null {
  const raw = getAuthSessionRaw();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') return;
  purgePersistentLocalAuth();
  try {
    sessionStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota/access errors
  }
}

export function setAuthSession(session: Record<string, any>, token?: string | null): void {
  if (typeof window === 'undefined') return;
  purgePersistentLocalAuth();
  try {
    sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    if (token) {
      sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage quota/access errors
  }
}

export function clearStoredSession(): void {
  if (typeof window === 'undefined') return;
  purgePersistentLocalAuth();
  try {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage access errors
  }
}
