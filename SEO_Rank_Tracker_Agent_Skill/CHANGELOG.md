# Changelog

All notable changes to `SEO_Rank_Tracker_Agent_Skill` are documented in this file.

## [1.1.1] — 2026-11-30

### Changed
- **AI Interpretation & Reporting (`references/ai-interpretation-guide.md`, `SKILL.md`, `README.md`)**:
  - Added a concise, owner-friendly **Default Report Mode** (`Website SEO Overview`, `What's Working Well`, `Top 3 Improvements`, `Next Steps` with `Fix First` / `Improve Next` / `Optional`, and `More SEO Details — optional`) while preserving the full **9-section Detailed Report Mode (A–I)** on explicit request.
  - Added explicit **Recommendation Deduplication & Merging** rules to combine overlapping fixes and avoid repeating the same action across sections or priority tiers.
  - Strengthened **Evidence-Based Findings** and non-fabrication guardrails requiring verified values/snippets and forbidding invented scores, volumes, CPC, difficulty, backlinks, domain authority, traffic, Core Web Vitals, or indexing status.
  - Added **Competitor Analysis Reporting Rules** (no invented competitors, direct vs. keyword competitor distinction, consistent naming, clean 3-column table, honest missing-data disclosure) and **Keyword Research Reporting Rules** (prioritized grouped suggestions, plain-English intent/relevance, explicit separation from unavailable metrics).
- **Tests (`tests/reportingWorkflow.test.js`)**: Added 2 targeted tests verifying concise default reporting, deduplication, competitor/keyword presentation rules, and priority consistency (53 total passing tests).
- **Versioning**: Aligned `package.json` version to `1.1.1` (patch release; audit engine, scoring formula, and CLI JSON schema unchanged).

## [1.1.0] — 2026-11-29

### Added
- **Phase 5 & 5.1**: Verified live Agensi MCP integration (`search_skills`, `get_skill` on free `seo-optimizer-skill`) and completed real-world stress test on `https://developers.google.com/search/docs/fundamentals/seo-starter-guide`.
- **Phase 5.2**:
  - Created `references/agensi-skill-discovery.md` for modular, optional Agensi MCP discovery, fresh `get_skill` loading, payment consent, auth failure handling, and rule precedence.
  - Upgraded `references/ai-interpretation-guide.md` and `SKILL.md` to the 9-section reporting workflow (**A–I**: Audit Snapshot, Page Understanding, What Is Working Well, Priority Issues `Critical`/`High`/`Medium`/`Low`, Copy-Ready SEO Improvements, Internal Linking Recommendations, Image Optimization, Final On-Page SEO Checklist, Limitations and Unknowns).
  - Added `tests/agensiIntegration.test.js` and `tests/reportingWorkflow.test.js`.
  - Created `docs/PHASE_5_2_INTEGRATION_REPORT.md` and regenerated distribution package (`dist/` and `SEO_Rank_Tracker_Agent_Skill.zip`).

## [1.0.0] — 2026-11-29

### Added
- **Phase 1**: Standalone Node.js ESM project structure (`SKILL.md`, `package.json`, `.gitignore`, `src/`, `scripts/`, `references/`, `tests/`).
- **Phase 2**: Single-page Website SEO Audit MVP using native `fetch`, `cheerio`, SSRF protection (`src/utils/urlValidator.js`, `src/fetcher.js`, `src/parser.js`, `src/audit.js`, `src/formatter.js`, `scripts/seo-audit.js`).
- **Phase 3**: Category-weighted 100-point scoring (`Technical & Security` 25, `Indexability` 25, `On-Page SEO` 30, `Content & Structure` 20), calibrated severities (`critical`, `warning`, `info`), `X-Robots-Tag`, `viewport`, `htmlLang`, `alt=""` vs. missing `alt`, `www.` internal link normalization, and SPA root shell heuristic.
- **Phase 4**: `references/ai-interpretation-guide.md`, updated `SKILL.md` workflow, `schemaVersion: "1.0"`, and 10 deterministic JSON fixtures (`t1`–`t7b`) with simulated AI behavior evaluations (`docs/PHASE_4_5_AI_EVALUATION_REPORT.md`).
- **Phase 5**: Deterministic Keyword Research & On-Page Alignment (`src/keywordResearch.js`, `scripts/keyword-research.js`) with explicit unavailable-metrics transparency.
- **Phase 6**: Single-Page Competitor SEO Comparison (`src/competitorAnalysis.js`, `scripts/competitor-analysis.js`) for comparing a target URL against up to 5 competitor URLs.
- **Phases 7–10**: Updated `SKILL.md` for all 3 capabilities, complete documentation (`README.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/TESTING.md`), and clean Agensi distribution package (`dist/SEO_Rank_Tracker_Agent_Skill/` and `SEO_Rank_Tracker_Agent_Skill.zip`).
