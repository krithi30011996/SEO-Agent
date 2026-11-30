# Scripts Directory

Standalone, agent-executable CLI entry points for the `seo-rank-tracker` skill.

## Available Scripts

- **`seo-audit.js`**: Single-page website SEO audit.
  ```bash
  node scripts/seo-audit.js <url> [--json]
  ```
- **`keyword-research.js`**: Deterministic keyword intent, related suggestions, and optional on-page alignment check.
  ```bash
  node scripts/keyword-research.js "<keyword>" [--url <url>] [--json]
  ```
- **`competitor-analysis.js`**: Single-page SEO comparison between a target URL and up to 5 competitor URLs.
  ```bash
  node scripts/competitor-analysis.js <targetUrl> <competitorUrl1> [competitorUrl2 ...] [--json]
  ```
