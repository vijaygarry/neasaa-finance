import { useState, Fragment, useEffect, useRef } from 'react';
import PageContainer from '../../components/layout/PageContainer';
import PageHeader from '../../components/layout/PageHeader';
import ActionButtons from '../../components/shared/ActionButtons';
import { printStyles } from '../../printStyles';
import {
  Box,
  Typography,
  TextField,
  Button,
  Grid,
  Paper,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  InputAdornment,
  Divider,
  SelectChangeEvent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

function formatMonthsSaved(months: number): string {
  if (months <= 0) return '—';
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (years === 0) return `${months} month${months !== 1 ? 's' : ''}`;
  if (rem === 0) return `${years} year${years !== 1 ? 's' : ''}`;
  return `${years} yr ${rem} mo`;
}

interface OneTimePaymentEntry {
  id: number;
  amount: string;
  month: number;
  year: string;
}

interface ParsedOneTimePayment {
  amount: number;
  calMonth: number;
  calYear: number;
}

interface AmortizationRow {
  paymentNum: number;
  date: string;
  year: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
  paidToDate: number;
  oneTimePayment: number;
}

interface AdvancedLoanResult {
  loanAmount: number;
  baseMonthlyPayment: number;
  extraMonthlyPayment: number;
  totalMonthlyPayment: number;
  baseNumPayments: number;
  basePayoffDate: string;
  baseTotalAmountPaid: number;
  baseTotalInterestPaid: number;
  numPayments: number;
  payoffDate: string;
  totalAmountPaid: number;
  totalInterestPaid: number;
  monthsSaved: number;
  interestSaved: number;
  totalOneTimePayments: number;
  hasOneTimePayments: boolean;
}

interface LoanParams {
  homePrice: number;
  downPayment: number;
  interestRate: number;
  loanTerm: number;
  startMonth: number;
  startYear: number;
  extraMonthlyPayment: number;
  oneTimePayments: ParsedOneTimePayment[];
}

function computeAdvancedSchedule(
  loanAmount: number,
  baseMonthlyPayment: number,
  extraMonthlyPayment: number,
  annualRate: number,
  termYears: number,
  startMonth: number,
  startYear: number,
  oneTimePayments: ParsedOneTimePayment[],
): { result: AdvancedLoanResult; schedule: AmortizationRow[] } {
  const r = annualRate / 100 / 12;
  const n = termYears * 12;

  // Base stats via formula (no extra payments)
  const baseTotalAmountPaid = baseMonthlyPayment * n;
  const baseTotalInterestPaid = baseTotalAmountPaid - loanAmount;
  const baseTotalMonths = startMonth - 1 + n;
  const basePayoffYear = startYear + Math.floor(baseTotalMonths / 12);
  const basePayoffDate = `${MONTHS[baseTotalMonths % 12]} ${basePayoffYear}`;

  // Build lookup: (calYear * 12 + calMonth) → total one-time amount for that month
  const oneTimeLookup = new Map<number, number>();
  let totalOneTimePayments = 0;
  for (const p of oneTimePayments) {
    const key = p.calYear * 12 + p.calMonth;
    oneTimeLookup.set(key, (oneTimeLookup.get(key) ?? 0) + p.amount);
    totalOneTimePayments += p.amount;
  }

  // Simulate with extra monthly + one-time payments
  const rows: AmortizationRow[] = [];
  let balance = loanAmount;
  const maxIterations = n + 12;

  while (balance > 0.005 && rows.length < maxIterations) {
    const paymentNum = rows.length + 1;
    const monthOffset = startMonth - 1 + paymentNum - 1;
    const calYear = startYear + Math.floor(monthOffset / 12);
    const calMonth = (monthOffset % 12) + 1;
    const date = `${MONTHS[calMonth - 1]} ${calYear}`;

    const interest = balance * r;
    const oneTimeForMonth = oneTimeLookup.get(calYear * 12 + calMonth) ?? 0;
    const totalExtra = extraMonthlyPayment + oneTimeForMonth;
    const targetPrincipal = baseMonthlyPayment + totalExtra - interest;

    let principal: number;
    let payment: number;
    if (targetPrincipal >= balance) {
      principal = balance;
      payment = balance + interest;
      balance = 0;
    } else {
      principal = targetPrincipal;
      payment = baseMonthlyPayment + totalExtra;
      balance -= principal;
    }

    rows.push({
      paymentNum, date, year: calYear, payment, principal, interest,
      balance: Math.max(0, balance), paidToDate: 0, oneTimePayment: oneTimeForMonth,
    });
  }

  let cumulative = 0;
  for (const row of rows) {
    cumulative += row.payment;
    row.paidToDate = cumulative;
  }

  const totalAmountPaid = cumulative;
  const totalInterestPaid = totalAmountPaid - loanAmount;
  const advTotalMonths = startMonth - 1 + rows.length;
  const advPayoffYear = startYear + Math.floor(advTotalMonths / 12);
  const advPayoffDate = `${MONTHS[advTotalMonths % 12]} ${advPayoffYear}`;

  const result: AdvancedLoanResult = {
    loanAmount,
    baseMonthlyPayment,
    extraMonthlyPayment,
    totalMonthlyPayment: baseMonthlyPayment + extraMonthlyPayment,
    baseNumPayments: n,
    basePayoffDate,
    baseTotalAmountPaid,
    baseTotalInterestPaid,
    numPayments: rows.length,
    payoffDate: advPayoffDate,
    totalAmountPaid,
    totalInterestPaid,
    monthsSaved: n - rows.length,
    interestSaved: baseTotalInterestPaid - totalInterestPaid,
    totalOneTimePayments,
    hasOneTimePayments: totalOneTimePayments > 0,
  };

  return { result, schedule: rows };
}

function computeBaseMonthlyPayment(loanAmount: number, annualRate: number, termYears: number): number {
  const r = annualRate / 100 / 12;
  const n = termYears * 12;
  return r === 0 ? loanAmount / n : (loanAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

const currentDate = new Date();
const DEFAULT_START_MONTH = currentDate.getMonth() + 1;
const DEFAULT_START_YEAR = currentDate.getFullYear();

export default function AdvancedLoanCalculatorPage() {
  const [homePrice, setHomePrice] = useState('');
  const [downPayment, setDownPayment] = useState('');
  const [interestRate, setInterestRate] = useState('6');
  const [loanTerm, setLoanTerm] = useState('30');
  const [startMonth, setStartMonth] = useState<number>(DEFAULT_START_MONTH);
  const [startYear, setStartYear] = useState(String(DEFAULT_START_YEAR));
  const [extraPayment, setExtraPayment] = useState('');
  const [oneTimePayments, setOneTimePayments] = useState<OneTimePaymentEntry[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<AdvancedLoanResult | null>(null);
  const [loanParams, setLoanParams] = useState<LoanParams | null>(null);
  const [schedule, setSchedule] = useState<AmortizationRow[]>([]);
  const [expandedYears, setExpandedYears] = useState<Set<number>>(new Set());
  const [printPending, setPrintPending] = useState(false);
  const savedExpandedRef = useRef<Set<number>>(new Set());
  const idCounterRef = useRef(1);

  useEffect(() => {
    if (!printPending) return;
    setPrintPending(false);
    window.addEventListener('afterprint', () => setExpandedYears(savedExpandedRef.current), { once: true });
    window.print();
  }, [printPending]);

  function handlePrint() {
    savedExpandedRef.current = new Set(expandedYears);
    setExpandedYears(new Set(schedule.map((r) => r.year)));
    setPrintPending(true);
  }

  function toggleYear(year: number) {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  }

  function addOneTimePayment() {
    setOneTimePayments((prev) => [
      ...prev,
      { id: idCounterRef.current++, amount: '', month: DEFAULT_START_MONTH, year: String(DEFAULT_START_YEAR) },
    ]);
  }

  function removeOneTimePayment(id: number) {
    setOneTimePayments((prev) => prev.filter((p) => p.id !== id));
  }

  function updateOneTimePayment(id: number, field: keyof Omit<OneTimePaymentEntry, 'id'>, value: string | number) {
    setOneTimePayments((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  }

  const homePriceNum = parseFloat(homePrice) || 0;
  const downPaymentNum = parseFloat(downPayment) || 0;
  const downPaymentPct =
    homePriceNum > 0 ? ((downPaymentNum / homePriceNum) * 100).toFixed(1) + '%' : '—';

  function validate(): boolean {
    const errs: Record<string, string> = {};
    const hp = parseFloat(homePrice);
    const dp = parseFloat(downPayment);
    const rate = parseFloat(interestRate);
    const term = parseFloat(loanTerm);
    const year = parseInt(startYear, 10);
    const extra = extraPayment === '' ? 0 : parseFloat(extraPayment);

    if (!homePrice || isNaN(hp) || hp <= 0) errs.homePrice = 'Enter a valid loan value.';
    if (!downPayment || isNaN(dp) || dp < 0) errs.downPayment = 'Enter a valid down payment.';
    if (!isNaN(hp) && !isNaN(dp) && dp > hp) errs.downPayment = 'Down payment cannot exceed home price.';
    if (!interestRate || isNaN(rate) || rate < 0 || rate > 100) errs.interestRate = 'Enter a valid interest rate.';
    if (!loanTerm || isNaN(term) || term <= 0 || !Number.isInteger(term)) errs.loanTerm = 'Enter a whole number of years.';
    if (!startYear || isNaN(year) || startYear.length !== 4 || year < 1900 || year > 2200)
      errs.startYear = 'Enter a valid 4-digit year.';
    if (extraPayment !== '' && (isNaN(extra) || extra < 0)) errs.extraPayment = 'Enter a valid amount (or leave blank for $0).';

    for (const p of oneTimePayments) {
      const amt = parseFloat(p.amount);
      const yr = parseInt(p.year, 10);
      if (!p.amount || isNaN(amt) || amt <= 0) errs[`otp_${p.id}_amount`] = 'Enter a valid amount.';
      if (!p.year || isNaN(yr) || p.year.length !== 4 || yr < 1900 || yr > 2200)
        errs[`otp_${p.id}_year`] = 'Enter a valid year.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleCalculate() {
    if (!validate()) return;
    const hp = parseFloat(homePrice);
    const dp = parseFloat(downPayment);
    const rate = parseFloat(interestRate);
    const term = parseInt(loanTerm, 10);
    const year = parseInt(startYear, 10);
    const extra = extraPayment === '' ? 0 : parseFloat(extraPayment);
    const loanAmount = hp - dp;
    const basePmt = computeBaseMonthlyPayment(loanAmount, rate, term);

    const parsedOneTime: ParsedOneTimePayment[] = oneTimePayments.map((p) => ({
      amount: parseFloat(p.amount),
      calMonth: p.month,
      calYear: parseInt(p.year, 10),
    }));

    const { result: res, schedule: sched } = computeAdvancedSchedule(
      loanAmount, basePmt, extra, rate, term, startMonth, year, parsedOneTime,
    );
    setResult(res);
    setLoanParams({
      homePrice: hp, downPayment: dp, interestRate: rate, loanTerm: term,
      startMonth, startYear: year, extraMonthlyPayment: extra, oneTimePayments: parsedOneTime,
    });
    setSchedule(sched);
    setExpandedYears(new Set());
  }

  function handleClear() {
    setHomePrice('');
    setDownPayment('');
    setInterestRate('6');
    setLoanTerm('30');
    setStartMonth(DEFAULT_START_MONTH);
    setStartYear(String(DEFAULT_START_YEAR));
    setExtraPayment('');
    setOneTimePayments([]);
    setErrors({});
    setResult(null);
    setLoanParams(null);
    setSchedule([]);
    setExpandedYears(new Set());
  }

  function handleMonthChange(e: SelectChangeEvent<number>) {
    setStartMonth(e.target.value as number);
  }

  const hasSavings = result ? (result.monthsSaved > 0 || result.interestSaved > 0) : false;
  const showOneTimeCol = result?.hasOneTimePayments ?? false;

  const yearGroups = schedule.reduce<{ year: number; rows: AmortizationRow[] }[]>((acc, row) => {
    const last = acc[acc.length - 1];
    if (!last || last.year !== row.year) acc.push({ year: row.year, rows: [row] });
    else last.rows.push(row);
    return acc;
  }, []);

  return (
    <PageContainer>
      <PageHeader
        title="Advanced Loan Calculator"
        actions={result ? (
          <Button variant="outlined" onClick={handlePrint} sx={{ ...printStyles.hide }}>
            Save as PDF
          </Button>
        ) : undefined}
      />

      <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
        {/* Form */}
        <Grid size={{ xs: 12, md: 4 }} sx={{ ...printStyles.hide }}>
          <Paper sx={{ p: { xs: 2, md: 3 } }}>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Loan Value"
                  value={homePrice}
                  onChange={(e) => setHomePrice(e.target.value)}
                  fullWidth
                  slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  error={!!errors.homePrice}
                  helperText={errors.homePrice}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Down Payment"
                  value={downPayment}
                  onChange={(e) => setDownPayment(e.target.value)}
                  fullWidth
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start">$</InputAdornment>,
                      endAdornment: <InputAdornment position="end">{downPaymentPct}</InputAdornment>,
                    },
                  }}
                  error={!!errors.downPayment}
                  helperText={errors.downPayment}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Interest Rate"
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  fullWidth
                  slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
                  error={!!errors.interestRate}
                  helperText={errors.interestRate}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Loan Term"
                  value={loanTerm}
                  onChange={(e) => setLoanTerm(e.target.value)}
                  fullWidth
                  slotProps={{ input: { endAdornment: <InputAdornment position="end">years</InputAdornment> } }}
                  error={!!errors.loanTerm}
                  helperText={errors.loanTerm}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 7 }}>
                <FormControl fullWidth>
                  <InputLabel>Start Month</InputLabel>
                  <Select<number> value={startMonth} label="Start Month" onChange={handleMonthChange}>
                    {MONTHS.map((m, i) => (
                      <MenuItem key={m} value={i + 1}>{m}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 5 }}>
                <TextField
                  label="Start Year"
                  value={startYear}
                  onChange={(e) => setStartYear(e.target.value)}
                  fullWidth
                  slotProps={{ htmlInput: { maxLength: 4 } }}
                  error={!!errors.startYear}
                  helperText={errors.startYear}
                />
              </Grid>

              {/* Extra monthly payment */}
              <Grid size={{ xs: 12 }}>
                <Divider />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Extra Monthly Payment"
                  value={extraPayment}
                  onChange={(e) => setExtraPayment(e.target.value)}
                  fullWidth
                  slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  error={!!errors.extraPayment}
                  helperText={errors.extraPayment ?? 'Optional — applied to principal each month'}
                />
              </Grid>

              {/* One-time payments */}
              <Grid size={{ xs: 12 }}>
                <Divider />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: oneTimePayments.length > 0 ? 1.5 : 0 }}>
                  Extra One-Time Payments
                </Typography>
                {oneTimePayments.map((p) => (
                  <Grid key={p.id} container spacing={1} sx={{ mb: 1.5, alignItems: 'flex-start' }}>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <TextField
                        label="Amount"
                        value={p.amount}
                        onChange={(e) => updateOneTimePayment(p.id, 'amount', e.target.value)}
                        size="small"
                        fullWidth
                        slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                        error={!!errors[`otp_${p.id}_amount`]}
                        helperText={errors[`otp_${p.id}_amount`]}
                      />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 4 }}>
                      <FormControl size="small" fullWidth>
                        <InputLabel>Month</InputLabel>
                        <Select<number>
                          value={p.month}
                          label="Month"
                          onChange={(e) => updateOneTimePayment(p.id, 'month', e.target.value as number)}
                        >
                          {MONTHS.map((m, i) => (
                            <MenuItem key={m} value={i + 1}>{m.slice(0, 3)}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid size={{ xs: 5, sm: 3 }}>
                      <TextField
                        label="Year"
                        value={p.year}
                        onChange={(e) => updateOneTimePayment(p.id, 'year', e.target.value)}
                        size="small"
                        fullWidth
                        slotProps={{ htmlInput: { maxLength: 4 } }}
                        error={!!errors[`otp_${p.id}_year`]}
                        helperText={errors[`otp_${p.id}_year`]}
                      />
                    </Grid>
                    <Grid size={{ xs: 1 }}>
                      <IconButton
                        size="small"
                        onClick={() => removeOneTimePayment(p.id)}
                        sx={{ mt: 0.5, color: 'text.secondary' }}
                        aria-label="Remove"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Grid>
                  </Grid>
                ))}
                <Button variant="text" size="small" startIcon={<AddIcon />} onClick={addOneTimePayment} sx={{ mt: 0.5 }}>
                  Add One-Time Payment
                </Button>
              </Grid>

              <Grid size={{ xs: 12 }}>
                <ActionButtons primaryLabel="Calculate" onPrimary={handleCalculate} onSecondary={handleClear} />
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Results */}
        <Grid size={{ xs: 12, md: 8 }} sx={{ ...printStyles.expandFull }}>
          {result && loanParams && (
            <Paper sx={{ p: { xs: 2, md: 3 }, ...printStyles.resultPaper }}>
              {/* Loan details */}
              <Box
                sx={{
                  mb: 3, p: 2, backgroundColor: '#e3f2fd', borderRadius: 1,
                  ...printStyles.card,
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: '#1565c0' }}>
                  Loan Details
                </Typography>
                <Box sx={{ display: 'flex', gap: { xs: 2, md: 5 }, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Loan Value', value: formatCurrency(loanParams.homePrice) },
                    {
                      label: 'Down Payment',
                      value: `${formatCurrency(loanParams.downPayment)} (${loanParams.homePrice > 0 ? ((loanParams.downPayment / loanParams.homePrice) * 100).toFixed(1) + '%' : '—'})`,
                    },
                    { label: 'Interest Rate', value: `${loanParams.interestRate}%` },
                    { label: 'Loan Term', value: `${loanParams.loanTerm} years` },
                    { label: 'Start Date', value: `${MONTHS[loanParams.startMonth - 1]} ${loanParams.startYear}` },
                    { label: 'Extra/Month', value: formatCurrency(loanParams.extraMonthlyPayment) },
                    ...(result.hasOneTimePayments
                      ? [{ label: 'One-Time Payments', value: `${loanParams.oneTimePayments.length} payment${loanParams.oneTimePayments.length !== 1 ? 's' : ''} (${formatCurrency(result.totalOneTimePayments)} total)` }]
                      : []),
                  ].map(({ label, value }) => (
                    <Box key={label}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>{label}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{value}</Typography>
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Savings highlight */}
              {hasSavings && (
                <Box
                  sx={{
                    mb: 3, p: 2, backgroundColor: '#e8f5e9', borderRadius: 1,
                    display: 'flex', gap: { xs: 2, md: 5 }, flexWrap: 'wrap',
                    ...printStyles.card,
                  }}
                >
                  <Box>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Interest Saved</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#2e7d32' }}>
                      {formatCurrency(result.interestSaved)}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Time Saved</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#2e7d32' }}>
                      {formatMonthsSaved(result.monthsSaved)}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>New Payoff Date</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#2e7d32' }}>
                      {result.payoffDate}
                    </Typography>
                  </Box>
                </Box>
              )}

              {/* Comparison table */}
              <Typography variant="h6" gutterBottom>Payment Comparison</Typography>
              <Divider sx={{ mb: 2 }} />
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}></TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>Standard</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#2e7d32' }}>With Extra Payments</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {[
                      {
                        label: 'Monthly Payment (P + I)',
                        standard: formatCurrency(result.baseMonthlyPayment),
                        advanced: result.extraMonthlyPayment > 0
                          ? `${formatCurrency(result.baseMonthlyPayment)} + ${formatCurrency(result.extraMonthlyPayment)} = ${formatCurrency(result.totalMonthlyPayment)}`
                          : formatCurrency(result.baseMonthlyPayment),
                      },
                      {
                        label: 'Number of Payments',
                        standard: result.baseNumPayments.toLocaleString(),
                        advanced: result.numPayments.toLocaleString(),
                      },
                      {
                        label: 'Payoff Date',
                        standard: result.basePayoffDate,
                        advanced: result.payoffDate,
                      },
                      {
                        label: 'Total Amount Paid',
                        standard: formatCurrency(result.baseTotalAmountPaid),
                        advanced: formatCurrency(result.totalAmountPaid),
                      },
                      {
                        label: 'Total Interest Paid',
                        standard: formatCurrency(result.baseTotalInterestPaid),
                        advanced: formatCurrency(result.totalInterestPaid),
                      },
                    ].map(({ label, standard, advanced }) => (
                      <TableRow key={label} hover>
                        <TableCell sx={{ color: 'text.secondary' }}>{label}</TableCell>
                        <TableCell align="right">{standard}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: hasSavings ? 600 : 400 }}>{advanced}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}
        </Grid>
      </Grid>

      {/* Amortization Table */}
      {yearGroups.length > 0 && (
        <Paper sx={{ mt: 3, ...printStyles.resultPaper }}>
          <Box sx={{ p: 2, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Amortization Schedule</Typography>
            {result && (result.extraMonthlyPayment > 0 || result.hasOneTimePayments) && (
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {[
                  result.extraMonthlyPayment > 0 && `+${formatCurrency(result.extraMonthlyPayment)}/mo extra`,
                  result.hasOneTimePayments && `${loanParams!.oneTimePayments.length} one-time payment${loanParams!.oneTimePayments.length !== 1 ? 's' : ''}`,
                ].filter(Boolean).join(' · ')}
              </Typography>
            )}
          </Box>
          <TableContainer sx={{ maxHeight: 520, overflowX: 'auto', ...printStyles.tableContainer }}>
            <Table stickyHeader size="small">
              <TableHead sx={{ ...printStyles.tableHead }}>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Payment</TableCell>
                  <TableCell align="right">Principal</TableCell>
                  <TableCell align="right">Interest</TableCell>
                  {showOneTimeCol && <TableCell align="right">One-Time</TableCell>}
                  <TableCell align="right">Balance</TableCell>
                  <TableCell align="right">Paid to Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {yearGroups.map(({ year, rows: yearRows }) => {
                  const last = yearRows[yearRows.length - 1];
                  const yearPayment   = yearRows.reduce((s, r) => s + r.payment, 0);
                  const yearPrincipal = yearRows.reduce((s, r) => s + r.principal, 0);
                  const yearInterest  = yearRows.reduce((s, r) => s + r.interest, 0);
                  const yearOneTime   = yearRows.reduce((s, r) => s + r.oneTimePayment, 0);
                  const isExpanded = expandedYears.has(year);
                  return (
                    <Fragment key={year}>
                      <TableRow
                        onClick={() => toggleYear(year)}
                        sx={{ bgcolor: 'action.selected', cursor: 'pointer', userSelect: 'none', ...printStyles.yearRow }}
                      >
                        <TableCell sx={{ fontWeight: 700 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <ExpandMoreIcon
                              sx={{
                                fontSize: 18,
                                transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)',
                                transition: 'transform 0.2s',
                              }}
                            />
                            {year}
                          </Box>
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Year Total</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{formatCurrency(yearPayment)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{formatCurrency(yearPrincipal)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{formatCurrency(yearInterest)}</TableCell>
                        {showOneTimeCol && (
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {yearOneTime > 0 ? formatCurrency(yearOneTime) : '—'}
                          </TableCell>
                        )}
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{formatCurrency(last.balance)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{formatCurrency(last.paidToDate)}</TableCell>
                      </TableRow>
                      {isExpanded && yearRows.map((row) => (
                        <TableRow
                          key={row.paymentNum}
                          hover
                          sx={row.oneTimePayment > 0 ? { bgcolor: '#f1f8e9' } : undefined}
                        >
                          <TableCell>{row.paymentNum}</TableCell>
                          <TableCell>{row.date}</TableCell>
                          <TableCell align="right">{formatCurrency(row.payment)}</TableCell>
                          <TableCell align="right">{formatCurrency(row.principal)}</TableCell>
                          <TableCell align="right">{formatCurrency(row.interest)}</TableCell>
                          {showOneTimeCol && (
                            <TableCell align="right" sx={{ color: row.oneTimePayment > 0 ? '#2e7d32' : 'text.secondary', fontWeight: row.oneTimePayment > 0 ? 600 : 400 }}>
                              {row.oneTimePayment > 0 ? formatCurrency(row.oneTimePayment) : '—'}
                            </TableCell>
                          )}
                          <TableCell align="right">{formatCurrency(row.balance)}</TableCell>
                          <TableCell align="right">{formatCurrency(row.paidToDate)}</TableCell>
                        </TableRow>
                      ))}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </PageContainer>
  );
}
