package com.neasaa.finance.dao.pg.account;

import com.neasaa.base.app.dao.pg.AbstractDao;
import com.neasaa.base.app.operation.exception.InternalServerException;
import com.neasaa.finance.dao.entity.account.AccountActivity;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Types;
import java.time.LocalDate;
import java.util.List;
import lombok.extern.log4j.Log4j2;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.stereotype.Repository;

@Log4j2
@Repository
public class AccountActivityDao extends AbstractDao {

  private static final String SELECT_COLUMNS =
      "SELECT ACCOUNTID, TXNID, LOTID, TXNTYPE, TXNDATE, SETTLEMENTDATE,"
          + " SYMBOL, OPTIONSYMBOL, DESCRIPTION, QUANTITY, PRICE, STOCKPRICEATOPEN,"
          + " FEES, COMMISSION, ACCRUEDINTEREST, TOTALAMOUNT,"
          + " CLOSINGTXNID, CLOSINGLOTID, COVEREDTXNID, COVEREDLOTID,"
          + " GAINLOSS, GAINLOSSPERCENT, ANNUALIZEDGAINPERCENT, HOLDINGDAYS, GAINTYPE,"
          + " STATUS, RUNNINGBALANCE, PLATFORMTXNID,"
          + " CREATEDBY, CREATEDDATE, LASTUPDATEDBY, LASTUPDATEDDATE";

  private static final String TABLE = BASE_SCHEMA_NAME + "accountactivity";

  // txnid is excluded — the DB sequence assigns it on insert
  private static final String INSERT =
      "INSERT INTO " + TABLE
          + " (ACCOUNTID, LOTID, TXNTYPE, TXNDATE, SETTLEMENTDATE,"
          + " SYMBOL, OPTIONSYMBOL, DESCRIPTION, QUANTITY, PRICE, STOCKPRICEATOPEN,"
          + " FEES, COMMISSION, ACCRUEDINTEREST, TOTALAMOUNT,"
          + " CLOSINGTXNID, CLOSINGLOTID, COVEREDTXNID, COVEREDLOTID,"
          + " GAINLOSS, GAINLOSSPERCENT, ANNUALIZEDGAINPERCENT, HOLDINGDAYS, GAINTYPE,"
          + " STATUS, RUNNINGBALANCE, PLATFORMTXNID,"
          + " CREATEDBY, CREATEDDATE, LASTUPDATEDBY, LASTUPDATEDDATE)"
          + " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

  private static final String SELECT_BY_ACCOUNT =
      SELECT_COLUMNS + " FROM " + TABLE
          + " WHERE ACCOUNTID = ? ORDER BY TXNDATE DESC, TXNID, LOTID";

  private static final String SELECT_BY_ACCOUNT_AND_DATE_RANGE =
      SELECT_COLUMNS + " FROM " + TABLE
          + " WHERE ACCOUNTID = ? AND TXNDATE >= ? AND TXNDATE <= ?"
          + " ORDER BY TXNDATE DESC, TXNID, LOTID";

  public void insertAccountActivities(List<AccountActivity> activities) {
    if (activities == null || activities.isEmpty()) {
      return;
    }
    long accountId = activities.get(0).getAccountId();
    try {
      getJdbcTemplate().batchUpdate(INSERT, new BatchPreparedStatementSetter() {
        @Override
        public void setValues(PreparedStatement ps, int i) throws SQLException {
          setActivityParameters(ps, activities.get(i));
        }

        @Override
        public int getBatchSize() {
          return activities.size();
        }
      });
    } catch (Exception e) {
      log.error("Failed to insert account activities for accountId {}", accountId, e);
      throw new InternalServerException("Internal error while processing your request, please try again.");
    }
  }

  public List<AccountActivity> getAccountActivities(long accountId) {
    try {
      return getJdbcTemplate().query(SELECT_BY_ACCOUNT, new AccountActivityRowMapper(), accountId);
    } catch (Exception e) {
      log.error("Failed to get account activities for accountId {}", accountId, e);
      throw new InternalServerException("Internal error while processing your request, please try again.");
    }
  }

  public List<AccountActivity> getAccountActivitiesByDateRange(
      long accountId, LocalDate startDate, LocalDate endDate) {
    try {
      return getJdbcTemplate().query(
          SELECT_BY_ACCOUNT_AND_DATE_RANGE, new AccountActivityRowMapper(),
          accountId, startDate, endDate);
    } catch (Exception e) {
      log.error("Failed to get account activities for accountId {} between {} and {}",
          accountId, startDate, endDate, e);
      throw new InternalServerException("Internal error while processing your request, please try again.");
    }
  }

  private void setActivityParameters(PreparedStatement ps, AccountActivity a) throws SQLException {
    setLongInStatement(ps, 1, a.getAccountId());
    setIntInStatement(ps, 2, a.getLotId());
    setStringInStatement(ps, 3, a.getTxnType());
    setLocalDateInStatement(ps, 4, a.getTxnDate());
    setLocalDateInStatement(ps, 5, a.getSettlementDate());
    setStringInStatement(ps, 6, a.getSymbol());
    setStringInStatement(ps, 7, a.getOptionSymbol());
    setStringInStatement(ps, 8, a.getDescription());
    setBigDecimalInStatement(ps, 9, a.getQuantity());
    setBigDecimalInStatement(ps, 10, a.getPrice());
    setBigDecimalInStatement(ps, 11, a.getStockPriceAtOpen());
    setBigDecimalInStatement(ps, 12, a.getFees());
    setBigDecimalInStatement(ps, 13, a.getCommission());
    setBigDecimalInStatement(ps, 14, a.getAccruedInterest());
    setBigDecimalInStatement(ps, 15, a.getTotalAmount());
    ps.setObject(16, a.getClosingTxnId(), Types.INTEGER);
    ps.setObject(17, a.getClosingLotId(), Types.INTEGER);
    ps.setObject(18, a.getCoveredTxnId(), Types.INTEGER);
    ps.setObject(19, a.getCoveredLotId(), Types.INTEGER);
    setBigDecimalInStatement(ps, 20, a.getGainLoss());
    setBigDecimalInStatement(ps, 21, a.getGainLossPercent());
    setBigDecimalInStatement(ps, 22, a.getAnnualizedGainPercent());
    ps.setObject(23, a.getHoldingDays(), Types.INTEGER);
    setStringInStatement(ps, 24, a.getGainType());
    setStringInStatement(ps, 25, a.getStatus());
    setBigDecimalInStatement(ps, 26, a.getRunningBalance());
    setStringInStatement(ps, 27, a.getPlatformTxnId());
    setIntInStatement(ps, 28, a.getCreatedBy());
    setTimestampInStatement(ps, 29, a.getCreatedDate());
    setIntInStatement(ps, 30, a.getLastUpdatedBy());
    setTimestampInStatement(ps, 31, a.getLastUpdatedDate());
  }
}
