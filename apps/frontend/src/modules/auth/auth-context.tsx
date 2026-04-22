import React from 'react';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { Api, type TokensState } from '../../lib/api';

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  tokens: TokensState | null;
  setTokens: (tokens: TokensState | null) => Promise<void>;
  login: (tokens: TokensState) => Promise<void>;
  logout: () => Promise<void>;
}

const STORAGE_KEY = 'promocode-manager-auth';

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren): React.ReactElement {
  const [tokens, setTokensState] = useState<TokensState | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      setTokensState(JSON.parse(raw) as TokensState);
    }
    setIsLoading(false);
  }, []);

  const setTokens = async (nextTokens: TokensState | null): Promise<void> => {
    setTokensState(nextTokens);
    if (nextTokens) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTokens));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  };

  const logout = async (): Promise<void> => {
    if (tokens) {
      try {
        await Api.logout(tokens);
      } catch {
        // no-op, local cleanup still matters
      }
    }
    await setTokens(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: Boolean(tokens?.accessToken && tokens?.refreshToken),
      isLoading,
      tokens,
      setTokens,
      login: setTokens,
      logout,
    }),
    [isLoading, tokens],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('Auth context is not available');
  }
  return context;
}
