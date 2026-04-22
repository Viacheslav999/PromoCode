import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useMemo, useState, } from 'react';
import { Api } from '../../lib/api';
const STORAGE_KEY = 'promocode-manager-auth';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
    const [tokens, setTokensState] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    useEffect(() => {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
            setTokensState(JSON.parse(raw));
        }
        setIsLoading(false);
    }, []);
    const setTokens = async (nextTokens) => {
        setTokensState(nextTokens);
        if (nextTokens) {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTokens));
        }
        else {
            window.localStorage.removeItem(STORAGE_KEY);
        }
    };
    const logout = async () => {
        if (tokens) {
            try {
                await Api.logout(tokens);
            }
            catch {
                // no-op, local cleanup still matters
            }
        }
        await setTokens(null);
    };
    const value = useMemo(() => ({
        isAuthenticated: Boolean(tokens?.accessToken && tokens?.refreshToken),
        isLoading,
        tokens,
        setTokens,
        login: setTokens,
        logout,
    }), [isLoading, tokens]);
    return _jsx(AuthContext.Provider, { value: value, children: children });
}
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('Auth context is not available');
    }
    return context;
}
