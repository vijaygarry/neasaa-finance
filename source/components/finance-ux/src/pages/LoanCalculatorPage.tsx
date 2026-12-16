import { useState, Fragment, useEffect, useRef } from 'react';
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
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

interface LoanResult {
  loanAmount: number;
  monthlyPayment: number;
  numPayments: number;
  payoffDate: string;
  annualPayment: number;
  totalAmountPaid: number;
  totalInterestPaid: number;
}

interface LoanParams {
  homePrice: number;
  downPayment: number;
  interestRate: number;
  loanTerm: number;
  startMonth: number;
  startYear: number;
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
}

function computeAmortizationSchedule(
  loanAmount: number,
  monthlyPayment: number,
  annualRate: number,
  termYears: number,
  startMonth: number,
  startYear: number,
): AmortizationRow[] {
  const r = annualRate / 100 / 12;
  const n = termYears * 12;
  const rows: AmortizationRow[] = [];
  let balance = loanAmount;

  for (let i = 1; i <= n; i++) {
    const interest = balance * r;
    let principal: number;
    let payment: number;
    if (i === n) {
      principal = balance;
      payment = balance + interest;
    } else {
      principal = monthlyPayment - interest;
      payment = monthlyPayment;
    }
    balance = Math.max(0, balance - principal);
    const monthOffset = startMonth - 1 + i - 1;
    const year = startYear + Math.floor(monthOffset / 12);
    const date = `${MONTHS[monthOffset % 12]} ${year}`;
    rows.push({ paymentNum: i, date, year, payment, principal, interest, balance, paidToDate: 0 });
  }

  let cumulative = 0;
  for (const row of rows) {
    cumulative += row.payment;
    row.paidToDate = cumulative;
  }

  return rows;
}

