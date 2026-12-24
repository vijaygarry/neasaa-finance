package com.neasaa.finance.dao.pg.account;

import com.neasaa.base.app.dao.pg.AbstractDao;
import com.neasaa.finance.dao.entity.account.AccountActivity;
import java.sql.ResultSet;
import java.sql.SQLException;
import org.springframework.jdbc.core.RowMapper;

public class AccountActivityRowMapper implements RowMapper<AccountActivity> {

  @Override
  public AccountActivity mapRow(ResultSet rs, int rowNum) throws SQLException {
    return AccountActivity.builder()
        .accountId(rs.getLong("ACCOUNTID"))
        .txnId(rs.getInt("TXNID"))
        .lotId(rs.getInt("LOTID"))
        .txnType(rs.getString("TXNTYPE"))
        .txnDate(AbstractDao.getLocalDateFromResultSet(rs, "TXNDATE"))
        .settlementDate(AbstractDao.getLocalDateFromResultSet(rs, "SETTLEMENTDATE"))
        .symbol(rs.getString("SYMBOL"))
        .optionSymbol(rs.getString("OPTIONSYMBOL"))
        .description(rs.getString("DESCRIPTION"))
        .quantity(rs.getBigDecimal("QUANTITY"))
        .price(rs.getBigDecimal("PRICE"))
        .stockPriceAtOpen(rs.getBigDecimal("STOCKPRICEATOPEN"))
        .fees(rs.getBigDecimal("FEES"))
        .commission(rs.getBigDecimal("COMMISSION"))
        .accruedInterest(rs.getBigDecimal("ACCRUEDINTEREST"))
        .totalAmount(rs.getBigDecimal("TOTALAMOUNT"))
        .closingTxnId((Integer) rs.getObject("CLOSINGTXNID"))
        .closingLotId((Integer) rs.getObject("CLOSINGLOTID"))
        .coveredTxnId((Integer) rs.getObject("COVEREDTXNID"))
        .coveredLotId((Integer) rs.getObject("COVEREDLOTID"))
        .gainLoss(rs.getBigDecimal("GAINLOSS"))
        .gainLossPercent(rs.getBigDecimal("GAINLOSSPERCENT"))
        .annualizedGainPercent(rs.getBigDecimal("ANNUALIZEDGAINPERCENT"))
        .holdingDays((Integer) rs.getObject("HOLDINGDAYS"))
        .gainType(rs.getString("GAINTYPE"))
        .status(rs.getString("STATUS"))
        .runningBalance(rs.getBigDecimal("RUNNINGBALANCE"))
        .platformTxnId(rs.getString("PLATFORMTXNID"))
        .createdBy(rs.getInt("CREATEDBY"))
        .createdDate(AbstractDao.getTimestampFromResultSet(rs, "CREATEDDATE"))
        .lastUpdatedBy(rs.getInt("LASTUPDATEDBY"))
        .lastUpdatedDate(AbstractDao.getTimestampFromResultSet(rs, "LASTUPDATEDDATE"))
        .build();
  }
}
