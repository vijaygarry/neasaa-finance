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
  Tabs,
  Tab,
  Chip,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

// ---- Constants ----

const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DEFAULT_RATE = '7';
const DEFAULT_YEARS = '20';
const DEFAULT_FEE = '0';
const DEFAULT_PRINCIPAL = '';
const DEFAULT_MONTHLY = '';
const DEFAULT_STEP_UP = '0';

type ContribMode = 'one-time' | 'monthly' | 'stepup';

// ---- Engine types ----

interface EngineParams {
  principal: number;
  monthlyContribution: number;
  stepUpPct: number;
  annualReturnPct: number;
  years: number;
  annualFeePct: number;
}

interface MonthRow {
  monthNum: number;
  calYear: number;
  calMonth: number;
  contribution: number;
  growth: number;
  fee: number;
  endBalance: number;
}

interface YearRow {
  simYear: number;
  calYear: number;
  startBalance: number;
  contribution: number;
  growth: number;
  fee: number;
  endBalance: number;
  totalContributed: number;
  months: MonthRow[];
}

interface CalcResult {
  yearRows: YearRow[];
  finalBalance: number;
  totalContributed: number;
  totalGrowth: number;
  totalFees: number;
  cagr: number;
}

// ---- Core engine (pure function, month-by-month simulation) ----

function runEngine(p: EngineParams): CalcResult {
  const monthlyRate = Math.pow(1 + p.annualReturnPct / 100, 1 / 12) - 1;
  const monthlyFeeRate = p.annualFeePct > 0
    ? 1 - Math.pow(1 - p.annualFeePct / 100, 1 / 12)
    : 0;

  const now = new Date();
  const startCalYear = now.getFullYear();
  const startCalMonth = now.getMonth() + 1;

  let balance = p.principal;
  let totalContributed = p.principal;
  let totalGrowth = 0;
  let totalFees = 0;

  const yearRows: YearRow[] = [];
  let monthBuf: MonthRow[] = [];
  let yearStart = balance;

  for (let m = 1; m <= p.years * 12; m++) {
    const simYear = Math.ceil(m / 12);
    const monthOffset = startCalMonth - 1 + (m - 1);
    const calYear = startCalYear + Math.floor(monthOffset / 12);
    const calMonth = (monthOffset % 12) + 1;

    // Contribution this month (step-up applied annually from year 2 onward)
    const contrib = p.monthlyContribution * Math.pow(1 + p.stepUpPct / 100, simYear - 1);

    // Start-of-month contribution
    balance += contrib;
    totalContributed += contrib;

    const growth = balance * monthlyRate;
    balance += growth;
    totalGrowth += growth;

    const fee = balance * monthlyFeeRate;
    balance -= fee;
    totalFees += fee;

    monthBuf.push({ monthNum: m, calYear, calMonth, contribution: contrib, growth, fee, endBalance: balance });

    const isYearEnd = m % 12 === 0 || m === p.years * 12;
    if (isYearEnd) {
      const yrContrib = monthBuf.reduce((s, r) => s + r.contribution, 0);
      const yrGrowth  = monthBuf.reduce((s, r) => s + r.growth, 0);
      const yrFee     = monthBuf.reduce((s, r) => s + r.fee, 0);
      yearRows.push({
        simYear,
        calYear,
        startBalance: yearStart,
        contribution: yrContrib,
        growth: yrGrowth,
        fee: yrFee,
        endBalance: balance,
        totalContributed,
        months: monthBuf,
      });
      yearStart = balance;
      monthBuf = [];
    }
  }

  const cagr = totalContributed > 0 && p.years > 0
    ? (Math.pow(balance / totalContributed, 1 / p.years) - 1) * 100
    : 0;

  return { yearRows, finalBalance: balance, totalContributed, totalGrowth, totalFees, cagr };
}

// ---- Formatting helpers ----

function fmt(v: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);
}

function fmtPct(v: number): string {
  return v.toFixed(2) + '%';
}

// ---- Validation helpers ----

function validateCommon(
  principal: string,
  rate: string,
  years: string,
  fee: string,
  errs: Record<string, string>,
  prefix = '',
) {
  const p = parseFloat(principal);
  const r = parseFloat(rate);
  const y = parseInt(years, 10);
  const f = parseFloat(fee);
  if (principal !== '' && (isNaN(p) || p < 0)) errs[prefix + 'principal'] = 'Enter a valid amount (or leave blank for $0).';
  if (!rate || isNaN(r) || r < -50 || r > 50) errs[prefix + 'rate'] = 'Enter a rate between -50% and 50%.';
  if (!years || isNaN(y) || y < 1 || y > 80) errs[prefix + 'years'] = 'Enter a whole number of years (1–80).';
  if (fee !== '' && (isNaN(f) || f < 0 || f > 5)) errs[prefix + 'fee'] = 'Enter a fee between 0% and 5%.';
}

function validateMonthly(monthly: string, errs: Record<string, string>, prefix = '') {
  const m = parseFloat(monthly);
  if (!monthly || isNaN(m) || m <= 0) errs[prefix + 'monthly'] = 'Enter a monthly contribution greater than 0.';
}

