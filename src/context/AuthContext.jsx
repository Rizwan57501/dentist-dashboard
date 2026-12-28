import { useState, useCallback } from 'react';
import { AuthContext } from './useAuth';
import { DEMO_ADMIN_ACCOUNT } from '../data/authData';
import {
  readAuthSession,
  saveAuthSession,
  clearAuthSession,
  getDemoPassword,
} from '../utils/authStorage';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readAuthSession());

  const login = useCallback((email, password, rememberMe = false) => {
    const normalizedEmail = email.trim().toLowerCase();
    const expectedEmail = DEMO_ADMIN_ACCOUNT.email.toLowerCase();
    const expectedPassword = getDemoPassword();

    if (normalizedEmail !== expectedEmail || password !== expectedPassword) {
      return {
        ok: false,
        error: 'Invalid email or password. Please check your demo credentials.',
      };
    }

    const nextSession = {
      isAuthenticated: true,
      rememberMe: Boolean(rememberMe),
      signedInAt: new Date().toISOString(),
      user: {
        email: DEMO_ADMIN_ACCOUNT.email,
        name: DEMO_ADMIN_ACCOUNT.name,
        role: DEMO_ADMIN_ACCOUNT.role,
      },
    };

    saveAuthSession(nextSession, rememberMe);
    setSession(nextSession);
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    clearAuthSession();
    setSession(null);
  }, []);

  const value = {
    session,
    user: session?.user || null,
    isAuthenticated: Boolean(session?.isAuthenticated),
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
