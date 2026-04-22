import { useState } from 'react';
import type { SortOrder } from '@promocode-manager/shared';

export function useServerTableState<TFilters extends Record<string, string>>(options: {
  defaultSortBy: string;
  defaultSortOrder?: SortOrder;
  initialFilters: TFilters;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState(options.defaultSortBy);
  const [sortOrder, setSortOrder] = useState<SortOrder>(options.defaultSortOrder ?? 'desc');
  const [filters, setFilters] = useState<TFilters>(options.initialFilters);

  const updateFilter = <TKey extends keyof TFilters>(key: TKey, value: TFilters[TKey]): void => {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));
    setPage(1);
  };

  const updateSearch = (value: string): void => {
    setSearch(value);
    setPage(1);
  };

  const updateSort = (columnId: string): void => {
    if (sortBy === columnId) {
      setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnId);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const updatePageSize = (value: number): void => {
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
