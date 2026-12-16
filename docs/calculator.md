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

## Loan Calculator

**Route:** `/calculators/loan`  
**Source:** [LoanCalculatorPage.tsx](../source/components/finance-ux/src/pages/LoanCalculatorPage.tsx)

### Purpose

A general-purpose fixed-rate loan calculator. Functionally identical to the Mortgage Calculator but uses neutral "Loan Value" terminology instead of "Home Price", making it suitable for any type of loan (auto, personal, etc.).

> This calculator provides informational estimates only. It is not financial advice.

### Input Fields

| Field | Description | Default | Validation |
|-------|-------------|---------|------------|
| Loan Value | Total loan amount being financed | — | Required, > 0 |
| Down Payment | Amount paid upfront. Shows the % of loan value inline as you type. | — | Required, ≥ 0, ≤ Loan Value |
| Interest Rate | Annual interest rate. | 6% | Required, 0–100 |
| Loan Term | Length of the loan in years. | 30 years | Required, positive whole number |
| Start Month | Month the first payment is due. | Current month | Required |
| Start Year | 4-digit year the first payment is due. | Current year | Required, 1900–2200 |

### Results

Displayed after clicking **Calculate**:

| Field | Description |
|-------|-------------|
| Total Loan Amount | Loan Value minus Down Payment (the financed principal). |
| Monthly Payment (P + I) | Fixed monthly payment covering principal and interest. |
| Number of Payments | Loan Term in years × 12. |
| Payoff Date | Calendar month and year of the final payment. |
| Annual Payment Amount | Monthly Payment × 12. |
| Total Amount Paid | Sum of all payments over the life of the loan. |
| Total Interest Paid | Total Amount Paid minus Total Loan Amount. |

### Amortization Schedule

Same behavior as the Mortgage Calculator — year-grouped rows, expandable/collapsible, resets on recalculate, last payment adjusted for rounding. Supports **Save as PDF** via the browser print dialog.

### Calculation Formula

Same as the Mortgage Calculator.

```
Loan Amount  = Loan Value − Down Payment
Monthly Rate = Annual Rate / 12 / 100
n            = Loan Term (years) × 12

Monthly Payment = Loan × r × (1 + r)^n / ((1 + r)^n − 1)
```

If the interest rate is 0%, Monthly Payment = Loan Amount / n.

---

## Advanced Loan Calculator

**Route:** `/calculators/advanced-loan`  
**Source:** [AdvancedLoanCalculatorPage.tsx](../source/components/finance-ux/src/pages/AdvancedLoanCalculatorPage.tsx)

### Purpose

Extends the Loan Calculator with extra payment modeling. Shows how recurring extra monthly payments and/or lump-sum one-time payments reduce total interest and shorten the loan term. Presents a side-by-side comparison between the standard schedule and the accelerated schedule.

> This calculator provides informational estimates only. It is not financial advice.

### Input Fields

The base fields are identical to the Loan Calculator. Two additional sections appear below a divider:

**Extra Monthly Payment**

| Field | Description | Default | Validation |
|-------|-------------|---------|------------|
| Extra Monthly Payment | Additional amount applied to principal each month, on top of the regular payment. | (blank = $0) | Optional, ≥ 0 |

**Extra One-Time Payments**

Each row represents a single lump-sum payment applied to principal in a specific calendar month. Rows can be added with **Add One-Time Payment** and removed individually.

| Field | Description | Validation |
|-------|-------------|------------|
| Amount | Dollar amount of the one-time payment | Required, > 0 |
| Month | Calendar month the payment is applied | Required |
| Year | 4-digit calendar year the payment is applied | Required, 1900–2200 |

### Results

**Savings Highlight** (shown in green when extra payments reduce the loan):

| Field | Description |
|-------|-------------|
| Interest Saved | Difference in total interest between standard and accelerated schedules. |
| Time Saved | Months (or years + months) shaved off the loan term. |
| New Payoff Date | Payoff month/year under the accelerated schedule. |

**Payment Comparison Table** — side-by-side Standard vs. With Extra Payments:

| Row | Description |
|-----|-------------|
| Monthly Payment (P + I) | Standard payment; accelerated column shows base + extra = total when an extra monthly amount is set. |
| Number of Payments | Total payments under each schedule. |
| Payoff Date | Final payment month/year under each schedule. |
| Total Amount Paid | Cumulative payments over the life of the loan. |
| Total Interest Paid | Total interest cost under each schedule. |

### Amortization Schedule

Same year-grouped, expandable/collapsible layout as the other calculators, with one addition:

- An **One-Time** column appears when any one-time payments are entered. It shows the extra lump sum applied in that month (green, bold) or `—` for months without one.
- Monthly rows that include a one-time payment are highlighted with a light green background.
- The schedule caption shows the extra monthly amount and the count of one-time payments for reference.

### Calculation Notes

The base monthly payment is derived from the standard fixed-rate formula (same as Loan/Mortgage calculators). The accelerated schedule is then simulated month-by-month:

- Each month, interest accrues on the remaining balance.
- The extra monthly amount and any one-time payment for that month are added to principal reduction.
- Simulation stops when the balance reaches zero (which may be earlier than the original term).
- Base comparison stats use the formula directly (no simulation), so Standard column figures are exact.

---

When adding a new calculator:
1. Create a new page component under `source/components/finance-ux/src/pages/`.
2. Add a route in [App.tsx](../source/components/finance-ux/src/App.tsx) under `/calculators/<name>`.
3. Add the nav entry in [navMenuConfig.ts](../source/components/finance-ux/src/components/navMenuConfig.ts) under the `Calculators` dropdown.
4. Document it in this file under a new `##` section.
