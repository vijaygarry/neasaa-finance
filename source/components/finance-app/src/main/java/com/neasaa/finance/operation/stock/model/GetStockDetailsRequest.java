package com.neasaa.finance.operation.stock.model;

import com.neasaa.base.app.operation.model.OperationRequest;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class GetStockDetailsRequest extends OperationRequest {

    private String symbol;

    public GetStockDetailsRequest() {}

    @Override
    public void normalize() {
        if (symbol != null) {
            symbol = symbol.trim().toUpperCase();
        }
    }
}
