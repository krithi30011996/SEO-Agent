import { validateAndResolveUrl } from "./utils/urlValidator.js";

const DEFAULT_TIMEOUT_MS = 15000;
const DEFAULT_MAX_REDIRECTS = 5;
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const DEFAULT_USER_AGENT = "SEORankTrackerSkill/0.1.0 (+https://github.com/krithi30011996/SEO_Rank_Tracker)";

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * Fetches an HTML document safely using Node.js native fetch.
 * Validates initial URL and every redirect hop against SSRF rules.
 *
 * @param {string} rawUrl
 * @param {{
 *   timeoutMs?: number,
 *   maxRedirects?: number,
 *   maxBytes?: number,
 *   fetchImpl?: typeof fetch,
 *   lookup?: Function,
 * }} [options]
 * @returns {Promise<{
 *   requestedUrl: string,
 *   finalUrl: string,
 *   status: number,
 *   statusText: string,
 *   isHttps: boolean,
 *   redirectCount: number,
 *   contentType: string,
 *   xRobotsTag: string | null,
 *   html: string,
 *   fetchTimeMs: number,
 * }>}
 */
export async function fetchHtml(rawUrl, options = {}) {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRedirects = options.maxRedirects ?? DEFAULT_MAX_REDIRECTS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  if (typeof fetchImpl !== "function") {
    throw new Error("Native fetch is not available in this Node.js runtime.");
  }

  let currentUrl = rawUrl;
  let redirectCount = 0;
  const startTime = Date.now();

  while (true) {
    const { url: validatedUrl } = await validateAndResolveUrl(currentUrl, {
      lookup: options.lookup,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response;
    try {
      response = await fetchImpl(validatedUrl.href, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": DEFAULT_USER_AGENT,
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        },
      });
    } catch (err) {
      clearTimeout(timer);
      if (err.name === "AbortError") {
        throw new Error(`Request timed out after ${timeoutMs}ms while fetching "${validatedUrl.href}".`);
      }
      throw new Error(`Network error while fetching "${validatedUrl.href}": ${err.message}`);
    }

    if (REDIRECT_STATUSES.has(response.status)) {
      clearTimeout(timer);
      const location = response.headers.get("location");
      if (!location) {
        throw new Error(`Received redirect status ${response.status} without a Location header.`);
      }

      redirectCount += 1;
      if (redirectCount > maxRedirects) {
        throw new Error(`Exceeded maximum redirect limit (${maxRedirects}).`);
      }

      // Cancel body stream to free resources before following redirect
      await response.body?.cancel?.().catch(() => {});
      currentUrl = new URL(location, validatedUrl.href).href;
      continue;
    }

    try {
      const contentType = (response.headers.get("content-type") || "").toLowerCase();
      if (
        contentType &&
        !contentType.includes("text/html") &&
        !contentType.includes("application/xhtml+xml")
      ) {
        throw new Error(
          `Expected HTML content but received "${contentType}" from "${validatedUrl.href}".`
        );
      }

      const contentLengthHeader = response.headers.get("content-length");
      if (contentLengthHeader && Number(contentLengthHeader) > maxBytes) {
        throw new Error(
          `Response size (${contentLengthHeader} bytes) exceeds maximum allowed (${maxBytes} bytes).`
        );
      }

      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > maxBytes) {
        throw new Error(
          `Response body (${buffer.byteLength} bytes) exceeds maximum allowed (${maxBytes} bytes).`
        );
      }

      const html = new TextDecoder("utf-8").decode(buffer);
      const xRobotsTag = response.headers.get("x-robots-tag")?.trim() || null;
      const fetchTimeMs = Date.now() - startTime;

      return {
        requestedUrl: rawUrl,
        finalUrl: validatedUrl.href,
        status: response.status,
        statusText: response.statusText || "",
        isHttps: validatedUrl.protocol === "https:",
        redirectCount,
        contentType: contentType || "unknown",
        xRobotsTag,
        html,
        fetchTimeMs,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
