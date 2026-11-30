import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeSeo } from "../src/analyzer.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturesDir = path.join(__dirname, "fixtures");

const SUCCESS_FIXTURES = [
  "t1-healthy.json",
  "t2a-http-500.json",
  "t2b-unintended-noindex.json",
  "t3a-intentional-noindex.json",
  "t3b-unclear-noindex.json",
  "t4-spa-page.json",
  "t5-low-word-count.json",
  "t6-no-internal-links.json",
];

const FAILURE_FIXTURES = [
  "t7a-ssrf-blocked.json",
  "t7b-network-failure.json",
];

const ALLOWED_SEVERITIES = new Set(["critical", "warning", "info"]);

test("Fixtures - all 10 expected fixture files exist and parse as JSON", () => {
  for (const file of [...SUCCESS_FIXTURES, ...FAILURE_FIXTURES]) {
    const fullPath = path.join(fixturesDir, file);
    assert.ok(fs.existsSync(fullPath), `Missing fixture: ${file}`);
    const parsed = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    assert.equal(typeof parsed.success, "boolean", `${file} must have boolean success`);
  }
});

test("Fixtures - failure fixtures follow { success: false, error } contract", () => {
  for (const file of FAILURE_FIXTURES) {
    const parsed = JSON.parse(fs.readFileSync(path.join(fixturesDir, file), "utf-8"));
    assert.equal(parsed.success, false, `${file} must have success: false`);
    assert.ok(
      typeof parsed.error === "string" && parsed.error.length > 0,
      `${file} must have a non-empty error string`
    );
    assert.equal(parsed.data, undefined, `${file} must not include data`);
  }
});

test("Fixtures - success fixtures match schemaVersion 1.0 and analyzer.js rules exactly", () => {
  for (const file of SUCCESS_FIXTURES) {
    const parsed = JSON.parse(fs.readFileSync(path.join(fixturesDir, file), "utf-8"));
    assert.equal(parsed.success, true, `${file} must have success: true`);

    const { data } = parsed;
    assert.ok(data && typeof data === "object", `${file} must contain data object`);
    assert.equal(data.schemaVersion, "1.0", `${file} must have schemaVersion 1.0`);
    assert.equal(typeof data.url, "string");
    assert.equal(typeof data.finalUrl, "string");
    assert.equal(typeof data.auditedAt, "string");
    assert.equal(data.maxScore, 100);
    assert.ok(Array.isArray(data.limitations) && data.limitations.length > 0);

    // Validate category scores sum to overall score
    const cats = data.categoryScores;
    assert.equal(cats.technicalSecurity.maxScore, 25);
    assert.equal(cats.indexability.maxScore, 25);
    assert.equal(cats.onPageSeo.maxScore, 30);
    assert.equal(cats.contentStructure.maxScore, 20);

    const catSum =
      cats.technicalSecurity.score +
      cats.indexability.score +
      cats.onPageSeo.score +
      cats.contentStructure.score;
    assert.equal(data.score, catSum, `${file}: score must equal sum of categoryScores`);

    // Validate severities
    for (const issue of data.issues) {
      assert.ok(
        ALLOWED_SEVERITIES.has(issue.severity),
        `${file}: invalid severity "${issue.severity}"`
      );
    }

    // Verify exact parity with analyzeSeo()
    const computed = analyzeSeo(
      {
        status: data.http.status,
        isHttps: data.http.isHttps,
        finalUrl: data.finalUrl,
        xRobotsTag: data.http.xRobotsTag,
      },
      data.metrics
    );

    assert.equal(data.score, computed.score, `${file}: score mismatch with analyzeSeo()`);
    assert.deepEqual(
      data.categoryScores,
      computed.categoryScores,
      `${file}: categoryScores mismatch with analyzeSeo()`
    );
    assert.deepEqual(data.issues, computed.issues, `${file}: issues mismatch with analyzeSeo()`);
    assert.deepEqual(
      data.scoreBreakdown,
      computed.scoreBreakdown,
      `${file}: scoreBreakdown mismatch with analyzeSeo()`
    );
  }
});
