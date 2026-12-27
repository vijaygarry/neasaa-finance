package com.neasaa.finance.provider.etrade;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.StringJoiner;
import java.util.TreeMap;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.apache.commons.codec.binary.Base64;

public class EtradeOAuthSigner {

  private EtradeOAuthSigner() {}

  /**
   * Builds the OAuth 1.0a Authorization header for a signed GET request.
   *
   * @param baseUrl      full URL without query params (used in signature base string)
   * @param queryParams  query parameters included in the request URL (empty map if none)
   */
  public static String buildAuthorizationHeader(
      String baseUrl,
      Map<String, String> queryParams,
      String consumerKey,
      String consumerSecret,
      String accessToken,
      String tokenSecret) {

    String nonce = UUID.randomUUID().toString().replace("-", "");
    String timestamp = String.valueOf(System.currentTimeMillis() / 1000);

    Map<String, String> oauthParams = new LinkedHashMap<>();
    oauthParams.put("oauth_consumer_key", consumerKey);
    oauthParams.put("oauth_nonce", nonce);
    oauthParams.put("oauth_signature_method", "HMAC-SHA1");
    oauthParams.put("oauth_timestamp", timestamp);
    oauthParams.put("oauth_token", accessToken);
    oauthParams.put("oauth_version", "1.0");

    // All params sorted alphabetically for signature
    Map<String, String> allParams = new TreeMap<>();
    allParams.putAll(queryParams);
    allParams.putAll(oauthParams);

    StringJoiner paramJoiner = new StringJoiner("&");
    for (Map.Entry<String, String> entry : allParams.entrySet()) {
      paramJoiner.add(encode(entry.getKey()) + "=" + encode(entry.getValue()));
    }

    String signatureBase = "GET"
        + "&" + encode(baseUrl)
        + "&" + encode(paramJoiner.toString());

    String signingKey = encode(consumerSecret) + "&" + encode(tokenSecret);
    String signature = hmacSha1(signatureBase, signingKey);

    oauthParams.put("oauth_signature", signature);

    StringBuilder header = new StringBuilder("OAuth realm=\"\"");
    for (Map.Entry<String, String> entry : oauthParams.entrySet()) {
      header.append(", ").append(entry.getKey()).append("=\"").append(encode(entry.getValue())).append("\"");
    }

    return header.toString();
  }

  private static String encode(String value) {
    return URLEncoder.encode(value, StandardCharsets.UTF_8);
  }

  private static String hmacSha1(String data, String key) {
    try {
      Mac mac = Mac.getInstance("HmacSHA1");
      mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA1"));
      byte[] rawBytes = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
      return Base64.encodeBase64String(rawBytes);
    } catch (NoSuchAlgorithmException | InvalidKeyException e) {
      throw new RuntimeException("Failed to sign OAuth request", e);
    }
  }
}
