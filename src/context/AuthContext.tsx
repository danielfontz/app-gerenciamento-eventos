import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { api, setApiKey, setUnauthorizedHandler } from '../services/api';
import { ApiKeySession } from '../types';

interface AuthContextData {
  session: ApiKeySession | null;
  isAdmin: boolean;
  sessionNotice: string | null;
  signIn: (chave: string) => Promise<void>;
  signOut: (notice?: string) => void;
  clearNotice: () => void;
}

const AuthContext = createContext<AuthContextData | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<ApiKeySession | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const signOut = useCallback((notice?: string) => {
    setApiKey(null);
    setSession(null);
    setSessionNotice(notice ?? null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      signOut(msg);
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const signIn = useCallback(async (chave: string) => {
    const trimmed = chave.trim();
    if (!trimmed) {
      throw new Error('Informe sua chave de API.');
    }
    const validated = await api.validateApiKey(trimmed);
    setApiKey(validated.chave);
    setSession(validated);
    setSessionNotice(null);
  }, []);

  const clearNotice = useCallback(() => setSessionNotice(null), []);

  const value = useMemo<AuthContextData>(
    () => ({
      session,
      isAdmin: session?.nivelAcesso?.toUpperCase() === 'ADMIN',
      sessionNotice,
      signIn,
      signOut,
      clearNotice,
    }),
    [session, sessionNotice, signIn, signOut, clearNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextData {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
