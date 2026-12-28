package com.neasaa.finance.provider.etrade;

import com.neasaa.finance.provider.etrade.model.EtradeExpireDateResponse;
import com.neasaa.finance.provider.etrade.model.EtradeOptionChainResponse;
import jakarta.annotation.PostConstruct;
import java.util.LinkedHashMap;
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
public class EtradeOptionsClient {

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
        baseUrl        = baseUrl.trim();
        consumerKey    = consumerKey.trim();
        consumerSecret = consumerSecret.trim();
        accessToken    = accessToken.trim();
        tokenSecret    = tokenSecret.trim();
    }

    /**
     * Fetches all available option expiration dates for the given symbol.
     * Uses expiryType=ALL to include both weekly and monthly expirations.
     */
    public EtradeExpireDateResponse fetchExpireDates(String symbol) {
        String baseEndpoint = baseUrl + "/v1/market/optionexpiredate";

        Map<String, String> queryParams = new LinkedHashMap<>();
        queryParams.put("symbol", symbol);
        queryParams.put("expiryType", "ALL");

        String urlWithParams = baseEndpoint + "?symbol=" + symbol + "&expiryType=ALL";

        String authHeader = EtradeOAuthSigner.buildAuthorizationHeader(
                baseEndpoint, queryParams, consumerKey, consumerSecret, accessToken, tokenSecret);

        HttpHeaders headers = new HttpHeaders();
        headers.set("Authorization", authHeader);
        headers.set("Accept", "application/json");

        try {
            return restTemplate.exchange(
                    urlWithParams, HttpMethod.GET, new HttpEntity<>(headers),
                    EtradeExpireDateResponse.class).getBody();
        } catch (Exception e) {
            log.error("Failed to fetch E*TRADE expire dates for symbol={}", symbol, e);
            throw new RuntimeException("Failed to fetch option expire dates for " + symbol, e);
        }
    }

    /**
     * Fetches the full CALL+PUT option chain for one expiration date.
     * Uses priceType=ALL to retrieve all available strikes.
     */
    public EtradeOptionChainResponse fetchOptionChain(String symbol, int year, int month, int day) {
        String baseEndpoint = baseUrl + "/v1/market/optionchains";

        Map<String, String> queryParams = new LinkedHashMap<>();
        queryParams.put("symbol", symbol);
        queryParams.put("expiryYear", String.valueOf(year));
        queryParams.put("expiryMonth", String.valueOf(month));
        queryParams.put("expiryDay", String.valueOf(day));
        queryParams.put("chainType", "CALLPUT");
        queryParams.put("priceType", "ALL");
        queryParams.put("skipAdjusted", "true");
        queryParams.put("optionCategory", "STANDARD");

        String urlWithParams = baseEndpoint
                + "?symbol=" + symbol
                + "&expiryYear=" + year
                + "&expiryMonth=" + month
                + "&expiryDay=" + day
                + "&chainType=CALLPUT"
                + "&priceType=ALL"
                + "&skipAdjusted=true"
                + "&optionCategory=STANDARD";

        String authHeader = EtradeOAuthSigner.buildAuthorizationHeader(
                baseEndpoint, queryParams, consumerKey, consumerSecret, accessToken, tokenSecret);

        HttpHeaders headers = new HttpHeaders();
        headers.set("Authorization", authHeader);
        headers.set("Accept", "application/json");

        try {
            return restTemplate.exchange(
                    urlWithParams, HttpMethod.GET, new HttpEntity<>(headers),
                    EtradeOptionChainResponse.class).getBody();
        } catch (Exception e) {
            log.error("Failed to fetch E*TRADE option chain for symbol={} expiry={}-{}-{}", symbol, year, month, day, e);
            throw new RuntimeException("Failed to fetch option chain for " + symbol + " expiry " + year + "-" + month + "-" + day, e);
        }
    }
}
