# Security Architecture — SEO Rank Tracker Agent Skill

## 1. Threat Model

Because this skill accepts arbitrary user-supplied URLs and fetches them over HTTP(S), the primary security risk is **Server-Side Request Forgery (SSRF)**, along with denial-of-service via slow responses, oversized payloads, or infinite redirect loops.

---

## 2. Implemented Protections

### A. URL Syntax & Protocol Validation (`src/utils/urlValidator.js`)
- Allows **only** `http:` and `https:` protocols (`file://`, `ftp://`, `javascript:`, `data:` are rejected).
- Rejects URLs containing embedded credentials (`https://user:pass@host`).
- Blocks explicit internal hostnames (`localhost`, `localhost.localdomain`, `ip6-localhost`, `ip6-loopback`, `metadata.google.internal`, `metadata.goog`, `169.254.169.254`, `100.100.100.200`) and suffixes (`.localhost`, `.local`, `.internal`, `.localdomain`).

### B. Private & Reserved IP Blocking (`isPrivateOrReservedIP`)
- **IPv4**: Blocks `0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10` (CGNAT), `127.0.0.0/8` (loopback), `169.254.0.0/16` (link-local & cloud metadata), `172.16.0.0/12`, `192.0.0.0/24`, `192.0.2.0/24`, `192.168.0.0/16`, `198.18.0.0/15`, `198.51.100.0/24`, `203.0.113.0/24`, `224.0.0.0/4+` (multicast/reserved).
- **IPv6**: Blocks `::`, `::1`, `fc00::/7` (ULA), `fe80::/10` (link-local), `ff00::/8` (multicast), and IPv4-mapped IPv6 addresses (`::ffff:127.0.0.1`, hex-encoded `::ffff:7f00:1`).

### C. DNS Resolution Safeguards (`validateAndResolveUrl`)
- Resolves hostnames via `dns.lookup(hostname, { all: true })` **before** issuing `fetch` and rejects if **any** returned IP is private or reserved.

### D. Safe Redirect & Request Limits (`src/fetcher.js`)
- Uses `redirect: "manual"` and re-runs `validateAndResolveUrl()` on every `Location` target (maximum **5** hops) to block open-redirect SSRF attacks.
- **Timeout**: `AbortController` aborts requests after **15,000 ms**.
- **Payload Cap**: Rejects responses exceeding **5 MB** (`5 * 1024 * 1024` bytes) via `Content-Length` check and actual buffer length check.
- **Content-Type Guard**: Accepts only `text/html` or `application/xhtml+xml` when `Content-Type` is present.

---

## 3. Known Security Limitations

- **TOCTOU DNS Rebinding**: Node.js `fetch` performs its own connection after `dns.lookup`. A malicious authoritative DNS server with a 0-second TTL could theoretically return a public IP during validation and a private IP milliseconds later during `fetch`. Mitigating this fully requires a custom `undici` dispatcher/lookup hook.
- **No `robots.txt` Enforcement**: This single-page on-demand tool fetches only the user-requested URL and does not crawl domains.
