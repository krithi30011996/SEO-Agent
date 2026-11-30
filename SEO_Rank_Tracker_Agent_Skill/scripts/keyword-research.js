#!/usr/bin/env node
import { researchKeyword } from "../src/keywordResearch.js";

function parseArgs(argv) {
  const args = argv.slice(2);
  let keyword = "";
  let url = "";
  let json = false;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--json") {
      json = true;
    } else if (arg === "--url" && args[i + 1]) {
      url = args[i + 1];
      i += 1;
    } else if (!arg.startsWith("-") && !keyword) {
      keyword = arg;
    }
  }

  return { keyword, url, json };
}

function formatMarkdown(data) {
  const lines = [
    `# Keyword Research Report`,
    ``,
    `- **Target Keyword:** ${data.keyword}`,
    `- **Primary Intent:** ${data.intent.primaryIntent} (confidence: ${data.intent.confidence})`,
    `- **Matched Intent Signals:** ${data.intent.matchedSignals.length ? data.intent.matchedSignals.join(", ") : "_None (defaulted to informational)_"}`,
    ``,
    `## Related Keyword Suggestions`,
    ``,
    `| Keyword | Relevance | Source |`,
    `| :--- | :--- | :--- |`,
  ];

  for (const item of data.relatedKeywords) {
    lines.push(`| ${item.keyword} | ${item.relevance} | ${item.source} |`);
  }

  if (data.onPageAlignment && data.pageInspection) {
    lines.push(
      ``,
      `## On-Page Alignment (${data.pageInspection.finalUrl})`,
      ``,
      `- **In Title:** ${data.onPageAlignment.inTitle ? "Yes" : "No"}`,
      `- **In Meta Description:** ${data.onPageAlignment.inMetaDescription ? "Yes" : "No"}`,
      `- **In H1:** ${data.onPageAlignment.inH1 ? "Yes" : "No"}`,
      `- **In H2/H3 Subheadings:** ${data.onPageAlignment.inSubheadings ? "Yes" : "No"}`
    );
  }

  lines.push(``, `## Recommendations`, ``);
  for (const rec of data.recommendations) {
    lines.push(`- ${rec}`);
  }

  lines.push(
    ``,
    `## Unavailable Metrics`,
    ``,
    `- **Search Volume / Difficulty / CPC / Live Rank:** Unavailable — ${data.unavailableMetrics.reason}`
  );

  return lines.join("\n");
}

async function main() {
  const { keyword, url, json } = parseArgs(process.argv);

  if (!keyword) {
    const usage = "Usage: node scripts/keyword-research.js <keyword> [--url <url>] [--json]";
    if (json) {
      console.error(JSON.stringify({ success: false, error: usage }));
    } else {
      console.error(usage);
    }
    process.exit(1);
  }

  try {
    const data = await researchKeyword(keyword, url ? { url } : {});
    if (json) {
      console.log(JSON.stringify({ success: true, data }, null, 2));
    } else {
      console.log(formatMarkdown(data));
    }
  } catch (err) {
    if (json) {
      console.error(JSON.stringify({ success: false, error: err.message }, null, 2));
    } else {
      console.error(`Keyword research failed: ${err.message}`);
    }
    process.exit(1);
  }
}

main();
