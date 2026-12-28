package com.neasaa.finance.operation.stock;

import com.neasaa.base.app.operation.AbstractOperation;
import com.neasaa.base.app.operation.exception.OperationException;
import com.neasaa.base.app.operation.exception.ValidationException;
import com.neasaa.finance.dao.entity.Asset;
import com.neasaa.finance.dao.entity.AssetFundamentals;
import com.neasaa.finance.dao.entity.AssetPrice;
import com.neasaa.finance.dao.entity.OptionContract;
import com.neasaa.finance.dao.pg.AssetDao;
import com.neasaa.finance.dao.pg.AssetFundamentalsDao;
import com.neasaa.finance.dao.pg.AssetPriceDao;
import com.neasaa.finance.dao.pg.OptionContractDao;
import com.neasaa.finance.operation.FinanceOperationNames;
import com.neasaa.finance.operation.stock.model.GetStockOptionsRequest;
import com.neasaa.finance.operation.stock.model.GetStockOptionsRequest.OptionType;
import com.neasaa.finance.operation.stock.model.GetStockOptionsRequest.Period;
import com.neasaa.finance.operation.stock.model.GetStockOptionsResponse;
import com.neasaa.finance.operation.stock.model.GetStockOptionsResponse.ExpirationGroup;
import com.neasaa.finance.operation.stock.model.GetStockOptionsResponse.OptionContractDetail;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.extern.log4j.Log4j2;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;

