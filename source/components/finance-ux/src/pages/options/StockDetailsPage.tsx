import { useState, useCallback } from 'react';
import {
  Box, Typography, Autocomplete, TextField, Paper, Button, Alert, CircularProgress,
} from '@mui/material';
import PageContainer from '../../components/layout/PageContainer';
import PageHeader from '../../components/layout/PageHeader';
import ArrowDropUpIcon from '@mui/icons-material/ArrowDropUp';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CallMadeIcon from '@mui/icons-material/CallMade';
import InfoTooltip from '../../components/shared/InfoTooltip';
import { useNavigate } from 'react-router-dom';
import { searchStocks, getStockDetails, refreshStockData, Stock, StockDetailsDto } from '../../services/financeApi';
import RefreshIcon from '@mui/icons-material/Refresh';
import { formatDateOnly, formatDateTime } from '../../utils/dateUtils';
import { formatNumber } from '../../utils/numberUtils';

interface DataRowProps {
  label: string;
  value: string | number;
  highlight?: boolean;
}

function DataRow({ label, value, highlight }: DataRowProps) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75 }}>
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          fontWeight: highlight ? 600 : 500,
          color: highlight ? 'text.primary' : 'text.primary',
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

export default function StockDetailsPage() {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const [selectedOption, setSelectedOption] = useState<Stock | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [options, setOptions] = useState<Stock[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [refreshLoading, setRefreshLoading] = useState(false);
  const [selected, setSelected] = useState<StockDetailsDto | null | 'not-found'>(null);
  const [error, setError] = useState('');
  const [refreshMessage, setRefreshMessage] = useState('');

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

  const fetchStockDetails = useCallback(async (symbol: string) => {
    setError('');
    setSelected(null);
    setDetailLoading(true);
    try {
      const result = await getStockDetails(symbol);
      setSelected(result);
      const displayName = result.displayName ?? result.name;
      const opt: Stock = { symbol: result.symbol, name: displayName, type: result.assetType ?? '' };
      setSelectedOption(opt);
      setInputValue(`${result.symbol} — ${displayName}`);
      setOptions(prev => prev.some(o => o.symbol === result.symbol) ? prev : [opt, ...prev]);
    } catch (e: any) {
      const msg: string = e?.message ?? '';
      if (msg.toLowerCase().includes('not found')) {
        setSelected('not-found');
      } else {
        setError(msg || 'Failed to load stock details. Please try again.');
      }
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // Case 1: user picks from the suggestion dropdown — auto-submit immediately
  const handleChange = (_: React.SyntheticEvent, value: Stock | null) => {
    setSelectedOption(value);
    if (!value) {
      setSelected(null);
      setError('');
      return;
    }
    fetchStockDetails(value.symbol);
  };

  // Cases 2 & 3: Enter key or Go button — look up from whatever is typed
  const doLookup = useCallback(() => {
    const raw = inputValue.trim();
    if (!raw) {
      setError('Please search for and select a stock.');
      return;
    }
    const sym = raw.split(' — ')[0].trim().toUpperCase();
    setDropdownOpen(false);
    fetchStockDetails(sym);
  }, [inputValue, fetchStockDetails]);

  const currentSymbol = selected !== null && selected !== 'not-found' ? selected.symbol : null;

  const handleFetchLatest = useCallback(async () => {
    if (!currentSymbol) return;
    setError('');
    setRefreshMessage('');
    setRefreshLoading(true);
    try {
      await refreshStockData(currentSymbol);
      const updated = await getStockDetails(currentSymbol);
      setSelected(updated);
      setRefreshMessage(`Price data refreshed for ${currentSymbol}.`);
    } catch (e: any) {
      setError(e?.message || 'Failed to fetch latest data. Please try again.');
    } finally {
      setRefreshLoading(false);
    }
  }, [currentSymbol]);

  const detail = selected !== null && selected !== 'not-found' ? selected : null;
  const changeValue = detail?.price?.marketChange ?? 0;
  const isPositive = changeValue >= 0;
  const changeColor = isPositive ? 'success.main' : 'error.main';

  return (
    <PageContainer>
      <PageHeader title="Stock Details" />

      <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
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
                  if (e.key === 'Enter') doLookup();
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
          <Button
            variant="contained"
            startIcon={<PlayArrowIcon />}
            onClick={doLookup}
            disabled={detailLoading || refreshLoading}
          >
            Go
          </Button>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleFetchLatest}
            disabled={!currentSymbol || refreshLoading || detailLoading}
          >
            {refreshLoading ? 'Fetching…' : 'Fetch latest'}
          </Button>
        </Box>
      </Paper>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {refreshMessage && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setRefreshMessage('')}>
          {refreshMessage}
        </Alert>
      )}

      {selected === 'not-found' && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Information not found for the selected stock.
        </Alert>
      )}

      {detailLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {detail && (
        <Box sx={{ mt: 3 }}>
          {/* Price Card */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                {detail.symbol} - {detail.displayName ?? detail.name}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  size="small"
                  variant="outlined"
                  color="success"
                  endIcon={<CallMadeIcon fontSize="small" />}
                  onClick={() => navigate(`/options?type=call&symbol=${detail.symbol}`)}
                >
                  Call Option Chain
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  endIcon={<CallMadeIcon fontSize="small" />}
                  onClick={() => navigate(`/options?type=put&symbol=${detail.symbol}`)}
                >
                  Put Option Chain
                </Button>
              </Box>
            </Box>

            {detail.price ? (
              <>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    ${(detail.price.currentPrice ?? 0).toFixed(2)}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    {isPositive
                      ? <ArrowDropUpIcon sx={{ color: changeColor, fontSize: 32 }} />
                      : <ArrowDropDownIcon sx={{ color: changeColor, fontSize: 32 }} />
                    }
                    <Typography variant="h6" sx={{ fontWeight: 500, color: changeColor }}>
                      {isPositive ? '+' : ''}{(detail.price.marketChange ?? 0).toFixed(2)}
                    </Typography>
                    <Typography variant="h6" sx={{ ml: 1, fontWeight: 500, color: changeColor }}>
                      ({isPositive ? '+' : ''}{(detail.price.marketChangePercent ?? 0).toFixed(2)}%)
                    </Typography>
                  </Box>
                </Box>

                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                  Last updated {formatDateTime(detail.lastUpdated ?? '')}
                </Typography>
              </>
            ) : (
              <Typography color="text.secondary" sx={{ mb: 1.5 }}>
                No price data available.
              </Typography>
            )}

            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
              <Typography variant="caption" color="text.secondary">
                {detail.assetType}
              </Typography>
              <Typography variant="caption" color="text.secondary">•</Typography>
              <Typography variant="caption" color="text.secondary">
                {detail.industry}
              </Typography>
            </Box>
          </Paper>

          {/* Trading Data */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
              Trading Data
            </Typography>
            {detail.price ? (
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                <Box>
                  <DataRow
                    label="Day's Range"
                    value={`${(detail.price.dayLow ?? 0).toFixed(2)} - ${(detail.price.dayHigh ?? 0).toFixed(2)}`}
                  />
                  <DataRow
                    label="52 Week Range"
                    value={`${(detail.price.week52Low ?? 0).toFixed(2)} - ${(detail.price.week52High ?? 0).toFixed(2)}`}
                  />
                  <DataRow label="Previous Close" value={`$${(detail.price.previousClose ?? 0).toFixed(2)}`} />
                  <DataRow label="Open" value={`$${(detail.price.marketOpen ?? 0).toFixed(2)}`} />
                  <DataRow
                    label="Bid"
                    value={`${(detail.price.bid ?? 0).toFixed(2)} x ${detail.price.bidSize ?? 0}`}
                  />
                  <DataRow
                    label="Ask"
                    value={`${(detail.price.ask ?? 0).toFixed(2)} x ${detail.price.askSize ?? 0}`}
                  />
                </Box>
                <Box>
                  <DataRow
                    label="50 Day Average"
                    value={`${(detail.price.fiftyDayAverage ?? 0).toFixed(2)} (${isPositive ? '+' : ''}${(detail.price.fiftyDayAverageChange ?? 0).toFixed(2)})`}
                  />
                  <DataRow
                    label="200 Day Average"
                    value={`${(detail.price.twoHundredDayAverage ?? 0).toFixed(2)} (${(detail.price.twoHundredDayAverageChange ?? 0) >= 0 ? '+' : ''}${(detail.price.twoHundredDayAverageChange ?? 0).toFixed(2)})`}
                  />
                  <DataRow label="Volume" value={formatNumber(detail.price.volume ?? 0)} />
                  <DataRow label="Avg. 10 Days Volume" value={formatNumber(detail.price.avgDailyVolume10Day ?? 0)} />
                  <DataRow label="Avg. 3 Month Volume" value={formatNumber(detail.price.avgDailyVolume3Month ?? 0)} />
                  <DataRow label="Market Cap" value={formatNumber(detail.price.marketCap ?? 0)} />
                </Box>
              </Box>
            ) : (
              <Typography color="text.secondary">No price data available.</Typography>
            )}
          </Paper>

          {/* Fundamentals */}
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
              Fundamentals
            </Typography>
            {detail.fundamentals ? (
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                <Box>
                  <DataRow
                    label="P/E (TTM)"
                    value={(detail.fundamentals.peTtm ?? 0) > 0 ? (detail.fundamentals.peTtm ?? 0).toFixed(2) : '—'}
                  />
                  <DataRow
                    label="P/E (Forward)"
                    value={(detail.fundamentals.peFtm ?? 0) > 0 ? (detail.fundamentals.peFtm ?? 0).toFixed(2) : '—'}
                  />
                  <DataRow
                    label="Dividend Rate"
                    value={(detail.fundamentals.dividendRate ?? 0) > 0 ? `$${(detail.fundamentals.dividendRate ?? 0).toFixed(2)}` : '—'}
                  />
                  <DataRow
                    label="Dividend Yield"
                    value={(detail.price?.dividendYield ?? 0) > 0 ? `${(detail.price?.dividendYield ?? 0).toFixed(2)}%` : '—'}
                  />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                        Dividend Ex Date
                      </Typography>
                      <InfoTooltip text="The ex-dividend date is the cut-off day that determines whether an investor is entitled to a company's upcoming dividend payment. If you buy a stock on or after this date, you will not receive the dividend; if you buy before it, you are eligible to receive it." />
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.primary' }}>
                      {formatDateOnly(detail.fundamentals.dividendExDate ?? '')}
                    </Typography>
                  </Box>
                  <DataRow
                    label="Dividend Pay Date"
                    value={formatDateOnly(detail.fundamentals.dividendPayDate ?? '')}
                  />
                </Box>
                <Box>
                  <DataRow
                    label="Next Earnings Date"
                    value={formatDateOnly(detail.fundamentals.nextEarningsDate ?? '')}
                  />
                  <DataRow
                    label="Earnings Start Date"
                    value={formatDateOnly(detail.fundamentals.earningsStartDate ?? '')}
                  />
                  <DataRow
                    label="Earnings End Date"
                    value={formatDateOnly(detail.fundamentals.earningsEndDate ?? '')}
                  />
                  <DataRow
                    label="Avg. Analyst Rating"
                    value={(detail.fundamentals.averageAnalystRating ?? 0) > 0 ? (detail.fundamentals.averageAnalystRating ?? 0).toFixed(1) : '—'}
                  />
                  <DataRow
                    label="Analyst Rating"
                    value={detail.fundamentals.analystRatingLevel ?? '—'}
                  />
                  <DataRow
                    label="1Y Price Target"
                    value={(detail.fundamentals.oneYearPriceTarget ?? 0) > 0 ? `$${(detail.fundamentals.oneYearPriceTarget ?? 0).toFixed(2)}` : '—'}
                  />
                </Box>
              </Box>
            ) : (
              <Typography color="text.secondary">No fundamentals data available.</Typography>
            )}
          </Paper>
        </Box>
      )}
    </PageContainer>
  );
}
