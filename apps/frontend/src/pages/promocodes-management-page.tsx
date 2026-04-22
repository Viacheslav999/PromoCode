import React, { useMemo, useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import type { PromocodeAnalyticsRow } from '@promocode-manager/shared';
import { Api, ApiError } from '../lib/api';
import { useAuthApi } from '../hooks/use-auth-api';
import { useToast } from '../modules/ui/toast-context';

const schema = z
  .object({
    code: z.string().min(3).regex(/^[A-Z0-9_-]+$/),
    discountPercent: z.coerce.number().min(1).max(100),
    totalUsageLimit: z.coerce.number().min(0),
    perUserUsageLimit: z.coerce.number().min(0),
    validFrom: z.string().optional(),
    validTo: z.string().optional(),
  })
  .refine(
    (value) => !value.validFrom || !value.validTo || new Date(value.validFrom) <= new Date(value.validTo),
    {
      path: ['validTo'],
      message: 'validTo must be greater than or equal to validFrom',
    },
  );

type FormValuesInput = z.input<typeof schema>;
type FormValuesOutput = z.output<typeof schema>;

function toDateTimeLocal(value: string | null): string {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

export function PromocodesManagementPage(): React.ReactElement {
  const { tokens, onTokens } = useAuthApi();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editingPromocode, setEditingPromocode] = useState<PromocodeAnalyticsRow | null>(null);

  const createForm = useForm<FormValuesInput, undefined, FormValuesOutput>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: {
      code: '',
      discountPercent: 10,
      totalUsageLimit: 100,
      perUserUsageLimit: 1,
      validFrom: '',
      validTo: '',
    },
  });

  const editForm = useForm<FormValuesInput, undefined, FormValuesOutput>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: {
      code: '',
      discountPercent: 10,
      totalUsageLimit: 100,
      perUserUsageLimit: 1,
      validFrom: '',
      validTo: '',
    },
  });

  const analyticsQuery = useQuery({
    queryKey: ['promocodes-management-list'],
    queryFn: () =>
      Api.getPromocodesAnalytics(
        {
          page: 1,
          pageSize: 50,
          sortBy: 'createdAt',
          sortOrder: 'desc',
          dateFrom: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
          dateTo: new Date().toISOString(),
        },
        tokens,
        onTokens,
      ),
  });

  const reloadPromocodes = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: ['promocodes-management-list'] });
    await queryClient.invalidateQueries({ queryKey: ['analytics'] });
  };

  const createMutation = useMutation({
    mutationFn: (values: FormValuesOutput) =>
      Api.createPromocode(
        {
          ...values,
          code: values.code.toUpperCase(),
          validFrom: values.validFrom || undefined,
          validTo: values.validTo || undefined,
        },
        tokens,
        onTokens,
      ),
    onSuccess: async () => {
      toast.showToast('Promocode created', 'success');
      createForm.reset();
      await reloadPromocodes();
    },
    onError: (error: unknown) => {
      toast.showToast(
        error instanceof ApiError ? error.message : 'Failed to create promocode',
        'error',
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: FormValuesOutput }) =>
      Api.updatePromocode(
        id,
        {
          ...values,
          code: values.code.toUpperCase(),
          validFrom: values.validFrom || undefined,
          validTo: values.validTo || undefined,
        },
        tokens,
        onTokens,
      ),
    onSuccess: async () => {
      toast.showToast('Promocode updated', 'success');
      setEditingPromocode(null);
      editForm.reset();
      await reloadPromocodes();
    },
    onError: (error: unknown) => {
      toast.showToast(
        error instanceof ApiError ? error.message : 'Failed to update promocode',
        'error',
      );
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => Api.deactivatePromocode(id, tokens, onTokens),
    onSuccess: async () => {
      toast.showToast('Promocode deactivated', 'warning');
      await reloadPromocodes();
    },
    onError: (error: unknown) => {
      toast.showToast(
        error instanceof ApiError ? error.message : 'Failed to deactivate promocode',
        'error',
      );
    },
  });

  const promocodes = useMemo(() => analyticsQuery.data?.items ?? [], [analyticsQuery.data?.items]);

  const openEditDialog = (item: PromocodeAnalyticsRow): void => {
    setEditingPromocode(item);
    editForm.reset({
      code: item.code,
      discountPercent: item.discountPercent,
      totalUsageLimit: item.totalUsageLimit,
      perUserUsageLimit: item.perUserUsageLimit,
      validFrom: toDateTimeLocal(item.validFrom),
      validTo: toDateTimeLocal(item.validTo),
    });
  };

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Typography variant="h5" mb={2}>
            Create Promocode
          </Typography>
          <Grid
            container
            spacing={2}
            component="form"
            onSubmit={(event) => {
              event.preventDefault();
              void createForm.handleSubmit((values) => createMutation.mutate(values))(event);
            }}
          >
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="Code"
                {...createForm.register('code')}
                error={Boolean(createForm.formState.errors.code)}
                helperText={createForm.formState.errors.code?.message}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="Discount %"
                type="number"
                {...createForm.register('discountPercent')}
                error={Boolean(createForm.formState.errors.discountPercent)}
                helperText={createForm.formState.errors.discountPercent?.message}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="Total usage limit"
                type="number"
                {...createForm.register('totalUsageLimit')}
                error={Boolean(createForm.formState.errors.totalUsageLimit)}
                helperText={createForm.formState.errors.totalUsageLimit?.message}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="Per-user usage limit"
                type="number"
                {...createForm.register('perUserUsageLimit')}
                error={Boolean(createForm.formState.errors.perUserUsageLimit)}
                helperText={createForm.formState.errors.perUserUsageLimit?.message}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="Valid from"
                type="datetime-local"
                InputLabelProps={{ shrink: true }}
                {...createForm.register('validFrom')}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="Valid to"
                type="datetime-local"
                InputLabelProps={{ shrink: true }}
                {...createForm.register('validTo')}
                error={Boolean(createForm.formState.errors.validTo)}
                helperText={createForm.formState.errors.validTo?.message}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Button
                type="submit"
                variant="contained"
                disabled={!createForm.formState.isValid || createMutation.isPending}
              >
                Create
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h5" mb={2}>
            Promocodes
          </Typography>
          <Stack spacing={2}>
            {promocodes.map((item) => (
              <Stack
                key={item.id}
                direction={{ xs: 'column', md: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', md: 'center' }}
                sx={{ p: 2, border: '1px solid rgba(15, 118, 110, 0.12)', borderRadius: 3 }}
              >
                <Stack spacing={0.5}>
                  <Typography variant="subtitle1">{item.code}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {`${item.discountPercent}% off | usage ${item.usageCount} | unique users ${item.uniqueUsers}`}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {`Total limit ${item.totalUsageLimit} | Per-user ${item.perUserUsageLimit}`}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip
                    label={item.isActive ? 'Active' : 'Inactive'}
                    color={item.isActive ? 'success' : 'default'}
                    size="small"
                  />
                  <Button variant="outlined" onClick={() => openEditDialog(item)}>
                    Edit
                  </Button>
                  {item.isActive ? (
                    <Button
                      variant="outlined"
                      color="secondary"
                      onClick={() => deactivateMutation.mutate(item.id)}
                    >
                      Deactivate
                    </Button>
                  ) : null}
                </Stack>
              </Stack>
            ))}
          </Stack>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(editingPromocode)}
        onClose={() => {
          setEditingPromocode(null);
          editForm.reset();
        }}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Edit Promocode</DialogTitle>
        <DialogContent>
          <Grid
            container
            spacing={2}
            sx={{ mt: 0.5 }}
            component="form"
            id="edit-promocode-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!editingPromocode) {
                return;
              }
              void editForm.handleSubmit((values) =>
                updateMutation.mutate({
                  id: editingPromocode.id,
                  values,
                }),
              )(event);
            }}
          >
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Code"
                {...editForm.register('code')}
                error={Boolean(editForm.formState.errors.code)}
                helperText={editForm.formState.errors.code?.message}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Discount %"
                type="number"
                {...editForm.register('discountPercent')}
                error={Boolean(editForm.formState.errors.discountPercent)}
                helperText={editForm.formState.errors.discountPercent?.message}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Total usage limit"
                type="number"
                {...editForm.register('totalUsageLimit')}
                error={Boolean(editForm.formState.errors.totalUsageLimit)}
                helperText={editForm.formState.errors.totalUsageLimit?.message}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Per-user usage limit"
                type="number"
                {...editForm.register('perUserUsageLimit')}
                error={Boolean(editForm.formState.errors.perUserUsageLimit)}
                helperText={editForm.formState.errors.perUserUsageLimit?.message}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Valid from"
                type="datetime-local"
                InputLabelProps={{ shrink: true }}
                {...editForm.register('validFrom')}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Valid to"
                type="datetime-local"
                InputLabelProps={{ shrink: true }}
                {...editForm.register('validTo')}
                error={Boolean(editForm.formState.errors.validTo)}
                helperText={editForm.formState.errors.validTo?.message}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setEditingPromocode(null);
              editForm.reset();
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-promocode-form"
            variant="contained"
            disabled={!editForm.formState.isValid || updateMutation.isPending}
          >
            Save changes
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
