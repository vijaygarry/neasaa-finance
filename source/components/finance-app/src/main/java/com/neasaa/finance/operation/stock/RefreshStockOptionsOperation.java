package com.neasaa.finance.operation.stock;

import com.neasaa.base.app.operation.AbstractOperation;
import com.neasaa.base.app.operation.exception.OperationException;
import com.neasaa.base.app.operation.exception.ValidationException;
import com.neasaa.finance.dao.entity.Asset;
import com.neasaa.finance.dao.pg.AssetDao;
import com.neasaa.finance.dao.pg.OptionContractDao;
import com.neasaa.finance.operation.FinanceOperationNames;
import com.neasaa.finance.operation.stock.model.RefreshStockOptionsRequest;
import com.neasaa.finance.operation.stock.model.RefreshStockOptionsResponse;
import com.neasaa.finance.provider.StockOptionProvider;
import com.neasaa.finance.provider.model.OptionChainData;
import com.neasaa.finance.provider.model.OptionContractData;
import com.neasaa.finance.provider.model.OptionExpirationData;
import com.neasaa.finance.provider.model.OptionGreeksData;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;
import lombok.extern.log4j.Log4j2;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;

@Log4j2
@Component("RefreshStockOptionsOperation")
@Scope("prototype")
public class RefreshStockOptionsOperation
        extends AbstractOperation<RefreshStockOptionsRequest, RefreshStockOptionsResponse> {

    private static final int SYSTEM_USER_ID = 1;
    private static final int LOT_SIZE = 100;

    @Autowired
    private AssetDao assetDao;

    @Autowired
    private OptionContractDao optionContractDao;

    @Autowired
    private StockOptionProvider stockOptionProvider;

    @Override
    public String getOperationName() {
        return FinanceOperationNames.REFRESH_STOCK_OPTIONS;
    }

    @Override
    public void doValidate(RefreshStockOptionsRequest request) throws OperationException {
        if (request.getSymbol() == null || request.getSymbol().isBlank()) {
            throw new ValidationException("A stock symbol is required.");
        }
    }

    @Override
    public RefreshStockOptionsResponse doExecute(RefreshStockOptionsRequest request) throws OperationException {
        String symbol = request.getSymbol();
        log.info("Refreshing option chain for symbol={}", symbol);

        Asset asset = assetDao.getBySymbol(symbol);
        if (asset == null) {
            throw new ValidationException("Stock symbol '" + symbol + "' not found.");
        }
        if (!asset.isOptionSupported()) {
            throw new ValidationException("Options are not supported for symbol '" + symbol + "'.");
        }

        OptionChainData chain = stockOptionProvider.fetchOptionChain(symbol);

        int expirationsProcessed = 0;
        int contractsUpserted = 0;
        int pricesUpdated = 0;

        List<OptionExpirationData> expirations = chain.getExpirations();
        if (expirations != null) {
            for (OptionExpirationData expiration : expirations) {
                try {
                    int[] counts = processExpiration(asset.getAssetId(), symbol, expiration);
                    contractsUpserted += counts[0];
                    pricesUpdated += counts[1];
                    expirationsProcessed++;
                } catch (Exception e) {
                    log.warn("Skipping expiration {} for symbol={} due to error: {}",
                            expiration.getExpiryDate(), symbol, e.getMessage());
                }
            }
        }

        log.info("Refresh complete for symbol={}: expirationsProcessed={} contractsUpserted={} pricesUpdated={}",
                symbol, expirationsProcessed, contractsUpserted, pricesUpdated);

        RefreshStockOptionsResponse response = new RefreshStockOptionsResponse();
        response.setSymbol(symbol);
        response.setExpirationsProcessed(expirationsProcessed);
        response.setContractsUpserted(contractsUpserted);
        response.setPricesUpdated(pricesUpdated);
        response.setLastUpdated(new Date());
        return response;
    }

    /** Returns [contractsUpserted, pricesUpdated] for one expiry. */
    private int[] processExpiration(int assetId, String symbol, OptionExpirationData expiration) {
        List<OptionContractData> contracts = expiration.getContracts();
        if (contracts == null || contracts.isEmpty()) {
            return new int[]{0, 0};
        }

        int contractsCount = 0;
        int pricesCount = 0;

        for (OptionContractData contract : contracts) {
            if (contract.getStrikePrice() == null) {
                continue;
            }
            String optionSymbol = resolveOptionSymbol(
                    contract.getOptionSymbol(), symbol,
                    contract.getOptionType(), contract.getStrikePrice(), expiration.getExpiryDate());

            long contractId = optionContractDao.findOrCreateContract(
                    assetId, contract.getOptionType(), contract.getStrikePrice(),
                    expiration.getExpiryDate(), expiration.getFrequency(), LOT_SIZE,
                    optionSymbol, SYSTEM_USER_ID);

            if (contractId > 0) {
                OptionGreeksData g = contract.getGreeks();
                optionContractDao.savePrice(
                        contractId,
                        contract.getLastPrice(),
                        contract.getBid(),
                        contract.getAsk(),
                        contract.getChange(),
                        contract.getChangePercent(),
                        contract.getOpenInterest(),
                        contract.getVolume(),
                        g != null ? g.getDelta() : null,
                        g != null ? g.getGamma() : null,
                        g != null ? g.getTheta() : null,
                        g != null ? g.getVega() : null,
                        g != null ? g.getRho() : null,
                        g != null ? g.getIv() : null);
                contractsCount++;
                pricesCount++;
            }
        }

        return new int[]{contractsCount, pricesCount};
    }

    private String resolveOptionSymbol(
            String providerSymbol, String underlyingSymbol,
            String optionType, BigDecimal strikePrice, LocalDate expiryDate) {
        if (providerSymbol != null && !providerSymbol.isBlank()) {
            return providerSymbol;
        }
        String ticker = underlyingSymbol.length() > 6
                ? underlyingSymbol.substring(0, 6).toUpperCase()
                : underlyingSymbol.toUpperCase();
        String dateStr = String.format("%02d%02d%02d",
                expiryDate.getYear() % 100, expiryDate.getMonthValue(), expiryDate.getDayOfMonth());
        String side = "CALL".equals(optionType) ? "C" : "P";
        long strikeInt = strikePrice.multiply(BigDecimal.valueOf(1000)).longValue();
        return ticker + dateStr + side + String.format("%08d", strikeInt);
    }
}
