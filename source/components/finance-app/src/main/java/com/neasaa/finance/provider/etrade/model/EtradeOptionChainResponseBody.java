package com.neasaa.finance.provider.etrade.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class EtradeOptionChainResponseBody {

    @JsonProperty("OptionPair")
    private List<EtradeOptionPair> optionPair;

    @JsonProperty("SelectedED")
    private EtradeExpirationDate selectedED;
}
