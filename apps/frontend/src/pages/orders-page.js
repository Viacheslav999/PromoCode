import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
export function OrdersPage() {
    const { tokens, onTokens } = useAuthApi();
    const toast = useToast();
    const queryClient = useQueryClient();
    const createOrderForm = useForm({
        resolver: zodResolver(createOrderSchema),
        mode: 'onChange',
        defaultValues: {
            amount: 100,
        },
    });
    const applyForm = useForm({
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
        mutationFn: (values) => Api.createOrder(values, tokens, onTokens),
        onSuccess: async () => {
            toast.showToast('Order created', 'success');
            await queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
            await queryClient.invalidateQueries({ queryKey: ['analytics'] });
        },
        onError: (error) => {
            toast.showToast(error instanceof ApiError ? error.message : 'Failed to create order', 'error');
        },
    });
    const applyMutation = useMutation({
        mutationFn: ({ orderId, promocodeCode }) => Api.applyPromocode(orderId, { promocodeCode }, tokens, onTokens),
        onSuccess: async () => {
            toast.showToast('Promocode applied', 'success');
            applyForm.reset();
            await queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
            await queryClient.invalidateQueries({ queryKey: ['analytics'] });
        },
        onError: (error) => {
            toast.showToast(error instanceof ApiError ? error.message : 'Failed to apply promocode', 'error');
        },
    });
    return (_jsxs(Stack, { spacing: 3, children: [_jsx(Card, { children: _jsxs(CardContent, { children: [_jsx(Typography, { variant: "h5", mb: 2, children: "Create Order" }), _jsxs(Grid, { container: true, spacing: 2, component: "form", onSubmit: (event) => {
                                event.preventDefault();
                                void createOrderForm.handleSubmit((values) => createOrderMutation.mutate(values))(event);
                            }, children: [_jsx(Grid, { size: { xs: 12, md: 4 }, children: _jsx(TextField, { fullWidth: true, type: "number", label: "Amount", ...createOrderForm.register('amount'), error: Boolean(createOrderForm.formState.errors.amount), helperText: createOrderForm.formState.errors.amount?.message }) }), _jsx(Grid, { size: { xs: 12 }, children: _jsx(Button, { type: "submit", variant: "contained", disabled: !createOrderForm.formState.isValid || createOrderMutation.isPending, children: "Create order" }) })] })] }) }), _jsx(Card, { children: _jsxs(CardContent, { children: [_jsx(Typography, { variant: "h5", mb: 2, children: "My Orders" }), _jsx(Stack, { spacing: 2, children: (ordersQuery.data ?? []).map((order) => (_jsxs(Stack, { spacing: 2, sx: { p: 2, border: '1px solid rgba(15, 118, 110, 0.12)', borderRadius: 3 }, children: [_jsx(Typography, { variant: "subtitle1", children: `Order ${order.id}` }), _jsx(Typography, { variant: "body2", color: "text.secondary", children: `Amount ${order.amount.toFixed(2)} | Discount ${order.discountAmount.toFixed(2)} | Final ${order.finalAmount.toFixed(2)}` }), _jsx(Typography, { variant: "body2", color: "text.secondary", children: `Promocode: ${order.promocodeCode ?? 'not applied'}` }), !order.promocodeCode ? (_jsxs(Stack, { direction: { xs: 'column', md: 'row' }, spacing: 2, component: "form", onSubmit: (event) => {
                                            event.preventDefault();
                                            void applyForm.handleSubmit((values) => {
                                                applyMutation.mutate({
                                                    orderId: order.id,
                                                    promocodeCode: values.promocodeCode.toUpperCase(),
                                                });
                                            })(event);
                                        }, children: [_jsx(TextField, { label: "Promocode", ...applyForm.register('promocodeCode'), error: Boolean(applyForm.formState.errors.promocodeCode), helperText: applyForm.formState.errors.promocodeCode?.message }), _jsx(Button, { type: "submit", variant: "outlined", disabled: !applyForm.formState.isValid || applyMutation.isPending, children: "Apply promocode" })] })) : null] }, order.id))) })] }) })] }));
}
