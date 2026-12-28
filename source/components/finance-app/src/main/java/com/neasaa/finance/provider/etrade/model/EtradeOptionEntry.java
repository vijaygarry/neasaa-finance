package com.neasaa.finance.provider.etrade.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class EtradeOptionEntry {

    @JsonProperty("strikePrice")
    private BigDecimal strikePrice;

    @JsonProperty("bid")
    private BigDecimal bid;

    @JsonProperty("ask")
    private BigDecimal ask;

    @JsonProperty("lastPrice")
    private BigDecimal lastPrice;

    @JsonProperty("volume")
    private Integer volume;

    @JsonProperty("openInterest")
    private Integer openInterest;

    @JsonProperty("optionSymbol")
    private String optionSymbol;

    @JsonProperty("change")
    private BigDecimal change;

    @JsonProperty("changePercent")
    private BigDecimal changePercent;

    @JsonProperty("OptionGreeks")
    private EtradeOptionGreeks optionGreeks;
}
