package com.neasaa.finance.operation.stock.model;

import com.neasaa.base.app.operation.model.OperationResponse;
import java.util.Date;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class RefreshStockDataResponse extends OperationResponse {

    private String symbol;
    private Date lastUpdated;
    private boolean priceUpdated;
    private boolean fundamentalsUpdated;
}
