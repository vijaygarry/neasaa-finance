import { useState, Fragment, useEffect, useRef } from 'react';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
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
  Checkbox,
  FormControlLabel,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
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

interface RefinanceParams {
  existingPrincipal: number;
  existingRate: number;
  existingTenure: number;
  existingStartMonth: number;
  existingStartYear: number;
  newStartMonth: number;
  newStartYear: number;
  closingCost: number;
  additionalAmount: number;
  newRate: number;
  newTenure: number;
  keepSamePayment: boolean;
  extraPayAmount: number;
  homeValue: number;
  existingPMI: number;
  newPMI: number;
}

interface RefinanceSummary {
  existingMonthlyPayment: number;
  balanceAtRefinance: number;
  paymentsRemaining: number;
  currentPayoffDate: string;
  remainingInterest: number;
  newPrincipal: number;
  newRequiredPayment: number;
  effectivePayment: number;
  firstPayDate: string;
  newTotalPayments: number;
  newPayoffDate: string;
  newTotalInterest: number;
  interestSaved: number;
  monthsSaved: number;
  existingPMIMonths: number;
  existingTotalPMI: number;
  newPMIMonths: number;
  newTotalPMI: number;
  pmiSaved: number;
}

function computeMonthlyPayment(principal: number, annualRate: number, termYears: number): number {
  const r = annualRate / 100 / 12;
  const n = termYears * 12;
  if (r === 0) return principal / n;
  return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

function computeFixedAmortization(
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
    let principalPaid: number;
    let payment: number;
    if (i === n) {
      principalPaid = balance;
      payment = balance + interest;
    } else {
      principalPaid = monthlyPayment - interest;
      payment = monthlyPayment;
    }
    balance = Math.max(0, balance - principalPaid);
    const monthOffset = startMonth - 1 + i - 1;
    const year = startYear + Math.floor(monthOffset / 12);
    const date = `${MONTHS[monthOffset % 12]} ${year}`;
    rows.push({ paymentNum: i, date, year, payment, principal: principalPaid, interest, balance, paidToDate: 0 });
  }

  let cumulative = 0;
  for (const row of rows) {
    cumulative += row.payment;
    row.paidToDate = cumulative;
  }

  return rows;
}

function computeVariableAmortization(
  principal: number,
  effectivePayment: number,
  annualRate: number,
  firstPayMonth: number,
  firstPayYear: number,
): AmortizationRow[] {
  const r = annualRate / 100 / 12;
  const rows: AmortizationRow[] = [];
  let balance = principal;
  let paymentNum = 0;
  const MAX_PAYMENTS = 720;

  while (balance > 0.005 && paymentNum < MAX_PAYMENTS) {
    paymentNum++;
    const interest = balance * r;
    let payment: number;
    let principalPaid: number;

    if (balance + interest <= effectivePayment) {
      payment = balance + interest;
      principalPaid = balance;
      balance = 0;
    } else {
      payment = effectivePayment;
      principalPaid = effectivePayment - interest;
      balance = balance - principalPaid;
    }

    const monthOffset = firstPayMonth - 1 + paymentNum - 1;
    const year = firstPayYear + Math.floor(monthOffset / 12);
    const date = `${MONTHS[monthOffset % 12]} ${year}`;

    rows.push({ paymentNum, date, year, payment, principal: principalPaid, interest, balance, paidToDate: 0 });
  }

  let cumulative = 0;
  for (const row of rows) {
    cumulative += row.payment;
    row.paidToDate = cumulative;
  }

  return rows;
}

function computePMI(
  schedule: AmortizationRow[],
  monthlyPMI: number,
  pmiDropOffBalance: number,
): { months: number; total: number } {
  if (monthlyPMI <= 0) return { months: 0, total: 0 };
  let months = 0;
  for (const row of schedule) {
    // Opening balance = closing balance + principal paid
    if (row.balance + row.principal > pmiDropOffBalance) months++;
  }
  return { months, total: months * monthlyPMI };
}

function groupByYear(rows: AmortizationRow[]) {
  return rows.reduce<{ year: number; rows: AmortizationRow[] }[]>((acc, row) => {
    const last = acc[acc.length - 1];
    if (!last || last.year !== row.year) acc.push({ year: row.year, rows: [row] });
    else last.rows.push(row);
    return acc;
  }, []);
}

