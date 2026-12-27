package com.neasaa.finance.operation.stock.model;

import com.neasaa.base.app.operation.model.OperationResponse;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
public class GetStockDetailsResponse extends OperationResponse {

    private String symbol;
    private String name;
    private String displayName;
    private String assetType;
    private String industry;
    private String market;
    private boolean optionSupported;

    private StockPrice price;
    private StockFundamentals fundamentals;
    private Date lastUpdated;

    public GetStockDetailsResponse() {}

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StockPrice {
        private BigDecimal currentPrice;
        private BigDecimal previousClose;
        private BigDecimal marketOpen;
        private BigDecimal dayHigh;
        private BigDecimal dayLow;
        private BigDecimal marketChange;
        private BigDecimal marketChangePercent;
        private Long volume;
        private Date marketTime;
        private BigDecimal bid;
        private BigDecimal ask;
        private Integer bidSize;
        private Integer askSize;
        private BigDecimal preMarketPrice;
        private BigDecimal preMarketChange;
        private BigDecimal preMarketChangePercent;
        private BigDecimal week52High;
        private BigDecimal week52Low;
        private BigDecimal fiftyDayAverage;
        private BigDecimal fiftyDayAverageChange;
        private BigDecimal twoHundredDayAverage;
        private BigDecimal twoHundredDayAverageChange;
        private Long avgDailyVolume3Month;
        private Long avgDailyVolume10Day;
        private BigDecimal marketCap;
        private BigDecimal dividendYield;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StockFundamentals {
        private BigDecimal peTtm;
        private BigDecimal peFtm;
        private BigDecimal epsTtm;
        private BigDecimal epsForward;
        private BigDecimal epsCurrentYear;
        private BigDecimal priceEpsCurrentYear;
        private BigDecimal dividendRate;
        private LocalDate dividendExDate;
        private LocalDate dividendPayDate;
        private LocalDate nextEarningsDate;
        private LocalDate earningsStartDate;
        private LocalDate earningsEndDate;
        private BigDecimal averageAnalystRating;
        private String analystRatingLevel;
        private BigDecimal oneYearPriceTarget;
        private LocalDate priceTargetUpdatedDate;
    }
}
