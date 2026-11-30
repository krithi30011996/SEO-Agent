import test from "node:test";
import assert from "node:assert/strict";
import { parseHtml } from "../src/parser.js";

const SAMPLE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Example SEO Guide for Beginners and Teams</title>
  <meta name="description" content="Learn practical search engine optimization techniques, technical metadata checks, and structured content improvements for your website.">
  <link rel="canonical" href="https://example.com/seo-guide">
  <meta name="robots" content="index, follow">
  <style>.hidden { display: none; }</style>
</head>
<body>
  <header>
    <nav>
      <a href="/about">About</a>
      <a href="https://www.example.com/blog">Blog</a>
      <a href="https://external-site.org/resource">External</a>
      <a href="mailto:hello@example.com">Email</a>
      <a href="#top">Back to top</a>
    </nav>
  </header>
  <main>
    <h1>Main SEO Guide</h1>
    <h1></h1>
    <h2>On-Page Fundamentals</h2>
    <h3>Title and Meta</h3>
    <p>Search engine optimization helps users discover relevant content.</p>
    <img src="/a.png" alt="SEO diagram">
    <img src="/b.png" alt="">
    <img src="/c.png">
  </main>
  <script>const ignoredScriptWords = "one two three four five";</script>
</body>
</html>`;

test("parseHtml - extracts metadata, viewport, lang, non-empty H1, alt distinctions, and www links", () => {
  const parsed = parseHtml(SAMPLE_HTML, "https://example.com/seo-guide");

  assert.equal(parsed.title, "Example SEO Guide for Beginners and Teams");
  assert.equal(parsed.titleLength, 41);
  assert.equal(parsed.metaDescriptionLength, 135);
  assert.equal(parsed.canonical, "https://example.com/seo-guide");
  assert.equal(parsed.robots, "index, follow");
  assert.equal(parsed.viewport, "width=device-width, initial-scale=1");
  assert.equal(parsed.hasViewport, true);
  assert.equal(parsed.htmlLang, "en");
  assert.equal(parsed.hasSpaRootShell, false);

  assert.deepEqual(parsed.headings.h1, ["Main SEO Guide"]);
  assert.equal(parsed.headings.nonEmptyH1Count, 1);
  assert.equal(parsed.headings.counts.h1, 2);
  assert.equal(parsed.headings.counts.h2, 1);
  assert.equal(parsed.headings.counts.h3, 1);

  assert.equal(parsed.wordCount, 23);

  assert.equal(parsed.images.total, 3);
  assert.equal(parsed.images.withAlt, 1);
  assert.equal(parsed.images.emptyAlt, 1);
  assert.equal(parsed.images.missingAlt, 1);

  // /about + https://www.example.com/blog both count as internal
  assert.equal(parsed.links.internal, 2);
  assert.equal(parsed.links.external, 1);
  assert.equal(parsed.links.total, 3);
});

test("parseHtml - detects SPA root shell and missing viewport/lang", () => {
  const spaHtml = `<!DOCTYPE html><html><head><title>App</title></head><body><div id="root"></div></body></html>`;
  const parsed = parseHtml(spaHtml, "https://spa.example.com/");

  assert.equal(parsed.hasSpaRootShell, true);
  assert.equal(parsed.hasViewport, false);
  assert.equal(parsed.htmlLang, null);
  assert.equal(parsed.wordCount, 0);
});

test("parseHtml - throws on non-string input", () => {
  assert.throws(() => parseHtml(null, "https://example.com"), /HTML input must be a string/);
});
