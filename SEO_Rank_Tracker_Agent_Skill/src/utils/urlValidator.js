import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata.goog",
  "169.254.169.254",
  "100.100.100.200",
]);

const BLOCKED_HOSTNAME_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".localdomain",
];

/**
 * Checks whether an IPv4 address belongs to a private, loopback, link-local,
 * multicast, or otherwise reserved non-public range.
 * @param {string} ip
 * @returns {boolean}
 */
export function isPrivateOrReservedIPv4(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b, c] = parts;

  // 0.0.0.0/8 (Current network)
  if (a === 0) return true;
  // 10.0.0.0/8 (Private)
  if (a === 10) return true;
  // 100.64.0.0/10 (Carrier-grade NAT / Shared Address Space)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (Loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (Link-local & Cloud Metadata 169.254.169.254)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (Private)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.0.0.0/24 (IETF Protocol Assignments)
  if (a === 192 && b === 0 && c === 0) return true;
  // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 0 && c === 2) return true;
  // 192.168.0.0/16 (Private)
  if (a === 192 && b === 168) return true;
  // 198.18.0.0/15 (Benchmarking)
  if (a === 198 && (b === 18 || b === 19)) return true;
  // 198.51.100.0/24 (TEST-NET-2)
  if (a === 198 && b === 51 && c === 100) return true;
  // 203.0.113.0/24 (TEST-NET-3)
  if (a === 203 && b === 0 && c === 113) return true;
  // 224.0.0.0/4 (Multicast) & 240.0.0.0/4 (Reserved / Broadcast)
  if (a >= 224) return true;

  return false;
}

/**
 * Checks whether an IPv6 address is loopback, link-local, unique-local,
 * unspecified, multicast, or an IPv4-mapped private address.
 * @param {string} ip
 * @returns {boolean}
 */
export function isPrivateOrReservedIPv6(ip) {
  const normalized = ip.toLowerCase().split("%")[0];

  if (normalized === "::" || normalized === "::1") return true;

  // IPv4-mapped IPv6 (e.g., ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (normalized.startsWith("::ffff:")) {
    const rest = normalized.slice(7);
    if (net.isIPv4(rest)) {
      return isPrivateOrReservedIPv4(rest);
    }
    const hexParts = rest.split(":");
    if (hexParts.length === 2) {
      const high = parseInt(hexParts[0], 16);
      const low = parseInt(hexParts[1], 16);
      if (!Number.isNaN(high) && !Number.isNaN(low)) {
        const ipv4 = `${(high >> 8) & 0xff}.${high & 0xff}.${(low >> 8) & 0xff}.${low & 0xff}`;
        return isPrivateOrReservedIPv4(ipv4);
      }
    }
    return true;
  }

  // Unique Local Addresses (fc00::/7 -> fc00..fdff)
  if (/^f[cd][0-9a-f]{2}:/.test(normalized) || /^f[cd][0-9a-f]{0,2}$/.test(normalized)) {
    return true;
  }
  // Link-local (fe80::/10 -> fe80..febf)
  if (/^fe[89ab][0-9a-f]:/.test(normalized)) {
    return true;
  }
  // Multicast (ff00::/8)
  if (normalized.startsWith("ff")) {
    return true;
  }

  return false;
}

/**
 * Returns true if an IP (v4 or v6) is private or reserved.
 * @param {string} ip
 * @returns {boolean}
 */
export function isPrivateOrReservedIP(ip) {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateOrReservedIPv4(ip);
  if (version === 6) return isPrivateOrReservedIPv6(ip);
  return true;
}

/**
 * Validates URL syntax, protocol, and hostname without performing DNS lookup.
 * @param {string} rawUrl
 * @returns {URL}
 */
export function validateUrlSyntax(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    throw new Error("A non-empty URL string is required.");
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(`Invalid URL format: "${rawUrl}"`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Unsupported protocol "${parsed.protocol}". Only http: and https: are allowed.`);
  }

  if (parsed.username || parsed.password) {
    throw new Error("URLs containing embedded credentials are not allowed.");
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!hostname) {
    throw new Error("URL must include a valid hostname.");
  }

  if (BLOCKED_HOSTNAMES.has(hostname)) {
    throw new Error(`Access to blocked internal hostname "${hostname}" is not permitted.`);
  }

  for (const suffix of BLOCKED_HOSTNAME_SUFFIXES) {
    if (hostname.endsWith(suffix)) {
      throw new Error(`Access to internal hostname "${hostname}" is not permitted.`);
    }
  }

  if (net.isIP(hostname) !== 0 && isPrivateOrReservedIP(hostname)) {
    throw new Error(`Access to private or reserved IP address "${hostname}" is not permitted.`);
  }

  return parsed;
}

/**
 * Validates URL syntax and resolves DNS to ensure all target IPs are public.
 * Prevents SSRF against localhost, private networks, and cloud metadata services.
 * @param {string} rawUrl
 * @param {{ lookup?: typeof dns.lookup }} [options]
 * @returns {Promise<{ url: URL, resolvedIps: string[] }>}
 */
export async function validateAndResolveUrl(rawUrl, options = {}) {
  const parsed = validateUrlSyntax(rawUrl);
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (net.isIP(hostname) !== 0) {
    return { url: parsed, resolvedIps: [hostname] };
  }

  const lookupFn = options.lookup ?? dns.lookup;
  let records;
  try {
    records = await lookupFn(hostname, { all: true });
  } catch (err) {
    throw new Error(`DNS resolution failed for "${hostname}": ${err.message}`);
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new Error(`DNS resolution returned no addresses for "${hostname}".`);
  }

  const resolvedIps = [];
  for (const record of records) {
    if (isPrivateOrReservedIP(record.address)) {
      throw new Error(
        `SSRF protection: "${hostname}" resolved to private or reserved IP "${record.address}".`
      );
    }
    resolvedIps.push(record.address);
  }

  return { url: parsed, resolvedIps };
}
