import type {
  AuthTokensResponse,
  OrderDto,
  PaginatedResponse,
  PromocodeAnalyticsRow,
  PromocodeDto,
  PromoUsageRow,
  UserAnalyticsRow,
} from '@promocode-manager/shared';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

type HttpMethod = 'GET' | 'POST' | 'PATCH';
type OnTokens = (tokens: TokensState | null) => Promise<void> | void;

export interface TokensState {
  accessToken: string;
  refreshToken: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
  }
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: HttpMethod;
    body?: Record<string, unknown>;
    accessToken?: string;
    refreshToken?: string;
    onTokens?: OnTokens;
  } = {},
): Promise<T> {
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

    const tokens = (await refreshResponse.json()) as AuthTokensResponse;
    const nextTokens: TokensState = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
    await options.onTokens(nextTokens);

    return apiRequest<T>(path, {
      ...options,
      accessToken: nextTokens.accessToken,
      refreshToken: nextTokens.refreshToken,
      onTokens: options.onTokens,
    });
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
    const message = Array.isArray(payload?.message)
      ? payload.message.join(', ')
      : payload?.message ?? 'Request failed';
    throw new ApiError(message, response.status);
  }

  return response.json() as Promise<T>;
}

export function buildQuery<TParams extends object>(params: TParams): string {
  const search = new URLSearchParams();
  Object.entries(params as Record<string, unknown>).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== '' &&
      (typeof value === 'string' || typeof value === 'number')
    ) {
      search.set(key, String(value));
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}

export type LoginPayload = { email: string; password: string };
export type RegisterPayload = { email: string; password: string; name: string; phone: string };
export type CreatePromocodePayload = {
  code: string;
  discountPercent: number;
  totalUsageLimit: number;
  perUserUsageLimit: number;
  validFrom?: string;
  validTo?: string;
};
export type CreateOrderPayload = { amount: number };
export type ApplyPromocodePayload = { promocodeCode: string };

export interface AnalyticsQueryParams {
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  dateFrom: string;
  dateTo: string;
  search?: string;
  email?: string;
  name?: string;
  phone?: string;
  code?: string;
  discountPercent?: number;
  isActive?: string;
  promocodeCode?: string;
  userEmail?: string;
  userName?: string;
}

export const Api = {
  login: (payload: LoginPayload) =>
    apiRequest<AuthTokensResponse>('/auth/login', { method: 'POST', body: payload }),
  register: (payload: RegisterPayload) =>
    apiRequest<AuthTokensResponse>('/auth/register', { method: 'POST', body: payload }),
  logout: (tokens: TokensState) =>
    apiRequest<{ success: true }>('/auth/logout', {
      method: 'POST',
      body: { refreshToken: tokens.refreshToken },
    }),
  getUsersAnalytics: (query: AnalyticsQueryParams, tokens: TokensState, onTokens: OnTokens) =>
    apiRequest<PaginatedResponse<UserAnalyticsRow>>(
      `/analytics/users${buildQuery(query)}`,
      { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, onTokens },
    ),
  getPromocodesAnalytics: (query: AnalyticsQueryParams, tokens: TokensState, onTokens: OnTokens) =>
    apiRequest<PaginatedResponse<PromocodeAnalyticsRow>>(
      `/analytics/promocodes${buildQuery(query)}`,
      { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, onTokens },
    ),
  getPromoUsages: (query: AnalyticsQueryParams, tokens: TokensState, onTokens: OnTokens) =>
    apiRequest<PaginatedResponse<PromoUsageRow>>(
      `/analytics/promo-usages${buildQuery(query)}`,
      { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, onTokens },
    ),
  createPromocode: (payload: CreatePromocodePayload, tokens: TokensState, onTokens: OnTokens) =>
    apiRequest<PromocodeDto>('/promocodes', {
      method: 'POST',
      body: payload,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      onTokens,
    }),
  updatePromocode: (id: string, payload: Partial<CreatePromocodePayload>, tokens: TokensState, onTokens: OnTokens) =>
    apiRequest<PromocodeDto>(`/promocodes/${id}`, {
      method: 'PATCH',
      body: payload,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      onTokens,
    }),
  deactivatePromocode: (id: string, tokens: TokensState, onTokens: OnTokens) =>
    apiRequest<PromocodeDto>(`/promocodes/${id}/deactivate`, {
      method: 'PATCH',
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      onTokens,
    }),
  createOrder: (payload: CreateOrderPayload, tokens: TokensState, onTokens: OnTokens) =>
    apiRequest<OrderDto>('/orders', {
      method: 'POST',
      body: payload,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      onTokens,
    }),
  myOrders: (tokens: TokensState, onTokens: OnTokens) =>
    apiRequest<OrderDto[]>('/orders/my', {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      onTokens,
    }),
  applyPromocode: (id: string, payload: ApplyPromocodePayload, tokens: TokensState, onTokens: OnTokens) =>
    apiRequest<OrderDto>(`/orders/${id}/apply-promocode`, {
      method: 'POST',
      body: payload,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      onTokens,
    }),
};
