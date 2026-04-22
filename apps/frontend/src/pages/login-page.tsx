import React from 'react';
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

type LoginForm = z.infer<typeof schema>;

export function LoginPage(): React.ReactElement {
  const auth = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | undefined)?.from ?? '/';

  const form = useForm<LoginForm>({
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
    } catch (error: unknown) {
      toast.showToast(error instanceof ApiError ? error.message : 'Login failed', 'error');
    }
  });

  return (
    <AuthPageShell title="Login" subtitle="Sign in to manage promo codes and analytics.">
      <Stack component="form" spacing={2} onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Email"
          {...form.register('email')}
          error={Boolean(form.formState.errors.email)}
          helperText={form.formState.errors.email?.message}
        />
        <TextField
          type="password"
          label="Password"
          {...form.register('password')}
          error={Boolean(form.formState.errors.password)}
          helperText={form.formState.errors.password?.message}
        />
        <Button type="submit" variant="contained" disabled={!form.formState.isValid || form.formState.isSubmitting}>
          Login
        </Button>
        <Button component={Link} to="/register" variant="text">
          Create account
        </Button>
      </Stack>
    </AuthPageShell>
  );
}