function AmortizationTable({
  rows,
  expandedYears,
  onToggleYear,
  label,
}: {
  rows: AmortizationRow[];
  expandedYears: Set<number>;
  onToggleYear: (year: number) => void;
  label: string;
}) {
  const groups = groupByYear(rows);
  return (
    <Paper sx={{ mt: 3, '@media print': { borderTop: '4px solid #1565c0' } }}>
      <Box sx={{ p: 2, pb: 1 }}>
        <Typography variant="h6">{label}</Typography>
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
            {groups.map(({ year, rows: yearRows }) => {
              const last = yearRows[yearRows.length - 1];
              const yearPayment   = yearRows.reduce((s, r) => s + r.payment, 0);
              const yearPrincipal = yearRows.reduce((s, r) => s + r.principal, 0);
              const yearInterest  = yearRows.reduce((s, r) => s + r.interest, 0);
              const isExpanded = expandedYears.has(year);
              return (
                <Fragment key={year}>
                  <TableRow
                    onClick={() => onToggleYear(year)}
                    sx={{ bgcolor: 'action.selected', cursor: 'pointer', userSelect: 'none', '@media print': { '& td': { backgroundColor: '#bbdefb' } } }}
                  >
                    <TableCell sx={{ fontWeight: 700 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <ExpandMoreIcon
                          sx={{ fontSize: 18, transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}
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
  );
}

const now = new Date();
const DEFAULT_MONTH = now.getMonth() + 1;
const DEFAULT_YEAR  = now.getFullYear();

export default function RefinanceCalculatorPage() {
  // Existing loan
  const [existingPrincipal, setExistingPrincipal] = useState('');
  const [existingRate,      setExistingRate]      = useState('');
  const [existingTenure,    setExistingTenure]    = useState('30');
  const [existingStartMonth, setExistingStartMonth] = useState<number>(DEFAULT_MONTH);
  const [existingStartYear,  setExistingStartYear]  = useState(String(DEFAULT_YEAR - 5));

  // Refinance / new loan
  const [newStartMonth, setNewStartMonth] = useState<number>(DEFAULT_MONTH);
  const [newStartYear,  setNewStartYear]  = useState(String(DEFAULT_YEAR));
  const [closingCost,       setClosingCost]       = useState('');
  const [additionalAmount,  setAdditionalAmount]  = useState('0');
  const [newRate,           setNewRate]           = useState('');
  const [newTenure,         setNewTenure]         = useState('30');
  const [keepSamePayment,   setKeepSamePayment]   = useState(false);
  const [extraPayEnabled,   setExtraPayEnabled]   = useState(false);
  const [extraPayAmount,    setExtraPayAmount]    = useState('');
  const [homeValue,         setHomeValue]         = useState('');
  const [existingPMI,       setExistingPMI]       = useState('0');
  const [newPMI,            setNewPMI]            = useState('0');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [currentScheduleShown, setCurrentScheduleShown] = useState<AmortizationRow[]>([]);
  const [newSchedule,          setNewSchedule]          = useState<AmortizationRow[]>([]);
  const [params,               setParams]               = useState<RefinanceParams | null>(null);
  const [summary,              setSummary]              = useState<RefinanceSummary | null>(null);

  const [currentExpandedYears, setCurrentExpandedYears] = useState<Set<number>>(new Set());
  const [newExpandedYears,     setNewExpandedYears]     = useState<Set<number>>(new Set());
  const [printPending, setPrintPending] = useState(false);
  const savedCurrentRef = useRef<Set<number>>(new Set());
  const savedNewRef     = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!printPending) return;
    setPrintPending(false);
    window.addEventListener('afterprint', () => {
      setCurrentExpandedYears(savedCurrentRef.current);
      setNewExpandedYears(savedNewRef.current);
    }, { once: true });
    window.print();
  }, [printPending]);

  function handlePrint() {
    savedCurrentRef.current = new Set(currentExpandedYears);
    savedNewRef.current     = new Set(newExpandedYears);
    setCurrentExpandedYears(new Set(currentScheduleShown.map(r => r.year)));
    setNewExpandedYears(new Set(newSchedule.map(r => r.year)));
    setPrintPending(true);
  }

  function toggleCurrentYear(year: number) {
    setCurrentExpandedYears(prev => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year); else next.add(year);
      return next;
    });
  }

  function toggleNewYear(year: number) {
    setNewExpandedYears(prev => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year); else next.add(year);
      return next;
    });
  }

  function validate(): boolean {
    const errs: Record<string, string> = {};
    const ep  = parseFloat(existingPrincipal);
    const er  = parseFloat(existingRate);
    const et  = parseFloat(existingTenure);
    const esy = parseInt(existingStartYear, 10);
    const nsy = parseInt(newStartYear, 10);
    const cc  = parseFloat(closingCost);
    const aa  = parseFloat(additionalAmount);
    const nr  = parseFloat(newRate);
    const nt  = parseFloat(newTenure);

    if (!existingPrincipal || isNaN(ep) || ep <= 0)
      errs.existingPrincipal = 'Enter a valid principal amount.';
    if (!existingRate || isNaN(er) || er < 0 || er > 100)
      errs.existingRate = 'Enter a valid interest rate.';
    if (!existingTenure || isNaN(et) || et <= 0 || !Number.isInteger(et))
      errs.existingTenure = 'Enter a whole number of years.';
    if (!existingStartYear || isNaN(esy) || existingStartYear.length !== 4 || esy < 1900 || esy > 2200)
      errs.existingStartYear = 'Enter a valid 4-digit year.';
    if (!newStartYear || isNaN(nsy) || newStartYear.length !== 4 || nsy < 1900 || nsy > 2200)
      errs.newStartYear = 'Enter a valid 4-digit year.';
    if (closingCost === '' || isNaN(cc) || cc < 0)
      errs.closingCost = 'Enter a valid closing cost (0 or more).';
    if (additionalAmount === '' || isNaN(aa))
      errs.additionalAmount = 'Enter a valid amount.';
    if (!newRate || isNaN(nr) || nr < 0 || nr > 100)
      errs.newRate = 'Enter a valid interest rate.';
    if (!newTenure || isNaN(nt) || nt <= 0 || !Number.isInteger(nt))
      errs.newTenure = 'Enter a whole number of years.';
    if (extraPayEnabled) {
      const epa = parseFloat(extraPayAmount);
      if (!extraPayAmount || isNaN(epa) || epa <= 0)
        errs.extraPayAmount = 'Enter a valid extra payment amount.';
    }

    const hv  = parseFloat(homeValue);
    const ep2 = parseFloat(existingPMI);
    const np2 = parseFloat(newPMI);
    if (homeValue !== '' && (isNaN(hv) || hv < 0))
      errs.homeValue = 'Enter a valid home value (or leave blank).';
    if (isNaN(ep2) || ep2 < 0)
      errs.existingPMI = 'Enter a valid monthly PMI (0 or more).';
    if (isNaN(np2) || np2 < 0)
      errs.newPMI = 'Enter a valid monthly PMI (0 or more).';

    if (Object.keys(errs).length === 0) {
      const paymentsBeforeRefinance = (nsy - esy) * 12 + (newStartMonth - existingStartMonth);
      if (paymentsBeforeRefinance <= 0)
        errs.newStartYear = 'Refinance date must be after the original loan start date.';
      else if (paymentsBeforeRefinance >= et * 12)
        errs.newStartYear = 'Refinance date is after the original loan would have been paid off.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleCalculate() {
    if (!validate()) return;

    const ep  = parseFloat(existingPrincipal);
    const er  = parseFloat(existingRate);
    const et  = parseInt(existingTenure, 10);
    const esy = parseInt(existingStartYear, 10);
    const nsy = parseInt(newStartYear, 10);
    const cc  = parseFloat(closingCost);
    const aa  = parseFloat(additionalAmount);
    const nr  = parseFloat(newRate);
    const nt  = parseInt(newTenure, 10);
    const extraPay = extraPayEnabled ? (parseFloat(extraPayAmount) || 0) : 0;
    const hv  = parseFloat(homeValue) || 0;
    const ep2 = parseFloat(existingPMI) || 0;
    const np2 = parseFloat(newPMI) || 0;
    // PMI drops off when opening balance falls to or below 80% of home value.
    // If no home value is given (hv=0) treat threshold as 0 so PMI runs the full term.
    const pmiThreshold = hv > 0 ? hv * 0.80 : 0;

    const existingMonthlyPayment = computeMonthlyPayment(ep, er, et);
    const fullCurrentSchedule = computeFixedAmortization(ep, existingMonthlyPayment, er, et, existingStartMonth, esy);

    const paymentsBeforeRefinance = (nsy - esy) * 12 + (newStartMonth - existingStartMonth);
    const balanceAtRefinance = fullCurrentSchedule[paymentsBeforeRefinance - 1].balance;

    const shownCurrentSchedule  = fullCurrentSchedule.slice(0, paymentsBeforeRefinance);
    const remainingCurrentSchedule = fullCurrentSchedule.slice(paymentsBeforeRefinance);
    const remainingInterest = remainingCurrentSchedule.reduce((s, r) => s + r.interest, 0);
    const currentPayoffDate = fullCurrentSchedule[fullCurrentSchedule.length - 1].date;
    const paymentsRemaining = remainingCurrentSchedule.length;

    const newPrincipal = balanceAtRefinance + cc + aa;
    if (newPrincipal <= 0) {
      setErrors({ additionalAmount: 'Extra down payment exceeds the refinance balance and closing costs.' });
      return;
    }

    // First payment is 2 months after the new loan start month
    // e.g. start Dec 2026 → closing cost covers Dec interest → first payment Feb 2027
    const firstPayOffset = newStartMonth - 1 + 2;
    const firstPayMonth  = (firstPayOffset % 12) + 1;
    const firstPayYear   = nsy + Math.floor(firstPayOffset / 12);
    const firstPayDate   = `${MONTHS[firstPayMonth - 1]} ${firstPayYear}`;

    const newRequiredPayment = computeMonthlyPayment(newPrincipal, nr, nt);
    let effectivePayment = newRequiredPayment;
    if (keepSamePayment) effectivePayment = Math.max(effectivePayment, existingMonthlyPayment);
    effectivePayment += extraPay;

    if (effectivePayment <= newPrincipal * (nr / 100 / 12)) {
      setErrors({ newRate: 'Monthly payment does not cover the interest; loan will never be paid off.' });
      return;
    }

    const newLoanSchedule = computeVariableAmortization(newPrincipal, effectivePayment, nr, firstPayMonth, firstPayYear);
    const newTotalInterest = newLoanSchedule.reduce((s, r) => s + r.interest, 0);
    const newPayoffDate    = newLoanSchedule.length > 0 ? newLoanSchedule[newLoanSchedule.length - 1].date : '—';

    const existingPMIResult = computePMI(remainingCurrentSchedule, ep2, pmiThreshold);
    const newPMIResult      = computePMI(newLoanSchedule,          np2, pmiThreshold);

    setCurrentScheduleShown(shownCurrentSchedule);
    setNewSchedule(newLoanSchedule);
    setCurrentExpandedYears(new Set());
    setNewExpandedYears(new Set());

    setParams({
      existingPrincipal: ep,
      existingRate: er,
      existingTenure: et,
      existingStartMonth,
      existingStartYear: esy,
      newStartMonth,
      newStartYear: nsy,
      closingCost: cc,
      additionalAmount: aa,
      newRate: nr,
      newTenure: nt,
      keepSamePayment,
      extraPayAmount: extraPay,
      homeValue: hv,
      existingPMI: ep2,
      newPMI: np2,
    });

    setSummary({
      existingMonthlyPayment,
      balanceAtRefinance,
      paymentsRemaining,
      currentPayoffDate,
      remainingInterest,
      newPrincipal,
      newRequiredPayment,
      effectivePayment,
      firstPayDate,
      newTotalPayments: newLoanSchedule.length,
      newPayoffDate,
      newTotalInterest,
      interestSaved:     remainingInterest - newTotalInterest,
      monthsSaved:       paymentsRemaining - newLoanSchedule.length,
      existingPMIMonths: existingPMIResult.months,
      existingTotalPMI:  existingPMIResult.total,
      newPMIMonths:      newPMIResult.months,
      newTotalPMI:       newPMIResult.total,
      pmiSaved:          existingPMIResult.total - newPMIResult.total,
    });
  }

  const hasResults = summary !== null;

  return (
    <PageContainer>
      <PageHeader
        title="Refinance Calculator"
        actions={hasResults ? (
          <Button variant="outlined" onClick={handlePrint} sx={{ '@media print': { display: 'none' } }}>
            Save as PDF
          </Button>
        ) : undefined}
      />

      <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
        {/* ── Form ── */}
        <Grid size={{ xs: 12, md: 4 }} sx={{ '@media print': { display: 'none' } }}>
          <Paper sx={{ p: 3 }}>
            <Grid container spacing={2}>

              {/* Existing Loan */}
              <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1565c0' }}>
                  Existing Loan Details
                </Typography>
                <Divider sx={{ mt: 0.5 }} />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Principal Amount"
                  value={existingPrincipal}
                  onChange={e => setExistingPrincipal(e.target.value)}
                  fullWidth
                  slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  error={!!errors.existingPrincipal}
                  helperText={errors.existingPrincipal}
                />
              </Grid>

              <Grid size={{ xs: 6 }}>
                <TextField
                  label="Interest Rate"
                  value={existingRate}
                  onChange={e => setExistingRate(e.target.value)}
                  fullWidth
                  slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
                  error={!!errors.existingRate}
                  helperText={errors.existingRate}
                />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField
                  label="Tenure"
                  value={existingTenure}
                  onChange={e => setExistingTenure(e.target.value)}
                  fullWidth
                  slotProps={{ input: { endAdornment: <InputAdornment position="end">yrs</InputAdornment> } }}
                  error={!!errors.existingTenure}
                  helperText={errors.existingTenure}
                />
              </Grid>

              <Grid size={{ xs: 7 }}>
                <FormControl fullWidth>
                  <InputLabel>Start Month</InputLabel>
                  <Select<number>
                    value={existingStartMonth}
                    label="Start Month"
                    onChange={(e: SelectChangeEvent<number>) => setExistingStartMonth(e.target.value as number)}
                  >
                    {MONTHS.map((m, i) => <MenuItem key={m} value={i + 1}>{m}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 5 }}>
                <TextField
                  label="Start Year"
                  value={existingStartYear}
                  onChange={e => setExistingStartYear(e.target.value)}
                  fullWidth
                  slotProps={{ htmlInput: { maxLength: 4 } }}
                  error={!!errors.existingStartYear}
                  helperText={errors.existingStartYear}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Home / Property Value"
                  value={homeValue}
                  onChange={e => setHomeValue(e.target.value)}
                  fullWidth
                  slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  error={!!errors.homeValue}
                  helperText={errors.homeValue || 'Used to compute when PMI drops off (80% LTV). Leave blank if unknown.'}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Current Monthly PMI"
                  value={existingPMI}
                  onChange={e => setExistingPMI(e.target.value)}
                  fullWidth
                  slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  error={!!errors.existingPMI}
                  helperText={errors.existingPMI || 'Enter 0 if no PMI.'}
                />
              </Grid>

              {/* Refinance Details */}
              <Grid size={{ xs: 12 }} sx={{ mt: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1565c0' }}>
                  Refinance Details
                </Typography>
                <Divider sx={{ mt: 0.5 }} />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Closing Cost"
                  value={closingCost}
                  onChange={e => setClosingCost(e.target.value)}
                  fullWidth
                  slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  error={!!errors.closingCost}
                  helperText={errors.closingCost || 'Covers current-month interest; rolled into new loan.'}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Additional Amount"
                  value={additionalAmount}
                  onChange={e => setAdditionalAmount(e.target.value)}
                  fullWidth
                  slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  error={!!errors.additionalAmount}
                  helperText={errors.additionalAmount || 'Negative = extra down payment · Positive = cash-out'}
                />
              </Grid>

              {/* New Loan Details */}
              <Grid size={{ xs: 12 }} sx={{ mt: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1565c0' }}>
                  New Loan Details
                </Typography>
                <Divider sx={{ mt: 0.5 }} />
              </Grid>

              <Grid size={{ xs: 6 }}>
                <TextField
                  label="Interest Rate"
                  value={newRate}
                  onChange={e => setNewRate(e.target.value)}
                  fullWidth
                  slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
                  error={!!errors.newRate}
                  helperText={errors.newRate}
                />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField
                  label="Tenure"
                  value={newTenure}
                  onChange={e => setNewTenure(e.target.value)}
                  fullWidth
                  slotProps={{ input: { endAdornment: <InputAdornment position="end">yrs</InputAdornment> } }}
                  error={!!errors.newTenure}
                  helperText={errors.newTenure}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  label="New Monthly PMI"
                  value={newPMI}
                  onChange={e => setNewPMI(e.target.value)}
                  fullWidth
                  slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  error={!!errors.newPMI}
                  helperText={errors.newPMI || 'Enter 0 if no PMI on new loan.'}
                />
              </Grid>

              <Grid size={{ xs: 7 }}>
                <FormControl fullWidth>
                  <InputLabel>Loan Start Month</InputLabel>
                  <Select<number>
                    value={newStartMonth}
                    label="Loan Start Month"
                    onChange={(e: SelectChangeEvent<number>) => setNewStartMonth(e.target.value as number)}
                  >
                    {MONTHS.map((m, i) => <MenuItem key={m} value={i + 1}>{m}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 5 }}>
                <TextField
                  label="Loan Start Year"
                  value={newStartYear}
                  onChange={e => setNewStartYear(e.target.value)}
                  fullWidth
                  slotProps={{ htmlInput: { maxLength: 4 } }}
                  error={!!errors.newStartYear}
                  helperText={errors.newStartYear}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <FormControlLabel
                  control={<Checkbox checked={keepSamePayment} onChange={e => setKeepSamePayment(e.target.checked)} />}
                  label="Keep paying current monthly amount"
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <FormControlLabel
                  control={<Checkbox checked={extraPayEnabled} onChange={e => setExtraPayEnabled(e.target.checked)} />}
                  label="Pay extra per month"
                />
              </Grid>
              {extraPayEnabled && (
                <Grid size={{ xs: 12 }}>
                  <TextField
                    label="Extra Monthly Payment"
                    value={extraPayAmount}
                    onChange={e => setExtraPayAmount(e.target.value)}
                    fullWidth
                    slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                    error={!!errors.extraPayAmount}
                    helperText={errors.extraPayAmount}
                  />
                </Grid>
              )}

              <Grid size={{ xs: 12 }}>
                <Button variant="contained" size="large" fullWidth onClick={handleCalculate}>
                  Calculate
                </Button>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* ── Results ── */}
        <Grid size={{ xs: 12, md: 8 }} sx={{ '@media print': { flexBasis: '100%', maxWidth: '100%' } }}>
          {summary && params && (
            <Paper sx={{ p: 3, '@media print': { borderTop: '4px solid #1565c0' } }}>

              {/* Input parameters summary — always visible; essential when form is hidden during print */}
              <Box
                sx={{
                  mb: 3,
                  p: 2,
                  backgroundColor: '#e3f2fd',
                  borderRadius: 1,
                  '@media print': { borderRadius: 0 },
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#1565c0' }}>
                  Existing Loan
                </Typography>
                <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap', mb: 2 }}>
                  {([
                    { label: 'Principal',   value: formatCurrency(params.existingPrincipal) },
                    { label: 'Rate',        value: `${params.existingRate}%` },
                    { label: 'Tenure',      value: `${params.existingTenure} years` },
                    { label: 'Start Date',  value: `${MONTHS[params.existingStartMonth - 1]} ${params.existingStartYear}` },
                    ...(params.existingPMI > 0 ? [{ label: 'Monthly PMI', value: formatCurrency(params.existingPMI) }] : []),
                    ...(params.homeValue > 0    ? [{ label: 'Home Value',  value: formatCurrency(params.homeValue) }]  : []),
                  ] as { label: string; value: string }[]).map(({ label, value }) => (
                    <Box key={label}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>{label}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{value}</Typography>
                    </Box>
                  ))}
                </Box>

                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#1565c0' }}>
                  New Loan
                </Typography>
                <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {([
                    { label: 'Start Date',    value: `${MONTHS[params.newStartMonth - 1]} ${params.newStartYear}` },
                    { label: 'Closing Cost',  value: formatCurrency(params.closingCost) },
                    ...(params.additionalAmount !== 0
                      ? [{ label: params.additionalAmount < 0 ? 'Extra Down Payment' : 'Cash-Out', value: formatCurrency(Math.abs(params.additionalAmount)) }]
                      : []),
                    { label: 'Rate',          value: `${params.newRate}%` },
                    { label: 'Tenure',        value: `${params.newTenure} years` },
                    ...(params.newPMI > 0 ? [{ label: 'New Monthly PMI', value: formatCurrency(params.newPMI) }] : []),
                    ...(params.keepSamePayment ? [{ label: 'Keep Same Payment', value: 'Yes' }] : []),
                    ...(params.extraPayAmount > 0 ? [{ label: 'Extra/mo', value: formatCurrency(params.extraPayAmount) }] : []),
                  ] as { label: string; value: string }[]).map(({ label, value }) => (
                    <Box key={label}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>{label}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{value}</Typography>
                    </Box>
                  ))}
                </Box>
              </Box>

              <Typography variant="h6" gutterBottom>Results</Typography>
              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={2}>
                {/* Current loan remaining */}
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 1,
                      bgcolor: 'action.hover',
                      height: '100%',
                      '@media print': { backgroundColor: '#e3f2fd', borderLeft: '4px solid #1565c0', borderRadius: 0 },
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1565c0', mb: 1 }}>
                      Current Loan — Remaining
                    </Typography>
                    {([
                      { label: 'Monthly Payment',      value: formatCurrency(summary.existingMonthlyPayment) },
                      { label: 'Balance at Refinance', value: formatCurrency(summary.balanceAtRefinance) },
                      { label: 'Payments Remaining',   value: summary.paymentsRemaining.toLocaleString() },
                      { label: 'Payoff Date',          value: summary.currentPayoffDate },
                      { label: 'Remaining Interest',   value: formatCurrency(summary.remainingInterest) },
                      ...(params.existingPMI > 0 ? [
                        { label: 'Monthly PMI',          value: formatCurrency(params.existingPMI) },
                        { label: 'PMI Months Remaining', value: summary.existingPMIMonths.toLocaleString() },
                        { label: 'Total PMI Remaining',  value: formatCurrency(summary.existingTotalPMI) },
                      ] : []),
                    ] as { label: string; value: string }[]).map(({ label, value }) => (
                      <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" color="text.secondary">{label}</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{value}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Grid>

                {/* New principal balance calculation */}
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 1,
                      bgcolor: 'action.hover',
                      height: '100%',
                      '@media print': { backgroundColor: '#e3f2fd', borderLeft: '4px solid #1565c0', borderRadius: 0 },
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1565c0', mb: 1 }}>
                      New Principal Calculation
                    </Typography>

                    {/* Balance at refinance — base row (no sign) */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                        &nbsp;&nbsp;Balance at Refinance
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {formatCurrency(summary.balanceAtRefinance)}
                      </Typography>
                    </Box>

                    {/* Closing cost */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                        +&nbsp;Closing Cost
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {formatCurrency(params.closingCost)}
                      </Typography>
                    </Box>

                    {/* Additional amount — only shown if non-zero */}
                    {params.additionalAmount !== 0 && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                          {params.additionalAmount < 0 ? '−' : '+'}&nbsp;
                          {params.additionalAmount < 0 ? 'Extra Down Payment' : 'Cash-Out'}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {formatCurrency(Math.abs(params.additionalAmount))}
                        </Typography>
                      </Box>
                    )}

                    <Divider sx={{ my: 1 }} />

                    {/* Result */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
                        =&nbsp;New Principal Balance
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {formatCurrency(summary.newPrincipal)}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>

                {/* New loan — full width, items in two columns */}
                <Grid size={{ xs: 12 }}>
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 1,
                      bgcolor: 'action.hover',
                      '@media print': { backgroundColor: '#e8f5e9', borderLeft: '4px solid #2e7d32', borderRadius: 0 },
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#2e7d32', mb: 1 }}>
                      New Loan
                    </Typography>
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                        columnGap: 4,
                        rowGap: 0.5,
                      }}
                    >
                      {([
                        { label: 'New Principal Balance',    value: formatCurrency(summary.newPrincipal) },
                        { label: 'Required Monthly Payment', value: formatCurrency(summary.newRequiredPayment) },
                        ...(summary.effectivePayment !== summary.newRequiredPayment
                          ? [{ label: 'Actual Monthly Payment', value: formatCurrency(summary.effectivePayment) }]
                          : []),
                        { label: 'First Payment Date',       value: summary.firstPayDate },
                        { label: 'Total Payments',           value: summary.newTotalPayments.toLocaleString() },
                        { label: 'Payoff Date',              value: summary.newPayoffDate },
                        { label: 'Total Interest',           value: formatCurrency(summary.newTotalInterest) },
                        ...(params.newPMI > 0 ? [
                          { label: 'Monthly PMI',  value: formatCurrency(params.newPMI) },
                          { label: 'PMI Months',   value: summary.newPMIMonths.toLocaleString() },
                          { label: 'Total PMI',    value: formatCurrency(summary.newTotalPMI) },
                        ] : []),
                      ] as { label: string; value: string }[]).map(({ label, value }) => (
                        <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="text.secondary">{label}</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600, ml: 2 }}>{value}</Typography>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                </Grid>

                {/* Savings / Cost */}
                <Grid size={{ xs: 12 }}>
                  {(() => {
                    const hasPMI      = params.existingPMI > 0 || params.newPMI > 0;
                    const totalSaved  = summary.interestSaved + summary.pmiSaved;
                    const isPositive  = hasPMI ? totalSaved >= 0 : summary.interestSaved >= 0;
                    const accentColor = isPositive ? '#2e7d32' : '#e65100';
                    return (
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 1,
                          bgcolor: isPositive ? '#e8f5e9' : '#fff3e0',
                          '@media print': { borderLeft: `4px solid ${accentColor}`, borderRadius: 0 },
                        }}
                      >
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: accentColor }}>
                          {isPositive ? 'Refinance Savings' : 'Refinance Cost'}
                        </Typography>

                        {/* Row 1: Interest, Months, Monthly payment */}
                        <Grid container spacing={2}>
                          {([
                            {
                              label: summary.interestSaved >= 0 ? 'Interest Saved' : 'Additional Interest',
                              value: formatCurrency(Math.abs(summary.interestSaved)),
                            },
                            {
                              label: summary.monthsSaved >= 0 ? 'Months Saved' : 'Months Added',
                              value: `${Math.abs(summary.monthsSaved)} mo`,
                            },
                            {
                              label: 'Monthly Payment Change',
                              value: (() => {
                                const diff = summary.effectivePayment - summary.existingMonthlyPayment;
                                if (Math.abs(diff) < 0.01) return 'No change';
                                return diff < 0
                                  ? `Save ${formatCurrency(-diff)}/mo`
                                  : `+${formatCurrency(diff)}/mo`;
                              })(),
                            },
                          ] as { label: string; value: string }[]).map(({ label, value }) => (
                            <Grid size={{ xs: 12, sm: 4 }} key={label}>
                              <Box sx={{ textAlign: 'center' }}>
                                <Typography variant="body2" color="text.secondary" gutterBottom>{label}</Typography>
                                <Typography variant="h6" sx={{ fontWeight: 700 }}>{value}</Typography>
                              </Box>
                            </Grid>
                          ))}
                        </Grid>

                        {/* Row 2: PMI savings + total — only when PMI is involved */}
                        {hasPMI && (
                          <>
                            <Divider sx={{ my: 1.5 }} />
                            <Grid container spacing={2}>
                              <Grid size={{ xs: 12, sm: 4 }}>
                                <Box sx={{ textAlign: 'center' }}>
                                  <Typography variant="body2" color="text.secondary" gutterBottom>
                                    {summary.pmiSaved >= 0 ? 'PMI Saved' : 'Additional PMI Cost'}
                                  </Typography>
                                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                    {formatCurrency(Math.abs(summary.pmiSaved))}
                                  </Typography>
                                </Box>
                              </Grid>
                              <Grid size={{ xs: 12, sm: 8 }}>
                                <Box sx={{ textAlign: 'center' }}>
                                  <Typography variant="body2" color="text.secondary" gutterBottom>
                                    Total Savings (Interest + PMI)
                                  </Typography>
                                  <Typography variant="h5" sx={{ fontWeight: 700, color: accentColor }}>
                                    {formatCurrency(Math.abs(totalSaved))}
                                  </Typography>
                                </Box>
                              </Grid>
                            </Grid>
                          </>
                        )}
                      </Box>
                    );
                  })()}
                </Grid>
              </Grid>
            </Paper>
          )}
        </Grid>
      </Grid>

      {/* Amortization tables */}
      {currentScheduleShown.length > 0 && (
        <AmortizationTable
          rows={currentScheduleShown}
          expandedYears={currentExpandedYears}
          onToggleYear={toggleCurrentYear}
          label="Current Loan Amortization (through refinance)"
        />
      )}
      {newSchedule.length > 0 && (
        <AmortizationTable
          rows={newSchedule}
          expandedYears={newExpandedYears}
          onToggleYear={toggleNewYear}
          label="New Loan Amortization"
        />
      )}
    </PageContainer>
  );
}
