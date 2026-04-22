import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Chip, Stack } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Api } from '../lib/api';
import { useAuthApi } from '../hooks/use-auth-api';
import { createDefaultDateRange, DateRangeFilter, } from '../modules/forms/date-range-filter';
import { DataTableCard } from '../modules/tables/data-table-card';
import { useServerTableState } from '../modules/tables/use-server-table-state';
export function PromocodesAnalyticsPage() {
    const { tokens, onTokens } = useAuthApi();
    const [dateRange, setDateRange] = useState(createDefaultDateRange());
    const table = useServerTableState({
        defaultSortBy: 'usageCount',
        defaultSortOrder: 'desc',
        initialFilters: {
            code: '',
            discountPercent: '',
            isActive: '',
        },
    });
    const query = useQuery({
        queryKey: ['analytics', 'promocodes', dateRange, table.page, table.pageSize, table.search, table.sortBy, table.sortOrder, table.filters],
        queryFn: () => Api.getPromocodesAnalytics({
            page: table.page,
            pageSize: table.pageSize,
            sortBy: table.sortBy,
            sortOrder: table.sortOrder,
            dateFrom: dateRange.dateFrom,
            dateTo: dateRange.dateTo,
            search: table.search,
            code: table.filters.code || undefined,
            discountPercent: table.filters.discountPercent ? Number(table.filters.discountPercent) : undefined,
            isActive: table.filters.isActive || undefined,
        }, tokens, onTokens),
    });
    return (_jsxs(Stack, { spacing: 3, children: [_jsx(DateRangeFilter, { value: dateRange, onChange: setDateRange }), _jsx(DataTableCard, { title: "Promocodes Analytics", rows: query.data?.items ?? [], page: table.page, pageSize: table.pageSize, total: query.data?.total ?? 0, loading: query.isLoading, searchValue: table.search, sortBy: table.sortBy, sortOrder: table.sortOrder, onSearchChange: table.setSearch, onSortChange: table.setSort, onPageChange: table.setPage, onPageSizeChange: table.setPageSize, columns: [
                    {
                        id: 'code',
                        label: 'Code',
                        sortable: true,
                        render: (row) => row.code,
                        filter: {
                            type: 'text',
                            label: 'Filter code',
                            value: table.filters.code,
                            onChange: (value) => table.setFilter('code', value),
                        },
                    },
                    {
                        id: 'discountPercent',
                        label: 'Discount %',
                        sortable: true,
                        render: (row) => row.discountPercent,
                        filter: {
                            type: 'text',
                            label: 'Discount %',
                            value: table.filters.discountPercent,
                            onChange: (value) => table.setFilter('discountPercent', value),
                        },
                    },
                    { id: 'usageCount', label: 'Usage count', sortable: true, render: (row) => row.usageCount },
                    { id: 'totalDiscountGiven', label: 'Discount given', sortable: true, render: (row) => row.totalDiscountGiven.toFixed(2) },
                    { id: 'totalRevenueAffected', label: 'Revenue affected', sortable: true, render: (row) => row.totalRevenueAffected.toFixed(2) },
                    { id: 'uniqueUsers', label: 'Unique users', sortable: true, render: (row) => row.uniqueUsers },
                    {
                        id: 'isActive',
                        label: 'Status',
                        render: (row) => (_jsx(Chip, { label: row.isActive ? 'Active' : 'Inactive', color: row.isActive ? 'success' : 'default', size: "small" })),
                        filter: {
                            type: 'select',
                            label: 'Filter status',
                            value: table.filters.isActive,
                            options: [
                                { label: 'All', value: '' },
                                { label: 'Active', value: 'true' },
                                { label: 'Inactive', value: 'false' },
                            ],
                            onChange: (value) => table.setFilter('isActive', value),
                        },
                    },
                ] })] }));
}
