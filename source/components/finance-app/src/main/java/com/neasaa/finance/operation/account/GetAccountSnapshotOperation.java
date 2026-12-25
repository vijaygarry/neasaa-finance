package com.neasaa.finance.operation.account;

import com.neasaa.base.app.operation.AbstractOperation;
import com.neasaa.base.app.operation.exception.OperationException;
import com.neasaa.base.app.operation.exception.ValidationException;
import com.neasaa.finance.dao.entity.account.AccountSnapshot;
import com.neasaa.finance.dao.pg.account.AccountSnapshotDao;
import com.neasaa.finance.operation.FinanceOperationNames;
import com.neasaa.finance.operation.account.model.AccountSnapshotItem;
import com.neasaa.finance.operation.account.model.GetAccountSnapshotRequest;
import com.neasaa.finance.operation.account.model.GetAccountSnapshotResponse;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import lombok.extern.log4j.Log4j2;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;

@Log4j2
@Component("GetAccountSnapshotOperation")
@Scope("prototype")
public class GetAccountSnapshotOperation
        extends AbstractOperation<GetAccountSnapshotRequest, GetAccountSnapshotResponse> {

    @Autowired
    private AccountSnapshotDao accountSnapshotDao;

    @Override
    public String getOperationName() {
        return FinanceOperationNames.GET_ACCOUNT_SNAPSHOT;
    }

    @Override
    public void doValidate(GetAccountSnapshotRequest request) throws OperationException {
        if (request.getAccountId() <= 0) {
            throw new ValidationException("A valid accountId is required.");
        }
    }

    @Override
    public GetAccountSnapshotResponse doExecute(GetAccountSnapshotRequest request) throws OperationException {
        //TODO: Replace this with the actual userId from the session context. For now, we will use a hardcoded userId.
        //int userId = getContext().getAppSessionUser().getUserId();
        int userId = 2;
        LocalDate selectedDate = request.getSelectedDate();
        if (selectedDate == null) {
            Optional<LocalDate> latest = accountSnapshotDao.getLatestSnapshotDate(request.getAccountId(), userId);
            if (latest.isEmpty()) {
                GetAccountSnapshotResponse response = new GetAccountSnapshotResponse();
                response.setPositions(new ArrayList<>());
                return response;
            }
            selectedDate = latest.get();
        }
        log.info("Fetching account snapshot for accountId={} date={} userId={}", request.getAccountId(), selectedDate, userId);

        List<AccountSnapshot> snapshots =
                accountSnapshotDao.getAccountSnapshot(request.getAccountId(), selectedDate, userId);

        List<AccountSnapshotItem> positions = new ArrayList<>();

        for (AccountSnapshot s : snapshots) {
            positions.add(AccountSnapshotItem.builder()
                    .symbol(s.getSymbol())
                    .optionSymbol(s.getOptionSymbol() != null ? s.getOptionSymbol().getOptionSymbol() : null)
                    .description(s.getDescription())
                    .quantity(s.getQuantity())
                    .lastPrice(s.getLastPrice())
                    .lastPriceChange(s.getPriceChange())
                    .currentValue(s.getCurrentValue())
                    .averageCostBasis(s.getAvgCostBasis())
                    .totalCostBasis(s.getTotalCostBasis())
                    .todayGainLoss(s.getDailyGainLoss())
                    .dailyGainLossPercent(s.getDailyGainLossPercent())
                    .totalGainLoss(s.getTotalGainLoss())
                    .totalGainLossPercent(s.getTotalGainLossPercent())
                    .percentOfAccount(s.getPercentOfAccount())
                    .positionType(s.getPositionType())
                    .lastUpdatedDate(s.getLastUpdatedDate())
                    .build());
        }

        GetAccountSnapshotResponse response = new GetAccountSnapshotResponse();
        response.setSnapshotDate(selectedDate);
        response.setPositions(positions);
        return response;
    }
}
