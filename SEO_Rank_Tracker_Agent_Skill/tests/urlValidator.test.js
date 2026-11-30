import test from "node:test";
import assert from "node:assert/strict";
import {
  validateUrlSyntax,
  validateAndResolveUrl,
  isPrivateOrReservedIP,
} from "../src/utils/urlValidator.js";

test("isPrivateOrReservedIP - identifies private/reserved IPv4 and IPv6", () => {
  assert.equal(isPrivateOrReservedIP("127.0.0.1"), true);
  assert.equal(isPrivateOrReservedIP("10.0.0.5"), true);
  assert.equal(isPrivateOrReservedIP("172.16.0.1"), true);
  assert.equal(isPrivateOrReservedIP("172.31.255.255"), true);
  assert.equal(isPrivateOrReservedIP("192.168.1.1"), true);
  assert.equal(isPrivateOrReservedIP("169.254.169.254"), true);
  assert.equal(isPrivateOrReservedIP("0.0.0.0"), true);
  assert.equal(isPrivateOrReservedIP("100.64.0.1"), true);
  assert.equal(isPrivateOrReservedIP("::1"), true);
  assert.equal(isPrivateOrReservedIP("fe80::1"), true);
  assert.equal(isPrivateOrReservedIP("fc00::1"), true);
  assert.equal(isPrivateOrReservedIP("::ffff:127.0.0.1"), true);

  assert.equal(isPrivateOrReservedIP("93.184.216.34"), false);
  assert.equal(isPrivateOrReservedIP("8.8.8.8"), false);
  assert.equal(isPrivateOrReservedIP("2606:2800:220:1:248:1893:25c8:1946"), false);
});

test("validateUrlSyntax - rejects unsafe protocols, localhost, metadata, credentials", () => {
  const unsafeInputs = [
    "",
    "not-a-url",
    "file:///etc/passwd",
    "ftp://example.com",
    "javascript:alert(1)",
    "http://localhost:3000",
    "http://127.0.0.1:8080",
    "http://169.254.169.254/latest/meta-data/",
    "http://metadata.google.internal/computeMetadata/v1/",
    "http://myservice.internal/admin",
    "http://printer.local",
    "https://user:pass@example.com",
    "http://192.168.1.10",
    "http://10.10.10.10",
    "http://[::1]:5000",
  ];

  for (const input of unsafeInputs) {
    assert.throws(() => validateUrlSyntax(input), `Expected "${input}" to be rejected`);
  }
});

test("validateAndResolveUrl - rejects hostname resolving to private IP via DNS", async () => {
  const fakeLookup = async () => [{ address: "127.0.0.1", family: 4 }];
  await assert.rejects(
    () => validateAndResolveUrl("https://evil-rebind.example.com", { lookup: fakeLookup }),
    /SSRF protection/
  );
});

test("validateAndResolveUrl - accepts public hostname resolving to public IP", async () => {
  const fakeLookup = async () => [{ address: "93.184.216.34", family: 4 }];
  const res = await validateAndResolveUrl("https://example.com/page", { lookup: fakeLookup });
  assert.equal(res.url.href, "https://example.com/page");
  assert.deepEqual(res.resolvedIps, ["93.184.216.34"]);
});
