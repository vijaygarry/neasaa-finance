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
import java.util.Scanner;
import java.util.StringJoiner;
import java.util.TreeMap;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * One-time utility to obtain E*TRADE OAuth access tokens.
 *
 * Usage:
 *   ./gradlew :components:ops-tools:runEtradeTokenFetcher --args="<consumerKey> <consumerSecret> [sandbox]"
 *
 * Arguments:
 *   consumerKey    - E*TRADE API key
 *   consumerSecret - E*TRADE API secret
 *   sandbox        - optional; pass the word "sandbox" to use the sandbox environment
 *
 * Example (prod):
 *   --args="abc123 xyz789"
 *
 * Example (sandbox):
 *   --args="abc123 xyz789 sandbox"
 */
public class EtradeTokenFetcher {

  private static final String PROD_BASE_URL    = "https://api.etrade.com";
  private static final String SANDBOX_BASE_URL = "https://apisb.etrade.com";

  public static void main(String[] args) throws Exception {
    if (args.length < 2) {
      System.err.println("Usage: EtradeTokenFetcher <consumerKey> <consumerSecret> [sandbox]");
      System.exit(1);
    }

    String consumerKey    = args[0];
    String consumerSecret = args[1];
    String baseUrl        = (args.length >= 3 && "sandbox".equalsIgnoreCase(args[2]))
                            ? SANDBOX_BASE_URL : PROD_BASE_URL;

    System.out.println("=== E*TRADE OAuth Token Fetcher ===");
    System.out.println("Environment: " + (baseUrl.equals(SANDBOX_BASE_URL) ? "sandbox" : "prod") + "\n");

    // Step 1: Get request token
    System.out.println("Step 1: Fetching request token...");
    String requestTokenUrl    = baseUrl + "/oauth/request_token";
    String requestTokenHeader = buildRequestTokenHeader(requestTokenUrl, consumerKey, consumerSecret);
    String step1Response      = get(requestTokenUrl, requestTokenHeader);
    System.out.println("Response: " + step1Response + "\n");

    Map<String, String> step1Params = parseQueryString(step1Response);
    String requestToken       = step1Params.get("oauth_token");
    String requestTokenSecret = step1Params.get("oauth_token_secret");

    if (requestToken == null) {
      System.err.println("Failed to get request token. Check your consumer key and secret.");
      System.exit(1);
    }

    // Step 2: User authorizes in browser
    String authUrl = "https://us.etrade.com/e/t/etws/authorize?key=" + consumerKey + "&token=" + requestToken;
    System.out.println("Step 2: Open this URL in your browser and log into E*TRADE:");
    System.out.println("  " + authUrl);
    System.out.print("\nEnter the verifier code shown by E*TRADE: ");
    String verifier = new Scanner(System.in).nextLine().trim();

    // Step 3: Exchange for access token
    System.out.println("\nStep 3: Fetching access token...");
    String accessTokenUrl    = baseUrl + "/oauth/access_token";
    String accessTokenHeader = buildAccessTokenHeader(
        accessTokenUrl, consumerKey, consumerSecret, requestToken, requestTokenSecret, verifier);
    String step3Response     = get(accessTokenUrl, accessTokenHeader);
    System.out.println("Response: " + step3Response + "\n");

    Map<String, String> step3Params = parseQueryString(step3Response);
    String accessToken       = step3Params.get("oauth_token");
    String accessTokenSecret = step3Params.get("oauth_token_secret");

    if (accessToken == null) {
      System.err.println("Failed to get access token. Check the verifier code and try again.");
      System.exit(1);
    }

    System.out.println("=== Add these to local.properties ===");
    System.out.println("etrade.prod.access.token=" + accessToken);
    System.out.println("etrade.prod.access.token.secret=" + accessTokenSecret);
  }

  // Step 1: oauth_callback must be signed, oauth_token must be absent
  private static String buildRequestTokenHeader(String url, String consumerKey, String consumerSecret) {
    String nonce     = UUID.randomUUID().toString().replace("-", "");
    String timestamp = String.valueOf(System.currentTimeMillis() / 1000);

    Map<String, String> oauthParams = new LinkedHashMap<>();
    oauthParams.put("oauth_callback", "oob");
    oauthParams.put("oauth_consumer_key", consumerKey);
    oauthParams.put("oauth_nonce", nonce);
    oauthParams.put("oauth_signature_method", "HMAC-SHA1");
    oauthParams.put("oauth_timestamp", timestamp);
    oauthParams.put("oauth_version", "1.0");

    String signature = computeSignature("GET", url, oauthParams, consumerSecret, "");
    oauthParams.put("oauth_signature", signature);
    return buildHeader(oauthParams);
  }

  // Step 3: includes request token + verifier in signed params
  private static String buildAccessTokenHeader(
      String url, String consumerKey, String consumerSecret,
      String requestToken, String requestTokenSecret, String verifier) {

    String nonce     = UUID.randomUUID().toString().replace("-", "");
    String timestamp = String.valueOf(System.currentTimeMillis() / 1000);

    Map<String, String> oauthParams = new LinkedHashMap<>();
    oauthParams.put("oauth_consumer_key", consumerKey);
    oauthParams.put("oauth_nonce", nonce);
    oauthParams.put("oauth_signature_method", "HMAC-SHA1");
    oauthParams.put("oauth_timestamp", timestamp);
    oauthParams.put("oauth_token", requestToken);
    oauthParams.put("oauth_verifier", verifier);
    oauthParams.put("oauth_version", "1.0");

    String signature = computeSignature("GET", url, oauthParams, consumerSecret, requestTokenSecret);
    oauthParams.put("oauth_signature", signature);
    return buildHeader(oauthParams);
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

  private static String buildHeader(Map<String, String> oauthParams) {
    StringBuilder header = new StringBuilder("OAuth realm=\"\"");
    for (Map.Entry<String, String> e : oauthParams.entrySet()) {
      header.append(", ").append(e.getKey()).append("=\"").append(encode(e.getValue())).append("\"");
    }
    return header.toString();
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
