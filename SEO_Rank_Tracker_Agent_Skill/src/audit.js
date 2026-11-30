import { fetchHtml } from "./fetcher.js";
import { parseHtml } from "./parser.js";
import { analyzeSeo } from "./analyzer.js";

export const AUDIT_SCHEMA_VERSION = "1.0";

const AUDIT_LIMITATIONS = [
  "Analyzes only the initial HTML returned by the server (no JavaScript execution or browser rendering).",
  "Content, meta tags, or links injected dynamically by client-side JavaScript (SPAs) will not be detected.",
  "Does not measure Core Web Vitals, Lighthouse rendering performance, or visual layout.",
  "Single-page audit only; does not crawl other URLs on the domain or fetch robots.txt/sitemap.xml.",
  "Rule-based heuristic score reflects on-page and technical hygiene, not a prediction of Google search rankings.",
];

/**
 * Performs a complete single-page SEO audit on the given URL.
 *
 * @param {string} url
 * @param {{
 *   timeoutMs?: number,
 *   maxRedirects?: number,
 *   maxBytes?: number,
 *   fetchImpl?: typeof fetch,
 *   lookup?: Function,
 * }} [options]
 */
export async function auditWebsite(url, options = {}) {
  const fetchResult = await fetchHtml(url, options);
  const metrics = parseHtml(fetchResult.html, fetchResult.finalUrl);
  const analysis = analyzeSeo(
    {
      status: fetchResult.status,
      isHttps: fetchResult.isHttps,
      finalUrl: fetchResult.finalUrl,
      xRobotsTag: fetchResult.xRobotsTag,
    },
    metrics
  );

  return {
    schemaVersion: AUDIT_SCHEMA_VERSION,
    url: fetchResult.requestedUrl,
    finalUrl: fetchResult.finalUrl,
    auditedAt: new Date().toISOString(),
    http: {
      status: fetchResult.status,
      statusText: fetchResult.statusText,
      isHttps: fetchResult.isHttps,
      redirectCount: fetchResult.redirectCount,
      contentType: fetchResult.contentType,
      xRobotsTag: fetchResult.xRobotsTag,
      fetchTimeMs: fetchResult.fetchTimeMs,
    },
    score: analysis.score,
    maxScore: analysis.maxScore,
    categoryScores: analysis.categoryScores,
    metrics,
    issues: analysis.issues,
    scoreBreakdown: analysis.scoreBreakdown,
    limitations: AUDIT_LIMITATIONS,
  };
}
