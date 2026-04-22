import { useAuth } from '../modules/auth/auth-context';
import type { TokensState } from '../lib/api';

export function useAuthApi(): {
  tokens: TokensState;
  onTokens: (tokens: TokensState | null) => Promise<void>;
} {
  const auth = useAuth();
  if (!auth.tokens) {
    throw new Error('Missing auth tokens');
  }
  return {
    tokens: auth.tokens,
    onTokens: auth.setTokens,
  };
}
