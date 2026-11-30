/**
 * Formats a structured SEO audit result into a readable Markdown report.
 * @param {Awaited<ReturnType<import("./audit.js").auditWebsite>>} result
 * @returns {string}
 */
export function formatAuditMarkdown(result) {
  const { metrics, http, issues, score, maxScore, categoryScores, scoreBreakdown, limitations } =
    result;

  const lines = [
    `# Website SEO Audit Report`,
    ``,
    `- **Requested URL:** ${result.url}`,
    `- **Final URL:** ${result.finalUrl}`,
    `- **HTTP Status:** ${http.status} ${http.statusText}`.trim(),
    `- **HTTPS:** ${http.isHttps ? "Yes" : "No"}`,
    `- **Redirects:** ${http.redirectCount}`,
    `- **Fetch Time:** ${http.fetchTimeMs}ms`,
    `- **Overall Audit Score:** **${score}/${maxScore}**`,
    ``,
    `## Category Score Breakdown`,
    ``,
    `| Category | Score | Max |`,
    `| :--- | :--- | :--- |`,
  ];

  for (const cat of Object.values(categoryScores)) {
    lines.push(`| ${cat.label} | ${cat.score} | ${cat.maxScore} |`);
  }

  lines.push(
    ``,
    `## On-Page & Technical Metrics`,
    ``,
    `| Metric | Value |`,
    `| :--- | :--- |`,
    `| Title | ${metrics.title || "_Missing_"} (${metrics.titleLength} chars) |`,
    `| Meta Description | ${metrics.metaDescription || "_Missing_"} (${metrics.metaDescriptionLength} chars) |`,
    `| Canonical URL | ${metrics.canonical || "_Not set_"} |`,
    `| Robots Meta | ${metrics.robots || "_Not set (indexable by default)_"} |`,
    `| X-Robots-Tag Header | ${http.xRobotsTag || "_Not set_"} |`,
    `| Viewport Meta | ${metrics.viewport || "_Missing_"} |`,
    `| HTML Language | ${metrics.htmlLang || "_Not set_"} |`,
    `| Headings | H1: ${metrics.headings.nonEmptyH1Count} non-empty (${metrics.headings.counts.h1} total), H2: ${metrics.headings.counts.h2}, H3: ${metrics.headings.counts.h3} |`,
    `| Visible Word Count | ${metrics.wordCount} |`,
    `| Images | ${metrics.images.total} total (${metrics.images.withAlt} with alt, ${metrics.images.emptyAlt} empty alt="", ${metrics.images.missingAlt} missing alt) |`,
    `| Links | ${metrics.links.total} total (${metrics.links.internal} internal, ${metrics.links.external} external) |`,
    ``
  );

  if (metrics.headings.h1.length > 0) {
    lines.push(`### H1 Headings`);
    for (const h of metrics.headings.h1) {
      lines.push(`- ${h}`);
    }
    lines.push(``);
  }

  lines.push(`## Issues & Observations (${issues.length})`);
  lines.push(``);

  if (issues.length === 0) {
    lines.push(`No issues or observations flagged by the deterministic checks.`);
    lines.push(``);
  } else {
    for (const issue of issues) {
      const badge =
        issue.severity === "critical"
          ? "[CRITICAL]"
          : issue.severity === "warning"
            ? "[WARNING]"
            : "[INFO]";
      lines.push(`- **${badge} (${issue.category})**: ${issue.message}`);
      lines.push(`  - *Recommendation:* ${issue.recommendation}`);
    }
    lines.push(``);
  }

  lines.push(`## Transparent Rule Breakdown`);
  lines.push(``);
  lines.push(`| Category | Rule | Status | Points | Detail |`);
  lines.push(`| :--- | :--- | :--- | :--- | :--- |`);
  for (const item of scoreBreakdown) {
    lines.push(
      `| ${item.category} | ${item.rule} | ${item.passed ? "Pass" : "Fail"} | ${item.earned}/${item.max} | ${item.detail} |`
    );
  }
  lines.push(``);

  lines.push(`## Limitations & Context Notes`);
  lines.push(``);
  for (const note of limitations) {
    lines.push(`- ${note}`);
  }

  return lines.join("\n");
}
