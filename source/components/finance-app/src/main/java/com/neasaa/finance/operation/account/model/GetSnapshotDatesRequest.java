package com.neasaa.finance.operation.account.model;

import com.neasaa.base.app.operation.model.OperationRequest;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class GetSnapshotDatesRequest extends OperationRequest {

    private long accountId;

    public GetSnapshotDatesRequest() {}

    @Override
    public void normalize() {}
}
