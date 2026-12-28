package com.neasaa.finance.provider.model;

import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OptionChainData {

    private String symbol;
    private List<OptionExpirationData> expirations;
}