function validateStepUp(stepUp: string, errs: Record<string, string>, prefix = '') {
  const s = parseFloat(stepUp);
  if (stepUp !== '' && (isNaN(s) || s < 0 || s > 50)) errs[prefix + 'stepUp'] = 'Enter a step-up between 0% and 50%.';
}

// ---- Year-table component (shared by all tabs) ----

interface YearTableProps {
  yearRows: YearRow[];
  showFees: boolean;
  printPending?: boolean;
}

function YearTable({ yearRows, showFees, printPending }: YearTableProps) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const savedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!printPending) return;
    savedRef.current = new Set(expanded);
    setExpanded(new Set(yearRows.map((r) => r.simYear)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printPending]);

  function toggle(simYear: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(simYear)) next.delete(simYear);
      else next.add(simYear);
      return next;
    });
  }

  if (yearRows.length === 0) return null;

  return (
    <Paper sx={{ mt: 3, ...printStyles.resultPaper }}>
      <Box sx={{ p: 2, pb: 1 }}>
        <Typography variant="h6">Year-by-Year Breakdown</Typography>
      </Box>
      <TableContainer sx={{ maxHeight: 520, overflowX: 'auto', ...printStyles.tableContainer }}>
        <Table stickyHeader size="small">
          <TableHead sx={{ ...printStyles.tableHead }}>
            <TableRow>
              <TableCell>Year</TableCell>
              <TableCell align="right">Contributions</TableCell>
              <TableCell align="right">Growth</TableCell>
              {showFees && <TableCell align="right">Fees</TableCell>}
              <TableCell align="right">End Balance</TableCell>
              <TableCell align="right">Total In</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {yearRows.map((yr) => {
              const isExp = expanded.has(yr.simYear);
              return (
                <Fragment key={yr.simYear}>
                  <TableRow
                    onClick={() => toggle(yr.simYear)}
                    sx={{ bgcolor: 'action.selected', cursor: 'pointer', userSelect: 'none', ...printStyles.yearRow }}
                  >
                    <TableCell sx={{ fontWeight: 700 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <ExpandMoreIcon sx={{ fontSize: 18, transform: isExp ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
                        {yr.calYear} <Typography variant="caption" sx={{ color: 'text.secondary', ml: 0.5 }}>Yr {yr.simYear}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{fmt(yr.contribution)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#2e7d32' }}>{fmt(yr.growth)}</TableCell>
                    {showFees && <TableCell align="right" sx={{ fontWeight: 700, color: '#c62828' }}>{yr.fee > 0 ? fmt(yr.fee) : '—'}</TableCell>}
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{fmt(yr.endBalance)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{fmt(yr.totalContributed)}</TableCell>
                  </TableRow>
                  {isExp && yr.months.map((mo) => (
                    <TableRow key={mo.monthNum} hover>
                      <TableCell sx={{ pl: 4, color: 'text.secondary' }}>{MONTHS_SHORT[mo.calMonth - 1]} {mo.calYear}</TableCell>
                      <TableCell align="right">{mo.contribution > 0 ? fmt(mo.contribution) : '—'}</TableCell>
                      <TableCell align="right" sx={{ color: '#2e7d32' }}>{fmt(mo.growth)}</TableCell>
                      {showFees && <TableCell align="right" sx={{ color: mo.fee > 0 ? '#c62828' : 'text.secondary' }}>{mo.fee > 0 ? fmt(mo.fee) : '—'}</TableCell>}
                      <TableCell align="right">{fmt(mo.endBalance)}</TableCell>
                      <TableCell />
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

// ---- Results summary cards ----

interface SummaryProps {
  result: CalcResult;
  label?: string;
  color?: string;
}

function ResultSummary({ result, label, color = '#1565c0' }: SummaryProps) {
  const items = [
    { label: 'Final Balance', value: fmt(result.finalBalance), highlight: true },
    { label: 'Total Contributed', value: fmt(result.totalContributed) },
    { label: 'Total Growth', value: fmt(result.totalGrowth), color: '#2e7d32' },
    { label: 'Fees Paid', value: result.totalFees > 0 ? fmt(result.totalFees) : '—', color: result.totalFees > 0 ? '#c62828' : undefined },
    { label: 'Annualized Return (CAGR)', value: fmtPct(result.cagr) },
    { label: 'Growth Multiple', value: result.totalContributed > 0 ? (result.finalBalance / result.totalContributed).toFixed(2) + '×' : '—' },
  ];

  return (
    <Box sx={{ p: 2, backgroundColor: '#e3f2fd', borderRadius: 1, borderLeft: `4px solid ${color}`, mb: 2, ...printStyles.card }}>
      {label && (
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color }}>
          {label}
        </Typography>
      )}
      <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {items.map(({ label: l, value, highlight, color: c }) => (
          <Box key={l}>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>{l}</Typography>
            <Typography variant={highlight ? 'h6' : 'body2'} sx={{ fontWeight: highlight ? 700 : 600, color: c ?? (highlight ? color : undefined) }}>
              {value}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// ---- Single-scenario input form ----

interface SingleFormProps {
  mode: ContribMode;
  principal: string;
  monthly: string;
  stepUp: string;
  rate: string;
  years: string;
  fee: string;
  errors: Record<string, string>;
  onPrincipal(v: string): void;
  onMonthly(v: string): void;
  onStepUp(v: string): void;
  onRate(v: string): void;
  onYears(v: string): void;
  onFee(v: string): void;
  onCalculate(): void;
  onClear?: () => void;
  prefix?: string;
}

function SingleForm(p: SingleFormProps) {
  const e = p.errors;
  const px = p.prefix ?? '';
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12 }}>
        <TextField
          label={p.mode === 'one-time' ? 'Investment Amount' : 'Starting Amount (optional)'}
          value={p.principal}
          onChange={(ev) => p.onPrincipal(ev.target.value)}
          fullWidth
          slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
          error={!!e[px + 'principal']}
          helperText={e[px + 'principal'] ?? (p.mode !== 'one-time' ? 'Leave blank for $0' : undefined)}
        />
      </Grid>

      {p.mode !== 'one-time' && (
        <Grid size={{ xs: 12 }}>
          <TextField
            label="Monthly Contribution"
            value={p.monthly}
            onChange={(ev) => p.onMonthly(ev.target.value)}
            fullWidth
            slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
            error={!!e[px + 'monthly']}
            helperText={e[px + 'monthly']}
          />
        </Grid>
      )}

      {p.mode === 'stepup' && (
        <Grid size={{ xs: 12 }}>
          <TextField
            label="Annual Contribution Step-up"
            value={p.stepUp}
            onChange={(ev) => p.onStepUp(ev.target.value)}
            fullWidth
            slotProps={{ input: { endAdornment: <InputAdornment position="end">% / yr</InputAdornment> } }}
            error={!!e[px + 'stepUp']}
            helperText={e[px + 'stepUp'] ?? 'Contribution increases by this % each year'}
          />
        </Grid>
      )}

      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField
          label="Annual Return"
          value={p.rate}
          onChange={(ev) => p.onRate(ev.target.value)}
          fullWidth
          slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
          error={!!e[px + 'rate']}
          helperText={e[px + 'rate']}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField
          label="Duration"
          value={p.years}
          onChange={(ev) => p.onYears(ev.target.value)}
          fullWidth
          slotProps={{ input: { endAdornment: <InputAdornment position="end">years</InputAdornment> } }}
          error={!!e[px + 'years']}
          helperText={e[px + 'years']}
        />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <TextField
          label="Annual Fee (expense ratio)"
          value={p.fee}
          onChange={(ev) => p.onFee(ev.target.value)}
          fullWidth
          slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
          error={!!e[px + 'fee']}
          helperText={e[px + 'fee'] ?? 'e.g. 0.03 for a low-cost index fund. Leave blank for 0.'}
        />
      </Grid>

      <Grid size={{ xs: 12 }}>
        {p.onClear
          ? <ActionButtons primaryLabel="Calculate" onPrimary={p.onCalculate} onSecondary={p.onClear} />
          : <Button variant="contained" size="large" fullWidth onClick={p.onCalculate}>Calculate</Button>
        }
      </Grid>
    </Grid>
  );
}

// ---- Tab panel helper ----

function TabPanel({ value, index, children }: { value: number; index: number; children: React.ReactNode }) {
  return value === index ? <Box>{children}</Box> : null;
}

// ---- Main page ----

export default function CompoundingCalculatorPage() {
  const [activeTab, setActiveTab] = useState(0);
  const [printPending, setPrintPending] = useState(false);
  const savedExpandedRef = useRef<Set<number>>(new Set());

  // ---- Tab 0: One-Time ----
  const [ot_principal, setOtPrincipal] = useState('10000');
  const [ot_rate, setOtRate]           = useState(DEFAULT_RATE);
  const [ot_years, setOtYears]         = useState(DEFAULT_YEARS);
  const [ot_fee, setOtFee]             = useState(DEFAULT_FEE);
  const [ot_errors, setOtErrors]       = useState<Record<string, string>>({});
  const [ot_result, setOtResult]       = useState<CalcResult | null>(null);

  // ---- Tab 1: Monthly ----
  const [mo_principal, setMoPrincipal] = useState(DEFAULT_PRINCIPAL);
  const [mo_monthly, setMoMonthly]     = useState('500');
  const [mo_rate, setMoRate]           = useState(DEFAULT_RATE);
  const [mo_years, setMoYears]         = useState(DEFAULT_YEARS);
  const [mo_fee, setMoFee]             = useState(DEFAULT_FEE);
  const [mo_errors, setMoErrors]       = useState<Record<string, string>>({});
  const [mo_result, setMoResult]       = useState<CalcResult | null>(null);

  // ---- Tab 2: Step-up ----
  const [su_principal, setSuPrincipal] = useState(DEFAULT_PRINCIPAL);
  const [su_monthly, setSuMonthly]     = useState('500');
  const [su_stepUp, setSuStepUp]       = useState('5');
  const [su_rate, setSuRate]           = useState(DEFAULT_RATE);
  const [su_years, setSuYears]         = useState(DEFAULT_YEARS);
  const [su_fee, setSuFee]             = useState(DEFAULT_FEE);
  const [su_errors, setSuErrors]       = useState<Record<string, string>>({});
  const [su_result, setSuResult]       = useState<CalcResult | null>(null);

  // ---- Tab 3: Compare ----
  const [cmpA_mode, setCmpAMode]           = useState<ContribMode>('monthly');
  const [cmpA_principal, setCmpAPrincipal] = useState(DEFAULT_PRINCIPAL);
  const [cmpA_monthly, setCmpAMonthly]     = useState('500');
  const [cmpA_stepUp, setCmpAStepUp]       = useState(DEFAULT_STEP_UP);
  const [cmpA_rate, setCmpARate]           = useState(DEFAULT_RATE);
  const [cmpA_years, setCmpAYears]         = useState(DEFAULT_YEARS);
  const [cmpA_fee, setCmpAFee]             = useState(DEFAULT_FEE);

  const [cmpB_mode, setCmpBMode]           = useState<ContribMode>('monthly');
  const [cmpB_principal, setCmpBPrincipal] = useState(DEFAULT_PRINCIPAL);
  const [cmpB_monthly, setCmpBMonthly]     = useState('500');
  const [cmpB_stepUp, setCmpBStepUp]       = useState(DEFAULT_STEP_UP);
  const [cmpB_rate, setCmpBRate]           = useState('8');
  const [cmpB_years, setCmpBYears]         = useState(DEFAULT_YEARS);
  const [cmpB_fee, setCmpBFee]             = useState(DEFAULT_FEE);

  const [cmp_errors, setCmpErrors]         = useState<Record<string, string>>({});
  const [cmpA_result, setCmpAResult]       = useState<CalcResult | null>(null);
  const [cmpB_result, setCmpBResult]       = useState<CalcResult | null>(null);

  // ---- Print ----
  useEffect(() => {
    if (!printPending) return;
    setPrintPending(false);
    window.addEventListener('afterprint', () => {}, { once: true });
    window.print();
  }, [printPending]);

  // ---- Handlers: Tab 0 ----
  function handleOtCalculate() {
    const errs: Record<string, string> = {};
    validateCommon(ot_principal, ot_rate, ot_years, ot_fee, errs);
    const p = parseFloat(ot_principal);
    if (!ot_principal || isNaN(p) || p <= 0) errs.principal = 'Enter a valid investment amount.';
    setOtErrors(errs);
    if (Object.keys(errs).length) return;
    setOtResult(runEngine({
      principal: parseFloat(ot_principal),
      monthlyContribution: 0,
      stepUpPct: 0,
      annualReturnPct: parseFloat(ot_rate),
      years: parseInt(ot_years, 10),
      annualFeePct: ot_fee === '' ? 0 : parseFloat(ot_fee),
    }));
  }

  function handleOtClear() {
    setOtPrincipal('10000');
    setOtRate(DEFAULT_RATE);
    setOtYears(DEFAULT_YEARS);
    setOtFee(DEFAULT_FEE);
    setOtErrors({});
    setOtResult(null);
  }

  // ---- Handlers: Tab 1 ----
  function handleMoCalculate() {
    const errs: Record<string, string> = {};
    validateCommon(mo_principal, mo_rate, mo_years, mo_fee, errs);
    validateMonthly(mo_monthly, errs);
    setMoErrors(errs);
    if (Object.keys(errs).length) return;
    setMoResult(runEngine({
      principal: mo_principal === '' ? 0 : parseFloat(mo_principal),
      monthlyContribution: parseFloat(mo_monthly),
      stepUpPct: 0,
      annualReturnPct: parseFloat(mo_rate),
      years: parseInt(mo_years, 10),
      annualFeePct: mo_fee === '' ? 0 : parseFloat(mo_fee),
    }));
  }

  function handleMoClear() {
    setMoPrincipal(DEFAULT_PRINCIPAL);
    setMoMonthly('500');
    setMoRate(DEFAULT_RATE);
    setMoYears(DEFAULT_YEARS);
    setMoFee(DEFAULT_FEE);
    setMoErrors({});
    setMoResult(null);
  }

  // ---- Handlers: Tab 2 ----
  function handleSuCalculate() {
    const errs: Record<string, string> = {};
    validateCommon(su_principal, su_rate, su_years, su_fee, errs);
    validateMonthly(su_monthly, errs);
    validateStepUp(su_stepUp, errs);
    setSuErrors(errs);
    if (Object.keys(errs).length) return;
    setSuResult(runEngine({
      principal: su_principal === '' ? 0 : parseFloat(su_principal),
      monthlyContribution: parseFloat(su_monthly),
      stepUpPct: su_stepUp === '' ? 0 : parseFloat(su_stepUp),
      annualReturnPct: parseFloat(su_rate),
      years: parseInt(su_years, 10),
      annualFeePct: su_fee === '' ? 0 : parseFloat(su_fee),
    }));
  }

  function handleSuClear() {
    setSuPrincipal(DEFAULT_PRINCIPAL);
    setSuMonthly('500');
    setSuStepUp('5');
    setSuRate(DEFAULT_RATE);
    setSuYears(DEFAULT_YEARS);
    setSuFee(DEFAULT_FEE);
    setSuErrors({});
    setSuResult(null);
  }

  // ---- Handlers: Tab 3 (Compare) ----
  function buildParams(
    mode: ContribMode,
    principal: string,
    monthly: string,
    stepUp: string,
    rate: string,
    years: string,
    fee: string,
  ): EngineParams {
    return {
      principal: principal === '' ? 0 : parseFloat(principal),
      monthlyContribution: mode === 'one-time' ? 0 : (parseFloat(monthly) || 0),
      stepUpPct: mode === 'stepup' ? (stepUp === '' ? 0 : parseFloat(stepUp)) : 0,
      annualReturnPct: parseFloat(rate),
      years: parseInt(years, 10),
      annualFeePct: fee === '' ? 0 : parseFloat(fee),
    };
  }

  function validateScenario(
    mode: ContribMode,
    principal: string,
    monthly: string,
    stepUp: string,
    rate: string,
    years: string,
    fee: string,
    errs: Record<string, string>,
    px: string,
  ) {
    validateCommon(principal, rate, years, fee, errs, px);
    if (mode === 'one-time') {
      const p = parseFloat(principal);
      if (!principal || isNaN(p) || p <= 0) errs[px + 'principal'] = 'Enter a valid investment amount.';
    } else {
      validateMonthly(monthly, errs, px);
    }
    if (mode === 'stepup') validateStepUp(stepUp, errs, px);
  }

  function handleCompare() {
    const errs: Record<string, string> = {};
    validateScenario(cmpA_mode, cmpA_principal, cmpA_monthly, cmpA_stepUp, cmpA_rate, cmpA_years, cmpA_fee, errs, 'A_');
    validateScenario(cmpB_mode, cmpB_principal, cmpB_monthly, cmpB_stepUp, cmpB_rate, cmpB_years, cmpB_fee, errs, 'B_');
    setCmpErrors(errs);
    if (Object.keys(errs).length) return;
    setCmpAResult(runEngine(buildParams(cmpA_mode, cmpA_principal, cmpA_monthly, cmpA_stepUp, cmpA_rate, cmpA_years, cmpA_fee)));
    setCmpBResult(runEngine(buildParams(cmpB_mode, cmpB_principal, cmpB_monthly, cmpB_stepUp, cmpB_rate, cmpB_years, cmpB_fee)));
  }

  function handleCompareClear() {
    setCmpAMode('monthly');
    setCmpAPrincipal(DEFAULT_PRINCIPAL);
    setCmpAMonthly('500');
    setCmpAStepUp(DEFAULT_STEP_UP);
    setCmpARate(DEFAULT_RATE);
    setCmpAYears(DEFAULT_YEARS);
    setCmpAFee(DEFAULT_FEE);
    setCmpBMode('monthly');
    setCmpBPrincipal(DEFAULT_PRINCIPAL);
    setCmpBMonthly('500');
    setCmpBStepUp(DEFAULT_STEP_UP);
    setCmpBRate('8');
    setCmpBYears(DEFAULT_YEARS);
    setCmpBFee(DEFAULT_FEE);
    setCmpErrors({});
    setCmpAResult(null);
    setCmpBResult(null);
  }

  const hasCmpResults = cmpA_result !== null && cmpB_result !== null;

  // ---- Compare year-by-year table ----
  function CompareYearTable() {
    const [expanded, setExpanded] = useState<Set<number>>(new Set());
    if (!cmpA_result || !cmpB_result) return null;

    const years = cmpA_result.yearRows.length >= cmpB_result.yearRows.length
      ? cmpA_result.yearRows
      : cmpB_result.yearRows;

    function toggle(y: number) {
      setExpanded((prev) => { const n = new Set(prev); n.has(y) ? n.delete(y) : n.add(y); return n; });
    }

    return (
      <Paper sx={{ mt: 3 }}>
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography variant="h6">Year-by-Year Comparison</Typography>
        </Box>
        <TableContainer sx={{ maxHeight: 540, overflowX: 'auto' }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell>Year</TableCell>
                <TableCell align="right" sx={{ color: '#1565c0', fontWeight: 700 }}>Scenario A Balance</TableCell>
                <TableCell align="right" sx={{ color: '#6a1b9a', fontWeight: 700 }}>Scenario B Balance</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Difference (B − A)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {years.map((_, i) => {
                const a = cmpA_result!.yearRows[i];
                const b = cmpB_result!.yearRows[i];
                if (!a && !b) return null;
                const aBalance = a?.endBalance ?? 0;
                const bBalance = b?.endBalance ?? 0;
                const diff = bBalance - aBalance;
                const isExp = expanded.has(i + 1);

                // Build month count from whichever has more rows
                const months = (a?.months?.length ?? 0) >= (b?.months?.length ?? 0) ? (a?.months ?? []) : (b?.months ?? []);

                return (
                  <Fragment key={i + 1}>
                    <TableRow
                      onClick={() => toggle(i + 1)}
                      sx={{ bgcolor: 'action.selected', cursor: 'pointer', userSelect: 'none' }}
                    >
                      <TableCell sx={{ fontWeight: 700 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <ExpandMoreIcon sx={{ fontSize: 18, transform: isExp ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
                          {a?.calYear ?? b?.calYear}
                          <Typography variant="caption" sx={{ color: 'text.secondary', ml: 0.5 }}>Yr {i + 1}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>{a ? fmt(aBalance) : '—'}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#6a1b9a' }}>{b ? fmt(bBalance) : '—'}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: diff >= 0 ? '#2e7d32' : '#c62828' }}>
                        {diff >= 0 ? '+' : ''}{fmt(diff)}
                      </TableCell>
                    </TableRow>
                    {isExp && months.map((mo, mi) => {
                      const aMo = a?.months[mi];
                      const bMo = b?.months[mi];
                      return (
                        <TableRow key={mi} hover>
                          <TableCell sx={{ pl: 4, color: 'text.secondary' }}>{MONTHS_SHORT[mo.calMonth - 1]} {mo.calYear}</TableCell>
                          <TableCell align="right" sx={{ color: '#1565c0' }}>{aMo ? fmt(aMo.endBalance) : '—'}</TableCell>
                          <TableCell align="right" sx={{ color: '#6a1b9a' }}>{bMo ? fmt(bMo.endBalance) : '—'}</TableCell>
                          <TableCell align="right" sx={{ color: 'text.secondary' }}>
                            {aMo && bMo ? (() => { const d = bMo.endBalance - aMo.endBalance; return (d >= 0 ? '+' : '') + fmt(d); })() : '—'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    );
  }

  // ---- Mode label helper ----
  function modeLabel(m: ContribMode) {
    return m === 'one-time' ? 'One-Time' : m === 'monthly' ? 'Monthly' : 'Monthly + Step-up';
  }

  // ---- Render ----
  const anyResult = ot_result || mo_result || su_result;

  return (
    <PageContainer>
      <PageHeader
        title="Compounding Calculator"
        actions={(anyResult || hasCmpResults) ? (
          <Button variant="outlined" onClick={() => setPrintPending(true)} sx={{ ...printStyles.hide }}>
            Save as PDF
          </Button>
        ) : undefined}
      />
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
        Educational tool — results are hypothetical. Past returns do not predict future results.
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3, ...printStyles.hide }}>
        <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} variant="scrollable" scrollButtons="auto">
          <Tab label="One-Time" />
          <Tab label="Monthly" />
          <Tab label="Monthly + Step-up" />
          <Tab label="Compare" />
        </Tabs>
      </Box>

      {/* ---- Tab 0: One-Time ---- */}
      <TabPanel value={activeTab} index={0}>
        <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
          <Grid size={{ xs: 12, md: 4 }} sx={{ ...printStyles.hide }}>
            <Paper sx={{ p: { xs: 2, md: 3 } }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>One-Time Investment</Typography>
              <SingleForm
                mode="one-time"
                principal={ot_principal} monthly="" stepUp=""
                rate={ot_rate} years={ot_years} fee={ot_fee}
                errors={ot_errors}
                onPrincipal={setOtPrincipal} onMonthly={() => {}} onStepUp={() => {}}
                onRate={setOtRate} onYears={setOtYears} onFee={setOtFee}
                onCalculate={handleOtCalculate}
                onClear={handleOtClear}
              />
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 8 }} sx={{ ...printStyles.expandFull }}>
            {ot_result && (
              <Paper sx={{ p: { xs: 2, md: 3 } }}>
                <ResultSummary result={ot_result} label="One-Time Investment Results" />
                <Box sx={{ p: 2, backgroundColor: '#f3e5f5', borderRadius: 1, borderLeft: '4px solid #7b1fa2' }}>
                  <Typography variant="body2" sx={{ color: '#4a148c' }}>
                    You invested {fmt(ot_result.totalContributed)}. Compounding added {fmt(ot_result.totalGrowth)},{' '}
                    {ot_result.totalGrowth > ot_result.totalContributed
                      ? `more than ${(ot_result.totalGrowth / ot_result.totalContributed).toFixed(1)}× what you put in.`
                      : `${fmtPct((ot_result.totalGrowth / ot_result.totalContributed) * 100)} of what you put in.`}
                    {ot_result.totalFees > 0 && ` Fees reduced your balance by ${fmt(ot_result.totalFees)} (${fmtPct((ot_result.totalFees / (ot_result.finalBalance + ot_result.totalFees)) * 100)} of potential balance).`}
                  </Typography>
                </Box>
              </Paper>
            )}
          </Grid>
        </Grid>
        {ot_result && <YearTable yearRows={ot_result.yearRows} showFees={(ot_fee !== '' && parseFloat(ot_fee) > 0)} printPending={printPending} />}
      </TabPanel>

      {/* ---- Tab 1: Monthly ---- */}
      <TabPanel value={activeTab} index={1}>
        <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
          <Grid size={{ xs: 12, md: 4 }} sx={{ ...printStyles.hide }}>
            <Paper sx={{ p: { xs: 2, md: 3 } }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>Monthly Contributions</Typography>
              <SingleForm
                mode="monthly"
                principal={mo_principal} monthly={mo_monthly} stepUp=""
                rate={mo_rate} years={mo_years} fee={mo_fee}
                errors={mo_errors}
                onPrincipal={setMoPrincipal} onMonthly={setMoMonthly} onStepUp={() => {}}
                onRate={setMoRate} onYears={setMoYears} onFee={setMoFee}
                onCalculate={handleMoCalculate}
                onClear={handleMoClear}
              />
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 8 }} sx={{ ...printStyles.expandFull }}>
            {mo_result && (
              <Paper sx={{ p: { xs: 2, md: 3 } }}>
                <ResultSummary result={mo_result} label="Monthly Investment Results" />
                <Box sx={{ p: 2, backgroundColor: '#f3e5f5', borderRadius: 1, borderLeft: '4px solid #7b1fa2' }}>
                  <Typography variant="body2" sx={{ color: '#4a148c' }}>
                    You invested {fmt(mo_result.totalContributed)} over {mo_years} years. Compounding added {fmt(mo_result.totalGrowth)},{' '}
                    bringing your total to {fmt(mo_result.finalBalance)}.
                    {mo_result.totalFees > 0 && ` Fees cost you ${fmt(mo_result.totalFees)}.`}
                  </Typography>
                </Box>
              </Paper>
            )}
          </Grid>
        </Grid>
        {mo_result && <YearTable yearRows={mo_result.yearRows} showFees={(mo_fee !== '' && parseFloat(mo_fee) > 0)} printPending={printPending} />}
      </TabPanel>

      {/* ---- Tab 2: Step-up ---- */}
      <TabPanel value={activeTab} index={2}>
        <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
          <Grid size={{ xs: 12, md: 4 }} sx={{ ...printStyles.hide }}>
            <Paper sx={{ p: { xs: 2, md: 3 } }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>Monthly + Annual Step-up</Typography>
              <SingleForm
                mode="stepup"
                principal={su_principal} monthly={su_monthly} stepUp={su_stepUp}
                rate={su_rate} years={su_years} fee={su_fee}
                errors={su_errors}
                onPrincipal={setSuPrincipal} onMonthly={setSuMonthly} onStepUp={setSuStepUp}
                onRate={setSuRate} onYears={setSuYears} onFee={setSuFee}
                onCalculate={handleSuCalculate}
                onClear={handleSuClear}
              />
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 8 }} sx={{ ...printStyles.expandFull }}>
            {su_result && (
              <Paper sx={{ p: { xs: 2, md: 3 } }}>
                <ResultSummary result={su_result} label="Step-up Investment Results" />
                <Box sx={{ p: 2, backgroundColor: '#f3e5f5', borderRadius: 1, borderLeft: '4px solid #7b1fa2' }}>
                  <Typography variant="body2" sx={{ color: '#4a148c' }}>
                    By increasing your contribution {su_stepUp}% each year, you invested {fmt(su_result.totalContributed)} total.
                    Compounding added {fmt(su_result.totalGrowth)}, bringing your total to {fmt(su_result.finalBalance)}.
                  </Typography>
                </Box>
              </Paper>
            )}
          </Grid>
        </Grid>
        {su_result && <YearTable yearRows={su_result.yearRows} showFees={(su_fee !== '' && parseFloat(su_fee) > 0)} printPending={printPending} />}
      </TabPanel>

      {/* ---- Tab 3: Compare ---- */}
      <TabPanel value={activeTab} index={3}>
        <Grid container spacing={3} sx={{ alignItems: 'flex-start', mb: 3 }}>
          {/* Scenario A */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper sx={{ p: { xs: 2, md: 3 }, borderTop: '4px solid #1565c0' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Chip label="Scenario A" size="small" sx={{ backgroundColor: '#1565c0', color: '#fff', fontWeight: 700 }} />
                <FormControl size="small" sx={{ minWidth: 160 }}>
                  <InputLabel>Mode</InputLabel>
                  <Select<ContribMode> value={cmpA_mode} label="Mode" onChange={(e: SelectChangeEvent<ContribMode>) => setCmpAMode(e.target.value as ContribMode)}>
                    <MenuItem value="one-time">One-Time</MenuItem>
                    <MenuItem value="monthly">Monthly</MenuItem>
                    <MenuItem value="stepup">Monthly + Step-up</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              <SingleForm
                mode={cmpA_mode}
                principal={cmpA_principal} monthly={cmpA_monthly} stepUp={cmpA_stepUp}
                rate={cmpA_rate} years={cmpA_years} fee={cmpA_fee}
                errors={cmp_errors} prefix="A_"
                onPrincipal={setCmpAPrincipal} onMonthly={setCmpAMonthly} onStepUp={setCmpAStepUp}
                onRate={setCmpARate} onYears={setCmpAYears} onFee={setCmpAFee}
                onCalculate={handleCompare}
              />
            </Paper>
          </Grid>

          {/* Scenario B */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper sx={{ p: { xs: 2, md: 3 }, borderTop: '4px solid #6a1b9a' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Chip label="Scenario B" size="small" sx={{ backgroundColor: '#6a1b9a', color: '#fff', fontWeight: 700 }} />
                <FormControl size="small" sx={{ minWidth: 160 }}>
                  <InputLabel>Mode</InputLabel>
                  <Select<ContribMode> value={cmpB_mode} label="Mode" onChange={(e: SelectChangeEvent<ContribMode>) => setCmpBMode(e.target.value as ContribMode)}>
                    <MenuItem value="one-time">One-Time</MenuItem>
                    <MenuItem value="monthly">Monthly</MenuItem>
                    <MenuItem value="stepup">Monthly + Step-up</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              <SingleForm
                mode={cmpB_mode}
                principal={cmpB_principal} monthly={cmpB_monthly} stepUp={cmpB_stepUp}
                rate={cmpB_rate} years={cmpB_years} fee={cmpB_fee}
                errors={cmp_errors} prefix="B_"
                onPrincipal={setCmpBPrincipal} onMonthly={setCmpBMonthly} onStepUp={setCmpBStepUp}
                onRate={setCmpBRate} onYears={setCmpBYears} onFee={setCmpBFee}
                onCalculate={handleCompare}
              />
            </Paper>
          </Grid>
        </Grid>

        {/* Compare button at the bottom of the two inputs */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
          <ActionButtons primaryLabel="Compare Scenarios" onPrimary={handleCompare} onSecondary={handleCompareClear} />
        </Box>

        {/* Comparison results */}
        {hasCmpResults && cmpA_result && cmpB_result && (
          <>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <ResultSummary result={cmpA_result} label={`Scenario A — ${modeLabel(cmpA_mode)}`} color="#1565c0" />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <ResultSummary result={cmpB_result} label={`Scenario B — ${modeLabel(cmpB_mode)}`} color="#6a1b9a" />
              </Grid>
            </Grid>

            {/* Head-to-head comparison table */}
            <Paper sx={{ mt: 3 }}>
              <Box sx={{ p: 2, pb: 1 }}>
                <Typography variant="h6">Head-to-Head Comparison</Typography>
              </Box>
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}></TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>Scenario A</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#6a1b9a' }}>Scenario B</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Difference</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {[
                      {
                        label: 'Final Balance',
                        a: fmt(cmpA_result.finalBalance),
                        b: fmt(cmpB_result.finalBalance),
                        diff: cmpB_result.finalBalance - cmpA_result.finalBalance,
                        bold: true,
                      },
                      {
                        label: 'Total Contributed',
                        a: fmt(cmpA_result.totalContributed),
                        b: fmt(cmpB_result.totalContributed),
                        diff: cmpB_result.totalContributed - cmpA_result.totalContributed,
                      },
                      {
                        label: 'Total Growth',
                        a: fmt(cmpA_result.totalGrowth),
                        b: fmt(cmpB_result.totalGrowth),
                        diff: cmpB_result.totalGrowth - cmpA_result.totalGrowth,
                      },
                      {
                        label: 'Fees Paid',
                        a: cmpA_result.totalFees > 0 ? fmt(cmpA_result.totalFees) : '—',
                        b: cmpB_result.totalFees > 0 ? fmt(cmpB_result.totalFees) : '—',
                        diff: cmpB_result.totalFees - cmpA_result.totalFees,
                        invertColor: true,
                      },
                      {
                        label: 'Annualized Return (CAGR)',
                        a: fmtPct(cmpA_result.cagr),
                        b: fmtPct(cmpB_result.cagr),
                        diff: cmpB_result.cagr - cmpA_result.cagr,
                        pct: true,
                      },
                      {
                        label: 'Growth Multiple',
                        a: cmpA_result.totalContributed > 0 ? (cmpA_result.finalBalance / cmpA_result.totalContributed).toFixed(2) + '×' : '—',
                        b: cmpB_result.totalContributed > 0 ? (cmpB_result.finalBalance / cmpB_result.totalContributed).toFixed(2) + '×' : '—',
                        diff: cmpA_result.totalContributed > 0 && cmpB_result.totalContributed > 0
                          ? (cmpB_result.finalBalance / cmpB_result.totalContributed) - (cmpA_result.finalBalance / cmpA_result.totalContributed)
                          : null,
                        pct: false,
                        mult: true,
                      },
                    ].map(({ label, a, b, diff, bold, invertColor, pct, mult }) => {
                      const diffNum = typeof diff === 'number' ? diff : 0;
                      const hasDiff = diff !== null;
                      const isPositive = invertColor ? diffNum < 0 : diffNum > 0;
                      const diffStr = hasDiff
                        ? (diffNum >= 0 ? '+' : '') + (pct ? fmtPct(diffNum) : mult ? diffNum.toFixed(2) + '×' : fmt(diffNum))
                        : '—';
                      return (
                        <TableRow key={label} hover>
                          <TableCell sx={{ color: 'text.secondary', fontWeight: bold ? 700 : 400 }}>{label}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: bold ? 700 : 400 }}>{a}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: bold ? 700 : 400 }}>{b}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: bold ? 700 : 400, color: hasDiff && diffNum !== 0 ? (isPositive ? '#2e7d32' : '#c62828') : 'text.secondary' }}>
                            {diffStr}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>

            {/* Insight sentence */}
            <Box sx={{ mt: 2, p: 2, backgroundColor: '#f3e5f5', borderRadius: 1, borderLeft: '4px solid #7b1fa2' }}>
              <Typography variant="body2" sx={{ color: '#4a148c' }}>
                {(() => {
                  const diff = cmpB_result.finalBalance - cmpA_result.finalBalance;
                  const winner = diff > 0 ? 'B' : 'A';
                  const loser  = diff > 0 ? 'A' : 'B';
                  const absDiff = Math.abs(diff);
                  const pctDiff = Math.abs(diff) / Math.min(cmpA_result.finalBalance, cmpB_result.finalBalance) * 100;
                  return `Scenario ${winner} ends with ${fmt(absDiff)} (${pctDiff.toFixed(1)}%) more than Scenario ${loser}.`;
                })()}
              </Typography>
            </Box>

            <CompareYearTable />
          </>
        )}
      </TabPanel>
    </PageContainer>
  );
}
