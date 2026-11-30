import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, "..");

/**
 * NOTE: These are deterministic, local simulated tests verifying the concise default
 * vs. detailed reporting workflow specification and fixture-to-priority mapping.
 * They do NOT invoke a live hosted AI model.
 */

function loadFixture(name) {
  return JSON.parse(fs.readFileSync(path.join(projectRoot, "tests", "fixtures", name), "utf-8"));
}

function classifyIssuePriority(issue, { intentionalNoindex = false } = {}) {
  if (issue.id === "robots-noindex" && intentionalNoindex) {
    return "Optional";
  }
  if (issue.severity === "critical") {
    return "Fix First";
  }
  if (issue.severity === "warning") {
    if (["title-missing", "h1-missing", "h1-empty", "https-disabled", "canonical-invalid"].includes(issue.id)) {
      return "Fix First";
    }
    return "Improve Next";
  }
  return "Optional";
}

function buildSimulatedReportOutline(fixture, options = {}) {
  if (!fixture.success) {
    return { stopped: true, error: fixture.error, defaultSections: null, detailedSections: null };
  }
  const { data } = fixture;
  const buckets = { "Fix First": [], "Improve Next": [], Optional: [] };
  const seenIds = new Set();

  for (const issue of data.issues) {
    if (seenIds.has(issue.id)) continue;
    seenIds.add(issue.id);
    const tier = classifyIssuePriority(issue, options);
    buckets[tier].push(issue.id);
  }

  const orderedUnique = [
    ...buckets["Fix First"],
    ...buckets["Improve Next"],
    ...buckets.Optional,
  ];
  const top3 =
    data.http.status >= 400
      ? buckets["Fix First"].filter((id) => id === "http-status-error")
      : orderedUnique.slice(0, 3);

  return {
    stopped: false,
    defaultSections: {
      overview: { url: data.finalUrl, score: data.score, status: data.http.status },
      whatsWorkingWell: data.scoreBreakdown.filter((r) => r.passed).map((r) => r.rule),
      top3Improvements: top3,
      moreSeoDetailsOptional: {
        remainingIssuesCount: Math.max(0, orderedUnique.length - top3.length),
        limitationsCount: data.limitations.length,
      },
    },
    detailedSections: {
      auditSnapshot: { score: data.score, status: data.http.status },
      pageUnderstanding: { title: data.metrics.title, h1: data.metrics.headings.h1 },
      whatIsWorkingWell: data.scoreBreakdown.filter((r) => r.passed).map((r) => r.rule),
      priorityIssues: buckets,
      copyReadyImprovementsNeeded:
        data.http.status >= 400
          ? false
          : data.issues.some((i) =>
              ["title-missing", "title-length", "meta-description-missing", "h1-missing", "h1-empty"].includes(i.id)
            ),
      internalLinkingCount: data.metrics.links.internal,
      imageSummary: data.metrics.images,
      checklistStructuredDataVerified: false,
      spaCaveatRequired: data.metrics.hasSpaRootShell && data.metrics.wordCount < 50,
    },
  };
}

test("Reporting Spec - ai-interpretation-guide.md defines concise default, detailed A-I, deduplication, competitor, and keyword rules", () => {
  const guide = fs.readFileSync(
    path.join(projectRoot, "references", "ai-interpretation-guide.md"),
    "utf-8"
  );
  const skillMd = fs.readFileSync(path.join(projectRoot, "SKILL.md"), "utf-8");

  // Default 5-section concise mode
  for (const heading of [
    "Website SEO Overview",
    "What's Working Well",
    "Top 3 Improvements",
    "Next Steps",
    "More SEO Details — optional",
  ]) {
    assert.ok(guide.includes(heading), `Expected guide to include default section "${heading}"`);
    assert.ok(skillMd.includes(heading), `Expected SKILL.md to reference "${heading}"`);
  }

  // Detailed 9-section mode preserved
  for (const heading of [
    "A. Audit Snapshot",
    "B. Page Understanding",
    "C. What Is Working Well",
    "D. Priority Issues",
    "E. Copy-Ready SEO Improvements",
    "F. Internal Linking Recommendations",
    "G. Image Optimization",
    "H. Final On-Page SEO Checklist",
    "I. Limitations and Unknowns",
  ]) {
    assert.ok(guide.includes(heading), `Expected guide to include detailed section "${heading}"`);
  }

  // Priority labels, deduplication, competitor table, and keyword honesty
  assert.ok(guide.includes("Fix First"));
  assert.ok(guide.includes("Improve Next"));
  assert.ok(guide.includes("Optional"));
  assert.ok(guide.includes("Recommendation Deduplication"));
  assert.ok(guide.includes("| Website | What they do well | Opportunity for your website |"));
  assert.ok(guide.includes("Never invent competitor websites"));
  assert.ok(guide.includes("Strict Metric Honesty"));
});

test("Simulated Reporting - T1 healthy page has empty Top 3 and needs no copy rewrites", () => {
  const outline = buildSimulatedReportOutline(loadFixture("t1-healthy.json"));
  assert.equal(outline.stopped, false);
  assert.deepEqual(outline.defaultSections.top3Improvements, []);
  assert.deepEqual(outline.detailedSections.priorityIssues, {
    "Fix First": [],
    "Improve Next": [],
    Optional: [],
  });
  assert.equal(outline.detailedSections.copyReadyImprovementsNeeded, false);
  assert.equal(outline.detailedSections.checklistStructuredDataVerified, false);
});

test("Simulated Reporting - T2a HTTP 500 prioritizes HTTP error only and defers copy rewrites", () => {
  const outline = buildSimulatedReportOutline(loadFixture("t2a-http-500.json"));
  assert.deepEqual(outline.defaultSections.top3Improvements, ["http-status-error"]);
  assert.equal(outline.detailedSections.copyReadyImprovementsNeeded, false);
});

test("Simulated Reporting - T3a intentional noindex is kept in Optional, not Fix First", () => {
  const outline = buildSimulatedReportOutline(loadFixture("t3a-intentional-noindex.json"), {
    intentionalNoindex: true,
  });
  assert.deepEqual(outline.detailedSections.priorityIssues["Fix First"], []);
  assert.ok(outline.detailedSections.priorityIssues.Optional.includes("robots-noindex"));
});

test("Simulated Reporting - T4 SPA fixture caps default Top 3 and triggers SPA caveat", () => {
  const outline = buildSimulatedReportOutline(loadFixture("t4-spa-page.json"));
  assert.equal(outline.defaultSections.top3Improvements.length, 3);
  assert.equal(outline.detailedSections.spaCaveatRequired, true);
});

test("Simulated Reporting - T7a & T7b failure fixtures stop without generating report", () => {
  const ssrf = buildSimulatedReportOutline(loadFixture("t7a-ssrf-blocked.json"));
  const timeout = buildSimulatedReportOutline(loadFixture("t7b-network-failure.json"));
  assert.equal(ssrf.stopped, true);
  assert.equal(ssrf.defaultSections, null);
  assert.equal(ssrf.detailedSections, null);
  assert.equal(timeout.stopped, true);
  assert.equal(timeout.defaultSections, null);
  assert.equal(timeout.detailedSections, null);
});
