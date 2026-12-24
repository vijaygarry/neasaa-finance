# Portfolio Database Design

Schema: `finance_schema`

---

## Table: `account`

Holds financial accounts belonging to an application user. A user can have multiple accounts across different platforms and account types.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| `accountid` | `integer` | NOT NULL | PK, auto-generated via sequence |
| `userid` | `integer` | NOT NULL | FK → `appuser.userid` |
| `accountname` | `varchar(150)` | NOT NULL | User-friendly display name for the account, e.g. `Vijay - Individual - 1353` |
| `platformname` | `varchar(100)` | NOT NULL | Institution name, e.g. `Bank Of America`, `Fidelity`, `Vanguard` |
| `platformaccountid` | `varchar(100)` | NOT NULL | Account identifier assigned by the platform |
| `accounttype` | `varchar(20)` | NOT NULL | See allowed values below |
| `currentbalance` | `numeric(19,4)` | NOT NULL | Current account balance; use `BigDecimal` in Java |
| `status` | `char(1)` | NOT NULL | `A` Active, `I` Inactive (closed/removed) |
| `createdby` | `integer` | NOT NULL | FK → `appuser.userid` |
| `createddate` | `timestamptz` | NOT NULL | |
| `lastupdatedby` | `integer` | NOT NULL | FK → `appuser.userid` |
| `lastupdateddate` | `timestamptz` | NOT NULL | |

---

## Table: `accountsnapshot`

Point-in-time snapshot of every position held in an account. One row per account × position × snapshot date. Snapshots are retained weekly, monthly, and yearly.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| `accountid` | `integer` | NOT NULL | PK (part 1 of 3), FK → `account.accountid` |
| `snapshotdate` | `date` | NOT NULL | PK (part 2 of 3), date snapshot was taken (EST, e.g. `2026-12-20`) |
| `symbol` | `varchar(55)` | NOT NULL | Underlying ticker symbol; for options this is the underlying, not the contract |
| `optionsymbol` | `varchar(255)` | NOT NULL | PK (part 3 of 3) — option contract symbol (e.g. `TSLA240119C200`) for options; same as `symbol` for equities/ETFs/etc. |
| `description` | `varchar(255)` | NULL | Human-readable position description |
| `quantity` | `numeric(19,4)` | NOT NULL | Number of shares, units, or contracts held |
| `lastprice` | `numeric(19,4)` | NOT NULL | Last traded price at time of snapshot |
| `pricechange` | `numeric(19,4)` | NULL | Price change from previous close |
| `currentvalue` | `numeric(19,4)` | NOT NULL | Market value of position at snapshot (`quantity × lastprice`) |
| `avgcostbasis` | `numeric(19,4)` | NULL | Average cost per share/unit |
| `totalcostbasis` | `numeric(19,4)` | NULL | Total cost of position (`quantity × avgcostbasis`) |
| `dailygainloss` | `numeric(19,4)` | NULL | Gain/loss for the day (dollar) |
| `dailygainlosspercent` | `numeric(7,4)` | NULL | Gain/loss for the day (percent, e.g. `-0.5500` = -0.55%) |
| `totalgainloss` | `numeric(19,4)` | NULL | Total unrealized gain/loss (dollar, `currentvalue − totalcostbasis`) |
| `totalgainlosspercent` | `numeric(7,4)` | NULL | Total unrealized gain/loss (percent) |
| `percentofaccount` | `numeric(7,4)` | NULL | Position's share of total account value (e.g. `5.2500` = 5.25%) |
| `positiontype` | `varchar(10)` | NOT NULL | Account position type — see allowed values below |
| `createdby` | `integer` | NOT NULL | FK → `appuser.userid` |
| `createddate` | `timestamptz` | NOT NULL | |
| `lastupdatedby` | `integer` | NOT NULL | FK → `appuser.userid` |
| `lastupdateddate` | `timestamptz` | NOT NULL | |


### Notes on Fidelity CSV Import

- **`positiontype`** maps from Fidelity's `Type` column: `Cash` → `CASH`, `Margin` → `MARGIN`.
- **Short positions** (sold options): Fidelity prefixes the symbol with ` -` (e.g., ` -AAPL240315C150`). Strip the prefix; `quantity` and `currentvalue` will already be negative.
- **Missing numeric values** (`--` or blank in CSV): store as `NULL`.
- **`Pending Activity` row**: no symbol; skip on import.

---

## Table: `accountactivity`

Stores every transaction for an account — buys, sells, dividends, transfers, withdrawals, etc. — at lot granularity.

**Design: one row per lot, symmetric bidirectional link between matched lots.**

