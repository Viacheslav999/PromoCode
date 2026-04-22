import { useState } from 'react';
export function useServerTableState(options) {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState(options.defaultSortBy);
    const [sortOrder, setSortOrder] = useState(options.defaultSortOrder ?? 'desc');
    const [filters, setFilters] = useState(options.initialFilters);
    const updateFilter = (key, value) => {
        setFilters((current) => ({
            ...current,
            [key]: value,
        }));
        setPage(1);
    };
    const updateSearch = (value) => {
        setSearch(value);
        setPage(1);
    };
    const updateSort = (columnId) => {
        if (sortBy === columnId) {
            setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'));
        }
        else {
            setSortBy(columnId);
            setSortOrder('asc');
        }
        setPage(1);
    };
    const updatePageSize = (value) => {
        setPageSize(value);
        setPage(1);
    };
    return {
        page,
        pageSize,
        search,
        sortBy,
        sortOrder,
        filters,
        setPage,
        setPageSize: updatePageSize,
        setSearch: updateSearch,
        setSort: updateSort,
        setFilter: updateFilter,
    };
}
