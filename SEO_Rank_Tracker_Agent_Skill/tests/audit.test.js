import test from "node:test";
import assert from "node:assert/strict";
import { auditWebsite, AUDIT_SCHEMA_VERSION } from "../src/audit.js";

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];

test("auditWebsite - includes deterministic schemaVersion '1.0' and preserves all fields", async () => {
  const mockFetch = async () =>
    new Response(
      `<!DOCTYPE html>
      <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Sample Valid Page Title for Testing SEO</title>
        <meta name="description" content="A clear and descriptive meta summary that sits comfortably inside the recommended character length for search engine snippets.">
        <link rel="canonical" href="https://example.com/page">
      </head>
      <body>
        <h1>Main Heading</h1>
        <p>Hello world</p>
      </body>
      </html>`,
      {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }
    );

  const result = await auditWebsite("https://example.com/page", {
    fetchImpl: mockFetch,
    lookup: publicLookup,
  });

  assert.equal(AUDIT_SCHEMA_VERSION, "1.0");
  assert.equal(result.schemaVersion, "1.0");
  assert.equal(result.url, "https://example.com/page");
  assert.equal(result.finalUrl, "https://example.com/page");
  assert.ok(typeof result.auditedAt === "string" && result.auditedAt.length > 0);
  assert.equal(result.http.status, 200);
  assert.equal(result.http.isHttps, true);
  assert.equal(typeof result.score, "number");
  assert.equal(result.maxScore, 100);
  assert.ok(result.categoryScores);
  assert.ok(result.metrics);
  assert.ok(Array.isArray(result.issues));
  assert.ok(Array.isArray(result.scoreBreakdown));
  assert.ok(Array.isArray(result.limitations));
});

test("auditWebsite - rejects unsafe URLs without returning partial audit data", async () => {
  await assert.rejects(
    () => auditWebsite("http://localhost:3000"),
    /Access to blocked internal hostname/
  );
});
