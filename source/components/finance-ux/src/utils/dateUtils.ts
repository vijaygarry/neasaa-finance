const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// Parses a YYYY-MM-DD string as a local-time Date, avoiding the UTC-midnight shift
// that new Date('YYYY-MM-DD') causes (parsed as UTC, displayed one day behind in
// negative-offset timezones like US Eastern).
export function parseDateOnly(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatDateOnly(dateStr: string): string {
  if (!dateStr) return '—';
  const d = parseDateOnly(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mmm = MONTHS[d.getMonth()];
  const yyyy = d.getFullYear();
  return `${dd}-${mmm}-${yyyy}`;
}

export function formatExpiryLabel(dateStr: string): string {
  if (!dateStr) return '';
  return parseDateOnly(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mmm = MONTHS[d.getMonth()];
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}-${mmm}-${yyyy} ${hh}:${min}:${ss}`;
}

export const PERIODS = ['1M', '3M', '6M', '1Y'] as const;
export type Period = typeof PERIODS[number];

export const PERIOD_DAYS: Record<Period, number> = {
  '1M': 31,
  '3M': 92,
  '6M': 183,
  '1Y': 366,
};

export const PERIOD_TO_API: Record<Period, string> = {
  '1M': 'ONE_MONTH',
  '3M': 'THREE_MONTHS',
  '6M': 'SIX_MONTHS',
  '1Y': 'ONE_YEAR',
};
