import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Chip, Stack } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Api } from '../lib/api';
import { useAuthApi } from '../hooks/use-auth-api';
import { createDefaultDateRange, DateRangeFilter, } from '../modules/forms/date-range-filter';
import { DataTableCard } from '../modules/tables/data-table-card';
import { useServerTableState } from '../modules/tables/use-server-table-state';
export function UsersAnalyticsPage() {
    const { tokens, onTokens } = useAuthApi();
    const [dateRange, setDateRange] = useState(createDefaultDateRange());
    const table = useServerTableState({
        defaultSortBy: 'totalSpent',
        defaultSortOrder: 'desc',
        initialFilters: {
            email: '',
            name: '',
            phone: '',
            isActive: '',
        },
    });
    const query = useQuery({
        queryKey: ['analytics', 'users', dateRange, table.page, table.pageSize, table.search, table.sortBy, table.sortOrder, table.filters],
        queryFn: () => Api.getUsersAnalytics({
            page: table.page,
            pageSize: table.pageSize,
            sortBy: table.sortBy,
            sortOrder: table.sortOrder,
            dateFrom: dateRange.dateFrom,
            dateTo: dateRange.dateTo,
            search: table.search,
            email: table.filters.email || undefined,
            name: table.filters.name || undefined,
            phone: table.filters.phone || undefined,
            isActive: table.filters.isActive || undefined,
        }, tokens, onTokens),
    });
    return (_jsxs(Stack, { spacing: 3, children: [_jsx(DateRangeFilter, { value: dateRange, onChange: setDateRange }), _jsx(DataTableCard, { title: "Users Analytics", rows: query.data?.items ?? [], page: table.page, pageSize: table.pageSize, total: query.data?.total ?? 0, loading: query.isLoading, searchValue: table.search, sortBy: table.sortBy, sortOrder: table.sortOrder, onSearchChange: table.setSearch, onSortChange: table.setSort, onPageChange: table.setPage, onPageSizeChange: table.setPageSize, columns: [
                    {
                        id: 'email',
                        label: 'Email',
                        sortable: true,
                        render: (row) => row.email,
                        filter: {
                            type: 'text',
                            label: 'Filter email',
                            value: table.filters.email,
                            onChange: (value) => table.setFilter('email', value),
                        },
                    },
                    {
                        id: 'name',
                        label: 'Name',
                        sortable: true,
                        render: (row) => row.name,
                        filter: {
                            type: 'text',
                            label: 'Filter name',
                            value: table.filters.name,
                            onChange: (value) => table.setFilter('name', value),
                        },
                    },
                    {
                        id: 'phone',
                        label: 'Phone',
                        render: (row) => row.phone,
                        filter: {
                            type: 'text',
                            label: 'Filter phone',
                            value: table.filters.phone,
                            onChange: (value) => table.setFilter('phone', value),
                        },
                    },
                    { id: 'ordersCount', label: 'Orders', sortable: true, render: (row) => row.ordersCount },
                    { id: 'totalSpent', label: 'Spent', sortable: true, render: (row) => row.totalSpent.toFixed(2) },
                    { id: 'promoUsageCount', label: 'Promo usages', sortable: true, render: (row) => row.promoUsageCount },
                    { id: 'uniquePromocodesUsed', label: 'Unique promocodes', sortable: true, render: (row) => row.uniquePromocodesUsed },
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
