import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';
import { Couple, CoupleEntitlements, PlatformBranding, User } from '../types';

interface AuthContextValue {
  user: User | null;
  couple: Couple | null;
  entitlements: CoupleEntitlements | null;
  branding: PlatformBranding;
  loading: boolean;
  setSession: (data: {
    token: string;
    user: User;
    couple?: Couple | null;
    entitlements?: CoupleEntitlements | null;
  }) => void;
  refreshMe: () => Promise<void>;
  refreshBranding: () => Promise<void>;
  logout: () => void;
}

const DEFAULT_BRANDING: PlatformBranding = {
  siteName: 'Nosso Cantinho',
  tagline: 'Um mundo particular feito para duas pessoas.',
  logoEmoji: '💌',
  primaryBrandColor: '#be123c',
  allowRegistrations: true,
  maintenanceMode: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [couple, setCouple] = useState<Couple | null>(null);
  const [entitlements, setEntitlements] = useState<CoupleEntitlements | null>(null);
  const [branding, setBranding] = useState<PlatformBranding>(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(true);

  const refreshBranding = useCallback(async () => {
    try {
      const data = await apiRequest<PlatformBranding>('/api/couple/platform-branding', { token: null });
      setBranding(data);
      document.title = `${data.siteName} — Um Mundo Particular Para Dois`;
    } catch {
      // mantém fallback visual
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setCouple(null);
      setEntitlements(null);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest<{
        user: User;
        couple: Couple | null;
        entitlements: CoupleEntitlements | null;
      }>('/api/auth/me');
      setUser(data.user);
      setCouple(data.couple);
      setEntitlements(data.entitlements);
    } catch {
      setStoredToken(null);
      setUser(null);
      setCouple(null);
      setEntitlements(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBranding();
    void refreshMe();
  }, [refreshBranding, refreshMe]);

  useEffect(() => {
    const root = document.documentElement;
    if (couple) {
      root.style.setProperty('--nc-primary', couple.primaryColor || '#be123c');
      root.style.setProperty('--nc-secondary', couple.secondaryColor || '#fdf2f8');
      root.style.setProperty('--nc-accent', couple.accentColor || '#9333ea');
    } else {
      root.style.setProperty('--nc-primary', branding.primaryBrandColor || '#be123c');
      root.style.setProperty('--nc-secondary', '#fdf2f8');
      root.style.setProperty('--nc-accent', '#9333ea');
    }
  }, [couple, branding]);

  const setSession = useCallback(
    (data: { token: string; user: User; couple?: Couple | null; entitlements?: CoupleEntitlements | null }) => {
      setStoredToken(data.token);
      setUser(data.user);
      if (data.couple !== undefined) setCouple(data.couple);
      if (data.entitlements !== undefined) setEntitlements(data.entitlements);
    },
    []
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setCouple(null);
    setEntitlements(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        couple,
        entitlements,
        branding,
        loading,
        setSession,
        refreshMe,
        refreshBranding,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
