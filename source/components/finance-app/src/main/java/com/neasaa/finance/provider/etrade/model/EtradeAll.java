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
public class EtradeAll {

  @JsonProperty("lastTrade")
  private BigDecimal lastTrade;

  @JsonProperty("changeClose")
  private BigDecimal changeClose;

  @JsonProperty("changeClosePercentage")
  private BigDecimal changeClosePercentage;

  @JsonProperty("open")
  private BigDecimal open;

  @JsonProperty("high")
  private BigDecimal high;

  @JsonProperty("low")
  private BigDecimal low;

  @JsonProperty("totalVolume")
  private Long totalVolume;

  @JsonProperty("high52")
  private BigDecimal high52;

  @JsonProperty("low52")
  private BigDecimal low52;

  @JsonProperty("marketCap")
  private BigDecimal marketCap;

  @JsonProperty("previousClose")
  private BigDecimal previousClose;

  @JsonProperty("primaryExchange")
  private String primaryExchange;

  @JsonProperty("timeOfLastTrade")
  private Long timeOfLastTrade;
}
