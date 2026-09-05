package com.neasaa.finance.operation.account.model;

import com.neasaa.base.app.operation.model.OperationResponse;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class GetAccountSnapshotResponse extends OperationResponse {

    private List<AccountSnapshotItem> positions;

    public GetAccountSnapshotResponse() {}
}
