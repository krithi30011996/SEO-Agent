# Architecture — SEO Rank Tracker Agent Skill

## 1. System Architecture

The skill follows a strict **two-layer separation**:

1. **Deterministic Execution Layer (`src/*`, `scripts/*`)**: Performs SSRF-validated HTTP requests, Cheerio HTML parsing, rule-based scoring, keyword intent classification, and multi-URL comparison. Produces repeatable JSON (`schemaVersion: "1.0"`).
2. **AI Interpretation Layer (`SKILL.md`, `references/ai-interpretation-guide.md`)**: Consumes the JSON output in the Agensi host agent to generate beginner-friendly explanations, context-aware prioritization, and actionable HTML examples without external AI API costs.

---

## 2. Data Flow

```text
User Prompt (URL / Keyword / Competitors)
   │
   ▼
Agensi Host Agent (reads SKILL.md)
   │
   ▼
CLI Script (scripts/seo-audit.js | keyword-research.js | competitor-analysis.js --json)
   │
   ├─► urlValidator.js  ──► Syntax + Protocol + Hostname + DNS Public-IP Check
   ├─► fetcher.js       ──► Native fetch (manual redirects <=5, 15s timeout, 5MB cap, X-Robots-Tag)
   ├─► parser.js        ──► Cheerio DOM extraction (metadata, headings, visible words, alt, links, SPA)
   └─► analyzer.js      ──► 4-Category 100-pt deterministic scoring + sorted issues
   │
   ▼
JSON Envelope ({ success: true, data } OR { success: false, error })
   │
   ▼
Host Agent applies references/ai-interpretation-guide.md + Guardrails
   │
   ▼
Final 6-Section User Report (with disclosed limitations)
```

---

## 3. Core Modules

- **`src/utils/urlValidator.js`**: Prevents SSRF via syntax validation, blocked hostname lists, IPv4/IPv6 private range checks, and DNS lookup verification (`all: true`).
- **`src/fetcher.js`**: Executes `fetch` with `redirect: "manual"` and re-validates every redirect destination before following. Enforces `text/html` / `application/xhtml+xml` content types.
- **`src/parser.js`**: Extracts on-page signals using `cheerio`, excluding `<script>`, `<style>`, `<noscript>`, `<svg>`, and `<template>` from visible word count, distinguishing `alt=""` from missing `alt`, and normalizing `www.` vs. apex hostnames for internal link classification.
- **`src/analyzer.js`**: Implements the 100-point category-weighted scoring model (`Technical & Security` 25, `Indexability` 25, `On-Page SEO` 30, `Content & Structure` 20).
- **`src/audit.js`**: Orchestrates fetch -> parse -> analyze, attaches `schemaVersion: "1.0"` and `limitations`.
- **`src/formatter.js`**: Renders human-readable Markdown reports for direct CLI usage.
- **`src/keywordResearch.js`**: Classifies search intent, builds deterministic keyword suggestions, and checks optional on-page keyword alignment while flagging unavailable volume/CPC/rank metrics as `null`.
- **`src/competitorAnalysis.js`**: Audits a target URL and up to 5 competitor URLs via `auditWebsite()`, producing a side-by-side comparison and observable optimization opportunities.

---

## 4. Error Handling

- Any invalid URL, SSRF violation, DNS error, timeout, redirect loop, or non-HTML response throws a descriptive error caught at the CLI boundary and emitted as `{ "success": false, "error": "..." }` with exit code `1`.
- In `competitorAnalysis.js`, if `targetUrl` fails, the command fails immediately; if an individual competitor URL fails or is blocked, that entry is recorded as `{ success: false, url, error }` so the remaining comparison remains transparent.
