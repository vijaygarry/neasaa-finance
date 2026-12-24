-- Table: finance_schema.accountsnapshot

CREATE TABLE finance_schema.accountsnapshot (
    accountid integer NOT NULL,
    snapshotdate date NOT NULL,
    symbol character varying(55) NOT NULL,
    positionsymbol character varying(255) NOT NULL,
    description character varying(255),
    quantity numeric(19,4) NOT NULL,
    lastprice numeric(19,4) NOT NULL,
    pricechange numeric(19,4),
    currentvalue numeric(19,4) NOT NULL,
    avgcostbasis numeric(19,4),
    totalcostbasis numeric(19,4),
    dailygainloss numeric(19,4),
    dailygainlosspercent numeric(7,4),
    totalgainloss numeric(19,4),
    totalgainlosspercent numeric(7,4),
    percentofaccount numeric(7,4),
    positiontype character varying(10) NOT NULL,
    createdby integer NOT NULL,
    createddate timestamp with time zone NOT NULL,
    lastupdatedby integer NOT NULL,
    lastupdateddate timestamp with time zone NOT NULL
);

ALTER TABLE finance_schema.accountsnapshot OWNER TO finance_master;

COMMENT ON TABLE finance_schema.accountsnapshot
    IS 'Point-in-time snapshot of every position held in an account. One row per account × position × snapshot date. Snapshots are retained weekly, monthly, and yearly.';

COMMENT ON COLUMN finance_schema.accountsnapshot.accountid
    IS 'PK part 1 — reference to the account this snapshot belongs to.';

COMMENT ON COLUMN finance_schema.accountsnapshot.snapshotdate
    IS 'PK part 2 — date the snapshot was taken (EST, e.g. 2026-12-20).';

COMMENT ON COLUMN finance_schema.accountsnapshot.symbol
    IS 'Underlying ticker symbol. For options this is the underlying, not the contract symbol.';

COMMENT ON COLUMN finance_schema.accountsnapshot.positionsymbol
    IS 'PK part 3 — full position identifier. Option contract symbol (e.g. TSLA240119C200) for options; same as symbol for equities, ETFs, and other non-option positions.';

COMMENT ON COLUMN finance_schema.accountsnapshot.description
    IS 'Human-readable position description as provided by the platform.';

COMMENT ON COLUMN finance_schema.accountsnapshot.quantity
    IS 'Number of shares, units, or contracts held at snapshot time.';

COMMENT ON COLUMN finance_schema.accountsnapshot.lastprice
    IS 'Last traded price at the time of the snapshot.';

COMMENT ON COLUMN finance_schema.accountsnapshot.pricechange
    IS 'Price change from the previous close. NULL when not available.';

COMMENT ON COLUMN finance_schema.accountsnapshot.currentvalue
    IS 'Market value of the position at snapshot time (quantity × lastprice).';

COMMENT ON COLUMN finance_schema.accountsnapshot.avgcostbasis
    IS 'Average cost per share or unit. NULL when not available.';

COMMENT ON COLUMN finance_schema.accountsnapshot.totalcostbasis
    IS 'Total cost of the position (quantity × avgcostbasis). NULL when not available.';

COMMENT ON COLUMN finance_schema.accountsnapshot.dailygainloss
    IS 'Dollar gain or loss for the day. NULL when not available.';

COMMENT ON COLUMN finance_schema.accountsnapshot.dailygainlosspercent
    IS 'Day gain or loss as a percentage (e.g. -0.5500 = -0.55%). NULL when not available.';

COMMENT ON COLUMN finance_schema.accountsnapshot.totalgainloss
    IS 'Total unrealized gain or loss in dollars (currentvalue − totalcostbasis). NULL when not available.';

COMMENT ON COLUMN finance_schema.accountsnapshot.totalgainlosspercent
    IS 'Total unrealized gain or loss as a percentage. NULL when not available.';

COMMENT ON COLUMN finance_schema.accountsnapshot.percentofaccount
    IS 'Position size as a percentage of total account value (e.g. 5.2500 = 5.25%). NULL when not available.';

COMMENT ON COLUMN finance_schema.accountsnapshot.positiontype
    IS 'Account position type indicating margin classification. Allowed values: CASH, MARGIN.';

COMMENT ON COLUMN finance_schema.accountsnapshot.createdby
    IS 'User id of the user who created this record.';

COMMENT ON COLUMN finance_schema.accountsnapshot.createddate
    IS 'Timestamp when this record was created.';

COMMENT ON COLUMN finance_schema.accountsnapshot.lastupdatedby
    IS 'User id of the user who last updated this record.';

COMMENT ON COLUMN finance_schema.accountsnapshot.lastupdateddate
    IS 'Timestamp when this record was last updated.';

ALTER TABLE ONLY finance_schema.accountsnapshot
    ADD CONSTRAINT accountsnapshot_pkey PRIMARY KEY (accountid, snapshotdate, positionsymbol);

ALTER TABLE ONLY finance_schema.accountsnapshot
    ADD CONSTRAINT accountsnapshot_accountid_fkey FOREIGN KEY (accountid)
        REFERENCES finance_schema.account (accountid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

ALTER TABLE ONLY finance_schema.accountsnapshot
    ADD CONSTRAINT accountsnapshot_createdby_fkey FOREIGN KEY (createdby)
        REFERENCES finance_schema.appuser (userid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

ALTER TABLE ONLY finance_schema.accountsnapshot
    ADD CONSTRAINT accountsnapshot_lastupdatedby_fkey FOREIGN KEY (lastupdatedby)
        REFERENCES finance_schema.appuser (userid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

GRANT SELECT, INSERT, DELETE, UPDATE ON TABLE finance_schema.accountsnapshot TO finance_app_role;
