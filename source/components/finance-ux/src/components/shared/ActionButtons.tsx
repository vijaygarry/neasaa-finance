import { Box, Button } from '@mui/material';

type Props = {
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

export default function ActionButtons({ primaryLabel, onPrimary, secondaryLabel = 'Clear', onSecondary }: Props) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5 }}>
      <Button variant="contained" size="large" onClick={onPrimary} sx={{ flex: onSecondary ? 2 : 1 }}>
        {primaryLabel}
      </Button>
      {onSecondary && (
        <Button variant="outlined" size="large" onClick={onSecondary} sx={{ flex: 1 }}>
          {secondaryLabel}
        </Button>
      )}
    </Box>
  );
}
