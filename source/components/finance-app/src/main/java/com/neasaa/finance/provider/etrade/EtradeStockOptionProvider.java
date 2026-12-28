package com.neasaa.finance.provider.etrade;

import com.neasaa.finance.provider.StockOptionProvider;
import com.neasaa.finance.provider.etrade.model.EtradeExpireDateResponse;
import com.neasaa.finance.provider.etrade.model.EtradeExpirationDate;
import com.neasaa.finance.provider.etrade.model.EtradeOptionChainResponse;
import com.neasaa.finance.provider.etrade.model.EtradeOptionEntry;
import com.neasaa.finance.provider.etrade.model.EtradeOptionGreeks;
import com.neasaa.finance.provider.etrade.model.EtradeOptionPair;
import com.neasaa.finance.provider.model.OptionChainData;
import com.neasaa.finance.provider.model.OptionContractData;
import com.neasaa.finance.provider.model.OptionExpirationData;
import com.neasaa.finance.provider.model.OptionGreeksData;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import lombok.extern.log4j.Log4j2;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Log4j2
@Component
public class EtradeStockOptionProvider implements StockOptionProvider {

    @Autowired
    private EtradeOptionsClient etradeOptionsClient;

    @Override
    public OptionChainData fetchOptionChain(String symbol) {
        log.info("Fetching option chain from E*TRADE for symbol={}", symbol);

        List<EtradeExpirationDate> expiries = fetchFutureExpiries(symbol);
        log.info("Found {} future expiry dates for symbol={}", expiries.size(), symbol);

        List<OptionExpirationData> expirations = new ArrayList<>();
        for (EtradeExpirationDate expiry : expiries) {
            OptionExpirationData expirationData = fetchExpiration(symbol, expiry);
            if (expirationData != null) {
                expirations.add(expirationData);
            }
        }
        
        OptionChainData optionChainData = OptionChainData.builder()
                .symbol(symbol)
                .expirations(expirations)
                .build();

        log.info("Option chain for symbol={}: {} expirations, {} total contracts",
                symbol,
                expirations.size(),
                expirations.stream().mapToInt(e -> e.getContracts() == null ? 0 : e.getContracts().size()).sum());
        for (OptionExpirationData exp : expirations) {
            log.info("  Expiry={} frequency={} contracts={}",
                    exp.getExpiryDate(), exp.getFrequency(),
                    exp.getContracts() == null ? 0 : exp.getContracts().size());
        }

        return optionChainData;
    }

    private OptionExpirationData fetchExpiration(String symbol, EtradeExpirationDate expiry) {
        EtradeOptionChainResponse chain = etradeOptionsClient.fetchOptionChain(
                symbol, expiry.getYear(), expiry.getMonth(), expiry.getDay());

        if (chain == null || chain.getOptionChainResponse() == null) {
            return null;
        }

        List<EtradeOptionPair> pairs = chain.getOptionChainResponse().getOptionPair();
        if (pairs == null || pairs.isEmpty()) {
            return null;
        }

        LocalDate expiryDate = LocalDate.of(expiry.getYear(), expiry.getMonth(), expiry.getDay());
        String frequency = toFrequency(expiry.getExpiryType());

        List<OptionContractData> contracts = new ArrayList<>();
        for (EtradeOptionPair pair : pairs) {
            if (pair.getCall() != null && pair.getCall().getStrikePrice() != null) {
                contracts.add(toContractData("CALL", pair.getCall()));
            }
            if (pair.getPut() != null && pair.getPut().getStrikePrice() != null) {
                contracts.add(toContractData("PUT", pair.getPut()));
            }
        }

        return OptionExpirationData.builder()
                .expiryDate(expiryDate)
                .frequency(frequency)
                .contracts(contracts)
                .build();
    }

    private OptionContractData toContractData(String optionType, EtradeOptionEntry entry) {
        OptionGreeksData greeks = null;
        if (entry.getOptionGreeks() != null) {
            EtradeOptionGreeks g = entry.getOptionGreeks();
            greeks = OptionGreeksData.builder()
                    .delta(g.getDelta())
                    .gamma(g.getGamma())
                    .theta(g.getTheta())
                    .vega(g.getVega())
                    .rho(g.getRho())
                    .iv(g.getIv())
                    .build();
        }
        return OptionContractData.builder()
                .optionType(optionType)
                .strikePrice(entry.getStrikePrice())
                .optionSymbol(entry.getOptionSymbol())
                .lastPrice(entry.getLastPrice())
                .bid(entry.getBid())
                .ask(entry.getAsk())
                .change(entry.getChange())
                .changePercent(entry.getChangePercent())
                .openInterest(entry.getOpenInterest())
                .volume(entry.getVolume())
                .greeks(greeks)
                .build();
    }

    private List<EtradeExpirationDate> fetchFutureExpiries(String symbol) {
        EtradeExpireDateResponse response = etradeOptionsClient.fetchExpireDates(symbol);
        if (response == null
                || response.getOptionExpireDateResponse() == null
                || response.getOptionExpireDateResponse().getExpirationDate() == null) {
            return Collections.emptyList();
        }

        LocalDate today = LocalDate.now();
        return response.getOptionExpireDateResponse().getExpirationDate().stream()
                .filter(e -> !LocalDate.of(e.getYear(), e.getMonth(), e.getDay()).isBefore(today))
                .toList();
    }

    private String toFrequency(String expiryType) {
        if ("WEEKLY".equalsIgnoreCase(expiryType)) return "WEEKLY";
        return "MONTHLY";
    }
}
