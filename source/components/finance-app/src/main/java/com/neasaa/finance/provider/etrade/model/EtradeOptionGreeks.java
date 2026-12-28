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
public class EtradeOptionGreeks {

    @JsonProperty("delta")
    private BigDecimal delta;

    @JsonProperty("gamma")
    private BigDecimal gamma;

    @JsonProperty("theta")
    private BigDecimal theta;

    @JsonProperty("vega")
    private BigDecimal vega;

    @JsonProperty("rho")
    private BigDecimal rho;

    @JsonProperty("iv")
    private BigDecimal iv;
}
