import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
export function AuthPageShell({ title, subtitle, children, }) {
    return (_jsx(Box, { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", sx: {
            background: 'radial-gradient(circle at top left, rgba(15, 118, 110, 0.18), transparent 30%), radial-gradient(circle at bottom right, rgba(249, 115, 22, 0.16), transparent 25%), #f5f5f4',
            p: 2,
        }, children: _jsx(Card, { sx: { width: '100%', maxWidth: 460 }, elevation: 0, children: _jsxs(CardContent, { sx: { p: 4 }, children: [_jsxs(Stack, { spacing: 1, mb: 3, children: [_jsx(Typography, { variant: "h4", children: title }), _jsx(Typography, { color: "text.secondary", children: subtitle })] }), children] }) }) }));
}
