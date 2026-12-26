package com.neasaa.finance.dao.pg.account;

import com.neasaa.base.app.dao.pg.AbstractDao;
import com.neasaa.base.app.operation.exception.InternalServerException;
import com.neasaa.finance.dao.entity.account.AccountSnapshot;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import lombok.extern.log4j.Log4j2;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.stereotype.Repository;

@Log4j2
@Repository
public class AccountSnapshotDao extends AbstractDao {

  private static final String SELECT_COLUMNS =
      "SELECT s.ACCOUNTID, s.SNAPSHOTDATE, s.SYMBOL, s.OPTIONSYMBOL, s.DESCRIPTION,"
          + " s.QUANTITY, s.LASTPRICE, s.PRICECHANGE, s.CURRENTVALUE,"
          + " s.AVGCOSTBASIS, s.TOTALCOSTBASIS, s.DAILYGAINLOSS, s.DAILYGAINLOSSPERCENT,"
          + " s.TOTALGAINLOSS, s.TOTALGAINLOSSPERCENT, s.PERCENTOFACCOUNT, s.POSITIONTYPE,"
          + " s.CREATEDBY, s.CREATEDDATE, s.LASTUPDATEDBY, s.LASTUPDATEDDATE";

  private static final String TABLE = BASE_SCHEMA_NAME + "accountsnapshot";
  private static final String ACCOUNT_TABLE = BASE_SCHEMA_NAME + "account";

  private static final String SELECT_BY_ACCOUNT_AND_DATE =
      SELECT_COLUMNS + " FROM " + TABLE + " s"
          + " JOIN " + ACCOUNT_TABLE + " a ON s.ACCOUNTID = a.ACCOUNTID"
          + " WHERE s.ACCOUNTID = ? AND s.SNAPSHOTDATE = ? AND a.USERID = ?";

  private static final String SELECT_LATEST_SNAPSHOT_DATE =
      "SELECT MAX(s.SNAPSHOTDATE) AS SNAPSHOTDATE FROM " + TABLE + " s"
          + " JOIN " + ACCOUNT_TABLE + " a ON s.ACCOUNTID = a.ACCOUNTID"
          + " WHERE s.ACCOUNTID = ? AND a.USERID = ?";

  private static final String SELECT_SNAPSHOT_DATES =
      "SELECT DISTINCT SNAPSHOTDATE FROM " + TABLE
          + " WHERE ACCOUNTID = ? AND SNAPSHOTDATE >= ? AND SNAPSHOTDATE <= ?"
          + " ORDER BY SNAPSHOTDATE";

  private static final String SELECT_ALL_SNAPSHOT_DATES =
      "SELECT DISTINCT s.SNAPSHOTDATE FROM " + TABLE + " s"
          + " JOIN " + ACCOUNT_TABLE + " a ON s.ACCOUNTID = a.ACCOUNTID"
          + " WHERE s.ACCOUNTID = ? AND a.USERID = ?"
          + " ORDER BY s.SNAPSHOTDATE DESC";

  private static final String DELETE_BY_ACCOUNT_AND_DATE =
      "DELETE FROM " + TABLE + " WHERE ACCOUNTID = ? AND SNAPSHOTDATE = ?";

  private static final String INSERT =
      "INSERT INTO " + TABLE
          + " (ACCOUNTID, SNAPSHOTDATE, SYMBOL, OPTIONSYMBOL, DESCRIPTION,"
          + " QUANTITY, LASTPRICE, PRICECHANGE, CURRENTVALUE,"
          + " AVGCOSTBASIS, TOTALCOSTBASIS, DAILYGAINLOSS, DAILYGAINLOSSPERCENT,"
          + " TOTALGAINLOSS, TOTALGAINLOSSPERCENT, PERCENTOFACCOUNT, POSITIONTYPE,"
          + " CREATEDBY, CREATEDDATE, LASTUPDATEDBY, LASTUPDATEDDATE)"
          + " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

  public void insertAccountSnapshots(List<AccountSnapshot> snapshots) {
    if (snapshots == null || snapshots.isEmpty()) {
      return;
    }
    AccountSnapshot first = snapshots.get(0);
    long accountId = first.getAccountId();
    LocalDate snapshotDate = first.getSnapshotDate();
    try {
      getJdbcTemplate().update(connection -> {
        PreparedStatement ps = connection.prepareStatement(DELETE_BY_ACCOUNT_AND_DATE);
        setLongInStatement(ps, 1, accountId);
        setLocalDateInStatement(ps, 2, snapshotDate);
        return ps;
      });
      getJdbcTemplate().batchUpdate(INSERT, new BatchPreparedStatementSetter() {
        @Override
        public void setValues(PreparedStatement ps, int i) throws SQLException {
          setSnapshotParameters(ps, snapshots.get(i));
        }

        @Override
        public int getBatchSize() {
          return snapshots.size();
        }
      });
    } catch (Exception e) {
      log.error(
          "Failed to insert account snapshots for accountId {} date {}", accountId, snapshotDate, e);
      throw new InternalServerException(
          "Internal error while processing your request, please try again.");
    }
  }

