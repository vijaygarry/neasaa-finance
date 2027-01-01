import PageContainer from '../../components/layout/PageContainer';
import PageHeader from '../../components/layout/PageHeader';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  CircularProgress,
  Alert,
  IconButton,
  MenuItem,
  Select,
} from '@mui/material';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import AddIcon from '@mui/icons-material/Add';
import { useState, useEffect } from 'react';
import UploadCsvDialog from '../../components/accounts/UploadCsvDialog';
import AccountSelector from '../../components/accounts/AccountSelector';
import { useAccount } from '../../context/AccountContext';
import { getAccountSnapshot, getAccountSnapshotDates, AccountSnapshotItemDto } from '../../services/financeApi';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Position {
  symbol: string;
  optionSymbol: string | null;
  name: string;
  quantity: number;
  lastPrice: number;
  lastPriceChange: number;
  avgCostBasis: number;
  pricePaid: number;
  currentValue: number;
  todayGainLoss: number;
  dailyGainLossPercent: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  percentOfAccount: number;
}

function toPosition(item: AccountSnapshotItemDto): Position {
  return {
    symbol: item.symbol,
    optionSymbol: item.optionSymbol,
    name: item.description,
    quantity: item.quantity ?? 0,
    lastPrice: item.lastPrice ?? 0,
    lastPriceChange: item.lastPriceChange ?? 0,
    avgCostBasis: item.averageCostBasis ?? 0,
    pricePaid: item.totalCostBasis ?? 0,
    currentValue: item.currentValue ?? 0,
    todayGainLoss: item.todayGainLoss ?? 0,
    dailyGainLossPercent: item.dailyGainLossPercent ?? 0,
    totalGainLoss: item.totalGainLoss ?? 0,
    totalGainLossPercent: item.totalGainLossPercent ?? 0,
    percentOfAccount: item.percentOfAccount ?? 0,
  };
}

// ─── Derived helpers ──────────────────────────────────────────────────────────


