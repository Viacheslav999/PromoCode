const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
export class ApiError extends Error {
    statusCode;
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }
}
export async function apiRequest(path, options = {}) {
    const response = await fetch(`${API_URL}/api${path}`, {
        method: options.method ?? 'GET',
        headers: {
            'Content-Type': 'application/json',
            ...(options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : {}),
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
    });
    if (response.status === 401 && options.refreshToken && options.onTokens) {
        const refreshResponse = await fetch(`${API_URL}/api/auth/refresh`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refreshToken: options.refreshToken }),
        });
        if (!refreshResponse.ok) {
            await options.onTokens(null);
            throw new ApiError('Authentication expired', 401);
        }
        const tokens = (await refreshResponse.json());
        const nextTokens = {
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        };
        await options.onTokens(nextTokens);
        return apiRequest(path, {
            ...options,
            accessToken: nextTokens.accessToken,
            refreshToken: nextTokens.refreshToken,
            onTokens: options.onTokens,
        });
    }
    if (!response.ok) {
        const payload = (await response.json().catch(() => null));
        const message = Array.isArray(payload?.message)
            ? payload.message.join(', ')
            : payload?.message ?? 'Request failed';
        throw new ApiError(message, response.status);
    }
    return response.json();
}
export function buildQuery(params) {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined &&
            value !== '' &&
            (typeof value === 'string' || typeof value === 'number')) {
            search.set(key, String(value));
        }
    });
    const query = search.toString();
    return query ? `?${query}` : '';
}
export const Api = {
    login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
    register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
    logout: (tokens) => apiRequest('/auth/logout', {
        method: 'POST',
        body: { refreshToken: tokens.refreshToken },
    }),
    getUsersAnalytics: (query, tokens, onTokens) => apiRequest(`/analytics/users${buildQuery(query)}`, { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, onTokens }),
    getPromocodesAnalytics: (query, tokens, onTokens) => apiRequest(`/analytics/promocodes${buildQuery(query)}`, { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, onTokens }),
    getPromoUsages: (query, tokens, onTokens) => apiRequest(`/analytics/promo-usages${buildQuery(query)}`, { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, onTokens }),
    createPromocode: (payload, tokens, onTokens) => apiRequest('/promocodes', {
        method: 'POST',
        body: payload,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        onTokens,
    }),
    updatePromocode: (id, payload, tokens, onTokens) => apiRequest(`/promocodes/${id}`, {
        method: 'PATCH',
        body: payload,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        onTokens,
    }),
    deactivatePromocode: (id, tokens, onTokens) => apiRequest(`/promocodes/${id}/deactivate`, {
        method: 'PATCH',
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        onTokens,
    }),
    createOrder: (payload, tokens, onTokens) => apiRequest('/orders', {
        method: 'POST',
        body: payload,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        onTokens,
    }),
    myOrders: (tokens, onTokens) => apiRequest('/orders/my', {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        onTokens,
    }),
    applyPromocode: (id, payload, tokens, onTokens) => apiRequest(`/orders/${id}/apply-promocode`, {
        method: 'POST',
        body: payload,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        onTokens,
    }),
};
