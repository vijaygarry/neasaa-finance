# Calculators

## Overview

The **Calculators** section is accessible from the main navigation header. It provides standalone financial calculation tools that run entirely in the browser — no backend or database required. Each calculator is reachable via the **Calculators** dropdown menu.

Source files live under [source/components/finance-ux/src/pages/](../source/components/finance-ux/src/pages/). Each calculator is a dedicated page component routed through [App.tsx](../source/components/finance-ux/src/App.tsx).

---

## Mortgage Calculator

**Route:** `/calculators/mortgage`  
**Source:** [MortgageCalculatorPage.tsx](../source/components/finance-ux/src/pages/MortgageCalculatorPage.tsx)

### Purpose

Calculates monthly mortgage payments and produces a full amortization schedule for a fixed-rate home loan.

> This calculator provides informational estimates only. It does not account for taxes, insurance, HOA fees, or other costs. It is not financial advice.

### Input Fields

| Field | Description | Default | Validation |
|-------|-------------|---------|------------|
| Home Price | Total purchase price of the home | — | Required, > 0 |
| Down Payment | Amount paid upfront. Shows the % of home price inline as you type. | — | Required, ≥ 0, ≤ Home Price |
| Interest Rate | Annual interest rate. | 6% | Required, 0–100 |
| Loan Term | Length of the loan in years. | 30 years | Required, positive whole number |
| Start Month | Month the first payment is due. | Current month | Required |
| Start Year | 4-digit year the first payment is due. | Current year | Required, 1900–2200 |

### Results

Displayed after clicking **Calculate**:

| Field | Description |
|-------|-------------|
| Total Loan Amount | Home Price minus Down Payment (the financed principal). |
| Monthly Payment (P + I) | Fixed monthly payment covering principal and interest. |
| Number of Payments | Loan Term in years × 12. |
| Payoff Date | Calendar month and year of the final payment. |
| Annual Payment Amount | Monthly Payment × 12. |
| Total Amount Paid | Sum of all payments over the life of the loan. |
| Total Interest Paid | Total Amount Paid minus Total Loan Amount. |

### Amortization Schedule

A detailed payment-by-payment breakdown displayed below the results.

**Columns:** `#` · `Date` · `Payment` · `Principal` · `Interest` · `Balance` · `Paid to Date`

- Rows are grouped by **year**. Each year shows as a single collapsed summary row by default.
- Click a year row to **expand** it and reveal the 12 monthly payment rows beneath.
- Click again to **collapse** it.
- All years reset to collapsed when **Calculate** is clicked again.
- The last payment in a loan term is adjusted to clear the exact remaining balance (avoids floating-point rounding residual).

### Calculation Formula

```
Loan Amount  = Home Price − Down Payment
Monthly Rate = Annual Rate / 12 / 100
n            = Loan Term (years) × 12

Monthly Payment = Loan × r × (1 + r)^n / ((1 + r)^n − 1)

  where r = Monthly Rate
        n = Number of Payments
```

If the interest rate is 0%, Monthly Payment = Loan Amount / n.

---

When adding a new calculator:
1. Create a new page component under `source/components/finance-ux/src/pages/`.
2. Add a route in [App.tsx](../source/components/finance-ux/src/App.tsx) under `/calculators/<name>`.
3. Add the nav entry in [navMenuConfig.ts](../source/components/finance-ux/src/components/navMenuConfig.ts) under the `Calculators` dropdown.
4. Document it in this file under a new `##` section.
