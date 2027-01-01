import { useState, useCallback, useEffect, Fragment } from 'react';
import PageContainer from '../../components/layout/PageContainer';
import PageHeader from '../../components/layout/PageHeader';
import {
  Box,
  Paper,
  Typography,
  Autocomplete,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  ToggleButton,
  ToggleButtonGroup,
  Button,
  IconButton,
  Collapse,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Divider,
  Alert,
  CircularProgress,
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { useSearchParams } from 'react-router-dom';
import { searchStocks, getStockOptions, refreshStockOptions, Stock, StockOptionsDto, ExpirationGroupDto } from '../../services/financeApi';
import { formatExpiryLabel, parseDateOnly, PERIODS, PERIOD_TO_API, Period } from '../../utils/dateUtils';
import { EarningsDateDto } from '../../services/financeApi';
import { formatCount } from '../../utils/numberUtils';
import EventBanner, { EventMarker } from '../../components/shared/EventBanner';

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = parseDateOnly(dateStr);
  return Math.max(0, Math.round((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}

function getEventsBeforeGroup(
  expirations: ExpirationGroupDto[],
  idx: number,
  earningsDates: EarningsDateDto[],
  dividendExDate: string | null,
): EventMarker[] {
  const current = expirations[idx];
  const prev = idx > 0 ? expirations[idx - 1] : null;
  const events: EventMarker[] = [];

  // All earnings dates that newly fall in (prevExpiry, currentExpiry]
  earningsDates
    .filter(e => e.date <= current.expirationDate && (!prev || e.date > prev.expirationDate))
    .forEach(e => events.push({
      type: 'earnings',
      label: e.fabricated ? 'Earnings (approx)' : 'Earnings',
      date: e.date,
    }));

  if (current.dividendBeforeExpiration && (!prev || !prev.dividendBeforeExpiration) && dividendExDate) {
    events.push({ type: 'dividend', label: 'Dividend Ex-Date', date: dividendExDate });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

interface OptionsPageProps {
  initialOptionType?: 'call' | 'put';
  pageTitle?: string;
}

export default function OptionsPage({ initialOptionType, pageTitle = 'Options Chain' }: OptionsPageProps = {}) {
  const [searchParams] = useSearchParams();
  const paramType = searchParams.get('type') === 'put' ? 'put' : 'call';
  const resolvedInitialType = initialOptionType ?? paramType;

  const [inputValue, setInputValue] = useState('');
  const [selectedOption, setSelectedOption] = useState<Stock | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [options, setOptions] = useState<Stock[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [period, setPeriod] = useState<Period>('3M');
  const [weeklyOptions, setWeeklyOptions] = useState(false);
  const [priceFrom, setPriceFrom] = useState('');
  const [priceTo, setPriceTo] = useState('');
  const [optionType, setOptionType] = useState<'call' | 'put'>(resolvedInitialType);

  useEffect(() => {
    if (!initialOptionType) {
      setOptionType(paramType);
    }
  }, [paramType, initialOptionType]);

  const paramSymbol = (searchParams.get('symbol') ?? '').toUpperCase();

  const [stockOptionsData, setStockOptionsData] = useState<StockOptionsDto | null>(null);
  const [currentSymbol, setCurrentSymbol] = useState('');
  const [fetchLoading, setFetchLoading] = useState(false);
  const [refreshLoading, setRefreshLoading] = useState(false);
  const [collapsedDates, setCollapsedDates] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');
  const [refreshInfo, setRefreshInfo] = useState('');

  const toggleExpiration = (date: string) => {
    setCollapsedDates(prev => {
      const next = new Set(prev);
      if (next.has(date)) next.delete(date); else next.add(date);
      return next;
    });
  };
  const collapseAll = () => setCollapsedDates(new Set(stockOptionsData?.expirations.map(e => e.expirationDate) ?? []));
  const expandAll  = () => setCollapsedDates(new Set());

  const handleInputChange = useCallback(async (
    _: React.SyntheticEvent,
    value: string,
    reason: string,
  ) => {
    if (!value.trim() && (reason === 'reset' || reason === 'blur')) return;
    setInputValue(value);
    if (!value.trim() || value.includes(' — ')) {
      if (!value.trim()) { setOptions([]); setSelectedOption(null); }
      return;
    }
    setSelectedOption(null);
    setSearchLoading(true);
    try {
      const results = await searchStocks(value);
      setOptions(results);
    } catch {
      setOptions([]);
    } finally {
      setSearchLoading(false);
    }
  }, []);

  async function fetchOptions(sym: string) {
    setRefreshInfo('');
    const from = priceFrom ? parseFloat(priceFrom) : undefined;
    const to   = priceTo   ? parseFloat(priceTo)   : undefined;

    if (priceFrom && isNaN(from!)) {
      setError('Price From must be a valid number.');
      return;
    }
    if (priceTo && isNaN(to!)) {
      setError('Price To must be a valid number.');
      return;
    }
    if (from != null && to != null && from > to) {
      setError('Price From must be less than Price To.');
      return;
    }

    setError('');
    setStockOptionsData(null);
    setCurrentSymbol('');
    setFetchLoading(true);
    try {
      const result = await getStockOptions({
        symbol: sym,
        period: PERIOD_TO_API[period],
        includeWeekly: weeklyOptions,
        priceFrom: from,
        priceTo: to,
        optionType: 'ALL',
      });
      setStockOptionsData(result);
      setCurrentSymbol(sym);
      setCollapsedDates(new Set());
    } catch (err: any) {
      const msg = err?.response?.data?.operationMessage ?? err?.message ?? 'Failed to load options data.';
      setError(msg);
    } finally {
      setFetchLoading(false);
    }
  }

  async function handleFetchLatest() {
    const sym = currentSymbol || inputValue.split(' — ')[0].trim().toUpperCase();
    if (!sym) {
      setError('Search for a stock first before fetching latest data.');
      return;
    }
    setError('');
    setRefreshInfo('');
    setRefreshLoading(true);
    try {
      const result = await refreshStockOptions(sym);
      setRefreshInfo(
        `Fetched from E*TRADE: ${result.expirationsProcessed} expiration(s), ` +
        `${result.contractsUpserted} contract(s), ${result.pricesUpdated} price(s) updated.`
      );
      // Re-load the options table with the fresh DB data
      await fetchOptions(sym);
    } catch (err: any) {
      const msg = err?.response?.data?.operationMessage ?? err?.message ?? 'Failed to fetch latest option data.';
      setError(msg);
    } finally {
      setRefreshLoading(false);
    }
  }

  useEffect(() => {
    if (!paramSymbol) return;
    setInputValue(paramSymbol);
    fetchOptions(paramSymbol);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramSymbol]);

  const handleChange = (_: React.SyntheticEvent, value: Stock | null) => {
    setSelectedOption(value);
    if (!value) {
      setStockOptionsData(null);
      setCurrentSymbol('');
      setError('');
      return;
    }
    setInputValue(`${value.symbol} — ${value.name}`);
    setDropdownOpen(false);
    fetchOptions(value.symbol);
  };

  const handleGo = () => {
    setError('');
    const raw = inputValue.trim();
    if (!raw) {
      setError('Please search for and select a stock.');
      return;
    }
    const sym = raw.split(' — ')[0].trim().toUpperCase();
    setDropdownOpen(false);
    fetchOptions(sym);
  };

  const expirations = stockOptionsData?.expirations ?? null;
  const displayedContracts = (exp: ExpirationGroupDto) =>
    optionType === 'call' ? (exp.calls ?? []) : (exp.puts ?? []);

  return (
    <PageContainer>
      <PageHeader title={pageTitle} />

      {/* Configuration Panel */}
      <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>

          {/* Stock search */}
          <Autocomplete
            size="small"
            sx={{ minWidth: 260 }}
            value={selectedOption}
            inputValue={inputValue}
            open={dropdownOpen}
            onOpen={() => setDropdownOpen(true)}
            onClose={() => setDropdownOpen(false)}
            options={options}
            loading={searchLoading}
            getOptionLabel={(option) => `${option.symbol} — ${option.name}`}
            filterOptions={(x) => x}
            onChange={handleChange}
            onInputChange={handleInputChange}
            noOptionsText="No results — try a symbol like AAPL"
            renderInput={(params) => (
              <TextField
                {...params}
                size="small"
                label="Search stock"
                placeholder="e.g. AAPL"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleGo();
                }}
              />
            )}
            renderOption={(props, option) => (
              <li {...props} key={option.symbol}>
                <Box sx={{ py: 0.5 }}>
                  <Typography variant="body1" sx={{ fontWeight: 'bold' }}>{option.symbol}</Typography>
                  <Typography variant="body2" color="text.secondary">{option.name}</Typography>
                </Box>
              </li>
            )}
          />

          {/* Period selector */}
          <FormControl size="small" sx={{ minWidth: 100 }}>
            <InputLabel>Period</InputLabel>
            <Select
              value={period}
              label="Period"
              onChange={e => setPeriod(e.target.value as Period)}
            >
              {PERIODS.map(p => (
                <MenuItem key={p} value={p}>{p}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Weekly options toggle */}
          <FormControlLabel
            control={
              <Switch
                checked={weeklyOptions}
                onChange={e => setWeeklyOptions(e.target.checked)}
                size="small"
              />
            }
            label={<Typography variant="body2">Weekly Options</Typography>}
          />

          {/* Price range */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <TextField
              size="small"
              label="Price From"
              value={priceFrom}
              onChange={e => setPriceFrom(e.target.value)}
              slotProps={{ htmlInput: { type: 'number', min: 0, step: 1 } }}
              sx={{ width: 115 }}
            />
            <Typography variant="body2" color="text.secondary">to</Typography>
            <TextField
              size="small"
              label="Price To"
              value={priceTo}
              onChange={e => setPriceTo(e.target.value)}
              slotProps={{ htmlInput: { type: 'number', min: 0, step: 1 } }}
              sx={{ width: 115 }}
            />
          </Box>

          {/* Option type toggle */}
          <ToggleButtonGroup
            value={optionType}
            exclusive
            onChange={(_, v) => { if (v) setOptionType(v); }}
            size="small"
          >
            <ToggleButton
              value="call"
              sx={{
                '&.Mui-selected': {
                  bgcolor: 'success.main',
                  color: 'white',
                  '&:hover': { bgcolor: 'success.dark' },
                },
              }}
            >
              Call
            </ToggleButton>
            <ToggleButton
              value="put"
              sx={{
                '&.Mui-selected': {
                  bgcolor: 'error.main',
                  color: 'white',
                  '&:hover': { bgcolor: 'error.dark' },
                },
              }}
            >
              Put
            </ToggleButton>
          </ToggleButtonGroup>

          {/* Go button */}
          <Button
            variant="contained"
            startIcon={fetchLoading ? <CircularProgress size={16} color="inherit" /> : <PlayArrowIcon />}
            onClick={handleGo}
            disabled={fetchLoading || refreshLoading}
          >
            Go
          </Button>

          {/* Fetch Latest button */}
          <Button
            variant="outlined"
            startIcon={refreshLoading ? <CircularProgress size={16} color="inherit" /> : undefined}
            onClick={handleFetchLatest}
            disabled={fetchLoading || refreshLoading}
          >
            {refreshLoading ? 'Fetching…' : 'Fetch Latest'}
          </Button>
        </Box>
      </Paper>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {refreshInfo && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setRefreshInfo('')}>
          {refreshInfo}
        </Alert>
      )}

      {/* Loading spinner */}
      {fetchLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Results */}
      {!fetchLoading && stockOptionsData !== null && (
        <>
          {/* Stock price banner */}
          <Paper elevation={1} sx={{ p: 3, mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                {stockOptionsData.symbol}
                {selectedOption?.name ? ` — ${selectedOption.name}` : ''}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip
                  label={`Type: ${optionType === 'call' ? 'Call' : 'Put'}`}
                  color={optionType === 'call' ? 'success' : 'error'}
                  size="small"
                />
                <Chip label={`Period: ${period}`} variant="outlined" size="small" />
                <Chip label={`Options: ${weeklyOptions ? 'Weekly + Monthly' : 'Monthly'}`} variant="outlined" size="small" />
                {(priceFrom || priceTo) && (
                  <Chip
                    label={`Strike: $${priceFrom || '0'} – $${priceTo || '∞'}`}
                    variant="outlined"
                    size="small"
                  />
                )}
              </Box>
            </Box>

            <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
              {stockOptionsData.currentPrice != null
                ? `$${stockOptionsData.currentPrice.toFixed(2)}`
                : '—'}
            </Typography>
          </Paper>

          {expirations === null || expirations.length === 0 ? (
            <Alert severity="info">
              No options found for the selected criteria. Try a longer period or enable weekly options.
            </Alert>
          ) : (
            <>
              {/* Expand / Collapse All toolbar */}
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mb: 1 }}>
                <Button size="small" variant="text" onClick={expandAll}>Expand All</Button>
                <Button size="small" variant="text" onClick={collapseAll}>Collapse All</Button>
              </Box>

              {expirations.map((exp, idx) => {
                const isCollapsed = collapsedDates.has(exp.expirationDate);
                const contracts = displayedContracts(exp);
                const dte = daysUntil(exp.expirationDate);
                const eventsForBlock = getEventsBeforeGroup(
                  expirations, idx,
                  stockOptionsData.earningsDates ?? [],
                  stockOptionsData.dividendExDate,
                );

                return (
                  <Fragment key={exp.expirationDate}>
                    {eventsForBlock.map(ev => (
                      <EventBanner key={ev.type} event={ev} />
                    ))}

                    <Paper elevation={2} sx={{ mb: 2, overflow: 'hidden' }}>
                      <Box
                        onClick={() => toggleExpiration(exp.expirationDate)}
                        sx={{
                          px: 1.5,
                          py: 1,
                          display: 'flex',
                          alignItems: 'center',
                          bgcolor: 'grey.100',
                          cursor: 'pointer',
                          userSelect: 'none',
                          '&:hover': { bgcolor: 'grey.200' },
                        }}
                      >
                        <IconButton size="small" sx={{ mr: 0.5 }}>
                          {isCollapsed ? <ExpandMoreIcon fontSize="small" /> : <ExpandLessIcon fontSize="small" />}
                        </IconButton>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                          {formatExpiryLabel(exp.expirationDate)}&nbsp;
                          ({exp.frequency === 'WEEKLY' ? 'W' : 'M'})
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                          (expires in {dte} day{dte !== 1 ? 's' : ''})
                        </Typography>
                      </Box>

                      <Collapse in={!isCollapsed}>
                        <Divider />
                        {contracts.length === 0 ? (
                          <Box sx={{ p: 2 }}>
                            <Typography variant="body2" color="text.secondary">
                              No {optionType} contracts for this expiration.
                            </Typography>
                          </Box>
                        ) : (
                          <TableContainer>
                            <Table size="small" sx={{ minWidth: 900 }}>
                              <TableHead>
                                <TableRow sx={{ bgcolor: 'grey.50' }}>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Strike</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Last</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Open Int.</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Volume</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>IV</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Bid</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Ask</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Change</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Chg %</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Delta</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Gamma</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Theta</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Vega</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Rho</TableCell>
                                  <TableCell sx={{ fontWeight: 'bold' }}>Symbol</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {contracts.map(contract => (
                                  <TableRow
                                    key={contract.contractId}
                                    sx={{ '&:hover': { bgcolor: 'action.hover' } }}
                                  >
                                    <TableCell align="right">
                                      <Typography variant="body2">${contract.strikePrice.toFixed(2)}</Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.optionPrice != null ? `$${contract.optionPrice.toFixed(2)}` : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.openInterest != null ? formatCount(contract.openInterest) : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.volume != null ? formatCount(contract.volume) : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.iv != null ? `${(contract.iv * 100).toFixed(1)}%` : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.bid != null ? `$${contract.bid.toFixed(2)}` : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.ask != null ? `$${contract.ask.toFixed(2)}` : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2" sx={{ color: contract.change != null ? (contract.change >= 0 ? 'success.main' : 'error.main') : 'inherit' }}>
                                        {contract.change != null ? `${contract.change >= 0 ? '+' : ''}${contract.change.toFixed(2)}` : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2" sx={{ color: contract.changePercent != null ? (contract.changePercent >= 0 ? 'success.main' : 'error.main') : 'inherit' }}>
                                        {contract.changePercent != null ? `${contract.changePercent >= 0 ? '+' : ''}${contract.changePercent.toFixed(2)}%` : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.delta != null ? contract.delta.toFixed(4) : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.gamma != null ? contract.gamma.toFixed(4) : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.theta != null ? contract.theta.toFixed(4) : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.vega != null ? contract.vega.toFixed(4) : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        {contract.rho != null ? contract.rho.toFixed(4) : '—'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell>
                                      <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                                        {contract.optionSymbol}
                                      </Typography>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        )}
                      </Collapse>
                    </Paper>
                  </Fragment>
                );
              })}

              {/* Events that fall after the last expiration */}
              {(() => {
                const lastExp = expirations[expirations.length - 1];
                const trailing: EventMarker[] = [];
                (stockOptionsData.earningsDates ?? [])
                  .filter(e => e.date > lastExp.expirationDate)
                  .forEach(e => trailing.push({
                    type: 'earnings',
                    label: e.fabricated ? 'Earnings (approx)' : 'Earnings',
                    date: e.date,
                  }));
                if (!lastExp.dividendBeforeExpiration && stockOptionsData.dividendExDate) {
                  trailing.push({ type: 'dividend', label: 'Dividend Ex-Date', date: stockOptionsData.dividendExDate });
                }
                return trailing.map(ev => <EventBanner key={ev.type} event={ev} />);
              })()}
            </>
          )}
        </>
      )}
    </PageContainer>
  );
}
