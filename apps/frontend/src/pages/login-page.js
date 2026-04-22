import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button, Stack, TextField } from '@mui/material';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Api, ApiError } from '../lib/api';
import { useAuth } from '../modules/auth/auth-context';
import { AuthPageShell } from '../modules/auth/auth-page-shell';
import { useToast } from '../modules/ui/toast-context';
const schema = z.object({
    email: z.email(),
    password: z.string().min(8),
});
export function LoginPage() {
    const auth = useAuth();
    const toast = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = location.state?.from ?? '/';
    const form = useForm({
        resolver: zodResolver(schema),
        mode: 'onChange',
        defaultValues: {
            email: '',
            password: '',
        },
    });
    const onSubmit = form.handleSubmit(async (values) => {
        try {
            const tokens = await Api.login(values);
            await auth.login(tokens);
            toast.showToast('Logged in successfully', 'success');
            await navigate(redirectTo, { replace: true });
        }
        catch (error) {
            toast.showToast(error instanceof ApiError ? error.message : 'Login failed', 'error');
        }
    });
    return (_jsx(AuthPageShell, { title: "Login", subtitle: "Sign in to manage promo codes and analytics.", children: _jsxs(Stack, { component: "form", spacing: 2, onSubmit: (event) => void onSubmit(event), children: [_jsx(TextField, { label: "Email", ...form.register('email'), error: Boolean(form.formState.errors.email), helperText: form.formState.errors.email?.message }), _jsx(TextField, { type: "password", label: "Password", ...form.register('password'), error: Boolean(form.formState.errors.password), helperText: form.formState.errors.password?.message }), _jsx(Button, { type: "submit", variant: "contained", disabled: !form.formState.isValid || form.formState.isSubmitting, children: "Login" }), _jsx(Button, { component: Link, to: "/register", variant: "text", children: "Create account" })] }) }));
}
