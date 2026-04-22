import React from 'react';
import {
  Card,
  CardContent,
  CircularProgress,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
} from '@mui/material';

export interface TableFilterOption {
  label: string;
  value: string;
}

export interface TableColumn<TItem> {
  id: keyof TItem | string;
  label: string;
  render: (row: TItem) => React.ReactNode;
  sortable?: boolean;
  filter?: {
    type: 'text' | 'select';
    label: string;
    value: string;
    options?: TableFilterOption[];
    onChange: (value: string) => void;
  };
}

export function DataTableCard<TItem>({
  title,
  rows,
  columns,
  page,
  pageSize,
  total,
  loading,
  searchValue,
  sortBy,
  sortOrder,
  onSearchChange,
  onSortChange,
  onPageChange,
  onPageSizeChange,
}: {
  title: string;
  rows: TItem[];
  columns: TableColumn<TItem>[];
  page: number;
  pageSize: number;
  total: number;
  loading: boolean;
  searchValue: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  onSearchChange: (value: string) => void;
  onSortChange: (columnId: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}): React.ReactElement {
  const hasFilters = columns.some((column) => Boolean(column.filter));

  return (
    <Card elevation={0} sx={{ border: '1px solid rgba(15, 118, 110, 0.12)' }}>
      <CardContent>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          spacing={2}
          mb={2}
        >
          <Typography variant="h5">{title}</Typography>
          <TextField
            label="Global search"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            size="small"
          />
        </Stack>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                {columns.map((column) => {
                  const columnId = String(column.id);
                  return (
                    <TableCell key={columnId}>
                      {column.sortable ? (
                        <TableSortLabel
                          active={sortBy === columnId}
                          direction={sortBy === columnId ? sortOrder : 'asc'}
                          onClick={() => onSortChange(columnId)}
                        >
                          {column.label}
                        </TableSortLabel>
                      ) : (
                        column.label
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
              {hasFilters ? (
                <TableRow>
                  {columns.map((column) => (
                    <TableCell key={`filter-${String(column.id)}`}>
                      {column.filter ? (
                        column.filter.type === 'select' ? (
                          <TextField
                            select
                            size="small"
                            fullWidth
                            label={column.filter.label}
                            value={column.filter.value}
                            onChange={(event) => column.filter?.onChange(event.target.value)}
                          >
                            {(column.filter.options ?? []).map((option) => (
                              <MenuItem key={option.value} value={option.value}>
                                {option.label}
                              </MenuItem>
                            ))}
                          </TextField>
                        ) : (
                          <TextField
                            size="small"
                            fullWidth
                            label={column.filter.label}
                            value={column.filter.value}
                            onChange={(event) => column.filter?.onChange(event.target.value)}
                          />
                        )
                      ) : null}
                    </TableCell>
                  ))}
                </TableRow>
              ) : null}
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={columns.length} align="center">
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length} align="center">
                    No records found
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row, index) => (
                  <TableRow key={index}>
                    {columns.map((column) => (
                      <TableCell key={String(column.id)}>{column.render(row)}</TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Stack direction="row" justifyContent="space-between" alignItems="center" mt={2}>
          <Typography variant="body2">Total: {total}</Typography>
          <TablePagination
            component="div"
            count={total}
            page={page - 1}
            onPageChange={(_event, nextPage) => onPageChange(nextPage + 1)}
            rowsPerPage={pageSize}
            onRowsPerPageChange={(event) => onPageSizeChange(Number(event.target.value))}
            rowsPerPageOptions={[10, 20, 50]}
          />
        </Stack>
      </CardContent>
    </Card>
  );
}
