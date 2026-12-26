package com.neasaa.finance.operation.account;

import com.neasaa.base.app.operation.AbstractOperation;
import com.neasaa.base.app.operation.exception.OperationException;
import com.neasaa.base.app.operation.exception.ValidationException;
import com.neasaa.finance.dao.pg.account.AccountSnapshotDao;
import com.neasaa.finance.operation.FinanceOperationNames;
import com.neasaa.finance.operation.account.model.GetSnapshotDatesRequest;
import com.neasaa.finance.operation.account.model.GetSnapshotDatesResponse;
import java.time.LocalDate;
import java.util.List;
import lombok.extern.log4j.Log4j2;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;

@Log4j2
@Component("GetSnapshotDatesOperation")
@Scope("prototype")
public class GetSnapshotDatesOperation
        extends AbstractOperation<GetSnapshotDatesRequest, GetSnapshotDatesResponse> {

    @Autowired
    private AccountSnapshotDao accountSnapshotDao;

    @Override
    public String getOperationName() {
        return FinanceOperationNames.GET_SNAPSHOT_DATES;
    }

    @Override
    public void doValidate(GetSnapshotDatesRequest request) throws OperationException {
        if (request.getAccountId() <= 0) {
            throw new ValidationException("A valid accountId is required.");
        }
    }

    @Override
    public GetSnapshotDatesResponse doExecute(GetSnapshotDatesRequest request) throws OperationException {
        //TODO: Replace this with the actual userId from the session context.
        int userId = 2;
        log.info("Fetching snapshot dates for accountId={} userId={}", request.getAccountId(), userId);

        List<LocalDate> dates = accountSnapshotDao.getAllSnapshotDates(request.getAccountId(), userId);

        GetSnapshotDatesResponse response = new GetSnapshotDatesResponse();
        response.setSnapshotDates(dates);
        return response;
    }
}
