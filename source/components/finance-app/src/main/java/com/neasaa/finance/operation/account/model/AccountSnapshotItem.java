package com.neasaa.finance.operation.account.model;

import java.math.BigDecimal;
import java.util.Date;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AccountSnapshotItem {

    private String symbol;
    private String optionSymbol;
    private String description;
    private BigDecimal quantity;
    private BigDecimal lastPrice;
    private BigDecimal lastPriceChange;
    private BigDecimal currentValue;
    private BigDecimal averageCostBasis;
    private BigDecimal totalCostBasis;
    private BigDecimal todayGainLoss;
    private BigDecimal dailyGainLossPercent;
    private BigDecimal totalGainLoss;
    private BigDecimal totalGainLossPercent;
    private BigDecimal percentOfAccount;
    private String positionType;
    private Date lastUpdatedDate;
}
