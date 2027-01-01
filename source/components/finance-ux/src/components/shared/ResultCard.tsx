import { Box, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ReactNode } from 'react';
import { printStyles } from '../../printStyles';

type Props = {
  label?: string;
  value?: string;
  accentColor?: string;
  children?: ReactNode;
};

export default function ResultCard({ label, value, accentColor, children }: Props) {
  return (
    <Box
      sx={(theme) => ({
        p: 2,
        borderRadius: 1,
        backgroundColor: alpha(accentColor ?? theme.palette.primary.main, 0.1),
        borderLeft: `4px solid ${accentColor ?? theme.palette.primary.main}`,
        height: '100%',
        ...printStyles.card,
      })}
    >
      {children ?? (
        <>
          <Typography variant="body2" color="text.secondary" gutterBottom>{label}</Typography>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>{value}</Typography>
        </>
      )}
    </Box>
  );
}
