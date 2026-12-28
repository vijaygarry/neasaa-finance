package com.neasaa.finance.operation.stock.model;

import com.neasaa.base.app.operation.model.OperationResponse;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
public class GetStockOptionsResponse extends OperationResponse {

    private String symbol;
    private BigDecimal currentPrice;
    private List<EarningsDate> earningsDates;
    private LocalDate dividendExDate;
    private List<ExpirationGroup> expirations;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EarningsDate {
        private LocalDate date;
        private boolean fabricated;
    }

    public GetStockOptionsResponse() {}

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExpirationGroup {
        private LocalDate expirationDate;
        private String frequency;
        private boolean earningsBeforeExpiration;
        private boolean dividendBeforeExpiration;
        private List<OptionContractDetail> calls;
        private List<OptionContractDetail> puts;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OptionContractDetail {
        private long contractId;
        private BigDecimal strikePrice;
        private int lotSize;
        private String optionSymbol;
        private BigDecimal optionPrice;
        private BigDecimal bid;
        private BigDecimal ask;
        private BigDecimal change;
        private BigDecimal changePercent;
        private Integer openInterest;
        private Integer volume;
        private BigDecimal delta;
        private BigDecimal gamma;
        private BigDecimal theta;
        private BigDecimal vega;
        private BigDecimal rho;
        private BigDecimal iv;
        private Date priceUpdatedDate;
    }
}