  public Optional<LocalDate> getLatestSnapshotDate(long accountId, int userId) {
    try {
      return getJdbcTemplate()
          .query(SELECT_LATEST_SNAPSHOT_DATE,
              (rs, rowNum) -> getLocalDateFromResultSet(rs, "SNAPSHOTDATE"),
              accountId, userId)
          .stream()
          .filter(d -> d != null)
          .findFirst();
    } catch (Exception e) {
      log.error("Failed to get latest snapshot date for accountId {} userId {}", accountId, userId, e);
      throw new InternalServerException(
          "Internal error while processing your request, please try again.");
    }
  }

  public List<AccountSnapshot> getAccountSnapshot(long accountId, LocalDate date, int userId) {
    try {
      return getJdbcTemplate()
          .query(SELECT_BY_ACCOUNT_AND_DATE, new AccountSnapshotRowMapper(), accountId, date, userId);
    } catch (Exception e) {
      log.error("Failed to get account snapshot for accountId {} date {} userId {}", accountId, date, userId, e);
      throw new InternalServerException(
          "Internal error while processing your request, please try again.");
    }
  }

  public List<LocalDate> getAllSnapshotDates(long accountId, int userId) {
    try {
      return getJdbcTemplate()
          .query(
              SELECT_ALL_SNAPSHOT_DATES,
              (rs, rowNum) -> getLocalDateFromResultSet(rs, "SNAPSHOTDATE"),
              accountId,
              userId);
    } catch (Exception e) {
      log.error("Failed to get all snapshot dates for accountId {} userId {}", accountId, userId, e);
      throw new InternalServerException(
          "Internal error while processing your request, please try again.");
    }
  }

  public List<LocalDate> getSnapshotDates(long accountId, LocalDate startDate, LocalDate endDate) {
    try {
      return getJdbcTemplate()
          .query(
              SELECT_SNAPSHOT_DATES,
              (rs, rowNum) -> getLocalDateFromResultSet(rs, "SNAPSHOTDATE"),
              accountId,
              startDate,
              endDate);
    } catch (Exception e) {
      log.error(
          "Failed to get snapshot dates for accountId {} between {} and {}",
          accountId,
          startDate,
          endDate,
          e);
      throw new InternalServerException(
          "Internal error while processing your request, please try again.");
    }
  }

  private void setSnapshotParameters(PreparedStatement ps, AccountSnapshot snapshot)
      throws SQLException {
    setLongInStatement(ps, 1, snapshot.getAccountId());
    setLocalDateInStatement(ps, 2, snapshot.getSnapshotDate());
    setStringInStatement(ps, 3, snapshot.getSymbol());
    String positionSymbol = snapshot.getOptionSymbol() != null
        ? snapshot.getOptionSymbol().getOptionSymbol()
        : snapshot.getSymbol();
    setStringInStatement(ps, 4, positionSymbol);
    setStringInStatement(ps, 5, snapshot.getDescription());
    setBigDecimalInStatement(ps, 6, snapshot.getQuantity());
    setBigDecimalInStatement(ps, 7, snapshot.getLastPrice());
    setBigDecimalInStatement(ps, 8, snapshot.getPriceChange());
    setBigDecimalInStatement(ps, 9, snapshot.getCurrentValue());
    setBigDecimalInStatement(ps, 10, snapshot.getAvgCostBasis());
    setBigDecimalInStatement(ps, 11, snapshot.getTotalCostBasis());
    setBigDecimalInStatement(ps, 12, snapshot.getDailyGainLoss());
    setBigDecimalInStatement(ps, 13, snapshot.getDailyGainLossPercent());
    setBigDecimalInStatement(ps, 14, snapshot.getTotalGainLoss());
    setBigDecimalInStatement(ps, 15, snapshot.getTotalGainLossPercent());
    setBigDecimalInStatement(ps, 16, snapshot.getPercentOfAccount());
    setStringInStatement(ps, 17, snapshot.getPositionType());
    setIntInStatement(ps, 18, snapshot.getCreatedBy());
    setTimestampInStatement(ps, 19, snapshot.getCreatedDate());
    setIntInStatement(ps, 20, snapshot.getLastUpdatedBy());
    setTimestampInStatement(ps, 21, snapshot.getLastUpdatedDate());
  }
}
