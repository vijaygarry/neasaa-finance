package com.neasaa.finance.dao.pg;

import com.neasaa.base.app.dao.pg.AbstractDao;
import com.neasaa.finance.dao.entity.OptionContract;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import org.springframework.jdbc.core.RowMapper;

public class OptionContractRowMapper implements RowMapper<OptionContract> {

    @Override
    public OptionContract mapRow(ResultSet rs, int rowNum) throws SQLException {
        OptionContract contract = new OptionContract();
        contract.setContractId(rs.getLong("CONTRACTID"));
        contract.setUnderlyingAssetId(rs.getInt("UNDERLYINGASSETID"));
        contract.setOptionType(rs.getString("OPTIONTYPE"));
        contract.setStrikePrice(rs.getBigDecimal("STRIKEPRICE"));

        Date expiryDate = rs.getDate("EXPIRYDATE");
        if (expiryDate != null) {
            contract.setExpiryDate(expiryDate.toLocalDate());
        }

        contract.setFrequency(rs.getString("FREQUENCY"));
        contract.setLotSize(rs.getInt("LOTSIZE"));
        contract.setOptionSymbol(rs.getString("OPTIONSYMBOL"));

        // price and Greeks (nullable until first price refresh)
        contract.setOptionPrice(rs.getBigDecimal("OPTIONPRICE"));
        contract.setBid(rs.getBigDecimal("BID"));
        contract.setAsk(rs.getBigDecimal("ASK"));
        contract.setChange(rs.getBigDecimal("CHANGE"));
        contract.setChangePercent(rs.getBigDecimal("CHANGEPERCENT"));
        contract.setOpenInterest(rs.getObject("OPENINTEREST", Integer.class));
        contract.setVolume(rs.getObject("VOLUME", Integer.class));
        contract.setDelta(rs.getBigDecimal("DELTA"));
        contract.setGamma(rs.getBigDecimal("GAMMA"));
        contract.setTheta(rs.getBigDecimal("THETA"));
        contract.setVega(rs.getBigDecimal("VEGA"));
        contract.setRho(rs.getBigDecimal("RHO"));
        contract.setIv(rs.getBigDecimal("IV"));
        contract.setPriceUpdatedDate(
                AbstractDao.getTimestampFromResultSet(rs, "PRICEUPDATEDDATE"));

        return contract;
    }
}
