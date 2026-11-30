import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SKILL_METADATA, auditWebsite } from "../src/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, "..");

test("Project Structure - Required Files Exist", () => {
  const requiredFiles = [
    "package.json",
    ".gitignore",
    "SKILL.md",
    "README.md",
    "src/index.js",
    "src/audit.js",
    "src/fetcher.js",
    "src/parser.js",
    "src/analyzer.js",
    "src/formatter.js",
    "src/keywordResearch.js",
    "src/competitorAnalysis.js",
    "src/utils/urlValidator.js",
    "scripts/seo-audit.js",
    "scripts/keyword-research.js",
    "scripts/competitor-analysis.js",
    "references/seo-scoring-criteria.md",
    "references/ai-interpretation-guide.md",
    "references/agensi-skill-discovery.md",
  ];

  for (const file of requiredFiles) {
    const fullPath = path.join(projectRoot, file);
    assert.ok(fs.existsSync(fullPath), `Expected ${file} to exist`);
  }
});

test("package.json - Valid Metadata and Minimal Dependencies", () => {
  const pkgPath = path.join(projectRoot, "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));

  assert.equal(pkg.name, "seo-rank-tracker-agent-skill");
  assert.equal(pkg.type, "module");
  assert.deepEqual(Object.keys(pkg.dependencies || {}), ["cheerio"]);
});

test("SKILL.md - Valid YAML Frontmatter", () => {
  const skillPath = path.join(projectRoot, "SKILL.md");
  const content = fs.readFileSync(skillPath, "utf-8");

  assert.ok(content.startsWith("---"), "SKILL.md must begin with YAML frontmatter");
  assert.ok(content.includes("name: seo-rank-tracker"), "SKILL.md must specify name");
  assert.ok(content.includes("description:"), "SKILL.md must specify description");
});

test("src/index.js - Exports metadata and auditWebsite", () => {
  assert.equal(SKILL_METADATA.name, "seo-rank-tracker");
  assert.equal(typeof auditWebsite, "function");
});
