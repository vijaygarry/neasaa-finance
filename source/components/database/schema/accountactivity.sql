-- Table: finance_schema.accountactivity

CREATE TABLE finance_schema.accountactivity (
    accountid integer NOT NULL,
    txnid integer NOT NULL,
    lotid integer NOT NULL,
    txntype character varying(50) NOT NULL,
    txndate date NOT NULL,
    settlementdate date,
    symbol character varying(55) NOT NULL,
    positionsymbol character varying(255),
    description character varying(255),
    quantity numeric(19,4),
    price numeric(19,4),
    stockpriceatopen numeric(19,4),
    fees numeric(19,4),
    commission numeric(19,4),
    accruedinterest numeric(19,4),
    totalamount numeric(19,4) NOT NULL,
    closingtxnid integer,
    closinglotid integer,
    coveredtxnid integer,
    coveredlotid integer,
    gainloss numeric(19,4),
    gainlosspercent numeric(7,4),
    annualizedgainpercent numeric(7,4),
    holdingdays integer,
    gaintype character varying(20),
    status character varying(10) NOT NULL,
    runningbalance numeric(19,4),
    platformtxnid character varying(100),
    createdby integer NOT NULL,
    createddate timestamp with time zone NOT NULL,
    lastupdatedby integer NOT NULL,
    lastupdateddate timestamp with time zone NOT NULL
);

ALTER TABLE finance_schema.accountactivity OWNER TO finance_master;

COMMENT ON TABLE finance_schema.accountactivity
    IS 'All account activity at lot granularity. One row per lot per transaction. Buy lots are split when partially sold; each CLOSE lot links symmetrically to its counterpart via closingtxnid/closinglotid.';

COMMENT ON COLUMN finance_schema.accountactivity.accountid
    IS 'PK part 1 — account this activity belongs to.';

COMMENT ON COLUMN finance_schema.accountactivity.txnid
    IS 'PK part 2 — system-generated transaction id, globally unique across all accounts.';

COMMENT ON COLUMN finance_schema.accountactivity.lotid
    IS 'PK part 3 — lot sequence within the transaction (1-based). Most transactions have only lotid = 1; a sell that spans N buy lots gets N lot rows.';

COMMENT ON COLUMN finance_schema.accountactivity.txntype
    IS 'Transaction type. Allowed values: BUY, SELL, DEPOSIT, WITHDRAWAL, DIVIDEND, DIVIDEND_REINVEST, INTEREST, TRANSFER_IN, TRANSFER_OUT, OPTION_EXPIRY, OPTION_ASSIGNMENT, RETURN_OF_CAPITAL.';

COMMENT ON COLUMN finance_schema.accountactivity.txndate
    IS 'Trade date.';

COMMENT ON COLUMN finance_schema.accountactivity.settlementdate
    IS 'Settlement date (T+2 for equities, T+1 for options). NULL when not applicable.';

COMMENT ON COLUMN finance_schema.accountactivity.symbol
    IS 'Underlying ticker symbol. Use CASH for deposit and withdrawal transactions; use the stock symbol for dividend and interest transactions.';

COMMENT ON COLUMN finance_schema.accountactivity.positionsymbol
    IS 'Full position identifier — option contract symbol for options (e.g. AAPL240315C150), same as symbol otherwise.';

COMMENT ON COLUMN finance_schema.accountactivity.description
    IS 'Human-readable description of the transaction as provided by the platform.';

COMMENT ON COLUMN finance_schema.accountactivity.quantity
    IS 'Shares, units, or contracts in this lot. Always positive; direction implied by txntype. NULL for pure cash transactions.';

COMMENT ON COLUMN finance_schema.accountactivity.price
    IS 'Effective price per share/contract used for P&L. For regular lots: actual transaction price. For option assignment lots: premium-adjusted — CC assignment equity sell = strike + premium/share; CSP assignment BUY = strike - premium/share. totalamount always records the actual cash flow regardless.';

COMMENT ON COLUMN finance_schema.accountactivity.stockpriceatopen
    IS 'Underlying stock price at the time the option contract was opened. For reference only — not used in P&L calculations. NULL for all non-option transactions and option close/expiry/assignment rows.';

COMMENT ON COLUMN finance_schema.accountactivity.fees
    IS 'Fees allocated to this lot. NULL when not applicable.';

COMMENT ON COLUMN finance_schema.accountactivity.commission
    IS 'Commission allocated to this lot. NULL when not applicable.';

COMMENT ON COLUMN finance_schema.accountactivity.accruedinterest
    IS 'Accrued interest for bonds or CDs. NULL when not applicable.';

COMMENT ON COLUMN finance_schema.accountactivity.totalamount
    IS 'Net cash amount for this lot only (positive = cash in, negative = cash out). When a buy lot is split, reflects only this lot''s quantity — not the original transaction total.';

COMMENT ON COLUMN finance_schema.accountactivity.closingtxnid
    IS 'CLOSE lots only: txnid of the matched counterpart lot (self-referential). NULL when status = OPEN or for standalone cash events.';

