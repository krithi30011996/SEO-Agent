import test from "node:test";
import assert from "node:assert/strict";
import { classifySearchIntent, researchKeyword } from "../src/keywordResearch.js";

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];

test("classifySearchIntent - detects informational, commercial, transactional, and navigational intents", () => {
  assert.equal(classifySearchIntent("how to audit seo").primaryIntent, "informational");
  assert.equal(classifySearchIntent("best seo software comparison").primaryIntent, "commercial");
  assert.equal(classifySearchIntent("buy seo audit tool pricing").primaryIntent, "transactional");
  assert.equal(classifySearchIntent("example app login portal").primaryIntent, "navigational");
});

test("researchKeyword - works without URL and never fabricates volume/CPC/difficulty/rank", async () => {
  const result = await researchKeyword("how to improve technical seo");

  assert.equal(result.schemaVersion, "1.0");
  assert.equal(result.intent.primaryIntent, "informational");
  assert.ok(result.relatedKeywords.length > 0);
  assert.equal(result.pageInspection, null);
  assert.equal(result.unavailableMetrics.searchVolume, null);
  assert.equal(result.unavailableMetrics.keywordDifficulty, null);
  assert.equal(result.unavailableMetrics.cpc, null);
  assert.equal(result.unavailableMetrics.liveRankPosition, null);
});

test("researchKeyword - inspects target URL safely and evaluates on-page alignment", async () => {
  const mockFetch = async () =>
    new Response(
      `<!DOCTYPE html>
      <html>
      <head>
        <title>Technical SEO Checklist for Modern Websites</title>
        <meta name="description" content="Follow our technical SEO checklist to audit crawlability, metadata, and site structure.">
      </head>
      <body>
        <h1>Technical SEO Checklist</h1>
        <h2>Technical SEO Audit Steps</h2>
      </body>
      </html>`,
      { status: 200, headers: { "content-type": "text/html" } }
    );

  const result = await researchKeyword("technical seo", {
    url: "https://example.com/checklist",
    fetchImpl: mockFetch,
    lookup: publicLookup,
  });

  assert.equal(result.onPageAlignment.inTitle, true);
  assert.equal(result.onPageAlignment.inMetaDescription, true);
  assert.equal(result.onPageAlignment.inH1, true);
  assert.equal(result.onPageAlignment.inSubheadings, true);
  assert.ok(result.relatedKeywords.some((k) => k.source === "page-extracted"));
});

test("researchKeyword - blocks unsafe localhost URL via SSRF protection", async () => {
  await assert.rejects(
    () => researchKeyword("seo audit", { url: "http://localhost:3000" }),
    /Access to blocked internal hostname/
  );
});
