import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme';
import MainLayout from './layouts/MainLayout';
import HomePage from './pages/HomePage';
import StockDetailsPage from './pages/options/StockDetailsPage';
import OptionsPage from './pages/options/OptionsPage';
import CoveredCallStrategyPage from './pages/options/CoveredCallStrategyPage';
import CashSecuredPutStrategyPage from './pages/options/CashSecuredPutStrategyPage';
import AccountPositionPage from './pages/accounts/AccountPositionPage';
import AccountTransactionsPage from './pages/accounts/AccountTransactionsPage';
import LoanCalculatorPage from './pages/calculators/LoanCalculatorPage';
import MortgageCalculatorPage from './pages/calculators/MortgageCalculatorPage';
import AdvancedLoanCalculatorPage from './pages/calculators/AdvancedLoanCalculatorPage';
import CompoundingCalculatorPage from './pages/calculators/CompoundingCalculatorPage';
import RefinanceCalculatorPage from './pages/calculators/RefinanceCalculatorPage';
import CalculatorsPage from './pages/calculators/CalculatorsPage';
import { AccountProvider } from './context/AccountContext';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AccountProvider>
        <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/stock-details" element={<StockDetailsPage />} />
            <Route path="/options" element={<OptionsPage />} />
            <Route path="/covered-call-strategy" element={<CoveredCallStrategyPage />} />
            <Route path="/cash-secured-put-strategy" element={<CashSecuredPutStrategyPage />} />
            <Route path="/accounts" element={<Navigate to="/accounts/positions" replace />} />
            <Route path="/accounts/positions" element={<AccountPositionPage />} />
            <Route path="/accounts/transactions" element={<AccountTransactionsPage />} />
            <Route path="/calculators" element={<CalculatorsPage />} />
            <Route path="/calculators/loan" element={<LoanCalculatorPage />} />
            <Route path="/calculators/mortgage" element={<MortgageCalculatorPage />} />
            <Route path="/calculators/advanced-loan" element={<AdvancedLoanCalculatorPage />} />
            <Route path="/calculators/refinance" element={<RefinanceCalculatorPage />} />
            <Route path="/calculators/compounding" element={<CompoundingCalculatorPage />} />
          </Route>
        </Routes>
        </BrowserRouter>
      </AccountProvider>
    </ThemeProvider>
  );
}

export default App;