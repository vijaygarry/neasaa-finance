package com.neasaa.finance.provider.etrade.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class EtradeQuoteData {

  @JsonProperty("All")
  private EtradeAll all;

  @JsonProperty("Product")
  private EtradeProduct product;

  @JsonProperty("dateTimeUTC")
  private Long dateTimeUTC;
}
