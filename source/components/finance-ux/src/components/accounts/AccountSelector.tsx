import { Box, TextField, MenuItem, Typography, CircularProgress } from '@mui/material';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import { useAccount } from '../../context/AccountContext';

export default function AccountSelector() {
  const { accounts, selectedAccountId, setSelectedAccountId, accountsLoading } = useAccount();

  if (accountsLoading) return <CircularProgress size={20} />;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <TextField
        select
        size="small"
        label="Select Account"
        value={selectedAccountId}
        onChange={e => setSelectedAccountId(Number(e.target.value))}
        variant="outlined"
        sx={{ minWidth: 200 }}
      >
        {accounts.length === 0
          ? <MenuItem value="" disabled><Typography variant="body2" color="text.secondary">No accounts</Typography></MenuItem>
          : accounts.map(a => (
            <MenuItem key={a.accountId} value={a.accountId}>
              <Typography variant="body2">{a.accountName} · {a.platformName}</Typography>
            </MenuItem>
          ))}
      </TextField>
    </Box>
  );
}
