package com.neasaa.finance.dao.pg;

import com.neasaa.base.app.dao.pg.AbstractDao;
import com.neasaa.base.app.operation.exception.InternalServerException;
import com.neasaa.finance.dao.entity.OptionContract;
import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import lombok.extern.log4j.Log4j2;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Repository;

@Log4j2
@Repository
public class OptionContractDao extends AbstractDao {

    private static final String SELECT_COLUMNS =
            "SELECT CONTRACTID, UNDERLYINGASSETID, OPTIONTYPE, STRIKEPRICE,"
                + " EXPIRYDATE, FREQUENCY, LOTSIZE, OPTIONSYMBOL,"
                + " OPTIONPRICE, BID, ASK, CHANGE, CHANGEPERCENT,"
                + " OPENINTEREST, VOLUME,"
                + " DELTA, GAMMA, THETA, VEGA, RHO, IV,"
                + " PRICEUPDATEDDATE";

    private static final String FROM_CLAUSE =
            " FROM " + BASE_SCHEMA_NAME + "MSTOPTIONCONTRACT";

    /**
     * Fetches option contracts for the given asset, filtered by expiry date range, option type,
     * frequency, and strike price range. Results are ordered by expiry date, option type, and
     * strike price for predictable grouping in the caller.
     */
    public List<OptionContract> findByFilters(
            int assetId,
            LocalDate expiryDateTo,
            String optionType,
            boolean includeWeekly,
            BigDecimal priceFrom,
            BigDecimal priceTo) {

        StringBuilder sql = new StringBuilder(SELECT_COLUMNS)
                .append(FROM_CLAUSE)
                .append(" WHERE UNDERLYINGASSETID = ?")
                .append(" AND EXPIRYDATE >= CURRENT_DATE")
                .append(" AND EXPIRYDATE <= ?");

        List<Object> params = new ArrayList<>();
        params.add(assetId);
        params.add(Date.valueOf(expiryDateTo));

        if (optionType != null) {
            sql.append(" AND OPTIONTYPE = ?");
            params.add(optionType);
        }
        if (!includeWeekly) {
            sql.append(" AND FREQUENCY = 'MONTHLY'");
        }
        if (priceFrom != null) {
            sql.append(" AND STRIKEPRICE >= ?");
            params.add(priceFrom);
        }
        if (priceTo != null) {
            sql.append(" AND STRIKEPRICE <= ?");
            params.add(priceTo);
        }

        sql.append(" ORDER BY EXPIRYDATE, OPTIONTYPE, STRIKEPRICE");

        try {
            return getJdbcTemplate().query(
                    sql.toString(), new OptionContractRowMapper(), params.toArray());
        } catch (Exception e) {
            log.error("Failed to fetch option contracts for assetId={} expiryDateTo={}", assetId, expiryDateTo, e);
            throw new InternalServerException(
                    "Internal error while processing your request, please try again.");
        }
    }

    /**
     * Returns the contractid for the matching contract (by assetid + optiontype + strikeprice +
     * expirydate), updating the optionsymbol if the row already exists, or inserts a new row.
     */
    public long findOrCreateContract(
            int assetId,
            String optionType,
            BigDecimal strikePrice,
            LocalDate expiryDate,
            String frequency,
            int lotSize,
            String optionSymbol,
            int createdBy) {

        String selectSql = "SELECT CONTRACTID FROM " + BASE_SCHEMA_NAME + "MSTOPTIONCONTRACT"
                + " WHERE UNDERLYINGASSETID = ? AND OPTIONTYPE = ? AND STRIKEPRICE = ? AND EXPIRYDATE = ?";

        try {
            List<Long> ids = getJdbcTemplate().query(
                    selectSql,
                    (rs, rowNum) -> rs.getLong("CONTRACTID"),
                    assetId, optionType, strikePrice, Date.valueOf(expiryDate));

            if (!ids.isEmpty()) {
                long contractId = ids.get(0);
                String updateSql = "UPDATE " + BASE_SCHEMA_NAME + "MSTOPTIONCONTRACT"
                        + " SET OPTIONSYMBOL = ? WHERE CONTRACTID = ?";
                getJdbcTemplate().update(updateSql, optionSymbol, contractId);
                return contractId;
            }

            String insertSql = "INSERT INTO " + BASE_SCHEMA_NAME + "MSTOPTIONCONTRACT"
                    + " (UNDERLYINGASSETID, OPTIONTYPE, STRIKEPRICE, EXPIRYDATE, FREQUENCY, LOTSIZE,"
                    + " OPTIONSYMBOL, CREATEDBY, CREATEDDATE)"
                    + " VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)"
                    + " RETURNING CONTRACTID";
            Long id = getJdbcTemplate().queryForObject(
                    insertSql, Long.class,
                    assetId, optionType, strikePrice, Date.valueOf(expiryDate),
                    frequency, lotSize, optionSymbol, createdBy);
            return id != null ? id : 0L;

        } catch (DataAccessException e) {
            log.error("Failed to find/create option contract assetId={} type={} strike={} expiry={}",
                    assetId, optionType, strikePrice, expiryDate, e);
            throw new InternalServerException(
                    "Internal error while processing your request, please try again.");
        }
    }

    /**
     * Updates price, Greeks, and priceupdateddate on the contract row. The row is guaranteed to
     * exist since findOrCreateContract always precedes this call. All value fields are nullable.
     */
    public void savePrice(
            long contractId,
            BigDecimal optionPrice,
            BigDecimal bid,
            BigDecimal ask,
            BigDecimal change,
            BigDecimal changePercent,
            Integer openInterest,
            Integer volume,
            BigDecimal delta,
            BigDecimal gamma,
            BigDecimal theta,
            BigDecimal vega,
            BigDecimal rho,
            BigDecimal iv) {

        String sql = "UPDATE " + BASE_SCHEMA_NAME + "MSTOPTIONCONTRACT"
                + " SET OPTIONPRICE = ?, BID = ?, ASK = ?, CHANGE = ?, CHANGEPERCENT = ?,"
                + " OPENINTEREST = ?, VOLUME = ?,"
                + " DELTA = ?, GAMMA = ?, THETA = ?, VEGA = ?, RHO = ?, IV = ?,"
                + " PRICEUPDATEDDATE = CURRENT_TIMESTAMP"
                + " WHERE CONTRACTID = ?";

        try {
            getJdbcTemplate().update(sql,
                    optionPrice, bid, ask, change, changePercent,
                    openInterest, volume,
                    delta, gamma, theta, vega, rho, iv,
                    contractId);
        } catch (DataAccessException e) {
            log.error("Failed to save option price for contractId={}", contractId, e);
            throw new InternalServerException(
                    "Internal error while processing your request, please try again.");
        }
    }
}
