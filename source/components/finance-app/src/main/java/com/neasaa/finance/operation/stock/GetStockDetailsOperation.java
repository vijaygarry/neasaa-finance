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
import com.neasaa.finance.operation.stock.model.GetStockDetailsRequest;
import com.neasaa.finance.operation.stock.model.GetStockDetailsResponse;
import com.neasaa.finance.operation.stock.model.GetStockDetailsResponse.StockFundamentals;
import com.neasaa.finance.operation.stock.model.GetStockDetailsResponse.StockPrice;
import lombok.extern.log4j.Log4j2;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;

@Log4j2
@Component("GetStockDetailsOperation")
@Scope("prototype")
public class GetStockDetailsOperation
        extends AbstractOperation<GetStockDetailsRequest, GetStockDetailsResponse> {

    @Autowired
    private AssetDao assetDao;

    @Autowired
    private AssetPriceDao assetPriceDao;

    @Autowired
    private AssetFundamentalsDao assetFundamentalsDao;

    @Override
    public String getOperationName() {
        return FinanceOperationNames.STOCK_DETAILS;
    }

    @Override
    public void doValidate(GetStockDetailsRequest request) throws OperationException {
        if (request.getSymbol() == null || request.getSymbol().isBlank()) {
            throw new ValidationException("A stock symbol is required.");
        }
    }

    @Override
    public GetStockDetailsResponse doExecute(GetStockDetailsRequest request) throws OperationException {
        String symbol = request.getSymbol();
        log.info("Fetching stock details for symbol={}", symbol);

        Asset asset = assetDao.getBySymbol(symbol);
        if (asset == null) {
            throw new ValidationException("Stock symbol '" + symbol + "' not found.");
        }

        GetStockDetailsResponse response = new GetStockDetailsResponse();
        response.setSymbol(asset.getSymbol());
        response.setName(asset.getName());
        response.setDisplayName(asset.getDisplayName());
        response.setAssetType(asset.getAssetType());
        response.setIndustry(asset.getIndustry());
        response.setMarket(asset.getMarket());
        response.setOptionSupported(asset.isOptionSupported());

        AssetPrice assetPrice = assetPriceDao.getByAssetId(asset.getAssetId());
        if (assetPrice != null) {
            response.setLastUpdated(assetPrice.getLastUpdatedDate());
            response.setPrice(StockPrice.builder()
                    .currentPrice(assetPrice.getCurrentPrice())
                    .previousClose(assetPrice.getPreviousClose())
                    .marketOpen(assetPrice.getMarketOpen())
                    .dayHigh(assetPrice.getDayHigh())
                    .dayLow(assetPrice.getDayLow())
                    .marketChange(assetPrice.getMarketChange())
                    .marketChangePercent(assetPrice.getMarketChangePercent())
                    .volume(assetPrice.getVolume())
                    .marketTime(assetPrice.getMarketTime())
                    .bid(assetPrice.getBid())
                    .ask(assetPrice.getAsk())
                    .bidSize(assetPrice.getBidSize())
                    .askSize(assetPrice.getAskSize())
                    .preMarketPrice(assetPrice.getPreMarketPrice())
                    .preMarketChange(assetPrice.getPreMarketChange())
                    .preMarketChangePercent(assetPrice.getPreMarketChangePercent())
                    .week52High(assetPrice.getWeek52High())
                    .week52Low(assetPrice.getWeek52Low())
                    .fiftyDayAverage(assetPrice.getFiftyDayAverage())
                    .fiftyDayAverageChange(assetPrice.getFiftyDayAverageChange())
                    .twoHundredDayAverage(assetPrice.getTwoHundredDayAverage())
                    .twoHundredDayAverageChange(assetPrice.getTwoHundredDayAverageChange())
                    .avgDailyVolume3Month(assetPrice.getAvgDailyVolume3Month())
                    .avgDailyVolume10Day(assetPrice.getAvgDailyVolume10Day())
                    .marketCap(assetPrice.getMarketCap())
                    .dividendYield(assetPrice.getDividendYield())
                    .build());
        }

        AssetFundamentals fundamentals = assetFundamentalsDao.getByAssetId(asset.getAssetId());
        if (fundamentals != null) {
            response.setFundamentals(StockFundamentals.builder()
                    .peTtm(fundamentals.getPeTtm())
                    .peFtm(fundamentals.getPeFtm())
                    .epsTtm(fundamentals.getEpsTtm())
                    .epsForward(fundamentals.getEpsForward())
                    .epsCurrentYear(fundamentals.getEpsCurrentYear())
                    .priceEpsCurrentYear(fundamentals.getPriceEpsCurrentYear())
                    .dividendRate(fundamentals.getDividendRate())
                    .dividendExDate(fundamentals.getDividendExDate())
                    .dividendPayDate(fundamentals.getDividendPayDate())
                    .nextEarningsDate(fundamentals.getNextEarningsDate())
                    .earningsStartDate(fundamentals.getEarningsStartDate())
                    .earningsEndDate(fundamentals.getEarningsEndDate())
                    .averageAnalystRating(fundamentals.getAverageAnalystRating())
                    .analystRatingLevel(fundamentals.getAnalystRatingLevel())
                    .oneYearPriceTarget(fundamentals.getOneYearPriceTarget())
                    .priceTargetUpdatedDate(fundamentals.getPriceTargetUpdatedDate())
                    .build());
        }

        return response;
    }
}