COMMENT ON COLUMN finance_schema.accountactivity.closinglotid
    IS 'CLOSE lots only: lotid of the matched counterpart lot. NULL when status = OPEN or for standalone cash events.';

COMMENT ON COLUMN finance_schema.accountactivity.coveredtxnid
    IS 'Options only (self-referential): for CC SELL lots points to the equity BUY lot being covered; for assignment BUY lots points to the option SELL lot that triggered the purchase. NULL for non-option transactions.';

COMMENT ON COLUMN finance_schema.accountactivity.coveredlotid
    IS 'Options only: lotid of the lot referenced by coveredtxnid. NULL for non-option transactions.';

COMMENT ON COLUMN finance_schema.accountactivity.gainloss
    IS 'Sell lots only: realized gain or loss ((sell_lot.price - matched_buy_lot.price) * quantity). price is premium-adjusted on assignment lots so this formula holds in all cases.';

COMMENT ON COLUMN finance_schema.accountactivity.gainlosspercent
    IS 'Sell lots only: gain/loss as a percentage (gainloss / (buy_lot.price * quantity) * 100). NULL for non-sell lots.';

COMMENT ON COLUMN finance_schema.accountactivity.annualizedgainpercent
    IS 'Sell lots only: annualized return ((1 + gainlosspercent/100)^(365/holdingdays) - 1) * 100. NULL for non-sell lots.';

COMMENT ON COLUMN finance_schema.accountactivity.holdingdays
    IS 'Sell lots only: days held from matched buy txndate to sell txndate; used for annualized return and SHORT_TERM/LONG_TERM classification. NULL for non-sell lots.';

COMMENT ON COLUMN finance_schema.accountactivity.gaintype
    IS 'Sell lots only: SHORT_TERM (held <= 1 year) or LONG_TERM (held > 1 year). NULL for non-sell lots.';

COMMENT ON COLUMN finance_schema.accountactivity.status
    IS 'OPEN: buy lot with available shares (closingtxnid/closinglotid NULL). CLOSE: lot is finalised — if closingtxnid/closinglotid are set it is matched with a counterpart; if NULL it is a standalone cash event (dividend, deposit, withdrawal, interest).';

COMMENT ON COLUMN finance_schema.accountactivity.runningbalance
    IS 'Account cash balance after this transaction is applied. NULL when not tracked.';

COMMENT ON COLUMN finance_schema.accountactivity.platformtxnid
    IS 'Platform-assigned transaction reference for traceability (e.g. Fidelity transaction ID). NULL when not provided.';

COMMENT ON COLUMN finance_schema.accountactivity.createdby
    IS 'User id of the user who created this record.';

COMMENT ON COLUMN finance_schema.accountactivity.createddate
    IS 'Timestamp when this record was created.';

COMMENT ON COLUMN finance_schema.accountactivity.lastupdatedby
    IS 'User id of the user who last updated this record.';

COMMENT ON COLUMN finance_schema.accountactivity.lastupdateddate
    IS 'Timestamp when this record was last updated.';

CREATE SEQUENCE finance_schema.accountactivity_txnid_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER TABLE finance_schema.accountactivity_txnid_seq OWNER TO finance_master;

ALTER SEQUENCE finance_schema.accountactivity_txnid_seq
    OWNED BY finance_schema.accountactivity.txnid;

ALTER TABLE ONLY finance_schema.accountactivity
    ALTER COLUMN txnid SET DEFAULT nextval('finance_schema.accountactivity_txnid_seq'::regclass);

ALTER TABLE ONLY finance_schema.accountactivity
    ADD CONSTRAINT accountactivity_pkey PRIMARY KEY (accountid, txnid, lotid);

ALTER TABLE ONLY finance_schema.accountactivity
    ADD CONSTRAINT accountactivity_accountid_fkey FOREIGN KEY (accountid)
        REFERENCES finance_schema.account (accountid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

ALTER TABLE ONLY finance_schema.accountactivity
    ADD CONSTRAINT accountactivity_closing_fkey FOREIGN KEY (accountid, closingtxnid, closinglotid)
        REFERENCES finance_schema.accountactivity (accountid, txnid, lotid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

ALTER TABLE ONLY finance_schema.accountactivity
    ADD CONSTRAINT accountactivity_covered_fkey FOREIGN KEY (accountid, coveredtxnid, coveredlotid)
        REFERENCES finance_schema.accountactivity (accountid, txnid, lotid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

ALTER TABLE ONLY finance_schema.accountactivity
    ADD CONSTRAINT accountactivity_createdby_fkey FOREIGN KEY (createdby)
        REFERENCES finance_schema.appuser (userid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

ALTER TABLE ONLY finance_schema.accountactivity
    ADD CONSTRAINT accountactivity_lastupdatedby_fkey FOREIGN KEY (lastupdatedby)
        REFERENCES finance_schema.appuser (userid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

GRANT SELECT, INSERT, DELETE, UPDATE ON TABLE finance_schema.accountactivity TO finance_app_role;

GRANT ALL ON SEQUENCE finance_schema.accountactivity_txnid_seq TO finance_app_role;
