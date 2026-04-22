import { useAuth } from '../modules/auth/auth-context';
export function useAuthApi() {
    const auth = useAuth();
    if (!auth.tokens) {
        throw new Error('Missing auth tokens');
    }
    return {
        tokens: auth.tokens,
        onTokens: auth.setTokens,
    };
}
