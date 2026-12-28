package com.neasaa.finance.provider;

import com.neasaa.finance.provider.model.OptionChainData;

public interface StockOptionProvider {

    OptionChainData fetchOptionChain(String symbol);
}
