#!/usr/bin/env node
import { auditWebsite } from "../src/audit.js";
import { formatAuditMarkdown } from "../src/formatter.js";

function parseArgs(argv) {
  const args = argv.slice(2);
  let url = "";
  let json = false;

  for (const arg of args) {
    if (arg === "--json") {
      json = true;
    } else if (!arg.startsWith("-") && !url) {
      url = arg;
    }
  }

  return { url, json };
}

async function main() {
  const { url, json } = parseArgs(process.argv);

  if (!url) {
    const usage = "Usage: node scripts/seo-audit.js <url> [--json]";
    if (json) {
      console.error(JSON.stringify({ success: false, error: usage }));
    } else {
      console.error(usage);
    }
    process.exit(1);
  }

  try {
    const result = await auditWebsite(url);
    if (json) {
      console.log(JSON.stringify({ success: true, data: result }, null, 2));
    } else {
      console.log(formatAuditMarkdown(result));
    }
  } catch (err) {
    if (json) {
      console.error(JSON.stringify({ success: false, error: err.message }, null, 2));
    } else {
      console.error(`Audit failed: ${err.message}`);
    }
    process.exit(1);
  }
}

main();
