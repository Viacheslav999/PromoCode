import { jsx as _jsx } from "react/jsx-runtime";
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
function ProtectedShell() {
    const auth = useAuth();
    const location = useLocation();
    if (auth.isLoading) {
        return (_jsx(Box, { display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", children: _jsx(CircularProgress, {}) }));
    }
    if (!auth.isAuthenticated) {
        return _jsx(Navigate, { to: "/login", replace: true, state: { from: location.pathname + location.search } });
    }
    return (_jsx(AppLayout, { children: _jsx(Outlet, {}) }));
}
export const AppRouter = createBrowserRouter([
    {
        path: '/',
        element: _jsx(ProtectedShell, {}),
        children: [
            { index: true, element: _jsx(Navigate, { to: "/analytics/users", replace: true }) },
            { path: 'analytics/users', element: _jsx(UsersAnalyticsPage, {}) },
            { path: 'analytics/promocodes', element: _jsx(PromocodesAnalyticsPage, {}) },
            { path: 'analytics/promo-usages', element: _jsx(PromoUsagesPage, {}) },
            { path: 'promocodes', element: _jsx(PromocodesManagementPage, {}) },
            { path: 'orders', element: _jsx(OrdersPage, {}) },
        ],
    },
    {
        path: '/login',
        element: _jsx(LoginPage, {}),
    },
    {
        path: '/register',
        element: _jsx(RegisterPage, {}),
    },
]);
