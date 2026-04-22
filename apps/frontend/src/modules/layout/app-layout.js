import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/auth-context';
const navItems = [
    { label: 'Users', to: '/analytics/users' },
    { label: 'Promocodes Analytics', to: '/analytics/promocodes' },
    { label: 'Promo Usages', to: '/analytics/promo-usages' },
    { label: 'Promocodes', to: '/promocodes' },
    { label: 'Orders', to: '/orders' },
];
export function AppLayout({ children }) {
    const auth = useAuth();
    const location = useLocation();
    return (_jsxs(Box, { minHeight: "100vh", sx: { background: 'linear-gradient(180deg, #ecfeff 0%, #f5f5f4 45%, #fff7ed 100%)' }, children: [_jsx(AppBar, { position: "sticky", color: "transparent", elevation: 0, children: _jsxs(Toolbar, { sx: { backdropFilter: 'blur(18px)', borderBottom: '1px solid rgba(15, 118, 110, 0.15)' }, children: [_jsx(Typography, { variant: "h6", sx: { flexGrow: 1 }, children: "PromoCode Manager" }), _jsxs(Stack, { direction: "row", spacing: 1, flexWrap: "wrap", children: [navItems.map((item) => (_jsx(Button, { component: RouterLink, to: item.to, variant: location.pathname === item.to ? 'contained' : 'text', children: item.label }, item.to))), _jsx(Button, { color: "secondary", variant: "outlined", onClick: () => void auth.logout(), children: "Logout" })] })] }) }), _jsx(Container, { sx: { py: 4 }, children: children })] }));
}