@Log4j2
@Component("GetStockOptionsOperation")
@Scope("prototype")
public class GetStockOptionsOperation
        extends AbstractOperation<GetStockOptionsRequest, GetStockOptionsResponse> {

    @Autowired
    private AssetDao assetDao;

    @Autowired
    private AssetPriceDao assetPriceDao;

    @Autowired
    private AssetFundamentalsDao assetFundamentalsDao;

    @Autowired
    private OptionContractDao optionContractDao;

    @Override
    public String getOperationName() {
        return FinanceOperationNames.STOCK_OPTIONS;
    }

    @Override
    public void doValidate(GetStockOptionsRequest request) throws OperationException {
        if (request.getSymbol() == null || request.getSymbol().isBlank()) {
            throw new ValidationException("A stock symbol is required.");
        }
        if (request.getPriceFrom() != null && request.getPriceTo() != null
                && request.getPriceFrom().compareTo(request.getPriceTo()) > 0) {
            throw new ValidationException("priceFrom must be less than or equal to priceTo.");
        }
    }

    @Override
    public GetStockOptionsResponse doExecute(GetStockOptionsRequest request) throws OperationException {
        String symbol = request.getSymbol();
        log.info("Fetching option chain for symbol={} period={} includeWeekly={} optionType={}"
                + " priceFrom={} priceTo={}",
                symbol, request.getPeriod(), request.isIncludeWeekly(), request.getOptionType(),
                request.getPriceFrom(), request.getPriceTo());

        Asset asset = assetDao.getBySymbol(symbol);
        if (asset == null) {
            throw new ValidationException("Stock symbol '" + symbol + "' not found.");
        }
        if (!asset.isOptionSupported()) {
            throw new ValidationException("Options are not supported for symbol '" + symbol + "'.");
        }

        AssetPrice assetPrice = assetPriceDao.getByAssetId(asset.getAssetId());
        AssetFundamentals fundamentals = assetFundamentalsDao.getByAssetId(asset.getAssetId());

        LocalDate today = LocalDate.now();
        LocalDate expiryDateTo = computeExpiryDateTo(today, request.getPeriod());

        String optionTypeFilter = toDbOptionType(request.getOptionType());

        List<OptionContract> contracts = optionContractDao.findByFilters(
                asset.getAssetId(),
                expiryDateTo,
                optionTypeFilter,
                request.isIncludeWeekly(),
                request.getPriceFrom(),
                request.getPriceTo());

        log.info("Found {} option contracts for symbol={}", contracts.size(), symbol);

        LocalDate earningsDate = fundamentals != null && fundamentals.getNextEarningsDate() != null
                && !fundamentals.getNextEarningsDate().isBefore(today)
                ? fundamentals.getNextEarningsDate() : null;
        LocalDate dividendExDate = fundamentals != null && fundamentals.getDividendExDate() != null
                && !fundamentals.getDividendExDate().isBefore(today)
                ? fundamentals.getDividendExDate() : null;

        List<LocalDate> earningsDates = buildEarningsDates(earningsDate);
        List<GetStockOptionsResponse.EarningsDate> earningsDatesResponse = buildEarningsDatesResponse(earningsDate);

        List<ExpirationGroup> expirations = groupByExpiration(contracts, today, earningsDates, dividendExDate);

        GetStockOptionsResponse response = new GetStockOptionsResponse();
        response.setSymbol(symbol);
        response.setCurrentPrice(assetPrice != null ? assetPrice.getCurrentPrice() : null);
        response.setEarningsDates(earningsDatesResponse);
        response.setDividendExDate(dividendExDate);
        response.setExpirations(expirations);
        return response;
    }

    private LocalDate computeExpiryDateTo(LocalDate today, Period period) {
        if (period == null) return today.plusMonths(3);
        return switch (period) {
            case ONE_MONTH -> today.plusMonths(1);
            case TWO_MONTHS -> today.plusMonths(2);
            case THREE_MONTHS -> today.plusMonths(3);
            case SIX_MONTHS -> today.plusMonths(6);
            case ONE_YEAR -> today.plusMonths(12);
        };
    }

    private String toDbOptionType(OptionType optionType) {
        if (optionType == null || optionType == OptionType.ALL) return null;
        return optionType.name();
    }

    /** If a single earnings date is known, project two more quarters out at 3-month intervals. */
    private List<LocalDate> buildEarningsDates(LocalDate earningsDate) {
        if (earningsDate == null) return List.of();
        return List.of(earningsDate, earningsDate.plusMonths(3), earningsDate.plusMonths(6));
    }

    private List<GetStockOptionsResponse.EarningsDate> buildEarningsDatesResponse(LocalDate earningsDate) {
        if (earningsDate == null) return List.of();
        return List.of(
                GetStockOptionsResponse.EarningsDate.builder().date(earningsDate).fabricated(false).build(),
                GetStockOptionsResponse.EarningsDate.builder().date(earningsDate.plusMonths(3)).fabricated(true).build(),
                GetStockOptionsResponse.EarningsDate.builder().date(earningsDate.plusMonths(6)).fabricated(true).build());
    }

    private List<ExpirationGroup> groupByExpiration(
            List<OptionContract> contracts,
            LocalDate today,
            List<LocalDate> earningsDates,
            LocalDate dividendExDate) {

        // LinkedHashMap preserves insertion order; contracts are pre-sorted by expiryDate
        Map<LocalDate, ExpirationGroupBuilder> groups = new LinkedHashMap<>();

        for (OptionContract c : contracts) {
            groups.computeIfAbsent(c.getExpiryDate(), d -> new ExpirationGroupBuilder(d, c.getFrequency()));
            groups.get(c.getExpiryDate()).add(c);
        }

        List<ExpirationGroup> result = new ArrayList<>();
        for (ExpirationGroupBuilder builder : groups.values()) {
            result.add(builder.build(today, earningsDates, dividendExDate));
        }
        return result;
    }

    private static OptionContractDetail toDetail(OptionContract c) {
        return OptionContractDetail.builder()
                .contractId(c.getContractId())
                .strikePrice(c.getStrikePrice())
                .lotSize(c.getLotSize())
                .optionSymbol(c.getOptionSymbol())
                .optionPrice(c.getOptionPrice())
                .bid(c.getBid())
                .ask(c.getAsk())
                .change(c.getChange())
                .changePercent(c.getChangePercent())
                .openInterest(c.getOpenInterest())
                .volume(c.getVolume())
                .delta(c.getDelta())
                .gamma(c.getGamma())
                .theta(c.getTheta())
                .vega(c.getVega())
                .rho(c.getRho())
                .iv(c.getIv())
                .priceUpdatedDate(c.getPriceUpdatedDate())
                .build();
    }

    private static class ExpirationGroupBuilder {
        private final LocalDate expirationDate;
        private final String frequency;
        private final List<OptionContractDetail> calls = new ArrayList<>();
        private final List<OptionContractDetail> puts = new ArrayList<>();

        ExpirationGroupBuilder(LocalDate expirationDate, String frequency) {
            this.expirationDate = expirationDate;
            this.frequency = frequency;
        }

        void add(OptionContract c) {
            if ("CALL".equals(c.getOptionType())) {
                calls.add(toDetail(c));
            } else {
                puts.add(toDetail(c));
            }
        }

        ExpirationGroup build(LocalDate today, List<LocalDate> earningsDates, LocalDate dividendExDate) {
            boolean hasEarnings = earningsDates.stream().anyMatch(
                    d -> !d.isBefore(today) && !d.isAfter(expirationDate));
            boolean hasDividend = dividendExDate != null
                    && !dividendExDate.isBefore(today)
                    && !dividendExDate.isAfter(expirationDate);

            return ExpirationGroup.builder()
                    .expirationDate(expirationDate)
                    .frequency(frequency)
                    .earningsBeforeExpiration(hasEarnings)
                    .dividendBeforeExpiration(hasDividend)
                    .calls(calls.isEmpty() ? null : calls)
                    .puts(puts.isEmpty() ? null : puts)
                    .build();
        }
    }
}