function fmt(n: number, decimals = 2) {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function fmtCurrency(n: number) {
  return `$${fmt(Math.abs(n))}`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SignedDollarCell({ value }: { value: number }) {
  const pos = value >= 0;
  return (
    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
      <Typography variant="body2" sx={{ color: pos ? 'success.main' : 'error.main' }}>
        {pos ? '+' : '−'}{fmtCurrency(value)}
      </Typography>
    </TableCell>
  );
}

function SignedPctCell({ value }: { value: number }) {
  const pos = value >= 0;
  return (
    <TableCell align="right">
      <Typography variant="body2" sx={{ color: pos ? 'success.main' : 'error.main' }}>
        {pos ? '+' : '−'}{fmt(Math.abs(value))}%
      </Typography>
    </TableCell>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function AccountPositionPage() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [dateIndex, setDateIndex] = useState<number>(0);
  const [snapshotItems, setSnapshotItems] = useState<AccountSnapshotItemDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { selectedAccount } = useAccount();

  // Fetch available dates whenever the account changes; default to most recent (index 0).
  useEffect(() => {
    if (!selectedAccount) {
      setAvailableDates([]);
      setDateIndex(0);
      setSnapshotItems([]);
      return;
    }
    getAccountSnapshotDates(selectedAccount.accountId)
      .then((dates) => {
        setAvailableDates(dates);
        setDateIndex(0);
      })
      .catch(() => setError('Failed to load snapshot dates.'));
  }, [selectedAccount]);

  // Fetch snapshot whenever the resolved date changes.
  useEffect(() => {
    if (!selectedAccount) return;
    const selectedDate = availableDates.length > 0 ? availableDates[dateIndex] : null;
    setLoading(true);
    setError(null);
    setSnapshotItems([]);
    getAccountSnapshot(selectedAccount.accountId, selectedDate)
      .then(({ positions }) => {
        setSnapshotItems(positions);
      })
      .catch(() => setError('Failed to load account snapshot.'))
      .finally(() => setLoading(false));
  }, [selectedAccount, availableDates, dateIndex]);

  const positions: Position[] = snapshotItems.map(toPosition);

  const stockMarketValue = positions.reduce((sum, p) => sum + p.currentValue, 0);
  const stockCost = positions.reduce((sum, p) => sum + p.pricePaid, 0);
  const stockTodayGainLoss = positions.reduce((sum, p) => sum + p.todayGainLoss, 0);
  const stockTotalGainLoss = positions.reduce((sum, p) => sum + p.totalGainLoss, 0);

  const allPositions = positions;

  const totalMarketValue = stockMarketValue;
  const totalCost = stockCost;
  const totalGainLoss = stockTotalGainLoss;
  const totalGainLossPct = stockCost > 0 ? (totalGainLoss / stockCost) * 100 : 0;
  const prevStockMarketValue = stockMarketValue - stockTodayGainLoss;
  const totalTodayGainPct = prevStockMarketValue !== 0 ? (stockTodayGainLoss / prevStockMarketValue) * 100 : 0;

  return (
    <PageContainer>

      {/* Row 1: Page heading */}
      <PageHeader title="Positions" />

      {/* Row 2: Account selector */}
      <Box sx={{ mb: 2 }}>
        <AccountSelector />
      </Box>

      {/* Row 3: Result info + Upload button */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        {selectedAccount && (
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 2, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75 }}>
              <Typography variant="body2" color="text.secondary">Account</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {selectedAccount.accountName} ({selectedAccount.platformName})
              </Typography>
            </Box>
            {availableDates.length > 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Typography variant="body2" color="text.secondary">Date</Typography>
                <IconButton
                  size="small"
                  onClick={() => setDateIndex((i) => i + 1)}
                  disabled={dateIndex >= availableDates.length - 1}
                >
                  <ArrowBackIosNewIcon sx={{ fontSize: 12 }} />
                </IconButton>
                <Select
                  size="small"
                  value={availableDates[dateIndex] ?? ''}
                  onChange={(e) => setDateIndex(availableDates.indexOf(e.target.value))}
                  sx={{ fontSize: '0.875rem', fontWeight: 700, '.MuiOutlinedInput-notchedOutline': { border: 'none' } }}
                >
                  {availableDates.map((d) => (
                    <MenuItem key={d} value={d}>
                      {new Date(d + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </MenuItem>
                  ))}
                </Select>
                <IconButton
                  size="small"
                  onClick={() => setDateIndex((i) => i - 1)}
                  disabled={dateIndex <= 0}
                >
                  <ArrowForwardIosIcon sx={{ fontSize: 12 }} />
                </IconButton>
              </Box>
            )}
          </Box>
        )}
        <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setUploadOpen(true)}>
          Upload Snapshot
        </Button>
      </Box>

      {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2, maxHeight: 'calc(100vh - 220px)' }}>
        <Table size="small" stickyHeader id="account-positions-table" sx={{ '& td, & th': { px: 1 } }}>
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 700, whiteSpace: 'nowrap', bgcolor: 'action.hover', px: 1 } }}>
              <TableCell sx={{ minWidth: 130 }}>Symbol</TableCell>
              <TableCell align="right">Last Price</TableCell>
              <TableCell align="right">Price Chg</TableCell>
              <TableCell align="right">Day Gain $</TableCell>
              <TableCell align="right">Day Gain %</TableCell>
              <TableCell align="right">Total Gain $</TableCell>
              <TableCell align="right">Total Gain %</TableCell>
              <TableCell align="right">Qty</TableCell>
              <TableCell align="right">Avg Cost</TableCell>
              <TableCell align="right">Cost Basis</TableCell>
              <TableCell align="right">Mkt Value</TableCell>
              <TableCell align="right">% Acct</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {allPositions.map((p: Position) => (
              <TableRow key={p.symbol} hover sx={{ '&:last-child td': { border: 0 } }}>
                <TableCell>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{p.optionSymbol ?? p.symbol}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem', lineHeight: 1.2, display: 'block' }}>{p.name}</Typography>
                  </Box>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2">${fmt(p.lastPrice)}</Typography>
                </TableCell>
                <SignedDollarCell value={p.lastPriceChange} />
                <SignedDollarCell value={p.todayGainLoss} />
                <SignedPctCell value={p.dailyGainLossPercent} />
                <SignedDollarCell value={p.totalGainLoss} />
                <SignedPctCell value={p.totalGainLossPercent} />
                <TableCell align="right">
                  <Typography variant="body2">{fmt(p.quantity)}</Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2">${fmt(p.avgCostBasis)}</Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2">${fmt(p.pricePaid)}</Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2">${fmt(p.currentValue)}</Typography>
                </TableCell>
                {/* <GainLossCell value={p.totalGainLoss} pct={totalGainPct(p)} /> */}
                <TableCell align="right">
                  <Typography variant="body2">{fmt(p.percentOfAccount)}%</Typography>
                </TableCell>
              </TableRow>
            ))}

            {/* Totals row */}
            <TableRow sx={{ bgcolor: 'action.selected', '& td': { fontWeight: 700, borderTop: '2px solid', borderColor: 'divider' } }}>
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>Total</Typography>
              </TableCell>
              <TableCell colSpan={2} />
              <SignedDollarCell value={stockTodayGainLoss} />
              <SignedPctCell value={totalTodayGainPct} />
              <SignedDollarCell value={stockTotalGainLoss} />
              <SignedPctCell value={totalGainLossPct} />
              <TableCell colSpan={2} />
              <TableCell align="right">
                <Typography variant="body2" sx={{ fontWeight: 700 }}>${fmt(totalCost)}</Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2" sx={{ fontWeight: 700 }}>${fmt(totalMarketValue)}</Typography>
              </TableCell>
              {/* <GainLossCell value={totalGainLoss} pct={totalGainLossPct} /> */}
              <TableCell />
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      <UploadCsvDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        type="POSITIONS"
        accountId={selectedAccount?.accountId ?? 0}
      />
    </PageContainer>
  );
}
