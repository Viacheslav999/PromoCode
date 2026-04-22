import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Stack } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Api } from '../lib/api';
import { useAuthApi } from '../hooks/use-auth-api';
import { createDefaultDateRange, DateRangeFilter, } from '../modules/forms/date-range-filter';
import { DataTableCard } from '../modules/tables/data-table-card';
import { useServerTableState } from '../modules/tables/use-server-table-state';
export function PromoUsagesPage() {
    const { tokens, onTokens } = useAuthApi();
    const [dateRange, setDateRange] = useState(createDefaultDateRange());
    const table = useServerTableState({
        defaultSortBy: 'usedAt',
        defaultSortOrder: 'desc',
        initialFilters: {
            promocodeCode: '',
            userEmail: '',
            userName: '',
        },
    });
    const query = useQuery({
        queryKey: ['analytics', 'promo-usages', dateRange, table.page, table.pageSize, table.search, table.sortBy, table.sortOrder, table.filters],
        queryFn: () => Api.getPromoUsages({
            page: table.page,
            pageSize: table.pageSize,
            sortBy: table.sortBy,
            sortOrder: table.sortOrder,
            dateFrom: dateRange.dateFrom,
            dateTo: dateRange.dateTo,
            promocodeCode: table.filters.promocodeCode || undefined,
            userEmail: table.filters.userEmail || undefined,
            userName: table.filters.userName || undefined,
        }, tokens, onTokens),
    });
    return (_jsxs(Stack, { spacing: 3, children: [_jsx(DateRangeFilter, { value: dateRange, onChange: setDateRange }), _jsx(DataTableCard, { title: "Promo Usage History", rows: query.data?.items ?? [], page: table.page, pageSize: table.pageSize, total: query.data?.total ?? 0, loading: query.isLoading, searchValue: table.search, sortBy: table.sortBy, sortOrder: table.sortOrder, onSearchChange: table.setSearch, onSortChange: table.setSort, onPageChange: table.setPage, onPageSizeChange: table.setPageSize, columns: [
                    {
                        id: 'promocodeCode',
                        label: 'Promocode',
                        sortable: true,
                        render: (row) => row.promocodeCode,
                        filter: {
                            type: 'text',
                            label: 'Filter promocode',
                            value: table.filters.promocodeCode,
                            onChange: (value) => table.setFilter('promocodeCode', value),
                        },
                    },
                    {
                        id: 'userEmail',
                        label: 'User email',
                        sortable: true,
                        render: (row) => row.userEmail,
                        filter: {
                            type: 'text',
                            label: 'Filter user email',
                            value: table.filters.userEmail,
                            onChange: (value) => table.setFilter('userEmail', value),
                        },
                    },
                    {
                        id: 'userName',
                        label: 'User',
                        sortable: true,
                        render: (row) => row.userName,
                        filter: {
                            type: 'text',
                            label: 'Filter user name',
                            value: table.filters.userName,
                            onChange: (value) => table.setFilter('userName', value),
                        },
                    },
                    { id: 'orderAmount', label: 'Order amount', sortable: true, render: (row) => row.orderAmount.toFixed(2) },
                    { id: 'discountAmount', label: 'Discount', sortable: true, render: (row) => row.discountAmount.toFixed(2) },
                    { id: 'usedAt', label: 'Used at', sortable: true, render: (row) => new Date(row.usedAt).toLocaleString() },
                ] })] }));
}
