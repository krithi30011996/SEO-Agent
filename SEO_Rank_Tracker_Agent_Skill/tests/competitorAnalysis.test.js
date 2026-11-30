import test from "node:test";
import assert from "node:assert/strict";
import { analyzeCompetitors } from "../src/competitorAnalysis.js";

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];

test("analyzeCompetitors - compares target and competitor URLs and derives opportunities", async () => {
  const mockFetch = async (url) => {
    if (url.startsWith("https://target.example.com")) {
      return new Response(
        `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Target Page Title</title></head><body><p>Short intro.</p></body></html>`,
        { status: 200, headers: { "content-type": "text/html" } }
      );
    }
    const longWords = Array.from({ length: 320 }, () => "analytics").join(" ");
    return new Response(
      `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Competitor Analytics Platform Overview Page</title><meta name="description" content="Comprehensive analytics platform helping teams measure product engagement, retention, and conversion performance in real time."><link rel="canonical" href="https://comp1.example.com/"></head><body><h1>Competitor Analytics</h1><a href="/pricing">Pricing</a><p>${longWords}</p></body></html>`,
      { status: 200, headers: { "content-type": "text/html" } }
    );
  };

  const result = await analyzeCompetitors(
    "https://target.example.com/",
    ["https://comp1.example.com/"],
    { fetchImpl: mockFetch, lookup: publicLookup }
  );

  assert.equal(result.schemaVersion, "1.0");
  assert.equal(result.target.success, true);
  assert.equal(result.competitors.length, 1);
  assert.equal(result.competitors[0].success, true);
  assert.ok(result.competitors[0].score > result.target.score);
  assert.ok(result.opportunities.some((o) => o.area === "Meta Description"));
  assert.ok(result.opportunities.some((o) => o.area === "Primary H1"));
  assert.equal(result.unavailableMetrics.backlinks, null);
  assert.equal(result.unavailableMetrics.liveRankings, null);
});

test("analyzeCompetitors - blocks unsafe target URL and records SSRF-blocked competitor safely", async () => {
  await assert.rejects(
    () => analyzeCompetitors("http://localhost:3000", ["https://comp1.example.com/"]),
    /Access to blocked internal hostname/
  );

  const mockFetch = async () =>
    new Response(
      `<!DOCTYPE html><html><head><title>Valid Target Site Title For Testing</title></head><body><h1>Target</h1></body></html>`,
      { status: 200, headers: { "content-type": "text/html" } }
    );

  const result = await analyzeCompetitors(
    "https://target.example.com/",
    ["http://169.254.169.254/latest/meta-data/"],
    { fetchImpl: mockFetch, lookup: publicLookup }
  );

  assert.equal(result.competitors[0].success, false);
  assert.match(result.competitors[0].error, /blocked internal hostname/i);
});

test("analyzeCompetitors - validates competitor count bounds", async () => {
  await assert.rejects(
    () => analyzeCompetitors("https://target.example.com/", []),
    /At least one competitor URL/
  );
  await assert.rejects(
    () =>
      analyzeCompetitors("https://target.example.com/", [
        "https://a.example.com",
        "https://b.example.com",
        "https://c.example.com",
        "https://d.example.com",
        "https://e.example.com",
        "https://f.example.com",
      ]),
    /maximum of 5/
  );
});
