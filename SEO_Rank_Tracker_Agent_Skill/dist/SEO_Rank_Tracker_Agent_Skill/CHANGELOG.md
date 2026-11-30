# Changelog

All notable changes to `SEO_Rank_Tracker_Agent_Skill` are documented in this file.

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
