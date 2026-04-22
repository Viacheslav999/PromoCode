export type SortOrder = 'asc' | 'desc';

export interface PaginatedResponse<TItem> {
  items: TItem[];
  page: number;
  pageSize: number;
  total: number;
}

export interface AnalyticsQuery<TFilters extends Record<string, string | number | boolean | undefined>> {
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: SortOrder;
  dateFrom: string;
  dateTo: string;
  filters: TFilters;
}

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: string;
  refreshTokenExpiresIn: string;
}

export interface UserDto {
  id: string;
  email: string;
  name: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromocodeDto {
  id: string;
  code: string;
  discountPercent: number;
  totalUsageLimit: number;
  perUserUsageLimit: number;
  validFrom: string | null;
  validTo: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderDto {
  id: string;
  userId: string;
  amount: number;
  promocodeId: string | null;
  promocodeCode: string | null;
  discountAmount: number;
  finalAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PromoUsageRow {
  usageId: string;
  promocodeId: string;
  promocodeCode: string;
  userId: string;
  userEmail: string;
  userName: string;
  orderId: string;
  orderAmount: number;
  discountAmount: number;
  usedAt: string;
}

export interface UsersAnalyticsFilters {
  search?: string;
  email?: string;
  name?: string;
  phone?: string;
  isActive?: boolean;
}

export interface UserAnalyticsRow extends UserDto {
  ordersCount: number;
  totalSpent: number;
  promoUsageCount: number;
  uniquePromocodesUsed: number;
}

export interface PromocodesAnalyticsFilters {
  search?: string;
  code?: string;
  discountPercent?: number;
  isActive?: boolean;
}

export interface PromocodeAnalyticsRow extends PromocodeDto {
  usageCount: number;
  totalDiscountGiven: number;
  totalRevenueAffected: number;
  uniqueUsers: number;
}

export interface PromoUsagesFilters {
  promocodeCode?: string;
  userEmail?: string;
  userName?: string;
}

export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}
