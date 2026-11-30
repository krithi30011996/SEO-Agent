import test from "node:test";
import assert from "node:assert/strict";
import { fetchHtml } from "../src/fetcher.js";

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];

test("fetchHtml - blocks redirect to localhost or private IP", async () => {
  const mockFetch = async () =>
    new Response(null, {
      status: 302,
      headers: { location: "http://169.254.169.254/latest/meta-data/" },
    });

  await assert.rejects(
    () => fetchHtml("https://example.com", { fetchImpl: mockFetch, lookup: publicLookup }),
    /private or reserved IP|blocked internal hostname/i
  );
});

test("fetchHtml - follows safe public redirect and returns finalUrl", async () => {
  let callCount = 0;
  const mockFetch = async (url) => {
    callCount += 1;
    if (callCount === 1) {
      assert.equal(url, "http://example.com/");
      return new Response(null, {
        status: 301,
        headers: { location: "https://example.com/home" },
      });
    }
    assert.equal(url, "https://example.com/home");
    return new Response("<html><head><title>Home</title></head><body>Hello</body></html>", {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "x-robots-tag": "noindex, nofollow",
      },
    });
  };

  const result = await fetchHtml("http://example.com/", {
    fetchImpl: mockFetch,
    lookup: publicLookup,
  });

  assert.equal(result.finalUrl, "https://example.com/home");
  assert.equal(result.isHttps, true);
  assert.equal(result.redirectCount, 1);
  assert.equal(result.status, 200);
  assert.equal(result.xRobotsTag, "noindex, nofollow");
  assert.ok(result.html.includes("<title>Home</title>"));
});

test("fetchHtml - rejects non-HTML content types", async () => {
  const mockFetch = async () =>
    new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });

  await assert.rejects(
    () => fetchHtml("https://example.com/api", { fetchImpl: mockFetch, lookup: publicLookup }),
    /Expected HTML content/
  );
});

test("fetchHtml - enforces max redirect limit", async () => {
  const mockFetch = async () =>
    new Response(null, {
      status: 302,
      headers: { location: "https://example.com/loop" },
    });

  await assert.rejects(
    () =>
      fetchHtml("https://example.com/loop", {
        fetchImpl: mockFetch,
        lookup: publicLookup,
        maxRedirects: 2,
      }),
    /Exceeded maximum redirect limit/
  );
});
