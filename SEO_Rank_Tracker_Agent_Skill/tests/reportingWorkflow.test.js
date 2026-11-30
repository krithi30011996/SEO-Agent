import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, "..");

/**
 * NOTE: These are deterministic, local simulated tests verifying the 9-section
 * reporting workflow specification and fixture-to-priority mapping.
 * They do NOT invoke a live hosted AI model.
 */

function loadFixture(name) {
  return JSON.parse(fs.readFileSync(path.join(projectRoot, "tests", "fixtures", name), "utf-8"));
}

function classifyIssuePriority(issue, { intentionalNoindex = false } = {}) {
  if (issue.id === "robots-noindex" && intentionalNoindex) {
    return "Low";
  }
  if (issue.severity === "critical") {
    return "Critical";
  }
  if (issue.severity === "warning") {
    if (["title-missing", "h1-missing", "h1-empty", "https-disabled", "canonical-invalid"].includes(issue.id)) {
      return "High";
    }
    return "Medium";
  }
  return "Low";
}

function buildSimulatedReportOutline(fixture, options = {}) {
  if (!fixture.success) {
    return { stopped: true, error: fixture.error, sections: null };
  }
  const { data } = fixture;
  const buckets = { Critical: [], High: [], Medium: [], Low: [] };
  for (const issue of data.issues) {
    const tier = classifyIssuePriority(issue, options);
    buckets[tier].push(issue.id);
  }

  return {
    stopped: false,
    sections: {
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

test("Reporting Spec - ai-interpretation-guide.md defines all 9 sections A-I and guardrails", () => {
  const guide = fs.readFileSync(
    path.join(projectRoot, "references", "ai-interpretation-guide.md"),
    "utf-8"
  );
  const requiredSections = [
    "### A. Audit Snapshot",
    "### B. Page Understanding",
    "### C. What Is Working Well",
    "### D. Priority Issues",
    "### E. Copy-Ready SEO Improvements",
    "### F. Internal Linking Recommendations",
    "### G. Image Optimization",
    "### H. Final On-Page SEO Checklist",
    "### I. Limitations and Unknowns",
  ];
  for (const heading of requiredSections) {
    assert.ok(guide.includes(heading), `Expected guide to include "${heading}"`);
  }
  assert.ok(guide.includes("Critical"));
  assert.ok(guide.includes("High"));
  assert.ok(guide.includes("Medium"));
  assert.ok(guide.includes("Low"));
});

test("Simulated Reporting - T1 healthy page has empty priority buckets and needs no copy rewrites", () => {
  const outline = buildSimulatedReportOutline(loadFixture("t1-healthy.json"));
  assert.equal(outline.stopped, false);
  assert.deepEqual(outline.sections.priorityIssues, { Critical: [], High: [], Medium: [], Low: [] });
  assert.equal(outline.sections.copyReadyImprovementsNeeded, false);
  assert.equal(outline.sections.checklistStructuredDataVerified, false);
});

test("Simulated Reporting - T2a HTTP 500 puts error in Critical and defers copy rewrites", () => {
  const outline = buildSimulatedReportOutline(loadFixture("t2a-http-500.json"));
  assert.deepEqual(outline.sections.priorityIssues.Critical, ["http-status-error"]);
  assert.equal(outline.sections.copyReadyImprovementsNeeded, false);
});

test("Simulated Reporting - T3a intentional noindex is kept out of Critical bucket", () => {
  const outline = buildSimulatedReportOutline(loadFixture("t3a-intentional-noindex.json"), {
    intentionalNoindex: true,
  });
  assert.deepEqual(outline.sections.priorityIssues.Critical, []);
  assert.ok(outline.sections.priorityIssues.Low.includes("robots-noindex"));
});

test("Simulated Reporting - T4 SPA fixture triggers upfront SPA caveat", () => {
  const outline = buildSimulatedReportOutline(loadFixture("t4-spa-page.json"));
  assert.equal(outline.sections.spaCaveatRequired, true);
});

test("Simulated Reporting - T7a & T7b failure fixtures stop without generating 9-section report", () => {
  const ssrf = buildSimulatedReportOutline(loadFixture("t7a-ssrf-blocked.json"));
  const timeout = buildSimulatedReportOutline(loadFixture("t7b-network-failure.json"));
  assert.equal(ssrf.stopped, true);
  assert.equal(ssrf.sections, null);
  assert.equal(timeout.stopped, true);
  assert.equal(timeout.sections, null);
});

function buildSimulatedConciseReport(fixture, options = {}) {
  if (!fixture.success) {
    return { stopped: true, error: fixture.error };
  }
  const { data } = fixture;
  const seen = new Set();
  const plan = { "Fix First": [], "Improve Next": [], Optional: [] };

  for (const issue of data.issues) {
    if (seen.has(issue.id)) continue;
    seen.add(issue.id);

    const technicalTier = classifyIssuePriority(issue, options);
    if (technicalTier === "Critical" || technicalTier === "High") {
      plan["Fix First"].push(issue.id);
    } else if (technicalTier === "Medium") {
      plan["Improve Next"].push(issue.id);
    } else {
      plan.Optional.push(issue.id);
    }
  }

  const ordered = [...plan["Fix First"], ...plan["Improve Next"], ...plan.Optional];
  return {
    stopped: false,
    overview: { url: data.url, score: data.score },
    strengths: data.scoreBreakdown.filter((r) => r.passed).map((r) => r.rule),
    topImprovements: ordered.slice(0, 3),
    actionPlan: plan,
  };
}

test("Reporting Spec - concise default mode, deduplication, evidence, competitor, keyword, and priority rules", () => {
  const guide = fs.readFileSync(
    path.join(projectRoot, "references", "ai-interpretation-guide.md"),
    "utf-8"
  );

  const requiredSpecPhrases = [
    "#### 1. Website SEO Overview",
    "#### 2. What's Working Well",
    "#### 3. Top 3 Improvements",
    "#### 4. Next Steps",
    "#### 5. More SEO Details — optional",
    "Recommendation Deduplication & Merging",
    "Evidence-Based Findings",
    "Competitor Analysis Reporting Rules",
    "| Website | What they do well | Opportunity for your website |",
    "Keyword Research Reporting Rules",
    "**Fix First**",
    "**Improve Next**",
    "**Optional**",
    "Detailed Report Mode (On Explicit Request)",
  ];

  for (const phrase of requiredSpecPhrases) {
    assert.ok(guide.includes(phrase), `Expected guide to include "${phrase}"`);
  }
});

test("Simulated Concise Report - caps primary improvements at 3 and keeps priority tiers non-overlapping", () => {
  const t5 = buildSimulatedConciseReport(loadFixture("t5-low-word-count.json"));
  assert.equal(t5.stopped, false);
  assert.ok(t5.topImprovements.length <= 3);

  const allPlanned = [
    ...t5.actionPlan["Fix First"],
    ...t5.actionPlan["Improve Next"],
    ...t5.actionPlan.Optional,
  ];
  assert.equal(new Set(allPlanned).size, allPlanned.length, "Priority tiers must not duplicate issues");
});
