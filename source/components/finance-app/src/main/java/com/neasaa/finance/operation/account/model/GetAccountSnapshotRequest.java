package com.neasaa.finance.operation.account.model;

import com.neasaa.base.app.operation.model.OperationRequest;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class GetAccountSnapshotRequest extends OperationRequest {

    private long accountId;
    private LocalDate selectedDate;

    public GetAccountSnapshotRequest() {}

    @Override
    public void normalize() {}
}
