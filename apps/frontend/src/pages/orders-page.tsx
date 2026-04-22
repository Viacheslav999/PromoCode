import React from 'react';
import { Button, Card, CardContent, Grid, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Api, ApiError } from '../lib/api';
import { useAuthApi } from '../hooks/use-auth-api';
import { useToast } from '../modules/ui/toast-context';

const createOrderSchema = z.object({
  amount: z.coerce.number().positive(),
});

const applyPromocodeSchema = z.object({
  promocodeCode: z.string().min(3).regex(/^[A-Z0-9_-]+$/),
});

type CreateOrderInput = z.input<typeof createOrderSchema>;
type CreateOrderOutput = z.output<typeof createOrderSchema>;
type ApplyPromocodeForm = z.infer<typeof applyPromocodeSchema>;

export function OrdersPage(): React.ReactElement {
  const { tokens, onTokens } = useAuthApi();
  const toast = useToast();
  const queryClient = useQueryClient();

  const createOrderForm = useForm<CreateOrderInput, undefined, CreateOrderOutput>({
    resolver: zodResolver(createOrderSchema),
    mode: 'onChange',
    defaultValues: {
      amount: 100,
    },
  });

  const applyForm = useForm<ApplyPromocodeForm>({
    resolver: zodResolver(applyPromocodeSchema),
    mode: 'onChange',
    defaultValues: {
      promocodeCode: '',
    },
  });

  const ordersQuery = useQuery({
    queryKey: ['orders', 'my'],
    queryFn: () => Api.myOrders(tokens, onTokens),
  });

  const createOrderMutation = useMutation({
    mutationFn: (values: CreateOrderOutput) => Api.createOrder(values, tokens, onTokens),
    onSuccess: async () => {
      toast.showToast('Order created', 'success');
      await queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
      await queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
    onError: (error: unknown) => {
      toast.showToast(error instanceof ApiError ? error.message : 'Failed to create order', 'error');
    },
  });

  const applyMutation = useMutation({
    mutationFn: ({ orderId, promocodeCode }: { orderId: string; promocodeCode: string }) =>
      Api.applyPromocode(orderId, { promocodeCode }, tokens, onTokens),
    onSuccess: async () => {
      toast.showToast('Promocode applied', 'success');
      applyForm.reset();
      await queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
      await queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
    onError: (error: unknown) => {
      toast.showToast(error instanceof ApiError ? error.message : 'Failed to apply promocode', 'error');
    },
  });

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Typography variant="h5" mb={2}>
            Create Order
          </Typography>
          <Grid
            container
            spacing={2}
            component="form"
            onSubmit={(event) => {
              event.preventDefault();
              void createOrderForm.handleSubmit((values) => createOrderMutation.mutate(values))(event);
            }}
          >
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="Amount"
                {...createOrderForm.register('amount')}
                error={Boolean(createOrderForm.formState.errors.amount)}
                helperText={createOrderForm.formState.errors.amount?.message}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Button
                type="submit"
                variant="contained"
                disabled={!createOrderForm.formState.isValid || createOrderMutation.isPending}
              >
                Create order
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h5" mb={2}>
            My Orders
          </Typography>
          <Stack spacing={2}>
            {(ordersQuery.data ?? []).map((order) => (
              <Stack
                key={order.id}
                spacing={2}
                sx={{ p: 2, border: '1px solid rgba(15, 118, 110, 0.12)', borderRadius: 3 }}
              >
                <Typography variant="subtitle1">{`Order ${order.id}`}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {`Amount ${order.amount.toFixed(2)} | Discount ${order.discountAmount.toFixed(2)} | Final ${order.finalAmount.toFixed(2)}`}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {`Promocode: ${order.promocodeCode ?? 'not applied'}`}
                </Typography>
                {!order.promocodeCode ? (
                  <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    spacing={2}
                    component="form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void applyForm.handleSubmit((values) => {
                        applyMutation.mutate({
                          orderId: order.id,
                          promocodeCode: values.promocodeCode.toUpperCase(),
                        });
                      })(event);
                    }}
                  >
                    <TextField
                      label="Promocode"
                      {...applyForm.register('promocodeCode')}
                      error={Boolean(applyForm.formState.errors.promocodeCode)}
                      helperText={applyForm.formState.errors.promocodeCode?.message}
                    />
                    <Button
                      type="submit"
                      variant="outlined"
                      disabled={!applyForm.formState.isValid || applyMutation.isPending}
                    >
                      Apply promocode
                    </Button>
                  </Stack>
                ) : null}
              </Stack>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
