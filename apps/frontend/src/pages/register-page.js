import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button, Stack, TextField } from '@mui/material';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { Api, ApiError } from '../lib/api';
import { useAuth } from '../modules/auth/auth-context';
import { AuthPageShell } from '../modules/auth/auth-page-shell';
import { useToast } from '../modules/ui/toast-context';
const schema = z.object({
    email: z.email(),
    name: z.string().min(2),
    phone: z.string().min(5),
    password: z.string().min(8),
});
export function RegisterPage() {
    const auth = useAuth();
    const toast = useToast();
    const navigate = useNavigate();
    const form = useForm({
        resolver: zodResolver(schema),
        mode: 'onChange',
        defaultValues: {
            email: '',
            name: '',
            phone: '',
            password: '',
        },
    });
    const onSubmit = form.handleSubmit(async (values) => {
        try {
            const tokens = await Api.register(values);
            await auth.login(tokens);
            toast.showToast('Account created', 'success');
            await navigate('/', { replace: true });
        }
        catch (error) {
            toast.showToast(error instanceof ApiError ? error.message : 'Registration failed', 'error');
        }
    });
    return (_jsx(AuthPageShell, { title: "Register", subtitle: "Create a user and get access to the dashboard.", children: _jsxs(Stack, { component: "form", spacing: 2, onSubmit: (event) => void onSubmit(event), children: [_jsx(TextField, { label: "Email", ...form.register('email'), error: Boolean(form.formState.errors.email), helperText: form.formState.errors.email?.message }), _jsx(TextField, { label: "Name", ...form.register('name'), error: Boolean(form.formState.errors.name), helperText: form.formState.errors.name?.message }), _jsx(TextField, { label: "Phone", ...form.register('phone'), error: Boolean(form.formState.errors.phone), helperText: form.formState.errors.phone?.message }), _jsx(TextField, { type: "password", label: "Password", ...form.register('password'), error: Boolean(form.formState.errors.password), helperText: form.formState.errors.password?.message }), _jsx(Button, { type: "submit", variant: "contained", disabled: !form.formState.isValid || form.formState.isSubmitting, children: "Register" }), _jsx(Button, { component: Link, to: "/login", variant: "text", children: "Back to login" })] }) }));
}
