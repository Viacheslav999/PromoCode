import React from 'react';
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

export function AppLayout({ children }: { children: React.ReactNode }): React.ReactElement {
  const auth = useAuth();
  const location = useLocation();

  return (
    <Box minHeight="100vh" sx={{ background: 'linear-gradient(180deg, #ecfeff 0%, #f5f5f4 45%, #fff7ed 100%)' }}>
      <AppBar position="sticky" color="transparent" elevation={0}>
        <Toolbar sx={{ backdropFilter: 'blur(18px)', borderBottom: '1px solid rgba(15, 118, 110, 0.15)' }}>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            PromoCode Manager
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {navItems.map((item) => (
              <Button
                key={item.to}
                component={RouterLink}
                to={item.to}
                variant={location.pathname === item.to ? 'contained' : 'text'}
              >
                {item.label}
              </Button>
            ))}
            <Button color="secondary" variant="outlined" onClick={() => void auth.logout()}>
              Logout
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>
      <Container sx={{ py: 4 }}>{children}</Container>
    </Box>
  );
}
