package com.neasaa.finance.ops.etrade;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.StringJoiner;
import java.util.TreeMap;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Extends an E*TRADE OAuth access token's session without browser interaction.
 *
 * IMPORTANT: This only works while the token is still valid (before midnight ET).
 * Once a token has expired, run EtradeTokenFetcher for the full OAuth flow instead.
 *
 * Run from Gradle:
 *   ./gradlew :components:ops-tools:runEtradeTokenRenewer
 *   ./gradlew :components:ops-tools:runEtradeTokenRenewerSandbox
 *
 * Prerequisites:
 *   - local.properties must contain etrade.prod.access.token and etrade.prod.access.token.secret
 *   - Token must still be valid (not yet expired)
 *
 * On success, prints new token values ready to paste into local.properties.
 */
public class EtradeTokenRenewer {

  private static final String PROD_BASE_URL    = "https://api.etrade.com";
  private static final String SANDBOX_BASE_URL = "https://apisb.etrade.com";

  public static void main(String[] args) throws Exception {
    if (args.length < 4) {
      System.err.println("Usage: EtradeTokenRenewer <consumerKey> <consumerSecret> <accessToken> <tokenSecret> [sandbox]");
      System.exit(1);
    }

    String consumerKey    = args[0];
    String consumerSecret = args[1];
    String accessToken    = args[2];
    String tokenSecret    = args[3];
    String baseUrl        = (args.length >= 5 && "sandbox".equalsIgnoreCase(args[4]))
                            ? SANDBOX_BASE_URL : PROD_BASE_URL;

    System.out.println("=== E*TRADE OAuth Token Renewer ===");
    System.out.println("Environment: " + (baseUrl.equals(SANDBOX_BASE_URL) ? "sandbox" : "prod") + "\n");

    String renewUrl   = baseUrl + "/oauth/renew_access_token";
    String authHeader = buildAuthorizationHeader(renewUrl, consumerKey, consumerSecret, accessToken, tokenSecret);

    System.out.println("Renewing access token...");
    String response = get(renewUrl, authHeader);
    System.out.println("Response: " + response + "\n");

    Map<String, String> responseParams = parseQueryString(response);
    String newAccessToken       = responseParams.get("oauth_token");
    String newAccessTokenSecret = responseParams.get("oauth_token_secret");

    if (newAccessToken == null) {
      System.err.println("Renewal failed. The token may have already expired (past midnight ET).");
      System.err.println("Run runEtradeTokenFetcher for the full OAuth flow to generate a new token.");
      System.exit(1);
    }

    System.out.println("=== Update these in local.properties ===");
    System.out.println("etrade.prod.access.token=" + newAccessToken);
    System.out.println("etrade.prod.access.token.secret=" + newAccessTokenSecret);
  }

  private static String buildAuthorizationHeader(
      String url, String consumerKey, String consumerSecret,
      String accessToken, String tokenSecret) {

    String nonce     = UUID.randomUUID().toString().replace("-", "");
    String timestamp = String.valueOf(System.currentTimeMillis() / 1000);

    Map<String, String> oauthParams = new LinkedHashMap<>();
    oauthParams.put("oauth_consumer_key", consumerKey);
    oauthParams.put("oauth_nonce", nonce);
    oauthParams.put("oauth_signature_method", "HMAC-SHA1");
    oauthParams.put("oauth_timestamp", timestamp);
    oauthParams.put("oauth_token", accessToken);
    oauthParams.put("oauth_version", "1.0");

    String signature = computeSignature("GET", url, oauthParams, consumerSecret, tokenSecret);
    oauthParams.put("oauth_signature", signature);

    StringBuilder header = new StringBuilder("OAuth realm=\"\"");
    for (Map.Entry<String, String> e : oauthParams.entrySet()) {
      header.append(", ").append(e.getKey()).append("=\"").append(encode(e.getValue())).append("\"");
    }
    return header.toString();
  }

  private static String computeSignature(
      String method, String url, Map<String, String> oauthParams,
      String consumerSecret, String tokenSecret) {

    Map<String, String> sorted = new TreeMap<>(oauthParams);
    StringJoiner paramJoiner = new StringJoiner("&");
    for (Map.Entry<String, String> e : sorted.entrySet()) {
      paramJoiner.add(encode(e.getKey()) + "=" + encode(e.getValue()));
    }
    String signatureBase = method + "&" + encode(url) + "&" + encode(paramJoiner.toString());
    String signingKey    = encode(consumerSecret) + "&" + encode(tokenSecret);
    return hmacSha1(signatureBase, signingKey);
  }

  private static String get(String urlStr, String authHeader) throws Exception {
    HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
    conn.setRequestMethod("GET");
    conn.setRequestProperty("Authorization", authHeader);
    conn.setRequestProperty("Accept", "application/x-www-form-urlencoded");

    int status = conn.getResponseCode();
    BufferedReader reader = new BufferedReader(new InputStreamReader(
        status < 400 ? conn.getInputStream() : conn.getErrorStream(), StandardCharsets.UTF_8));
    StringBuilder sb = new StringBuilder();
    String line;
    while ((line = reader.readLine()) != null) sb.append(line);
    return sb.toString();
  }

  private static Map<String, String> parseQueryString(String qs) throws Exception {
    Map<String, String> map = new LinkedHashMap<>();
    for (String pair : qs.split("&")) {
      String[] kv = pair.split("=", 2);
      if (kv.length == 2) {
        map.put(URLDecoder.decode(kv[0], StandardCharsets.UTF_8),
                URLDecoder.decode(kv[1], StandardCharsets.UTF_8));
      }
    }
    return map;
  }

  private static String encode(String value) {
    return URLEncoder.encode(value, StandardCharsets.UTF_8);
  }

  private static String hmacSha1(String data, String key) {
    try {
      Mac mac = Mac.getInstance("HmacSHA1");
      mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA1"));
      return Base64.getEncoder().encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    } catch (NoSuchAlgorithmException | InvalidKeyException e) {
      throw new RuntimeException("Failed to sign OAuth request", e);
    }
  }
}