function computeLoan(
  homePrice: number,
  downPayment: number,
  annualRate: number,
  termYears: number,
  startMonth: number,
  startYear: number,
): LoanResult {
  const loanAmount = homePrice - downPayment;
  const r = annualRate / 100 / 12;
  const n = termYears * 12;
  const monthlyPayment =
    r === 0
      ? loanAmount / n
      : (loanAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const annualPayment = monthlyPayment * 12;
  const totalAmountPaid = monthlyPayment * n;
  const totalInterestPaid = totalAmountPaid - loanAmount;

  const totalMonths = startMonth - 1 + n;
  const payoffYear = startYear + Math.floor(totalMonths / 12);
  const payoffMonthIdx = totalMonths % 12;
  const payoffDate = `${MONTHS[payoffMonthIdx]} ${payoffYear}`;

  return { loanAmount, monthlyPayment, numPayments: n, payoffDate, annualPayment, totalAmountPaid, totalInterestPaid };
}

const currentDate = new Date();
const DEFAULT_START_MONTH = currentDate.getMonth() + 1;
const DEFAULT_START_YEAR = currentDate.getFullYear();

export default function LoanCalculatorPage() {
  const [homePrice, setHomePrice] = useState('');
  const [downPayment, setDownPayment] = useState('');
  const [interestRate, setInterestRate] = useState('6');
  const [loanTerm, setLoanTerm] = useState('30');
  const [startMonth, setStartMonth] = useState<number>(DEFAULT_START_MONTH);
  const [startYear, setStartYear] = useState(String(DEFAULT_START_YEAR));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<LoanResult | null>(null);
  const [loanParams, setLoanParams] = useState<LoanParams | null>(null);
  const [schedule, setSchedule] = useState<AmortizationRow[]>([]);
  const [expandedYears, setExpandedYears] = useState<Set<number>>(new Set());
  const [printPending, setPrintPending] = useState(false);
  const savedExpandedRef = useRef<Set<number>>(new Set());

  // Runs after React has committed the fully-expanded DOM, then opens the print dialog.
  // Using afterprint (once) to restore the user's previous expand state after the dialog closes.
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

    if (!homePrice || isNaN(hp) || hp <= 0) errs.homePrice = 'Enter a valid loan value.';
    if (!downPayment || isNaN(dp) || dp < 0) errs.downPayment = 'Enter a valid down payment.';
    if (!isNaN(hp) && !isNaN(dp) && dp > hp) errs.downPayment = 'Down payment cannot exceed home price.';
    if (!interestRate || isNaN(rate) || rate < 0 || rate > 100) errs.interestRate = 'Enter a valid interest rate.';
    if (!loanTerm || isNaN(term) || term <= 0 || !Number.isInteger(term)) errs.loanTerm = 'Enter a whole number of years.';
    if (!startYear || isNaN(year) || startYear.length !== 4 || year < 1900 || year > 2200)
      errs.startYear = 'Enter a valid 4-digit year.';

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
    const res = computeLoan(hp, dp, rate, term, startMonth, year);
    setResult(res);
    setLoanParams({ homePrice: hp, downPayment: dp, interestRate: rate, loanTerm: term, startMonth, startYear: year });
    setSchedule(computeAmortizationSchedule(res.loanAmount, res.monthlyPayment, rate, term, startMonth, year));
    setExpandedYears(new Set());
  }

  function handleMonthChange(e: SelectChangeEvent<number>) {
    setStartMonth(e.target.value as number);
  }

  const resultItems = result
    ? [
        { label: 'Total Loan Amount', value: formatCurrency(result.loanAmount) },
        { label: 'Monthly Payment (P + I)', value: formatCurrency(result.monthlyPayment) },
        { label: 'Number of Payments', value: result.numPayments.toLocaleString() },
        { label: 'Payoff Date', value: result.payoffDate },
        { label: 'Annual Payment Amount', value: formatCurrency(result.annualPayment) },
        { label: 'Total Amount Paid', value: formatCurrency(result.totalAmountPaid) },
        { label: 'Total Interest Paid', value: formatCurrency(result.totalInterestPaid) },
      ]
    : [];

  const yearGroups = schedule.reduce<{ year: number; rows: AmortizationRow[] }[]>((acc, row) => {
    const last = acc[acc.length - 1];
    if (!last || last.year !== row.year) acc.push({ year: row.year, rows: [row] });
    else last.rows.push(row);
    return acc;
  }, []);

  return (
    <Box sx={{ p: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Loan Calculator</Typography>
        {result && (
          <Button
            variant="outlined"
            onClick={handlePrint}
            sx={{ '@media print': { display: 'none' } }}
          >
            Save as PDF
          </Button>
        )}
      </Box>

      <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
        {/* Form */}
        <Grid size={{ xs: 12, md: 4 }} sx={{ '@media print': { display: 'none' } }}>
          <Paper sx={{ p: 3 }}>
            <Grid container spacing={3}>
              {/* Loan Value */}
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

              {/* Down Payment with inline % */}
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

              {/* Interest Rate | Loan Term */}
              <Grid size={{ xs: 6 }}>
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
              <Grid size={{ xs: 6 }}>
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

              {/* Start Month | Start Year */}
              <Grid size={{ xs: 7 }}>
                <FormControl fullWidth>
                  <InputLabel>Start Month</InputLabel>
                  <Select<number> value={startMonth} label="Start Month" onChange={handleMonthChange}>
                    {MONTHS.map((m, i) => (
                      <MenuItem key={m} value={i + 1}>
                        {m}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 5 }}>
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

              {/* Calculate */}
              <Grid size={{ xs: 12 }}>
                <Button variant="contained" size="large" fullWidth onClick={handleCalculate}>
                  Calculate
                </Button>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Results */}
        <Grid size={{ xs: 12, md: 8 }} sx={{ '@media print': { flexBasis: '100%', maxWidth: '100%' } }}>
          {result && loanParams && (
            <Paper sx={{ p: 3, '@media print': { borderTop: '4px solid #1565c0' } }}>
              {/* Loan details — always visible on screen and in print */}
              <Box
                sx={{
                  mb: 3,
                  p: 2,
                  backgroundColor: '#e3f2fd',
                  borderRadius: 1,
                  '@media print': { borderRadius: 0 },
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: '#1565c0' }}>
                  Loan Details
                </Typography>
                <Box sx={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Loan Value',    value: formatCurrency(loanParams.homePrice) },
                    { label: 'Down Payment',  value: `${formatCurrency(loanParams.downPayment)} (${loanParams.homePrice > 0 ? ((loanParams.downPayment / loanParams.homePrice) * 100).toFixed(1) + '%' : '—'})` },
                    { label: 'Interest Rate', value: `${loanParams.interestRate}%` },
                    { label: 'Loan Term',     value: `${loanParams.loanTerm} years` },
                    { label: 'Start Date',    value: `${MONTHS[loanParams.startMonth - 1]} ${loanParams.startYear}` },
                  ].map(({ label, value }) => (
                    <Box key={label}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>{label}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{value}</Typography>
                    </Box>
                  ))}
                </Box>
              </Box>

              <Typography variant="h6" gutterBottom>
                Results
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Grid container spacing={2}>
                {resultItems.map(({ label, value }) => (
                  <Grid size={{ xs: 12, sm: 6 }} key={label}>
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: 1,
                        bgcolor: 'action.hover',
                        height: '100%',
                        '@media print': {
                          backgroundColor: '#e3f2fd',
                          borderLeft: '4px solid #1565c0',
                          borderRadius: 0,
                        },
                      }}
                    >
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {label}
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {value}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          )}
        </Grid>
      </Grid>

      {/* Amortization Table */}
      {yearGroups.length > 0 && (
        <Paper sx={{ mt: 3, '@media print': { borderTop: '4px solid #1565c0' } }}>
          <Box sx={{ p: 2, pb: 1 }}>
            <Typography variant="h6">Amortization Schedule</Typography>
          </Box>
          <TableContainer sx={{ maxHeight: 520, '@media print': { maxHeight: 'none', overflow: 'visible' } }}>
            <Table stickyHeader size="small">
              <TableHead sx={{ '@media print': { '& th': { backgroundColor: '#1565c0', color: '#ffffff' } } }}>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Payment</TableCell>
                  <TableCell align="right">Principal</TableCell>
                  <TableCell align="right">Interest</TableCell>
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
                  const isExpanded = expandedYears.has(year);
                  return (
                    <Fragment key={year}>
                      {/* Year summary row — click to expand/collapse */}
                      <TableRow
                        onClick={() => toggleYear(year)}
                        sx={{ bgcolor: 'action.selected', cursor: 'pointer', userSelect: 'none', '@media print': { '& td': { backgroundColor: '#bbdefb' } } }}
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
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{formatCurrency(last.balance)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{formatCurrency(last.paidToDate)}</TableCell>
                      </TableRow>
                      {/* Monthly rows — only shown when expanded */}
                      {isExpanded && yearRows.map((row) => (
                        <TableRow key={row.paymentNum} hover>
                          <TableCell>{row.paymentNum}</TableCell>
                          <TableCell>{row.date}</TableCell>
                          <TableCell align="right">{formatCurrency(row.payment)}</TableCell>
                          <TableCell align="right">{formatCurrency(row.principal)}</TableCell>
                          <TableCell align="right">{formatCurrency(row.interest)}</TableCell>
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
    </Box>
  );
}
