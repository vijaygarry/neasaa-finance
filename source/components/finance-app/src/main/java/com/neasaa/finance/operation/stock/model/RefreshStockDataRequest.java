package com.neasaa.finance.operation.stock.model;

import com.neasaa.base.app.operation.model.OperationRequest;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RefreshStockDataRequest extends OperationRequest {

    private String symbol;

    /** Optional provider name: "FMP" (default) or "ETRADE". */
    private String provider;

    public RefreshStockDataRequest() {}

    @Override
    public void normalize() {
        if (symbol != null) {
            symbol = symbol.trim().toUpperCase();
        }
        if (provider != null) {
            provider = provider.trim().toUpperCase();
        }
    }
}
