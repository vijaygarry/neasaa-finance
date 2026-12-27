# E*TRADE API Setup Guide

This guide explains how to obtain E*TRADE API credentials, generate OAuth tokens, and configure the Neasaa Finance app to use the E*TRADE market data provider.

---

## Overview

E*TRADE requires two separate sets of credentials to make API calls:

| Credential | What it identifies | Validity | Where it comes from |
|---|---|---|---|
| **Consumer Key + Secret** | Your application | Permanent | E*TRADE developer portal (one-time) |
| **Access Token + Secret** | Your authorized session | Until midnight ET daily | Generated via OAuth flow |

Both are required on every API call. The consumer key/secret proves who you are; the access token proves you are authorised to access the account for that day.

> **Why two sets?** Even if someone steals your consumer key, they cannot make API calls without your access token — and vice versa. E*TRADE signs every request using both secrets combined, so compromising one alone is not enough.

---

## Step 1 — Get Consumer Key and Secret (One-Time)

1. Go to `https://developer.etrade.com/getting-started`
2. Accept the **User Intent Survey** and **API Agreement** at the bottom of the page
3. After accepting, the page displays your keys:

```
Thank you for accepting the API Developer Agreement. We have saved your response and processed your live consumer key.
Your active PROD API key is: <prod.apikey>, and secret is: <prod.secretkey>.
Your active SANDBOX API key is: <sandbox.apikey>, and secret is: <sandbox.secretkey>.
```

4. Record all four values securely — **do not share them**. Anyone with these keys can perform transactions on your behalf.

5. Add them to `source/local.properties` (this file is git-ignored):

```properties
etrade.prod.apikey=<prod.apikey>
etrade.prod.secretkey=<prod.secretkey>

etrade.sandbox.apikey=<sandbox.apikey>
etrade.sandbox.secretkey=<sandbox.secretkey>
```

> **Sandbox vs Prod:** Use the sandbox environment for development and testing — it uses simulated market data and does not touch real accounts. Use prod only when you are ready to fetch live data.

---

## Step 2 — Generate OAuth Access Token (First Time)

Access tokens are obtained through a 3-step OAuth 1.0a flow. The ops-tools Gradle task handles all three steps automatically.

From `source/`, run:

```bash
# Production
./gradlew :components:ops-tools:runEtradeTokenFetcher

# Sandbox
./gradlew :components:ops-tools:runEtradeTokenFetcherSandbox
```

The command walks through the following steps:

### What the tool does

**Step 1 — Fetch a temporary request token**

The tool calls E*TRADE and gets back a short-lived request token. This token is not usable for API calls — it is only a placeholder to identify this authorization attempt.

```
Step 1: Fetching request token...
Response: oauth_token=<tempToken>&oauth_token_secret=<tempSecret>&oauth_callback_confirmed=true
```

**Step 2 — Authorize in browser**

The tool prints a URL. Open it in your browser and log into E*TRADE:

```
Step 2: Open this URL in your browser and log into E*TRADE:
  https://us.etrade.com/e/t/etws/authorize?key=<apikey>&token=<tempToken>
```

- **Production:** Log in with your real E*TRADE account credentials and click **Accept**. E*TRADE shows a verifier code on screen.
- **Sandbox:** No real login needed. E*TRADE shows a verifier code (always `WUNHE` in sandbox).

Enter the verifier code when prompted:

```
Enter the verifier code shown by E*TRADE: █
```

**Step 3 — Exchange for the final access token**

The tool uses the verifier to exchange the temporary request token for the real access token:

```
Step 3: Fetching access token...
Response: oauth_token=<accessToken>&oauth_token_secret=<tokenSecret>

=== Add these to local.properties ===
etrade.prod.access.token=<accessToken>
etrade.prod.access.token.secret=<tokenSecret>
```

### After the tool completes

Add the printed values to **both** config files:

**`source/local.properties`** (for Gradle ops-tools):
```properties
etrade.prod.access.token=<accessToken>
etrade.prod.access.token.secret=<tokenSecret>
```

**`source/components/finance-app/src/main/config/finance.properties`** (for the Spring app):
```properties
etrade.prod.apikey=<prod.apikey>
etrade.prod.secretkey=<prod.secretkey>
etrade.prod.access.token=<accessToken>
etrade.prod.access.token.secret=<tokenSecret>
```

> **Why two files?** `local.properties` is git-ignored and read by Gradle tools. `finance.properties` is on the Spring Boot classpath and read by the running application. Both need the values to work independently.

---

## Daily Token Renewal

Access tokens expire at **midnight ET** every day. After expiry, renew without going through the browser flow:

```bash
# Production
./gradlew :components:ops-tools:runEtradeTokenRenewer

# Sandbox
./gradlew :components:ops-tools:runEtradeTokenRenewerSandbox
```

The tool reads the current access token from `local.properties`, calls E*TRADE's renewal endpoint, and prints the new token values to paste back into both config files.

| Scenario | Command |
|---|---|
| First time / token revoked | `runEtradeTokenFetcher` (requires browser login) |
| Daily renewal | `runEtradeTokenRenewer` (no browser needed) |

> **If renewal fails:** The token may have been revoked or gone unused for too long. Fall back to `runEtradeTokenFetcher` to go through the full OAuth flow again.

---

## Configuration Reference

### `local.properties` (git-ignored — Gradle tools)

```properties
etrade.prod.apikey=
etrade.prod.secretkey=
etrade.prod.access.token=
etrade.prod.access.token.secret=

etrade.sandbox.apikey=
etrade.sandbox.secretkey=
etrade.sandbox.access.token=
etrade.sandbox.access.token.secret=
```

### `finance.properties` (Spring Boot app)

```properties
etrade.active=false
etrade.prod.base.url=https://api.etrade.com
etrade.prod.apikey=
etrade.prod.secretkey=
etrade.prod.access.token=
etrade.prod.access.token.secret=
```

---

## Sandbox vs Production

| | Sandbox | Production |
|---|---|---|
| Base URL | `https://apisb.etrade.com` | `https://api.etrade.com` |
| Gradle task | `runEtradeTokenFetcherSandbox` | `runEtradeTokenFetcher` |
| Browser login required | No | Yes (real E*TRADE account) |
| Verifier code | Always `WUNHE` | Unique code shown after login |
| Market data | Simulated | Live |
| Token expiry | Midnight ET | Midnight ET |
