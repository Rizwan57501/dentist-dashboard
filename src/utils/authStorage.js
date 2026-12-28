import { DEMO_ADMIN_ACCOUNT } from '../data/authData';

export const AUTH_SESSION_KEY = 'dentacare_auth_session_v1';
export const DEMO_PASSWORD_KEY = 'dentacare_demo_password_v1';

function parseSession(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.isAuthenticated === true &&
      parsed.user &&
      typeof parsed.user.email === 'string'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function readAuthSession() {
  try {
    const localRaw = localStorage.getItem(AUTH_SESSION_KEY);
    const localSession = parseSession(localRaw);
    if (localSession) return localSession;

    const sessionRaw = sessionStorage.getItem(AUTH_SESSION_KEY);
    return parseSession(sessionRaw);
  } catch {
    return null;
  }
}

export function saveAuthSession(session, rememberMe) {
  try {
    localStorage.removeItem(AUTH_SESSION_KEY);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    const serialized = JSON.stringify(session);
    if (rememberMe) {
      localStorage.setItem(AUTH_SESSION_KEY, serialized);
    } else {
      sessionStorage.setItem(AUTH_SESSION_KEY, serialized);
    }
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(AUTH_SESSION_KEY);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getDemoPassword() {
  try {
    const saved = localStorage.getItem(DEMO_PASSWORD_KEY);
    return saved && saved.length > 0 ? saved : DEMO_ADMIN_ACCOUNT.defaultPassword;
  } catch {
    return DEMO_ADMIN_ACCOUNT.defaultPassword;
  }
}

export function setDemoPassword(newPassword) {
  try {
    localStorage.setItem(DEMO_PASSWORD_KEY, newPassword);
  } catch {
    // Ignore storage errors
  }
}
