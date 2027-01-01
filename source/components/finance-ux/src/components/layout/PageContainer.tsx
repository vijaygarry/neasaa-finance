import { Box } from '@mui/material';
import { ReactNode } from 'react';

interface PageContainerProps {
  children: ReactNode;
}

export default function PageContainer({ children }: PageContainerProps) {
  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', px: 3, pt: 3, pb: 4 }}>
      {children}
    </Box>
  );
}
