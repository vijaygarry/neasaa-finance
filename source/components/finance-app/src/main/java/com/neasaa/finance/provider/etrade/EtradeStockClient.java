package com.neasaa.finance.provider.etrade;

import com.neasaa.finance.provider.etrade.model.EtradeQuoteResponse;
import jakarta.annotation.PostConstruct;
import java.util.Collections;
import java.util.Map;
import lombok.extern.log4j.Log4j2;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

@Log4j2
@Component
public class EtradeStockClient {

  @Value("${etrade.prod.base.url}")
  private String baseUrl;

  @Value("${etrade.prod.apikey}")
  private String consumerKey;

  @Value("${etrade.prod.secretkey}")
  private String consumerSecret;

  @Value("${etrade.prod.access.token}")
  private String accessToken;

  @Value("${etrade.prod.access.token.secret}")
  private String tokenSecret;

  @Autowired
  private RestTemplate restTemplate;

  @PostConstruct
  private void trimCredentials() {
    baseUrl       = baseUrl.trim();
    consumerKey   = consumerKey.trim();
    consumerSecret = consumerSecret.trim();
    accessToken   = accessToken.trim();
    tokenSecret   = tokenSecret.trim();
  }

  /**
   * Fetches a stock quote for the given symbol from E*TRADE.
   * Uses detailFlag=ALL to get full intraday price data.
   *
   * <p>Access tokens expire at midnight ET. Run ops-tools:runEtradeTokenRenewer each morning,
   * or ops-tools:runEtradeTokenFetcher for the full OAuth flow after revocation.
   */
  public EtradeQuoteResponse fetchQuote(String symbol) {
    String url = baseUrl + "/v1/market/quote/" + symbol;
    Map<String, String> queryParams = Collections.singletonMap("detailFlag", "ALL");

    String authHeader = EtradeOAuthSigner.buildAuthorizationHeader(
        url, queryParams, consumerKey, consumerSecret, accessToken, tokenSecret);

    HttpHeaders headers = new HttpHeaders();
    headers.set("Authorization", authHeader);
    headers.set("Accept", "application/json");

    try {
      return restTemplate
          .exchange(url + "?detailFlag=ALL", HttpMethod.GET, new HttpEntity<>(headers), EtradeQuoteResponse.class)
          .getBody();
    } catch (Exception e) {
      log.error("Failed to fetch E*TRADE quote for symbol {}", symbol, e);
      throw new RuntimeException("Failed to fetch E*TRADE quote for " + symbol, e);
    }
  }
}
