package com.neasaa.finance.provider.model;

import java.math.BigDecimal;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OptionContractData {

    private String optionType;
    private BigDecimal strikePrice;
    private String optionSymbol;
    private BigDecimal lastPrice;
    private BigDecimal bid;
    private BigDecimal ask;
    private BigDecimal change;
    private BigDecimal changePercent;
    private Integer openInterest;
    private Integer volume;
    private OptionGreeksData greeks;
}
