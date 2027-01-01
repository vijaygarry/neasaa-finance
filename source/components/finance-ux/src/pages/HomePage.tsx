import { Typography, Grid, Card, CardContent } from '@mui/material';
import PageContainer from '../components/layout/PageContainer';
import PageHeader from '../components/layout/PageHeader';

const summaryCards = [
  { label: 'Total Balance', value: '$0.00' },
  { label: 'Income (Month)', value: '$0.00' },
  { label: 'Expenses (Month)', value: '$0.00' },
];

export default function HomePage() {
  return (
    <PageContainer>
      <PageHeader title="Financial Dashboard" />
      <Grid container spacing={3}>
        {summaryCards.map((card) => (
          <Grid size={{ xs: 12, sm: 4 }} key={card.label}>
            <Card>
              <CardContent>
                <Typography color="text.secondary">{card.label}</Typography>
                <Typography variant="h5">{card.value}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </PageContainer>
  );
}