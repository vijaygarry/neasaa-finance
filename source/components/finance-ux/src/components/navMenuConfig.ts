type SubMenuItem = { label: string; path: string };

export type NavItem =
  | { label: string; path: string }
  | { label: string; paths: SubMenuItem[] };

export const navItems: NavItem[] = [
  { label: 'Stocks', path: '/stock-details' },
  { label: 'Options', paths: [
    { label: 'Option Chain', path: '/options?type=call' },
    { label: 'Covered Call Strategy', path: '/covered-call-strategy' },
    { label: 'Cash Secured Put Strategy', path: '/cash-secured-put-strategy' },
  ]},
  { label: 'Accounts', paths: [
    { label: 'Positions', path: '/accounts/positions' },
    { label: 'Transaction History', path: '/accounts/transactions' },
  ]},
  { label: 'Calculators', paths: [
    { label: 'All Calculators', path: '/calculators' },
    { label: 'Loan Calculator', path: '/calculators/loan' },
    { label: 'Advanced Loan Calculator', path: '/calculators/advanced-loan' },
    { label: 'Mortgage Calculator', path: '/calculators/mortgage' },
    { label: 'Refinance Calculator', path: '/calculators/refinance' },
    { label: 'Compounding Calculator', path: '/calculators/compounding' },
  ]},
];
