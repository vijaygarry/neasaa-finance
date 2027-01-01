import { Box, Typography } from '@mui/material';
import { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  actions?: ReactNode;
}

export default function PageHeader({ title, actions }: PageHeaderProps) {
  if (actions) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
          {title}
        </Typography>
        <Box>{actions}</Box>
      </Box>
    );
  }
  return (
    <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>
      {title}
    </Typography>
  );
}
