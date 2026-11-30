# Testing Guide — SEO Rank Tracker Agent Skill

## 1. Running Tests

```bash
npm test
```

Runs Node.js's built-in test runner (`node --test "tests/*.test.js"`). Zero third-party test frameworks are required.

---

## 2. Test Coverage Areas

| Test File | What It Verifies |
| :--- | :--- |
| `tests/sanity.test.js` | Required project files, `package.json` metadata & `cheerio`-only dependency, `SKILL.md` YAML frontmatter, `src/index.js` exports |
| `tests/urlValidator.test.js` | IPv4/IPv6 private & reserved IP detection, blocked hostnames/protocols/credentials, DNS-to-private-IP SSRF rejection, public IP acceptance |
| `tests/fetcher.test.js` | Manual redirect SSRF blocking, safe redirect tracking, `X-Robots-Tag` header extraction, non-HTML rejection, max redirect cap |
| `tests/parser.test.js` | Metadata, `viewport`, `htmlLang`, `nonEmptyH1Count`, `alt=""` vs. missing `alt`, `<script>`/`<style>` word-count exclusion, `www.` link normalization, SPA shell detection |
| `tests/analyzer.test.js` | 100-pt category score totals, determinism, severity calibration (`critical`/`warning`/`info`), canonical validation, `X-Robots-Tag` `noindex` |
| `tests/audit.test.js` | `schemaVersion: "1.0"`, preserved output fields, SSRF rejection on unsafe URLs |
| `tests/fixtures.test.js` | Structural & `analyzeSeo()` parity validation for all 10 deterministic JSON fixtures (`t1`–`t7b`) |
| `tests/keywordResearch.test.js` | Search intent classification, no-URL mode, on-page keyword alignment, `unavailableMetrics` honesty, SSRF protection |
| `tests/competitorAnalysis.test.js` | Target vs. competitor comparison, opportunity derivation, SSRF-blocked competitor handling, max-competitor bounds |

---

## 3. Fixture Scenarios (`tests/fixtures/`)

10 deterministic fixtures (`t1-healthy.json` through `t7b-network-failure.json`) cover healthy pages, HTTP 500 errors, unintended/intentional/unclear `noindex`, SPA shells, low word count, no internal links, SSRF blocks, and network timeouts.

See [PHASE_4_5_AI_EVALUATION_REPORT.md](PHASE_4_5_AI_EVALUATION_REPORT.md) for the simulated AI behavior evaluation results across all 10 fixtures.
