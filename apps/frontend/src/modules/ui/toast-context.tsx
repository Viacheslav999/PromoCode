import React from 'react';
import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';
import { Alert, Snackbar } from '@mui/material';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastState {
  open: boolean;
  message: string;
  severity: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, severity?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: PropsWithChildren): React.ReactElement {
  const [toast, setToast] = useState<ToastState>({
    open: false,
    message: '',
    severity: 'info',
  });

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast: (message, severity = 'info') => {
        setToast({
          open: true,
          message,
          severity,
        });
      },
    }),
    [],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((current) => ({ ...current, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={toast.severity} variant="filled">
          {toast.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('Toast context is not available');
  }
  return context;
}
