#!/usr/bin/env node
import { analyzeCompetitors } from "../src/competitorAnalysis.js";

function parseArgs(argv) {
  const args = argv.slice(2);
  let json = false;
  const urls = [];

  for (const arg of args) {
    if (arg === "--json") {
      json = true;
    } else if (!arg.startsWith("-")) {
      urls.push(arg);
    }
  }

  return {
    targetUrl: urls[0] || "",
    competitorUrls: urls.slice(1),
    json,
  };
}

function formatMarkdown(data) {
  const { target, competitors, opportunities, limitations } = data;
  const lines = [
    `# Competitor SEO Comparison Report`,
    ``,
    `- **Target URL:** ${target.finalUrl}`,
    `- **Target Score:** **${target.score}/100** (HTTP ${target.status}, ${target.isHttps ? "HTTPS" : "HTTP"})`,
    ``,
    `## Side-by-Side Comparison (Single-Page HTML Only)`,
    ``,
    `| URL | Status | Score | Title Len | Meta Desc Len | H1s | Words | Internal Links | Missing Alt |`,
    `| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |`,
    `| **Target:** ${target.finalUrl} | ${target.status} | ${target.score}/100 | ${target.titleLength} | ${target.metaDescriptionLength} | ${target.nonEmptyH1Count} | ${target.wordCount} | ${target.internalLinks} | ${target.imagesMissingAlt} |`,
  ];

  for (const comp of competitors) {
    if (!comp.success) {
      lines.push(`| ${comp.url} | ERROR | — | — | — | — | — | — | Failed: ${comp.error} |`);
    } else {
      lines.push(
        `| ${comp.finalUrl} | ${comp.status} | ${comp.score}/100 | ${comp.titleLength} | ${comp.metaDescriptionLength} | ${comp.nonEmptyH1Count} | ${comp.wordCount} | ${comp.internalLinks} | ${comp.imagesMissingAlt} |`
      );
    }
  }

  lines.push(``, `## Observable Opportunities`, ``);
  if (opportunities.length === 0) {
    lines.push(`No clear on-page gaps identified against the successfully audited competitor URLs.`);
  } else {
    for (const opp of opportunities) {
      lines.push(`- **${opp.area}**: ${opp.observation}`);
      lines.push(`  - *Action:* ${opp.action}`);
    }
  }

  lines.push(``, `## Limitations & Unavailable Data`, ``);
  lines.push(`- **Unavailable Metrics:** ${data.unavailableMetrics.reason}`);
  for (const lim of limitations) {
    lines.push(`- ${lim}`);
  }

  return lines.join("\n");
}

async function main() {
  const { targetUrl, competitorUrls, json } = parseArgs(process.argv);

  if (!targetUrl || competitorUrls.length === 0) {
    const usage =
      "Usage: node scripts/competitor-analysis.js <targetUrl> <competitorUrl1> [competitorUrl2 ...] [--json]";
    if (json) {
      console.error(JSON.stringify({ success: false, error: usage }));
    } else {
      console.error(usage);
    }
    process.exit(1);
  }

  try {
    const data = await analyzeCompetitors(targetUrl, competitorUrls);
    if (json) {
      console.log(JSON.stringify({ success: true, data }, null, 2));
    } else {
      console.log(formatMarkdown(data));
    }
  } catch (err) {
    if (json) {
      console.error(JSON.stringify({ success: false, error: err.message }, null, 2));
    } else {
      console.error(`Competitor analysis failed: ${err.message}`);
    }
    process.exit(1);
  }
}

main();
