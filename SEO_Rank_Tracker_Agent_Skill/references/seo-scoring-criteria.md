# Reference: SEO Scoring & Audit Criteria

This document defines the exact deterministic, category-weighted scoring model implemented in `src/analyzer.js`.

---

## 1. What the Score Means (and Does Not Mean)

- **What it measures:** Technical HTTP accessibility, indexability signals (`robots` meta, `X-Robots-Tag`, canonical syntax), core on-page HTML metadata (`<title>`, meta description, `<h1>`), and basic content/accessibility structure (image `alt` attributes, heading hierarchy, visible word count, internal links).
- **What the score means:** A 0–100 hygiene indicator summarizing how well a page's **server-returned HTML** adheres to standard SEO and accessibility practices.
- **What the score does NOT mean:** It is **not** a prediction of Google search rankings, domain authority, backlink strength, or Core Web Vitals performance. A 100/100 score does not guarantee top search rankings, and context-dependent `info` items (such as low word count on a landing page) are not necessarily errors.

---

## 2. Category Weights (100 Points Total)

Each category is scored independently and capped within its point budget:

| Category | Max Points | Rules Included |
| :--- | :---: | :--- |
| **Technical & Security** | **25** | HTTP Status (15), HTTPS (10) |
| **Indexability** | **25** | Robots Indexability (15), Canonical URL (10) |
| **On-Page SEO** | **30** | Title Tag (15), Meta Description (8), Primary H1 (7) |
| **Content & Structure** | **20** | Image Alt Coverage (7), Heading Structure (5), Visible Word Count (4), Internal Links (4) |
| **Total** | **100** | Sum of all 4 categories |

---

## 3. Detailed Rule & Severity Reference

### Technical & Security (25 pts)
- **HTTP Status (15 pts)**
  - `2xx`: `15/15` (Pass)
  - `3xx`: `8/15` (`warning`)
  - `>= 400` or other: `0/15` (`critical`)
- **HTTPS Encryption (10 pts)**
  - `https:`: `10/10` (Pass)
  - `http:`: `0/10` (`warning`)
- **Viewport Meta Tag (0-pt Advisory)**
  - Present: Pass
  - Missing `<meta name="viewport">`: `warning` (0-pt deduction to keep category budget strictly 15 + 10 = 25)

### Indexability (25 pts)
- **Robots Indexability (15 pts)** — checks both `<meta name="robots">` and HTTP `X-Robots-Tag` header:
  - No `noindex`: `15/15` (Pass)
  - Explicit `noindex`: `0/15` (`critical` — always includes note to verify if `noindex` is intentional, e.g., staging/login/private pages)
- **Canonical URL (10 pts)** — validates URL syntax and compares to `finalUrl`:
  - Valid self-referencing canonical: `10/10` (Pass)
  - Valid cross-URL canonical: `8/10` (`info` — verify intentionality)
  - Missing canonical: `7/10` (`info` — best-practice suggestion, not a serious failure)
  - Empty or invalid URL syntax: `0/10` (`warning`)

### On-Page SEO (30 pts)
- **Title Tag (15 pts)**
  - `30–60` characters: `15/15` (Pass)
  - `< 30` or `> 60` characters: `10/15` (`warning`)
  - Missing or empty: `0/15` (`warning` — NOT critical)
- **Meta Description (8 pts)**
  - `70–160` characters: `8/8` (Pass)
  - `< 70` or `> 160` characters: `5/8` (`info` — length optimization suggestion)
  - Missing or empty: `2/8` (`warning` — NOT critical, since search engines generate snippets automatically)
- **Primary H1 (7 pts)** — evaluates non-empty `<h1>` elements:
  - Exactly `1` non-empty `<h1>`: `7/7` (Pass)
  - `> 1` non-empty `<h1>`: `5/7` (`info` — HTML5/Google allow multiple H1s)
  - `0` `<h1>` or only empty `<h1>`: `0/7` (`warning` — NOT critical)

### Content & Structure (20 pts)
- **Image Alt Coverage (7 pts)** — distinguishes missing `alt` attribute from empty `alt=""`:
  - `0` images on page: `7/7` (Pass)
  - `0` missing `alt` attributes: `7/7` (Pass; if `emptyAlt > 0`, emits `info` note that `alt=""` is valid for decorative images)
  - `missingAlt > 0`: `Math.round(7 * ((total - missingAlt) / total))` (`warning`)
- **Heading Structure (5 pts)**
  - Valid `H2`/`H3` order: `5/5` (Pass)
  - `<h3>` present with `0` `<h2>`: `2/5` (`warning`)
  - `0` `<h2>` on a page with `>= 300` visible words: `3/5` (`info`)
- **Visible Word Count (4 pts)** *(Context-dependent)*
  - `>= 300` words: `4/4` (Pass)
  - `< 300` words: `2/4` (`info` — mild impact; normal for utility/landing pages or client-rendered SPAs)
- **Internal Links (4 pts)** *(Context-dependent; normalizes `www.` vs apex)*
  - `>= 1` internal link: `4/4` (Pass)
  - `0` internal links: `2/4` (`info` — mild impact; normal for single-page sites)

### Additional 0-Point Info Observations
- **HTML Language Attribute**: Emits `info` if `<html lang="...">` is missing.
- **SPA Root Shell Heuristic**: If `#root`, `#app`, or `#__next` is found with `< 50` visible words, emits `info` warning that client-side rendered content may be invisible to HTML-only fetching.

---

## 4. Limitations
- Analyzes **server-returned HTML only** (no JavaScript execution).
- Single-page scope only (does not crawl other pages or fetch `robots.txt`/`sitemap.xml`).
- Does not measure Core Web Vitals, visual layout, or keyword rankings.
