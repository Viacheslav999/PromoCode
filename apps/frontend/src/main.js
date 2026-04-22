import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
import ReactDOM from 'react-dom/client';
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { AppRouter } from './router';
import { AuthProvider } from './modules/auth/auth-context';
import { ToastProvider } from './modules/ui/toast-context';
const queryClient = new QueryClient();
const theme = createTheme({
    palette: {
        mode: 'light',
        primary: {
            main: '#0f766e',
        },
        secondary: {
            main: '#f97316',
        },
        background: {
            default: '#f5f5f4',
            paper: '#fffdf8',
        },
    },
    shape: {
        borderRadius: 16,
    },
    typography: {
        fontFamily: '"Segoe UI", "Trebuchet MS", sans-serif',
        h4: {
            fontWeight: 700,
        },
        h5: {
            fontWeight: 700,
        },
    },
});
ReactDOM.createRoot(document.getElementById('root')).render(_jsx(React.StrictMode, { children: _jsxs(ThemeProvider, { theme: theme, children: [_jsx(CssBaseline, {}), _jsx(QueryClientProvider, { client: queryClient, children: _jsx(ToastProvider, { children: _jsx(AuthProvider, { children: _jsx(RouterProvider, { router: AppRouter }) }) }) })] }) }));
