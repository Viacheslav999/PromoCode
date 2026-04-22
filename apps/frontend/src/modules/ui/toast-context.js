import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useContext, useMemo, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
const ToastContext = createContext(null);
export function ToastProvider({ children }) {
    const [toast, setToast] = useState({
        open: false,
        message: '',
        severity: 'info',
    });
    const value = useMemo(() => ({
        showToast: (message, severity = 'info') => {
            setToast({
                open: true,
                message,
                severity,
            });
        },
    }), []);
    return (_jsxs(ToastContext.Provider, { value: value, children: [children, _jsx(Snackbar, { open: toast.open, autoHideDuration: 4000, onClose: () => setToast((current) => ({ ...current, open: false })), anchorOrigin: { vertical: 'bottom', horizontal: 'right' }, children: _jsx(Alert, { severity: toast.severity, variant: "filled", children: toast.message }) })] }));
}
export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('Toast context is not available');
    }
    return context;
}
