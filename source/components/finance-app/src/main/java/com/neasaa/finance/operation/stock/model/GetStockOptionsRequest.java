package com.neasaa.finance.operation.stock.model;

import com.neasaa.base.app.operation.model.OperationRequest;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class GetStockOptionsRequest extends OperationRequest {

    public enum Period {
        ONE_MONTH, TWO_MONTHS, THREE_MONTHS, SIX_MONTHS, ONE_YEAR
    }

    public enum OptionType {
        CALL, PUT, ALL
    }

    private String symbol;
    private Period period;
    private boolean includeWeekly;
    private BigDecimal priceFrom;
    private BigDecimal priceTo;
    private OptionType optionType;

    public GetStockOptionsRequest() {}

    @Override
    public void normalize() {
        if (symbol != null) {
            symbol = symbol.trim().toUpperCase();
        }
        if (period == null) {
            period = Period.THREE_MONTHS;
        }
        if (optionType == null) {
            optionType = OptionType.ALL;
        }
    }
}
