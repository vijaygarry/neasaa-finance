package com.neasaa.finance.dao.pg.account;

import com.neasaa.base.app.dao.pg.AbstractDao;
import com.neasaa.finance.dao.entity.account.AccountSnapshot;
import com.neasaa.finance.util.OptionSymbol;
import java.sql.ResultSet;
import java.sql.SQLException;
import org.springframework.jdbc.core.RowMapper;

public class AccountSnapshotRowMapper implements RowMapper<AccountSnapshot> {

  @Override
  public AccountSnapshot mapRow(ResultSet aRs, int aRowNum) throws SQLException {
    String symbol = aRs.getString("SYMBOL");
    String rawPositionSymbol = aRs.getString("POSITIONSYMBOL");

    OptionSymbol parsedOptionSymbol = null;
    if (rawPositionSymbol != null && !rawPositionSymbol.equals(symbol)) {
      parsedOptionSymbol = OptionSymbol.parse(rawPositionSymbol);
    }

    return AccountSnapshot.builder()
        .accountId(aRs.getLong("ACCOUNTID"))
        .snapshotDate(AbstractDao.getLocalDateFromResultSet(aRs, "SNAPSHOTDATE"))
        .symbol(symbol)
        .optionSymbol(parsedOptionSymbol)
        .description(aRs.getString("DESCRIPTION"))
        .quantity(aRs.getBigDecimal("QUANTITY"))
        .lastPrice(aRs.getBigDecimal("LASTPRICE"))
        .priceChange(aRs.getBigDecimal("PRICECHANGE"))
        .currentValue(aRs.getBigDecimal("CURRENTVALUE"))
        .avgCostBasis(aRs.getBigDecimal("AVGCOSTBASIS"))
        .totalCostBasis(aRs.getBigDecimal("TOTALCOSTBASIS"))
        .dailyGainLoss(aRs.getBigDecimal("DAILYGAINLOSS"))
        .dailyGainLossPercent(aRs.getBigDecimal("DAILYGAINLOSSPERCENT"))
        .totalGainLoss(aRs.getBigDecimal("TOTALGAINLOSS"))
        .totalGainLossPercent(aRs.getBigDecimal("TOTALGAINLOSSPERCENT"))
        .percentOfAccount(aRs.getBigDecimal("PERCENTOFACCOUNT"))
        .positionType(aRs.getString("POSITIONTYPE"))
        .createdBy(aRs.getInt("CREATEDBY"))
        .createdDate(AbstractDao.getTimestampFromResultSet(aRs, "CREATEDDATE"))
        .lastUpdatedBy(aRs.getInt("LASTUPDATEDBY"))
        .lastUpdatedDate(AbstractDao.getTimestampFromResultSet(aRs, "LASTUPDATEDDATE"))
        .build();
  }
}
