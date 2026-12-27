package com.neasaa.finance.provider.etrade;

import com.neasaa.base.app.operation.exception.InternalServerException;
import com.neasaa.finance.provider.StockDataProvider;
import com.neasaa.finance.provider.etrade.model.EtradeAll;
import com.neasaa.finance.provider.etrade.model.EtradeQuoteData;
import com.neasaa.finance.provider.etrade.model.EtradeQuoteResponse;
import com.neasaa.finance.provider.model.StockFundamentalsData;
import com.neasaa.finance.provider.model.StockPriceData;
import java.util.List;
import lombok.extern.log4j.Log4j2;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Log4j2
@Component
public class EtradeStockDataProvider implements StockDataProvider {

  @Autowired
  private EtradeStockClient etradeStockClient;

  @Override
  public StockPriceData fetchStockPrice(String symbol) {
    log.info("Fetching stock detail from ETrade API for symbol: " + symbol);
    EtradeQuoteResponse response = etradeStockClient.fetchQuote(symbol);

    if (response == null || response.getQuoteResponse() == null) {
      throw new InternalServerException("No data returned from E*TRADE for symbol " + symbol);
    }

    List<EtradeQuoteData> quoteDataList = response.getQuoteResponse().getQuoteData();
    if (quoteDataList == null || quoteDataList.isEmpty()) {
      throw new InternalServerException("No quote data returned from E*TRADE for symbol " + symbol);
    }

    EtradeQuoteData quoteData = quoteDataList.get(0);
    log.info("E*TRADE quote data: {}", quoteData);
    EtradeAll all = quoteData.getAll();
    log.info("E*TRADE all data: {}", all);

    StockPriceData priceData = StockPriceData.builder()
        .symbol(quoteData.getProduct() != null ? quoteData.getProduct().getSymbol() : symbol)
        .currentPrice(all.getLastTrade())
        .changePercentage(all.getChangeClosePercentage())
        .change(all.getChangeClose())
        .volume(all.getTotalVolume())
        .dayHigh(all.getHigh())
        .dayLow(all.getLow())
        .week52High(all.getHigh52())
        .week52Low(all.getLow52())
        .marketCap(all.getMarketCap())
        .previousClose(all.getPreviousClose())
        .open(all.getOpen())
        .exchange(all.getPrimaryExchange())
        .timestamp(all.getTimeOfLastTrade())
        .build();

    log.info("E*TRADE stock price data for symbol={}: currentPrice={}, change={} ({}%),"
            + " dayHigh={}, dayLow={}, volume={}, previousClose={}, open={},"
            + " week52High={}, week52Low={}, marketCap={}, exchange={}, timestamp={}",
        priceData.getSymbol(), priceData.getCurrentPrice(),
        priceData.getChange(), priceData.getChangePercentage(),
        priceData.getDayHigh(), priceData.getDayLow(), priceData.getVolume(),
        priceData.getPreviousClose(), priceData.getOpen(),
        priceData.getWeek52High(), priceData.getWeek52Low(),
        priceData.getMarketCap(), priceData.getExchange(), priceData.getTimestamp());

    return priceData;
  }

  @Override
  public StockFundamentalsData fetchStockFundamentals(String symbol) {
    // E*TRADE fundamentals not yet implemented — quote only
    return StockFundamentalsData.builder().symbol(symbol).build();
  }
}
