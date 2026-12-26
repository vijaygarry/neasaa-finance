import apiClient from './apiClient';

// Common response wrapper — update here if backend envelope changes
type ApiResponse<T> = { operationMessage: string | null } & T;

// ── Stock ─────────────────────────────────────────────────────────────────────

export interface Stock {
  symbol: string;
  name: string;
  type: string;
}

export const searchStocks = async (query: string): Promise<Stock[]> => {
  const { data } = await apiClient.post<ApiResponse<{ stockList: Stock[] }>>(
    '/api/stocks/search',
    { query }
  );
  return data.stockList ?? [];
};

// ── Accounts ──────────────────────────────────────────────────────────────────

export interface AccountDto {
  accountId: number;
  accountName: string;
  accountNumber: string;
  platformName: string;
  accountType: string | null;
  currentBalance: number | null;
}

export interface PositionDto {
  positionId: number;
  accountNumber: string;
  symbol: string;
  description: string;
  quantity: number;
  lastPrice: number | null;
  lastPriceChange: number | null;
  marketValue: number | null;
  costBasis: number | null;
  avgCostBasis: number | null;
  totalGlDollar: number | null;
  totalGlPct: number | null;
  todaysGlDollar: number | null;
  todaysGlPct: number | null;
  pctOfAccount: number | null;
  assetType: string;
}

export interface TransactionDto {
  txnId: number;
  accountNumber: string;
  runDate: string;
  action: string;
  symbol: string;
  description: string;
  securityType: string;
  quantity: number | null;
  price: number | null;
  commission: number | null;
  fees: number | null;
  accruedInterest: number | null;
  amount: number | null;
  settlementDate: string | null;
}

// ── Account Snapshot ──────────────────────────────────────────────────────────

export interface AccountSnapshotItemDto {
  symbol: string;
  optionSymbol: string | null;
  description: string;
  quantity: number | null;
  lastPrice: number | null;
  lastPriceChange: number | null;
  currentValue: number | null;
  averageCostBasis: number | null;
  totalCostBasis: number | null;
  todayGainLoss: number | null;
  dailyGainLossPercent: number | null;
  totalGainLoss: number | null;
  totalGainLossPercent: number | null;
  percentOfAccount: number | null;
}

export interface AccountSnapshotResponseDto {
  snapshotDate: string | null;
  positions: AccountSnapshotItemDto[];
}

export const getAccountSnapshotDates = async (accountId: number): Promise<string[]> => {
  const { data } = await apiClient.get<ApiResponse<{ snapshotDates: string[] }>>(
    '/api/account/snapshot-dates',
    { params: { accountId: String(accountId) } }
  );
  return data.snapshotDates ?? [];
};

export const getAccountSnapshot = async (
  accountId: number,
  selectedDate: string | null
): Promise<AccountSnapshotResponseDto> => {
  const params: Record<string, string> = { accountId: String(accountId) };
  if (selectedDate) params.selectedDate = selectedDate;
  const { data } = await apiClient.get<ApiResponse<AccountSnapshotResponseDto>>(
    '/api/account/snapshot',
    { params }
  );
  return { snapshotDate: data.snapshotDate ?? null, positions: data.positions ?? [] };
};

export const getAccountList = async (): Promise<AccountDto[]> => {
  const { data } = await apiClient.get<ApiResponse<{ accounts: AccountDto[] }>>(
    '/api/account/list'
  );
  return data.accounts ?? [];
};

export const saveAccount = async (
  accountName: string,
  accountNumber: string,
  platformName: string
): Promise<{ accountId: number }> => {
  const { data } = await apiClient.post<ApiResponse<{ accountId: number }>>(
    '/api/accounts/save',
    { accountName, accountNumber, platformName }
  );
  return { accountId: data.accountId };
};

export const importAccountCsv = async (
  accountId: number,
  accountCsvFile: File,
  csvType: 'POSITIONS' | 'TRANSACTIONS'
): Promise<{ recordsProcessed: number }> => {
  const form = new FormData();
  form.append('accountId', String(accountId));
  form.append('accountCsvFile', accountCsvFile);
  const endpoint = csvType === 'POSITIONS'
    ? '/api/account/uploadsnapshot'
    : '/api/account/uploadtransactions';
  const { data } = await apiClient.post<ApiResponse<{ recordsProcessed: number }>>(
    endpoint,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return { recordsProcessed: data.recordsProcessed };
};

export const getAccountPositions = async (accountNumber: string): Promise<PositionDto[]> => {
  const { data } = await apiClient.post<ApiResponse<{ positions: PositionDto[] }>>(
    '/api/accounts/positions',
    { accountNumber }
  );
  return data.positions ?? [];
};

export const getAccountTransactions = async (accountNumber: string): Promise<TransactionDto[]> => {
  const { data } = await apiClient.post<ApiResponse<{ transactions: TransactionDto[] }>>(
    '/api/accounts/transactions',
    { accountNumber }
  );
  return data.transactions ?? [];
};

