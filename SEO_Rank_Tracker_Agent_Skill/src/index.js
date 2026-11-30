/**
 * SEO Rank Tracker Agent Skill
 *
 * Core library entry point.
 */

export const SKILL_METADATA = {
  name: "seo-rank-tracker",
  version: "1.0.1",
  phase: "Production Ready - Audit, Keyword Research & Competitor Analysis",
};

export { auditWebsite, AUDIT_SCHEMA_VERSION } from "./audit.js";
export { fetchHtml } from "./fetcher.js";
export { parseHtml } from "./parser.js";
export { analyzeSeo } from "./analyzer.js";
export { formatAuditMarkdown } from "./formatter.js";
export { researchKeyword, classifySearchIntent } from "./keywordResearch.js";
export { analyzeCompetitors } from "./competitorAnalysis.js";
export {
  validateUrlSyntax,
  validateAndResolveUrl,
  isPrivateOrReservedIP,
} from "./utils/urlValidator.js";