Each lot is fully self-contained: it has its own quantity, price, and amount. When a sell is recorded against a buy lot, the buy lot is **split** into two: one lot for the quantity being sold (marked CLOSE, linked to the sell lot) and a new lot for the remaining open quantity. The sell lot is also marked CLOSE and links back to the buy lot. Both ends point to each other via `closingtxnid` / `closinglotid`.

This means:
- Every CLOSE lot has exactly one counterpart CLOSE lot
- Every OPEN lot has no counterpart yet
- P&L per lot is a direct lookup — no aggregation across multiple rows needed
- Finding all open positions = `WHERE status = 'OPEN'`

| Column | Type | Nullable | Notes |
|---|---|---|---|
| `accountid` | `integer` | NOT NULL | PK part 1, FK → `account.accountid` |
| `txnid` | `integer` | NOT NULL | PK part 2 — system-generated, globally unique across all accounts |
| `lotid` | `integer` | NOT NULL | PK part 3 — lot sequence within the transaction (1-based). Most transactions have only `lotid = 1`; a sell that spans N buy lots gets N lot rows |
| `txntype` | `varchar(50)` | NOT NULL | Transaction type. Allowed values: `BUY`, `SELL`, `DEPOSIT`, `WITHDRAWAL` |
| `txndate` | `date` | NOT NULL | Trade date |
| `settlementdate` | `date` | NULL | Settlement date (T+2 equities, T+1 options) |
| `symbol` | `varchar(55)` | NOT NULL | Underlying ticker symbol. Use `CASH` for deposit and withdrawal transactions; use the stock symbol for dividend and interest transactions |
| `optionsymbol` | `varchar(255)` | NULL | Full position identifier — option contract symbol for options (e.g. `AAPL240315C150`), same as `symbol` otherwise |
| `description` | `varchar(255)` | NULL | Human-readable description of the transaction as provided by the platform |
| `quantity` | `numeric(19,4)` | NULL | Shares, units, or contracts in this lot |
| `price` | `numeric(19,4)` | NULL | Effective price per share/contract used for P&L |
| `stockpriceatopen` | `numeric(19,4)` | NULL | Underlying stock price at the time the option contract was opened. For reference only — not used in P&L calculations. NULL for all non-option transactions and option close/expiry/assignment rows |
| `fees` | `numeric(19,4)` | NULL | Fees allocated to this lot |
| `commission` | `numeric(19,4)` | NULL | Commission allocated to this lot |
| `accruedinterest` | `numeric(19,4)` | NULL | Accrued interest for bonds / CDs |
| `totalamount` | `numeric(19,4)` | NOT NULL | Net cash amount for **this lot** (positive = cash in, negative = cash out). For a split buy lot, reflects only this lot's quantity, not the original transaction total |
| `closingtxnid` | `integer` | NULL | CLOSE lots only — `txnid` of the matched counterpart lot (self-referential); NULL when `status = OPEN` |
| `closinglotid` | `integer` | NULL | CLOSE lots only — `lotid` of the matched counterpart lot; NULL when `status = OPEN` |
| `coveredtxnid` | `integer` | NULL | Options only — self-referential link to a related lot. Direction depends on `txntype`: for CC SELL lots → the equity BUY lot being covered; for assignment BUY lots → the option SELL lot that triggered the purchase |
| `coveredlotid` | `integer` | NULL | Options only — `lotid` of the lot referenced by `coveredtxnid` |
| `gainloss` | `numeric(19,4)` | NULL | Sell lots only — realized gain/loss: `sell_lot.totalamount - matched_buy_lot.totalamount` |
| `gainlosspercent` | `numeric(7,4)` | NULL | Sell lots only — gain/loss as a percentage: `gainloss / buy_lot.totalamount × 100` |
| `annualizedgainpercent` | `numeric(7,4)` | NULL | Sell lots only — annualized return: `((1 + gainlosspercent/100)^(365/holdingdays) − 1) × 100` |
| `holdingdays` | `integer` | NULL | Sell lots only — days held: sell `txndate` − matched buy `txndate`; used for annualized return and SHORT_TERM/LONG_TERM classification |
| `gaintype` | `varchar(20)` | NULL | Sell lots only — `SHORT_TERM` (held ≤ 1 year) or `LONG_TERM` (held > 1 year) |
| `status` | `varchar(10)` | NOT NULL | `OPEN` — lot is unmatched (buy still available to sell); `CLOSE` — lot is fully matched with a counterpart |
| `runningbalance` | `numeric(19,4)` | NULL | Account cash balance after this transaction is applied. NULL when not tracked. |
| `platformtxnid` | `varchar(100)` | NULL | Platform-assigned transaction reference for traceability (e.g. Fidelity transaction ID) |
| `createdby` | `integer` | NOT NULL | FK → `appuser.userid` |
| `createddate` | `timestamptz` | NOT NULL | |
| `lastupdatedby` | `integer` | NOT NULL | FK → `appuser.userid` |
| `lastupdateddate` | `timestamptz` | NOT NULL | |

