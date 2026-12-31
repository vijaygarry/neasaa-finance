import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme';
import MainLayout from './layouts/MainLayout';
import HomePage from './pages/HomePage';
import StockDetailsPage from './pages/StockDetailsPage';
import OptionsPage from './pages/OptionsPage';
import CoveredCallStrategyPage from './pages/CoveredCallStrategyPage';
import CashSecuredPutStrategyPage from './pages/CashSecuredPutStrategyPage';
import AccountPositionPage from './pages/AccountPositionPage';
import AccountTransactionsPage from './pages/AccountTransactionsPage';
import LoanCalculatorPage from './pages/LoanCalculatorPage';
import MortgageCalculatorPage from './pages/MortgageCalculatorPage';
import AdvancedLoanCalculatorPage from './pages/AdvancedLoanCalculatorPage';
import CompoundingCalculatorPage from './pages/CompoundingCalculatorPage';
import RefinanceCalculatorPage from './pages/RefinanceCalculatorPage';
import CalculatorsPage from './pages/CalculatorsPage';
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