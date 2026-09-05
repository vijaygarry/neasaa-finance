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
  Chip,
  Divider,
  Button,
  CircularProgress,
  Alert,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useState, useEffect } from 'react';
import UploadCsvDialog from '../components/UploadCsvDialog';
import { useAccount } from '../context/AccountContext';
import { getAccountSnapshot, AccountSnapshotItemDto } from '../services/financeApi';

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
  totalGainLoss: number;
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
    totalGainLoss: item.totalGainLoss ?? 0,
    percentOfAccount: item.percentOfAccount ?? 0,
  };
}

// ─── Derived helpers ──────────────────────────────────────────────────────────

function todayGainPct(p: Position) {
  const prevValue = p.currentValue - p.todayGainLoss;
  if (prevValue === 0) return 0;
  return (p.todayGainLoss / prevValue) * 100;
}

function totalGainPct(p: Position) {
  if (p.pricePaid === 0) return 0;
  return (p.totalGainLoss / p.pricePaid) * 100;
}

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

// function GainLossCell({ value, pct }: { value: number; pct: number }) {
//   const pos = value >= 0;
//   const color = pos ? 'success.main' : 'error.main';
//   const sign = pos ? '+' : '−';
//   return (
//     <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
//       <Box>
//         <Typography variant="body2" sx={{ color, fontWeight: 600, lineHeight: 1.2 }}>
//           {sign}{fmtCurrency(value)}
//         </Typography>
//         <Typography variant="caption" sx={{ color, lineHeight: 1.2 }}>
//           {sign}{fmt(Math.abs(pct))}%
//         </Typography>
//       </Box>
//     </TableCell>
//   );
// }

// ─── Page ────────────────────────────────────────────────────────────────────

export default function AccountPositionPage() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedDate] = useState<string | null>(null);
  const [snapshotItems, setSnapshotItems] = useState<AccountSnapshotItemDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { selectedAccount } = useAccount();

  useEffect(() => {
    if (!selectedAccount) return;
    setLoading(true);
    setError(null);
    setSnapshotItems([]);
    getAccountSnapshot(selectedAccount.accountId, selectedDate)
      .then(setSnapshotItems)
      .catch(() => setError('Failed to load account snapshot.'))
      .finally(() => setLoading(false));
  }, [selectedAccount, selectedDate]);

  const positions: Position[] = snapshotItems.map(toPosition);

  const balance = selectedAccount?.currentBalance ?? null;
  const stockMarketValue = positions.reduce((sum, p) => sum + p.currentValue, 0);
  const stockCost = positions.reduce((sum, p) => sum + p.pricePaid, 0);
  const stockTodayGainLoss = positions.reduce((sum, p) => sum + p.todayGainLoss, 0);
  const stockTotalGainLoss = positions.reduce((sum, p) => sum + p.totalGainLoss, 0);

  const cashValue = balance != null ? balance - stockMarketValue : 0;
  const cashPosition: Position = {
    symbol: 'CASH',
    optionSymbol: null,
    name: 'Cash and Sweep Vehicle',
    quantity: cashValue,
    lastPrice: 1.00,
    lastPriceChange: 0,
    avgCostBasis: 1.00,
    pricePaid: cashValue,
    currentValue: cashValue,
    todayGainLoss: 0,
    totalGainLoss: 0,
    percentOfAccount: 0,
  };

  const allPositions = balance != null ? [...positions, cashPosition] : positions;

  const totalMarketValue = balance ?? stockMarketValue;
  const totalCost = stockCost + (balance != null ? cashValue : 0);
  const totalGainLoss = stockTotalGainLoss;
  const totalGainLossPct = stockCost > 0 ? (totalGainLoss / stockCost) * 100 : 0;
  const prevStockMarketValue = stockMarketValue - stockTodayGainLoss;
  const totalTodayGainPct = prevStockMarketValue !== 0 ? (stockTodayGainLoss / prevStockMarketValue) * 100 : 0;

  return (
    <Box sx={{ px: 4, pt: 1, pb: 4, maxWidth: 1760, mx: 'auto' }}>

      {/* ── Account Info Cards ── */}
      <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', mb: 4 }}>
        <Paper variant="outlined" sx={{ px: 3, py: 2, borderRadius: 2, minWidth: 200 }}>
          <Typography variant="body2" color="text.secondary">Account Number</Typography>
          <Typography variant="h6" sx={{ fontWeight: 'bold', letterSpacing: 1 }}>
            {selectedAccount?.accountNumber ?? '—'}
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ px: 3, py: 2, borderRadius: 2, minWidth: 200 }}>
          <Typography variant="body2" color="text.secondary">Account Balance</Typography>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            {balance != null ? `$${fmt(balance)}` : '—'}
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ px: 3, py: 2, borderRadius: 2, minWidth: 200 }}>
          <Typography variant="body2" color="text.secondary">Portfolio Market Value</Typography>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            ${fmt(totalMarketValue)}
          </Typography>
        </Paper>

        <Paper
          variant="outlined"
          sx={{
            px: 3, py: 2, borderRadius: 2, minWidth: 200,
            borderColor: totalGainLoss >= 0 ? 'success.main' : 'error.main',
          }}
        >
          <Typography variant="body2" color="text.secondary">Total Gain / Loss</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Typography
              variant="h6"
              sx={{ fontWeight: 'bold', color: totalGainLoss >= 0 ? 'success.main' : 'error.main' }}
            >
              {totalGainLoss >= 0 ? '+' : '−'}${fmt(Math.abs(totalGainLoss))}
              &nbsp;
              <Typography component="span" variant="body2" sx={{ color: 'inherit' }}>
                ({totalGainLoss >= 0 ? '+' : '−'}{fmt(Math.abs(totalGainLossPct))}%)
              </Typography>
            </Typography>
          </Box>
        </Paper>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* ── Positions Table ── */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Account Positions
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setUploadOpen(true)}>
            Add Positions
          </Button>
          <Chip label={`${positions.length} positions`} size="small" variant="outlined" />
        </Box>
      </Box>

      {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
        <Table size="small" id="account-positions-table">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 700, whiteSpace: 'nowrap', bgcolor: 'action.hover' } }}>
              <TableCell sx={{ minWidth: 180 }}>Symbol</TableCell>
              <TableCell align="right">Last Price</TableCell>
              <TableCell align="right">Last Price Change</TableCell>
              <TableCell align="right">Today's Gain $</TableCell>
              <TableCell align="right">Today's Gain %</TableCell>
              <TableCell align="right">Total Gain $</TableCell>
              <TableCell align="right">Total Gain %</TableCell>
              <TableCell align="right">Qty</TableCell>
              <TableCell align="right">Avg. Cost Basis</TableCell>
              <TableCell align="right">Total Cost Basis</TableCell>
              <TableCell align="right">Market Value</TableCell>
              <TableCell align="right">% of Account</TableCell>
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
                <SignedPctCell value={todayGainPct(p)} />
                <SignedDollarCell value={p.totalGainLoss} />
                <SignedPctCell value={totalGainPct(p)} />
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
      />
    </Box>
  );
}
