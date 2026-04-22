import React from 'react';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';

export function AuthPageShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <Box
      minHeight="100vh"
      display="flex"
      alignItems="center"
      justifyContent="center"
      sx={{
        background:
          'radial-gradient(circle at top left, rgba(15, 118, 110, 0.18), transparent 30%), radial-gradient(circle at bottom right, rgba(249, 115, 22, 0.16), transparent 25%), #f5f5f4',
        p: 2,
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 460 }} elevation={0}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={1} mb={3}>
            <Typography variant="h4">{title}</Typography>
            <Typography color="text.secondary">{subtitle}</Typography>
          </Stack>
          {children}
        </CardContent>
      </Card>
    </Box>
  );
}