### How lot tracking works

**Buy 100 shares; sell 25 first, then the remaining 75:**

Step 1 — buy 100 AAPL @ $150:

| accountid | txnid | lotid | txntype | qty | price | totalamount | closingtxnid | closinglotid | status |
|---|---|---|---|---|---|---|---|---|---|
| A | 1 | 1 | BUY | 100 | 150.00 | -15,000.00 | — | — | OPEN |

Step 2 — sell 25 @ $200. Split buy lot into 25 (sold) + 75 (remaining). Insert sell lot. All three are written atomically:

| accountid | txnid | lotid | txntype | qty | price | totalamount | closingtxnid | closinglotid | costbasisper | gainloss | status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 1 | 1 | BUY | 25 | 150.00 | -3,750.00 | 2 | 1 | — | — | CLOSE |
| A | 1 | 2 | BUY | 75 | 150.00 | -11,250.00 | — | — | — | — | OPEN |
| A | 2 | 1 | SELL | 25 | 200.00 | +5,000.00 | 1 | 1 | 150.00 | +1,250.00 | CLOSE |

Step 3 — sell remaining 75 @ $210. Update txn1/lot2 and insert sell lot:

| accountid | txnid | lotid | txntype | qty | price | totalamount | closingtxnid | closinglotid | costbasisper | gainloss | status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 1 | 2 | BUY | 75 | 150.00 | -11,250.00 | 3 | 1 | — | — | CLOSE |
| A | 3 | 1 | SELL | 75 | 210.00 | +15,750.00 | 1 | 2 | 150.00 | +4,500.00 | CLOSE |

**Sell 60 shares spanning two separate buy lots (40 from txn 1, 20 from txn 2):**

| accountid | txnid | lotid | txntype | qty | price | totalamount | closingtxnid | closinglotid | costbasisper | gainloss | status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 1 | 1 | BUY | 40 | 150.00 | -6,000.00 | 3 | 1 | — | — | CLOSE |
| A | 1 | 2 | BUY | 10 | 150.00 | -1,500.00 | — | — | — | — | OPEN |
| A | 2 | 1 | BUY | 20 | 170.00 | -3,400.00 | 3 | 2 | — | — | CLOSE |
| A | 2 | 2 | BUY | 30 | 170.00 | -5,100.00 | — | — | — | — | OPEN |
| A | 3 | 1 | SELL | 40 | 200.00 | +8,000.00 | 1 | 1 | 150.00 | +2,000.00 | CLOSE |
| A | 3 | 2 | SELL | 20 | 200.00 | +4,000.00 | 2 | 1 | 170.00 | +600.00 | CLOSE |

### Covered Call (CC) and Cash-Secured Put (CSP) handling

Both strategies use the same two columns — `coveredtxnid`/`coveredlotid` — but in opposite directions.

#### Covered Call (CC)

You own shares and sell a call option against them. The CC SELL lot points to the equity BUY lot it covers. When the CC is closed, rolled, expires, or is assigned, `closingtxnid`/`closinglotid` on the CC lot are set as normal.

**Lifecycle — CC sold, then assigned (shares called away at strike $200):**

| acct | txnid | lotid | txntype | symbol | optionsymbol | qty | price | totalamount | coveredtxnid | coveredlotid | closingtxnid | closinglotid | costbasisper | gainloss | status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 1 | 1 | BUY | AAPL | AAPL | 100 | 150.00 | -15,000.00 | — | — | — | — | — | — | OPEN |
| A | 2 | 1 | SELL | AAPL | AAPL240315C200 | 100 | 3.00 | +300.00 | 1 | 1 | — | — | — | — | OPEN |

*CC assigned — shares called away at $200 strike:*

When a CC is assigned, the premium collected **increases the effective sell price** of the equity (IRS treatment). The equity sell lot records `price = strike + premium/share`. The CC option close records `gainloss = 0` — the premium is fully captured in the equity P&L via the adjusted price.

