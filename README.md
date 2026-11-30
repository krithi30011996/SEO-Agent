<div align="center">

# 🔎 SEO Rank Tracker Agent

### An AI-powered skill for website SEO analysis, keyword intelligence, and competitor insights.

Analyze websites. Understand SEO gaps. Discover optimization opportunities.

<br>

![Version](https://img.shields.io/badge/version-1.1.0-6366F1?style=for-the-badge)
![Tests](https://img.shields.io/badge/tests-51%20passed-22C55E?style=for-the-badge)
![Node](https://img.shields.io/badge/Node.js-Required-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Status](https://img.shields.io/badge/status-Completed-0EA5E9?style=for-the-badge)

</div>

---

## ✦ Overview

**SEO Rank Tracker Agent** is an AI-oriented SEO analysis skill designed to transform webpage data into structured SEO insights and actionable optimization recommendations.

It combines automated website auditing, weighted SEO scoring, keyword intent analysis, competitor comparison, and AI-guided interpretation to help users understand what is working, what needs improvement, and what to prioritize.

Rather than simply reporting SEO scores, it focuses on **evidence-based findings and practical next steps**.

---

## ✨ Features

<table>
<tr>
<td width="50%">

### 🔍 Website SEO Audit

Analyze webpages and inspect SEO signals including titles, meta descriptions, headings, links, images, and page structure.

</td>
<td width="50%">

### 📊 Weighted SEO Scoring

Evaluate pages using structured scoring criteria across technical, indexability, on-page, and content-related categories.

</td>
</tr>
<tr>
<td width="50%">

### 🔑 Keyword Research

Explore keyword search intent and evaluate how closely a target keyword aligns with the webpage's content and SEO elements.

</td>
<td width="50%">

### 🆚 Competitor Analysis

Compare target webpages with competitor pages to identify SEO differences, strengths, weaknesses, and potential opportunities.

</td>
</tr>
<tr>
<td width="50%">

### 🤖 AI SEO Interpretation

Transform audit data into prioritized findings, understandable explanations, and copy-ready SEO improvement suggestions.

</td>
<td width="50%">

### 🛡️ Security-First Design

Includes URL validation and SSRF protections to prevent requests to restricted internal destinations.

</td>
</tr>
</table>

---

## ⚙️ Capabilities

### 1. Website SEO Audit

Analyze an individual webpage for SEO-related signals.

- Page title and title length
- Meta description and length
- Heading structure
- Content signals
- Image alternative text
- Internal and external links
- Technical and security checks
- Indexability-related signals

### 2. SEO Score

A weighted scoring model organizes evaluation into four categories:

| Category | Weight |
|---|---:|
| Technical & Security | 25% |
| Indexability | 25% |
| On-Page SEO | 30% |
| Content & Structure | 20% |
| **Total** | **100%** |

### 3. Keyword Research & Alignment

Analyze a keyword in the context of a target webpage.

- Search intent classification
- Keyword relevance
- On-page alignment
- Title alignment
- Content relevance
- Keyword optimization opportunities

> Search volume, CPC, and keyword difficulty are not fabricated when external data is unavailable.

### 4. Competitor Analysis

Compare a target webpage against competitor URLs.

- SEO score comparison
- On-page signal comparison
- Relative strengths and weaknesses
- Potential SEO opportunities
- Comparative insights

---

## 🧠 AI Reporting Workflow

The AI interpretation workflow converts raw SEO audit findings into a structured report with nine sections.

| Section | Description |
|---|---|
| **A — Audit Snapshot** | Overall score, key metrics, and summary |
| **B — Page Understanding** | Page purpose, topic, intent, and audience |
| **C — What Is Working Well** | Verified SEO strengths |
| **D — Priority Issues** | Critical, High, Medium, and Low issues |
| **E — Copy-Ready SEO Improvements** | Suggested titles, descriptions, headings, and content improvements |
| **F — Internal Linking Recommendations** | Relevant linking opportunities without inventing URLs |
| **G — Image Optimization** | Alt-text improvements and image observations |
| **H — Final On-Page SEO Checklist** | Actionable optimization checklist |
| **I — Limitations and Unknowns** | Signals that could not be verified |

### Priority Levels

🔴 **Critical** — Major verified issues requiring immediate attention

🟠 **High** — Important SEO improvements

🟡 **Medium** — Meaningful optimization opportunities

🔵 **Low** — Minor improvements and refinements

Recommendations follow evidence-based guardrails to avoid unsupported findings and invented data.

---

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | Runtime environment |
| JavaScript | Core implementation |
| Cheerio | HTML parsing and extraction |
| npm | Dependency management |
| JSON | Structured CLI outputs |
| AI Agent Skills | Instructions and interpretation workflow |
| Agensi MCP | Optional external skill discovery workflow |

---


---

## 🔐 Security

Security is integrated into the analysis workflow.

- URL validation before requests
- SSRF protection
- Restricted internal IP and hostname blocking
- No API keys required for core CLI functionality
- Optional external skill discovery
- Paid external skill usage requires explicit consent

---

## ⚠️ Limitations

This project currently analyzes the initial server-returned HTML.

It does **not currently support**:

- JavaScript-rendered page analysis
- Full website crawling
- `robots.txt` analysis
- `sitemap.xml` analysis
- JSON-LD / Schema.org extraction and validation
- Google Search Console integration
- Live SERP data
- Search volume or CPC metrics
- Keyword difficulty metrics
- Backlink analysis
- Domain authority metrics
- Core Web Vitals measurements
- Actual Google ranking position tracking

Unavailable metrics are treated as unknown rather than invented.

---

## 🗺️ Future Improvements

Potential future development directions:

- [ ] JavaScript-rendered website analysis
- [ ] Multi-page crawling
- [ ] Sitemap integration
- [ ] Robots.txt analysis
- [ ] Structured data validation
- [ ] Search Console integration
- [ ] Core Web Vitals integration
- [ ] Historical SEO monitoring
- [ ] Automated scheduled audits

These are planned possibilities, not implemented features.

---

## 📦 Project Status

<div align="center">

### Version 1.1.0

**Development Complete · Tested · Packaged · Marketplace Ready**

</div>

| Milestone | Status |
|---|---|
| Core SEO audit engine | ✅ Complete |
| SEO scoring | ✅ Complete |
| Keyword research | ✅ Complete |
| Competitor analysis | ✅ Complete |
| AI reporting workflow | ✅ Complete |
| Agensi skill discovery | ✅ Integrated |
| Security testing | ✅ Verified |
| Automated testing | ✅ 51/51 Passed |
| Clean installation | ✅ Verified |
| Distribution packaging | ✅ Complete |
| Marketplace publication | ⏳ Pending |
---

---

## 👩‍💻 Author

<div align="center">

### Kavipriya AM

**Full Stack Developer | AI & Web Development**

Building practical developer tools and AI-powered applications.

</div>

---

---

<div align="center">

**Built with curiosity, tested with care, and designed to turn SEO data into actionable insights.**

⭐ If you find this project interesting, consider starring the repository.

</div>
