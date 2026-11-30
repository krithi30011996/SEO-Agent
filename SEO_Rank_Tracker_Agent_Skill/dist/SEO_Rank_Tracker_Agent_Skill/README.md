# SEO Rank Tracker — AI Agent Skill

A standalone, SSRF-protected Node.js AI Agent Skill built for integration with the **Agensi** marketplace.

---

## 📌 Problem Statement

Traditional SEO web applications require a running backend server, database persistence, browser automation infrastructure, and paid AI API keys. An AI agent skill needs to be **stateless, lightweight, secure against SSRF, and deterministic**—collecting verifiable technical/on-page facts locally while letting the host AI agent interpret and explain them.

---

## ✨ Features

1. **Single-Page Website SEO Audit (`scripts/seo-audit.js`)**:
   - SSRF-safe HTML retrieval via Node.js native `fetch` (`X-Robots-Tag`, redirect tracking, timeout & size guards).
   - Cheerio-based extraction of `<title>`, meta description, canonical URL, `robots` directives, `viewport`, `<html lang>`, `h1`–`h6` headings, visible-text word count, image `alt` breakdown (`withAlt`, `emptyAlt`, `missingAlt`), internal/external links (`www.`-normalized), and SPA shell heuristic (`#root`, `#app`, `#__next`).
   - Deterministic 100-point category-weighted scoring (**Technical & Security 25**, **Indexability 25**, **On-Page SEO 30**, **Content & Structure 20**) with `critical`, `warning`, and `info` prioritization.
2. **Keyword Research & On-Page Alignment (`scripts/keyword-research.js`)**:
   - Deterministic search intent classification (`informational`, `navigational`, `commercial`, `transactional`).
   - Query expansion and optional page-extracted keyword ideas.
   - On-page placement checks (`title`, `meta description`, `h1`, `h2`/`h3`).
   - Explicitly marks live search volume, keyword difficulty, CPC, and Google rank positions as unavailable (no fabricated metrics).
3. **Competitor SEO Comparison (`scripts/competitor-analysis.js`)**:
   - Compares a target URL against 1–5 competitor URLs on observable HTML/HTTP metrics and highlights concrete on-page opportunities.
4. **AI Interpretation & Reporting Layer (`SKILL.md` + `references/ai-interpretation-guide.md`)**:
   - **Concise Default Report (5 Sections)**: Presents Website SEO Overview, What's Working Well, Top 3 Improvements, Next Steps, and *More SEO Details — optional* in plain English without jargon or duplicated advice.
   - **Detailed Report on Request (9 Sections, A–I)**: Expands into full technical metrics, Copy-Ready SEO Improvements, Internal Linking, Image Optimization, and Final On-Page SEO Checklist when asked for a full/expert audit.
   - **Competitor & Keyword Presentation**: Enforces consistent 3-column competitor comparisons (`Website | What they do well | Opportunity for your website`), intent-first keyword summaries, and zero fabricated metrics.
   - Supports optional, task-driven Agensi skill discovery via `references/agensi-skill-discovery.md` with strict payment consent, authentication, and prompt-injection precedence rules.

---

## 🏗️ Architecture & Tech Stack

- **Runtime**: Node.js `>= 18.0.0` (native ESM, native `fetch`, native `node:test`, native `node:dns`/`node:net`)
- **Dependencies**: `cheerio` (`^1.2.0`) — zero browser binaries, zero databases, zero external AI API SDKs
- **Separation of Concerns**: Deterministic collection/scoring (`src/*`) is strictly separated from AI interpretation (`SKILL.md`, `references/*`).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full data-flow and component design.

---

## 📁 Folder Structure

