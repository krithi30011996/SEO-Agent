import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSeo } from "../src/analyzer.js";

function makeBaseParsed(overrides = {}) {
  return {
    title: "Optimal SEO Title That Fits Nicely In Search Results",
    titleLength: 52,
    metaDescription:
      "This meta description is well-crafted and falls comfortably inside the optimal range for search engine result snippets to encourage clicks.",
    metaDescriptionLength: 138,
    canonical: "https://example.com/",
    robots: "index, follow",
    viewport: "width=device-width, initial-scale=1",
    hasViewport: true,
    htmlLang: "en",
    hasSpaRootShell: false,
    headings: {
      h1: ["Main Heading"],
      h2: ["Section One"],
      h3: ["Subsection"],
      nonEmptyH1Count: 1,
      counts: { h1: 1, h2: 1, h3: 1, h4: 0, h5: 0, h6: 0 },
    },
    wordCount: 450,
    images: { total: 2, withAlt: 2, emptyAlt: 0, missingAlt: 0 },
    links: { total: 5, internal: 3, external: 2 },
    ...overrides,
  };
}

test("analyzeSeo - awards 100 across all 4 categories when all checks pass", () => {
  const result = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null },
    makeBaseParsed()
  );

  assert.equal(result.score, 100);
  assert.equal(result.maxScore, 100);
  assert.equal(result.categoryScores.technicalSecurity.score, 25);
  assert.equal(result.categoryScores.indexability.score, 25);
  assert.equal(result.categoryScores.onPageSeo.score, 30);
  assert.equal(result.categoryScores.contentStructure.score, 20);
  assert.equal(result.issues.length, 0);
});

test("analyzeSeo - is deterministic across repeated runs", () => {
  const fetchMeta = { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null };
  const parsed = makeBaseParsed({ wordCount: 120, canonical: null });

  const run1 = analyzeSeo(fetchMeta, parsed);
  const run2 = analyzeSeo(fetchMeta, parsed);
  assert.deepEqual(run1, run2);
});

test("analyzeSeo - missing title, meta description, and H1 are warnings (not critical)", () => {
  const result = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null },
    makeBaseParsed({
      title: "",
      titleLength: 0,
      metaDescription: "",
      metaDescriptionLength: 0,
      headings: {
        h1: [],
        h2: ["Sub"],
        h3: [],
        nonEmptyH1Count: 0,
        counts: { h1: 0, h2: 1, h3: 0, h4: 0, h5: 0, h6: 0 },
      },
    })
  );

  const byId = Object.fromEntries(result.issues.map((i) => [i.id, i]));
  assert.equal(byId["title-missing"].severity, "warning");
  assert.equal(byId["meta-description-missing"].severity, "warning");
  assert.equal(byId["h1-missing"].severity, "warning");
  assert.equal(result.issues.some((i) => i.severity === "critical"), false);
});

test("analyzeSeo - empty H1 tag is flagged as warning", () => {
  const result = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null },
    makeBaseParsed({
      headings: {
        h1: [],
        h2: ["Sub"],
        h3: [],
        nonEmptyH1Count: 0,
        counts: { h1: 1, h2: 1, h3: 0, h4: 0, h5: 0, h6: 0 },
      },
    })
  );

  const emptyH1 = result.issues.find((i) => i.id === "h1-empty");
  assert.ok(emptyH1);
  assert.equal(emptyH1.severity, "warning");
});

test("analyzeSeo - multiple H1s and short meta description are info", () => {
  const result = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null },
    makeBaseParsed({
      metaDescription: "Short description.",
      metaDescriptionLength: 18,
      headings: {
        h1: ["First", "Second"],
        h2: ["Sub"],
        h3: [],
        nonEmptyH1Count: 2,
        counts: { h1: 2, h2: 1, h3: 0, h4: 0, h5: 0, h6: 0 },
      },
    })
  );

  const byId = Object.fromEntries(result.issues.map((i) => [i.id, i]));
  assert.equal(byId["h1-multiple"].severity, "info");
  assert.equal(byId["meta-description-length"].severity, "info");
});

test("analyzeSeo - detects noindex from meta robots and X-Robots-Tag as critical with intentionality note", () => {
  const metaNoindex = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null },
    makeBaseParsed({ robots: "noindex, nofollow" })
  );
  const metaIssue = metaNoindex.issues.find((i) => i.id === "robots-noindex");
  assert.equal(metaIssue.severity, "critical");
  assert.match(metaIssue.recommendation, /intentional/i);
  assert.equal(metaNoindex.categoryScores.indexability.score, 10); // 0 robots + 10 canonical

  const headerNoindex = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: "noindex" },
    makeBaseParsed({ robots: null })
  );
  const headerIssue = headerNoindex.issues.find((i) => i.id === "robots-noindex");
  assert.equal(headerIssue.severity, "critical");
  assert.match(headerIssue.message, /X-Robots-Tag/);
});

test("analyzeSeo - validates canonical syntax and distinguishes missing vs invalid vs cross-URL", () => {
  const invalidCanon = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null },
    makeBaseParsed({ canonical: "javascript:alert(1)" })
  );
  assert.equal(invalidCanon.issues.find((i) => i.id === "canonical-invalid").severity, "warning");
  assert.equal(invalidCanon.categoryScores.indexability.score, 15);

  const missingCanon = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null },
    makeBaseParsed({ canonical: null })
  );
  assert.equal(missingCanon.issues.find((i) => i.id === "canonical-missing").severity, "info");
  assert.equal(missingCanon.categoryScores.indexability.score, 22);

  const crossCanon = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/?utm=1", xRobotsTag: null },
    makeBaseParsed({ canonical: "https://example.com/" })
  );
  assert.equal(crossCanon.issues.find((i) => i.id === "canonical-cross-url").severity, "info");
  assert.equal(crossCanon.categoryScores.indexability.score, 23);
});

test("analyzeSeo - distinguishes empty alt='' (info) from missing alt attribute (warning)", () => {
  const emptyAltOnly = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null },
    makeBaseParsed({
      images: { total: 2, withAlt: 1, emptyAlt: 1, missingAlt: 0 },
    })
  );
  assert.equal(emptyAltOnly.categoryScores.contentStructure.score, 20);
  assert.equal(emptyAltOnly.issues.find((i) => i.id === "images-empty-alt").severity, "info");

  const missingAltResult = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null },
    makeBaseParsed({
      images: { total: 2, withAlt: 1, emptyAlt: 0, missingAlt: 1 },
    })
  );
  assert.equal(missingAltResult.issues.find((i) => i.id === "images-missing-alt").severity, "warning");
  assert.ok(missingAltResult.categoryScores.contentStructure.score < 20);
});

test("analyzeSeo - detects missing viewport (warning), missing html lang (info), and SPA shell (info)", () => {
  const result = analyzeSeo(
    { status: 200, isHttps: true, finalUrl: "https://example.com/", xRobotsTag: null },
    makeBaseParsed({
      hasViewport: false,
      viewport: null,
      htmlLang: null,
      hasSpaRootShell: true,
      wordCount: 10,
      links: { total: 0, internal: 0, external: 0 },
    })
  );

  const byId = Object.fromEntries(result.issues.map((i) => [i.id, i]));
  assert.equal(byId["viewport-missing"].severity, "warning");
  assert.equal(byId["html-lang-missing"].severity, "info");
  assert.equal(byId["spa-shell-detected"].severity, "info");
  assert.equal(byId["word-count-low"].severity, "info");
  assert.equal(byId["internal-links-none"].severity, "info");
  assert.equal(result.categoryScores.technicalSecurity.score, 25);
});
