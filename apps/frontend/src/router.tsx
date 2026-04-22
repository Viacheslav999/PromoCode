import React from 'react';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from './modules/auth/auth-context';
import { AppLayout } from './modules/layout/app-layout';
import { LoginPage } from './pages/login-page';
import { RegisterPage } from './pages/register-page';
import { UsersAnalyticsPage } from './pages/users-analytics-page';
import { PromocodesAnalyticsPage } from './pages/promocodes-analytics-page';
import { PromoUsagesPage } from './pages/promo-usages-page';
import { PromocodesManagementPage } from './pages/promocodes-management-page';
import { OrdersPage } from './pages/orders-page';

function ProtectedShell(): React.ReactElement {
  const auth = useAuth();
  const location = useLocation();

  if (auth.isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}

export const AppRouter = createBrowserRouter([
  {
    path: '/',
    element: <ProtectedShell />,
    children: [
      { index: true, element: <Navigate to="/analytics/users" replace /> },
      { path: 'analytics/users', element: <UsersAnalyticsPage /> },
      { path: 'analytics/promocodes', element: <PromocodesAnalyticsPage /> },
      { path: 'analytics/promo-usages', element: <PromoUsagesPage /> },
      { path: 'promocodes', element: <PromocodesManagementPage /> },
      { path: 'orders', element: <OrdersPage /> },
    ],
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
]);
