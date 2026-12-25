package com.neasaa.finance.dao.pg.account;

import com.neasaa.base.app.dao.pg.AbstractDao;
import com.neasaa.base.app.operation.exception.InternalServerException;
import com.neasaa.finance.dao.entity.account.Account;
import java.util.List;
import java.util.Optional;
import lombok.extern.log4j.Log4j2;
import org.springframework.stereotype.Repository;

@Log4j2
@Repository
public class AccountDao extends AbstractDao {

    private static final String SELECT_COLUMNS =
            "SELECT ACCOUNTID, USERID, ACCOUNTNAME, PLATFORMNAME, PLATFORMACCOUNTID, ACCOUNTTYPE,"
                    + " CURRENTBALANCE, STATUS, CREATEDBY, CREATEDDATE, LASTUPDATEDBY, LASTUPDATEDDATE";

    private static final String SELECT_BY_USER =
            SELECT_COLUMNS + " FROM " + BASE_SCHEMA_NAME + "account WHERE USERID = ? AND STATUS = 'A' ORDER BY PLATFORMNAME";

    private static final String SELECT_BY_USER_AND_ACCOUNT =
            SELECT_COLUMNS + " FROM " + BASE_SCHEMA_NAME + "account WHERE USERID = ? AND ACCOUNTID = ? AND STATUS = 'A'";

    public List<Account> getAccountsByUserId(int userId) {
        try {
            return getJdbcTemplate().query(SELECT_BY_USER, new AccountRowMapper(), userId);
        } catch (Exception e) {
            log.error("Failed to get accounts for userId {}", userId, e);
            throw new InternalServerException("Internal error while processing your request, please try again.");
        }
    }

    public Optional<Account> getAccountDetailById(int userId, long accountId) {
        try {
            return getJdbcTemplate()
                    .query(SELECT_BY_USER_AND_ACCOUNT, new AccountRowMapper(), userId, accountId)
                    .stream()
                    .findFirst();
        } catch (Exception e) {
            log.error("Failed to get account for userId {} accountId {}", userId, accountId, e);
            throw new InternalServerException("Internal error while processing your request, please try again.");
        }
    }

}
