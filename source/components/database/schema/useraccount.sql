-- Table: finance_schema.useraccount

CREATE TABLE finance_schema.useraccount (
    accountid integer NOT NULL,
    userid integer NOT NULL,
    platformname character varying(100) NOT NULL,
    platformaccountid character varying(100) NOT NULL,
    accounttype character varying(20) NOT NULL,
    currentbalance numeric(19,4) NOT NULL,
    status character(1) NOT NULL,
    createdby integer NOT NULL,
    createddate timestamp with time zone NOT NULL,
    lastupdatedby integer NOT NULL,
    lastupdateddate timestamp with time zone NOT NULL
);

ALTER TABLE finance_schema.useraccount OWNER TO finance_master;

COMMENT ON TABLE finance_schema.useraccount
    IS 'Financial accounts belonging to an application user. A user can have multiple accounts across different platforms and account types.';

COMMENT ON COLUMN finance_schema.useraccount.accountid
    IS 'Unique numeric identifier for the user account. Auto-generated via sequence.';

COMMENT ON COLUMN finance_schema.useraccount.userid
    IS 'Reference to the application user who owns this account.';

COMMENT ON COLUMN finance_schema.useraccount.platformname
    IS 'Financial institution or platform where the account is held, e.g. Bank Of America, Fidelity, Vanguard.';

COMMENT ON COLUMN finance_schema.useraccount.platformaccountid
    IS 'Account identifier assigned by the financial platform or institution.';

COMMENT ON COLUMN finance_schema.useraccount.accounttype
    IS 'Type of financial account. Allowed values: SAVINGS, CURRENT, CD, MONEY_MARKET, TRADING, 401K, IRA, HSA, VA529.';

COMMENT ON COLUMN finance_schema.useraccount.currentbalance
    IS 'Current account balance. Stored as numeric(19,4) to avoid floating-point rounding issues.';

COMMENT ON COLUMN finance_schema.useraccount.status
    IS 'Status of the account.
A - Active
I - Inactive (closed or removed by the user)';

COMMENT ON COLUMN finance_schema.useraccount.createdby
    IS 'User id of the user who created this record.';

COMMENT ON COLUMN finance_schema.useraccount.createddate
    IS 'Timestamp when this record was created.';

COMMENT ON COLUMN finance_schema.useraccount.lastupdatedby
    IS 'User id of the user who last updated this record.';

COMMENT ON COLUMN finance_schema.useraccount.lastupdateddate
    IS 'Timestamp when this record was last updated.';

CREATE SEQUENCE finance_schema.useraccount_accountid_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER TABLE finance_schema.useraccount_accountid_seq OWNER TO finance_master;

ALTER SEQUENCE finance_schema.useraccount_accountid_seq OWNED BY finance_schema.useraccount.accountid;

ALTER TABLE ONLY finance_schema.useraccount
    ALTER COLUMN accountid SET DEFAULT nextval('finance_schema.useraccount_accountid_seq'::regclass);

ALTER TABLE ONLY finance_schema.useraccount
    ADD CONSTRAINT useraccount_pkey PRIMARY KEY (accountid);

ALTER TABLE ONLY finance_schema.useraccount
    ADD CONSTRAINT useraccount_userid_fkey FOREIGN KEY (userid)
        REFERENCES finance_schema.appuser (userid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

ALTER TABLE ONLY finance_schema.useraccount
    ADD CONSTRAINT useraccount_createdby_fkey FOREIGN KEY (createdby)
        REFERENCES finance_schema.appuser (userid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

ALTER TABLE ONLY finance_schema.useraccount
    ADD CONSTRAINT useraccount_lastupdatedby_fkey FOREIGN KEY (lastupdatedby)
        REFERENCES finance_schema.appuser (userid) MATCH SIMPLE
        ON UPDATE RESTRICT
        ON DELETE RESTRICT;

GRANT SELECT, INSERT, DELETE, UPDATE ON TABLE finance_schema.useraccount TO finance_app_role;

GRANT ALL ON SEQUENCE finance_schema.useraccount_accountid_seq TO finance_app_role;
