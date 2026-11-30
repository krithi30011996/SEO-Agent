import { auditWebsite } from "./audit.js";

const MAX_COMPETITORS = 5;

const COMPETITOR_LIMITATIONS = [
  "Compares only the specific individual URLs provided; does not perform a full-domain crawl.",
  "Analyzes only initial server-returned HTML (no JavaScript execution or browser rendering).",
  "Does not measure backlinks, domain authority, organic traffic, Core Web Vitals, or live Google rankings.",
];

/**
 * Extracts a compact, comparable summary from an auditWebsite() result.
 * @param {Awaited<ReturnType<typeof auditWebsite>>} audit
 */
function summarizeAudit(audit) {
  return {
    success: true,
    url: audit.url,
    finalUrl: audit.finalUrl,
    status: audit.http.status,
    isHttps: audit.http.isHttps,
    xRobotsTag: audit.http.xRobotsTag,
    score: audit.score,
    categoryScores: audit.categoryScores,
    title: audit.metrics.title,
    titleLength: audit.metrics.titleLength,
    metaDescriptionLength: audit.metrics.metaDescriptionLength,
    canonical: audit.metrics.canonical,
    robots: audit.metrics.robots,
    nonEmptyH1Count: audit.metrics.headings.nonEmptyH1Count,
    h2Count: audit.metrics.headings.counts.h2,
    h3Count: audit.metrics.headings.counts.h3,
    wordCount: audit.metrics.wordCount,
    internalLinks: audit.metrics.links.internal,
    externalLinks: audit.metrics.links.external,
    imagesTotal: audit.metrics.images.total,
    imagesMissingAlt: audit.metrics.images.missingAlt,
    hasSpaRootShell: audit.metrics.hasSpaRootShell,
    issueCounts: {
      critical: audit.issues.filter((i) => i.severity === "critical").length,
      warning: audit.issues.filter((i) => i.severity === "warning").length,
      info: audit.issues.filter((i) => i.severity === "info").length,
    },
  };
}

/**
 * Identifies observable optimization opportunities by comparing the target URL
 * against successfully audited competitor URLs.
 *
 * @param {ReturnType<typeof summarizeAudit>} target
 * @param {Array<ReturnType<typeof summarizeAudit>>} competitors
 */
function deriveOpportunities(target, competitors) {
  const opportunities = [];
  if (competitors.length === 0) {
    return opportunities;
  }

  const avgScore = Math.round(
    competitors.reduce((sum, c) => sum + c.score, 0) / competitors.length
  );
  if (target.score < avgScore) {
    opportunities.push({
      area: "Overall Audit Score",
      observation: `Target score (${target.score}/100) is below the audited competitor average (${avgScore}/100).`,
      action: "Address critical and warning issues in the target page's single-page SEO audit.",
    });
  }

  if (target.metaDescriptionLength === 0 && competitors.some((c) => c.metaDescriptionLength >= 70)) {
    opportunities.push({
      area: "Meta Description",
      observation: "Target URL lacks a meta description while at least one competitor provides one.",
      action: "Add a clear 70–160 character meta description to improve search snippet presentation.",
    });
  }

  if (target.nonEmptyH1Count === 0 && competitors.some((c) => c.nonEmptyH1Count > 0)) {
    opportunities.push({
      area: "Primary H1",
      observation: "Target URL has no non-empty <h1> heading in server HTML, unlike audited competitors.",
      action: "Add a clear primary <h1> heading (or verify client-side rendering if SPA).",
    });
  }

  const maxCompetitorWords = Math.max(...competitors.map((c) => c.wordCount));
  if (target.wordCount < 300 && maxCompetitorWords >= 300) {
    opportunities.push({
      area: "Visible Content Depth",
      observation: `Target URL has ${target.wordCount} visible words in server HTML vs. up to ${maxCompetitorWords} words among competitors.`,
      action:
        "If this is an informational or commercial page (and not an unrendered SPA), consider whether additional helpful detail would benefit visitors.",
    });
  }

  if (target.internalLinks === 0 && competitors.some((c) => c.internalLinks > 0)) {
    opportunities.push({
      area: "Internal Linking",
      observation: "Target URL has 0 internal links in server HTML while competitors link to internal pages.",
      action: "If related pages exist on your site, add helpful internal navigation links.",
    });
  }

  if (target.imagesMissingAlt > 0 && competitors.every((c) => c.imagesMissingAlt === 0)) {
    opportunities.push({
      area: "Image Alt Attributes",
      observation: `Target URL has ${target.imagesMissingAlt} image(s) missing an alt attribute.`,
      action: "Add descriptive alt attributes to informative images (or alt=\"\" for decorative ones).",
    });
  }

  return opportunities;
}

/**
 * Compares a target URL against 1 to 5 competitor URLs using the SSRF-safe audit engine.
 *
 * @param {string} targetUrl
 * @param {string[]} competitorUrls
 * @param {{
 *   timeoutMs?: number,
 *   fetchImpl?: typeof fetch,
 *   lookup?: Function,
 * }} [options]
 */
export async function analyzeCompetitors(targetUrl, competitorUrls, options = {}) {
  if (!Array.isArray(competitorUrls) || competitorUrls.length === 0) {
    throw new Error("At least one competitor URL is required.");
  }
  if (competitorUrls.length > MAX_COMPETITORS) {
    throw new Error(`A maximum of ${MAX_COMPETITORS} competitor URLs is supported per run.`);
  }

  const targetAudit = await auditWebsite(targetUrl, options);
  const targetSummary = summarizeAudit(targetAudit);

  const competitorResults = [];
  for (const compUrl of competitorUrls) {
    try {
      const compAudit = await auditWebsite(compUrl, options);
      competitorResults.push(summarizeAudit(compAudit));
    } catch (err) {
      competitorResults.push({
        success: false,
        url: compUrl,
        error: err.message,
      });
    }
  }

  const successfulCompetitors = competitorResults.filter((c) => c.success);
  const opportunities = deriveOpportunities(targetSummary, successfulCompetitors);

  return {
    schemaVersion: "1.0",
    auditedAt: new Date().toISOString(),
    target: targetSummary,
    competitors: competitorResults,
    opportunities,
    unavailableMetrics: {
      backlinks: null,
      domainAuthority: null,
      organicTraffic: null,
      liveRankings: null,
      reason:
        "Backlinks, domain authority, organic traffic, and live rankings are unavailable without external SEO data APIs.",
    },
    limitations: COMPETITOR_LIMITATIONS,
  };
}