```text
SEO_Rank_Tracker_Agent_Skill/
├── SKILL.md                              # Agensi/Agent Skill entry specification
├── README.md                             # Project overview, setup, and usage
├── CHANGELOG.md                          # Version history
├── package.json                          # Minimal Node.js manifest (cheerio only)
├── .gitignore
├── scripts/
│   ├── seo-audit.js                      # CLI: Single-page SEO audit
│   ├── keyword-research.js               # CLI: Keyword intent & alignment
│   └── competitor-analysis.js            # CLI: Target vs. competitor comparison
├── src/
│   ├── index.js                          # Public library exports
│   ├── audit.js                          # Audit orchestrator (schemaVersion 1.0)
│   ├── fetcher.js                        # SSRF-safe HTTP fetcher
│   ├── parser.js                         # Cheerio HTML extractor
│   ├── analyzer.js                       # Category-weighted SEO rules engine
│   ├── formatter.js                      # Markdown audit formatter
│   ├── keywordResearch.js                # Keyword intent & alignment engine
│   ├── competitorAnalysis.js             # Multi-URL comparison engine
│   └── utils/
│       └── urlValidator.js               # URL syntax, IPv4/IPv6 & DNS SSRF guard
├── references/
│   ├── ai-interpretation-guide.md        # Host AI 9-section reporting & guardrail rules
│   ├── agensi-skill-discovery.md         # Optional Agensi MCP discovery & safety rules
│   └── seo-scoring-criteria.md           # Scoring weights & severity definitions
├── docs/
│   ├── ARCHITECTURE.md
│   ├── SECURITY.md
│   ├── TESTING.md
│   ├── PHASE_4_5_AI_EVALUATION_REPORT.md
│   └── PHASE_5_2_INTEGRATION_REPORT.md
└── tests/
    ├── fixtures/                         # 10 deterministic JSON fixtures (T1–T7b)
    └── *.test.js                         # Automated native node:test suite
```

---

## 🚀 Installation & Execution

### Requirements
- Node.js `>= 18.0.0`
- `npm`

### Install
```bash
npm install
```

### Run Website SEO Audit
```bash
# JSON output (used by AI agents)
node scripts/seo-audit.js https://example.com --json

# Human-readable Markdown output
node scripts/seo-audit.js https://example.com
```

### Run Keyword Research
```bash
node scripts/keyword-research.js "technical seo checklist" --url https://example.com --json
```

### Run Competitor Analysis
```bash
node scripts/competitor-analysis.js https://example.com https://competitor.example.com --json
```

### Example JSON Output (`seo-audit.js --json`)
```json
{
  "success": true,
  "data": {
    "schemaVersion": "1.0",
    "url": "https://example.com",
    "finalUrl": "https://example.com/",
    "http": { "status": 200, "isHttps": true, "redirectCount": 0, "xRobotsTag": null },
    "score": 75,
    "maxScore": 100,
    "categoryScores": {
      "technicalSecurity": { "label": "Technical & Security", "score": 25, "maxScore": 25 },
      "indexability": { "label": "Indexability", "score": 22, "maxScore": 25 },
      "onPageSeo": { "label": "On-Page SEO", "score": 12, "maxScore": 30 },
      "contentStructure": { "label": "Content & Structure", "score": 16, "maxScore": 20 }
    }
  }
}
```

---

## 🛡️ Security & Limitations

- **SSRF Protection**: Blocks `localhost`, `.local`/`.internal` hostnames, private/loopback/link-local IPv4 & IPv6 ranges, cloud metadata endpoints (`169.254.169.254`), embedded credentials, non-HTTP(S) schemes, and unsafe redirect hops. Enforces 15s timeout and 5MB body cap. See [docs/SECURITY.md](docs/SECURITY.md).
- **HTML-Only Inspection**: Does not execute client-side JavaScript (SPAs).
- **Single-Page Scope**: Does not crawl entire domains or fetch `robots.txt`/`sitemap.xml`.
- **No External SEO/SERP APIs**: Does not measure live Google rankings, search volume, CPC, backlinks, domain authority, or Core Web Vitals.

---

## 🧪 Testing

```bash
npm test
```

See [docs/TESTING.md](docs/TESTING.md) and [docs/PHASE_4_5_AI_EVALUATION_REPORT.md](docs/PHASE_4_5_AI_EVALUATION_REPORT.md) for full test and simulated AI evaluation results.

---

## 🧩 Agensi Integration

Package `SKILL.md`, `references/`, `scripts/`, `src/`, `package.json`, and `README.md` (see `dist/SEO_Rank_Tracker_Agent_Skill/` and `SEO_Rank_Tracker_Agent_Skill.zip`). Host agents discover the skill via `SKILL.md` YAML frontmatter (`name: seo-rank-tracker`) and invoke the CLI scripts with `--json`. *Note: Live Agensi marketplace runtime execution has not been tested in this local environment.*
