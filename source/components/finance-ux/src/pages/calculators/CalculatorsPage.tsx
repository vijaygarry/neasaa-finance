import { useNavigate } from 'react-router-dom';
import { Grid, Card, CardActionArea, CardContent, Typography, Box } from '@mui/material';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import BarChartIcon from '@mui/icons-material/BarChart';
import HomeIcon from '@mui/icons-material/Home';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PageContainer from '../../components/layout/PageContainer';
import PageHeader from '../../components/layout/PageHeader';
import { ReactNode } from 'react';

type CalculatorEntry = {
  label: string;
  path: string;
  description: string;
  icon: ReactNode;
};

const calculators: CalculatorEntry[] = [
  {
    label: 'Loan Calculator',
    path: '/calculators/loan',
    description: 'Calculate monthly payments and total interest for personal and auto loans.',
    icon: <CreditCardIcon fontSize="large" />,
  },
  {
    label: 'Advanced Loan Calculator',
    path: '/calculators/advanced-loan',
    description: 'Detailed loan analysis with extra payments and a full amortization schedule.',
    icon: <BarChartIcon fontSize="large" />,
  },
  {
    label: 'Mortgage Calculator',
    path: '/calculators/mortgage',
    description: 'Estimate monthly mortgage payments including principal, interest, taxes, and insurance.',
    icon: <HomeIcon fontSize="large" />,
  },
  {
    label: 'Refinance Calculator',
    path: '/calculators/refinance',
    description: 'Compare your current mortgage against a refinanced loan to find potential savings.',
    icon: <CompareArrowsIcon fontSize="large" />,
  },
  {
    label: 'Compounding Calculator',
    path: '/calculators/compounding',
    description: 'See how investments grow over time with the power of compound interest.',
    icon: <TrendingUpIcon fontSize="large" />,
  },
];

export default function CalculatorsPage() {
  const navigate = useNavigate();

  return (
    <PageContainer>
      <PageHeader title="Calculators" />
      <Grid container spacing={3}>
        {calculators.map((calc) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={calc.path}>
            <Card
              sx={{
                height: '100%',
                background: 'linear-gradient(135deg, #1565c0 0%, #1e88e5 100%)',
                borderRadius: 3,
                color: 'white',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 8,
                },
              }}
            >
              <CardActionArea
                onClick={() => navigate(calc.path)}
                sx={{
                  height: '100%',
                  alignItems: 'flex-start',
                  '&:hover .MuiCardActionArea-focusHighlight': { opacity: 0.08 },
                }}
              >
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                    <Box sx={{ opacity: 0.9 }}>{calc.icon}</Box>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', lineHeight: 1.2 }}>
                      {calc.label}
                    </Typography>
                  </Box>
                  <Typography variant="body2" sx={{ opacity: 0.85, lineHeight: 1.6 }}>
                    {calc.description}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </PageContainer>
  );
}