| acct | txnid | lotid | txntype | qty | price | totalamount | coveredtxnid | coveredlotid | closingtxnid | closinglotid | gainloss | status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 1 | 1 | BUY | 100 | 150.00 | -15,000.00 | — | — | 3 | 1 | — | CLOSE |
| A | 2 | 1 | SELL (CC) | 100 | 3.00 | +300.00 | 1 | 1 | 3 | 2 | 0.00 | CLOSE |
| A | 3 | 1 | OPTION_ASSIGNMENT (equity sell) | 100 | 203.00 | +20,000.00 | — | — | 1 | 1 | +5,300.00 | CLOSE |
| A | 3 | 2 | OPTION_ASSIGNMENT (CC close) | 100 | 0.00 | 0.00 | — | — | 2 | 1 | 0.00 | CLOSE |

Key points:
- `price = 203.00` on the equity sell — `strike ($200) + cc premium/share ($3.00)`; `gainloss = (203 − 150) × 100 = $5,300`
- `totalamount = +20,000.00` — actual cash received at strike price (not adjusted)
- `gainloss = 0.00` on the CC lot — premium is not a separate gain; it is embedded in the equity sell price
- Total gain = **$5,300** (all attributed to the equity sell lot)

**CC expires worthless** — premium is pure profit:

| acct | txnid | lotid | txntype | qty | price | totalamount | closingtxnid | closinglotid | gainloss | status |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 2 | 1 | SELL (CC) | 100 | 3.00 | +300.00 | 4 | 1 | +300.00 | CLOSE |
| A | 4 | 1 | OPTION_EXPIRY | 100 | 0.00 | 0.00 | 2 | 1 | — | CLOSE |

Equity lot (txn 1/lot 1) remains OPEN — shares still held.

---

#### Cash-Secured Put (CSP)

You sell a put option backed by cash. If assigned, you are obligated to buy shares at the strike price. The adjusted cost basis of the acquired shares = **strike − premium/share** (IRS treatment — premium collected reduces cost basis).

`coveredtxnid`/`coveredlotid` on the **assignment BUY lot** points back to the PUT SELL lot, preserving the full chain. `costbasisper` on the assignment BUY lot stores the adjusted cost basis.

**Lifecycle — CSP sold, then assigned (buy shares at strike $150, premium $3.00/share):**

| acct | txnid | lotid | txntype | optionsymbol | qty | price | totalamount | coveredtxnid | coveredlotid | costbasisper | status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 10 | 1 | SELL (CSP) | AAPL240315P150 | 100 | 3.00 | +300.00 | — | — | — | OPEN |

*CSP assigned — 100 AAPL shares purchased at $150 strike:*

| acct | txnid | lotid | txntype | optionsymbol | qty | price | totalamount | coveredtxnid | coveredlotid | closingtxnid | closinglotid | gainloss | status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 10 | 1 | SELL (CSP) | AAPL240315P150 | 100 | 3.00 | +300.00 | — | — | 11 | 2 | 0.00 | CLOSE |
| A | 11 | 1 | BUY (assigned) | AAPL | 100 | 147.00 | -15,000.00 | 10 | 1 | — | — | — | OPEN |
| A | 11 | 2 | OPTION_ASSIGNMENT (CSP close) | AAPL240315P150 | 100 | 0.00 | 0.00 | — | — | 10 | 1 | 0.00 | CLOSE |

Key points:
- `price = 147.00` on the BUY lot — `strike ($150) − premium/share ($3.00)`; this is the effective cost basis used for all future P&L calculations
- `totalamount = -15,000.00` — actual cash paid at strike (not adjusted)
- `gainloss = 0.00` on the CSP lot — premium benefit is transferred to the share buy price, not recorded as a separate gain
- The assignment BUY lot is OPEN and enters the normal lot-tracking flow

*Later sell the assigned shares @ $160:*

| acct | txnid | lotid | txntype | qty | price | totalamount | closingtxnid | closinglotid | gainloss | holdingdays | status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 11 | 1 | BUY | 100 | 147.00 | -15,000.00 | — | — | — | — | CLOSE → split as normal |
| A | 12 | 1 | SELL | 100 | 160.00 | +16,000.00 | 11 | 1 | +1,300.00 | N | CLOSE |

`gainloss = (160 − 147) × 100 = $1,300`. The sell lot uses the matched buy lot's `price` (147.00) — no separate column needed.

**CSP expires worthless** — identical to CC expiry, premium is pure profit:

| acct | txnid | lotid | txntype | qty | price | totalamount | closingtxnid | closinglotid | gainloss | status |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 10 | 1 | SELL (CSP) | 100 | 3.00 | +300.00 | 13 | 1 | +300.00 | CLOSE |
| A | 13 | 1 | OPTION_EXPIRY | 100 | 0.00 | 0.00 | 10 | 1 | — | CLOSE |


