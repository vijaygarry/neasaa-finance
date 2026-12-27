package com.neasaa.finance.operation.stock;

import com.neasaa.base.app.operation.AbstractOperation;
import com.neasaa.base.app.operation.exception.OperationException;
import com.neasaa.base.app.operation.exception.ValidationException;
import com.neasaa.finance.dao.entity.Asset;
import com.neasaa.finance.dao.entity.AssetFundamentals;
import com.neasaa.finance.dao.entity.AssetPrice;
import com.neasaa.finance.dao.pg.AssetDao;
import com.neasaa.finance.dao.pg.AssetFundamentalsDao;
import com.neasaa.finance.dao.pg.AssetPriceDao;
import com.neasaa.finance.operation.FinanceOperationNames;
import com.neasaa.finance.operation.stock.model.RefreshStockDataRequest;
import com.neasaa.finance.operation.stock.model.RefreshStockDataResponse;
import com.neasaa.finance.provider.StockDataProvider;
import com.neasaa.finance.provider.etrade.EtradeStockDataProvider;
import com.neasaa.finance.provider.model.StockFundamentalsData;
import com.neasaa.finance.provider.model.StockPriceData;
import java.util.Date;
import lombok.extern.log4j.Log4j2;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;

@Log4j2
@Component("RefreshStockDataOperation")
@Scope("prototype")
public class RefreshStockDataOperation
        extends AbstractOperation<RefreshStockDataRequest, RefreshStockDataResponse> {

    private static final String PROVIDER_ETRADE = "ETRADE";

    @Autowired
    private AssetDao assetDao;

    @Autowired
    private AssetPriceDao assetPriceDao;

    @Autowired
    private AssetFundamentalsDao assetFundamentalsDao;

    @Autowired(required = false)
    private EtradeStockDataProvider etradeStockDataProvider;

    @Override
    public String getOperationName() {
        return FinanceOperationNames.REFRESH_STOCK_DATA;
    }

    @Override
    public void doValidate(RefreshStockDataRequest request) throws OperationException {
        if (request.getSymbol() == null || request.getSymbol().isBlank()) {
            throw new ValidationException("A stock symbol is required.");
        }
        if (PROVIDER_ETRADE.equalsIgnoreCase(request.getProvider()) && etradeStockDataProvider == null) {
            throw new ValidationException("E*TRADE provider is not currently active.");
        }
    }

    @Override
    public RefreshStockDataResponse doExecute(RefreshStockDataRequest request) throws OperationException {
        String symbol = request.getSymbol();
        log.info("Refreshing stock data for symbol={} provider={}", symbol, request.getProvider());

        Asset asset = assetDao.getBySymbol(symbol);
        if (asset == null) {
            throw new ValidationException("Stock symbol '" + symbol + "' not found.");
        }

        StockDataProvider provider = resolveProvider(request.getProvider());
        Date now = new Date();

        StockPriceData priceData = provider.fetchStockPrice(symbol);
        boolean priceUpdated = upsertAssetPrice(asset.getAssetId(), priceData, now);

        StockFundamentalsData fundamentalsData = provider.fetchStockFundamentals(symbol);
        boolean fundamentalsUpdated = false;
        if (hasFundamentalsData(fundamentalsData)) {
            fundamentalsUpdated = upsertAssetFundamentals(asset.getAssetId(), fundamentalsData, now);
        }

        RefreshStockDataResponse response = new RefreshStockDataResponse();
        response.setSymbol(symbol);
        response.setLastUpdated(now);
        response.setPriceUpdated(priceUpdated);
        response.setFundamentalsUpdated(fundamentalsUpdated);
        return response;
    }

    private StockDataProvider resolveProvider(String providerName) {
        return etradeStockDataProvider;
    }

    private boolean upsertAssetPrice(int assetId, StockPriceData priceData, Date now) {
        AssetPrice existing = assetPriceDao.getByAssetId(assetId);
        AssetPrice entity = toAssetPrice(assetId, priceData, now);
        if (existing == null) {
            assetPriceDao.insert(entity);
        } else {
            assetPriceDao.update(entity);
        }
        return true;
    }

    private boolean upsertAssetFundamentals(int assetId, StockFundamentalsData data, Date now) {
        AssetFundamentals existing = assetFundamentalsDao.getByAssetId(assetId);
        AssetFundamentals entity = toAssetFundamentals(assetId, data, now);
        if (existing == null) {
            assetFundamentalsDao.insert(entity);
        } else {
            assetFundamentalsDao.update(entity);
        }
        return true;
    }

    private AssetPrice toAssetPrice(int assetId, StockPriceData d, Date now) {
        Date marketTime = d.getTimestamp() != null ? new Date(d.getTimestamp() * 1000L) : now;
        return AssetPrice.builder()
                .assetId(assetId)
                .currentPrice(d.getCurrentPrice())
                .previousClose(d.getPreviousClose())
                .marketOpen(d.getOpen())
                .dayHigh(d.getDayHigh())
                .dayLow(d.getDayLow())
                .marketChange(d.getChange())
                .marketChangePercent(d.getChangePercentage())
                .volume(d.getVolume())
                .marketTime(marketTime)
                .week52High(d.getWeek52High())
                .week52Low(d.getWeek52Low())
                .fiftyDayAverage(d.getPriceAvg50())
                .twoHundredDayAverage(d.getPriceAvg200())
                .marketCap(d.getMarketCap())
                .lastUpdatedDate(now)
                .build();
    }

    private AssetFundamentals toAssetFundamentals(int assetId, StockFundamentalsData d, Date now) {
        return AssetFundamentals.builder()
                .assetId(assetId)
                .peTtm(d.getPriceToEarningsRatioTtm())
                .peFtm(d.getForwardPriceToEarningsGrowthRatio())
                .epsTtm(d.getEarningsPerShareTtm())
                .dividendRate(d.getDividendRate())
                .dividendExDate(d.getDividendExDate())
                .dividendPayDate(d.getDividendPayDate())
                .nextEarningsDate(d.getNextEarningsDate())
                .earningsStartDate(d.getEarningsStartDate())
                .earningsEndDate(d.getEarningsEndDate())
                .averageAnalystRating(d.getAverageAnalystRating())
                .analystRatingLevel(d.getAnalystRatingLevel())
                .oneYearPriceTarget(d.getOneYearPriceTarget())
                .lastUpdatedDate(now)
                .build();
    }

    private boolean hasFundamentalsData(StockFundamentalsData d) {
        return d != null
                && (d.getPriceToEarningsRatioTtm() != null
                        || d.getEarningsPerShareTtm() != null
                        || d.getDividendRate() != null
                        || d.getNextEarningsDate() != null
                        || d.getOneYearPriceTarget() != null);
    }
}
