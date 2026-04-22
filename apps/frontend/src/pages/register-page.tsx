import React from 'react';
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

type RegisterForm = z.infer<typeof schema>;

export function RegisterPage(): React.ReactElement {
  const auth = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const form = useForm<RegisterForm>({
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
    } catch (error: unknown) {
      toast.showToast(error instanceof ApiError ? error.message : 'Registration failed', 'error');
    }
  });

  return (
    <AuthPageShell title="Register" subtitle="Create a user and get access to the dashboard.">
      <Stack component="form" spacing={2} onSubmit={(event) => void onSubmit(event)}>
        <TextField label="Email" {...form.register('email')} error={Boolean(form.formState.errors.email)} helperText={form.formState.errors.email?.message} />
        <TextField label="Name" {...form.register('name')} error={Boolean(form.formState.errors.name)} helperText={form.formState.errors.name?.message} />
        <TextField label="Phone" {...form.register('phone')} error={Boolean(form.formState.errors.phone)} helperText={form.formState.errors.phone?.message} />
        <TextField type="password" label="Password" {...form.register('password')} error={Boolean(form.formState.errors.password)} helperText={form.formState.errors.password?.message} />
        <Button type="submit" variant="contained" disabled={!form.formState.isValid || form.formState.isSubmitting}>
          Register
        </Button>
        <Button component={Link} to="/login" variant="text">
          Back to login
        </Button>
      </Stack>
    </AuthPageShell>
  );
}
