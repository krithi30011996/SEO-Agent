import { fetchHtml } from "./fetcher.js";
import { parseHtml } from "./parser.js";

const INTENT_RULES = [
  {
    intent: "transactional",
    patterns: [
      /\bbuy\b/i,
      /\bpurchase\b/i,
      /\border\b/i,
      /\bprice\b/i,
      /\bpricing\b/i,
      /\bdiscount\b/i,
      /\bcoupon\b/i,
      /\bdeal\b/i,
      /\bsubscribe\b/i,
      /\bdownload\b/i,
      /\bhire\b/i,
      /\bbook\b/i,
    ],
  },
  {
    intent: "commercial",
    patterns: [
      /\bbest\b/i,
      /\btop\b/i,
      /\bvs\b/i,
      /\bversus\b/i,
      /\bcompare\b/i,
      /\bcomparison\b/i,
      /\breview\b/i,
      /\breviews\b/i,
      /\balternative\b/i,
      /\balternatives\b/i,
      /\bsoftware\b/i,
      /\btool\b/i,
      /\btools\b/i,
      /\bservice\b/i,
      /\bservices\b/i,
    ],
  },
  {
    intent: "navigational",
    patterns: [
      /\blogin\b/i,
      /\bsign\s*in\b/i,
      /\bsign\s*up\b/i,
      /\bdashboard\b/i,
      /\bofficial\b/i,
      /\bportal\b/i,
      /\bapp\b/i,
      /\bcontact\b/i,
      /\bsupport\b/i,
    ],
  },
  {
    intent: "informational",
    patterns: [
      /\bhow\b/i,
      /\bwhat\b/i,
      /\bwhy\b/i,
      /\bwhen\b/i,
      /\bwhere\b/i,
      /\bwho\b/i,
      /\bguide\b/i,
      /\btutorial\b/i,
      /\bexample\b/i,
      /\bexamples\b/i,
      /\bdefinition\b/i,
      /\bmeaning\b/i,
      /\btips\b/i,
      /\bchecklist\b/i,
      /\bsteps\b/i,
      /\blearn\b/i,
    ],
  },
];

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "he",
  "in", "is", "it", "its", "of", "on", "or", "that", "the", "to", "was", "were",
  "will", "with", "you", "your", "this", "these", "those", "can", "all", "more",
]);

/**
 * Classifies search intent deterministically based on keyword phrasing.
 * @param {string} keyword
 * @returns {{ primaryIntent: "informational" | "navigational" | "commercial" | "transactional", matchedSignals: string[], confidence: "high" | "medium" | "low" }}
 */
export function classifySearchIntent(keyword) {
  const normalized = keyword.trim();
  const scores = {
    transactional: [],
    commercial: [],
    navigational: [],
    informational: [],
  };

  for (const rule of INTENT_RULES) {
    for (const pattern of rule.patterns) {
      const match = normalized.match(pattern);
      if (match) {
        scores[rule.intent].push(match[0].toLowerCase());
      }
    }
  }

  let bestIntent = "informational";
  let bestCount = 0;
  for (const intent of ["transactional", "commercial", "navigational", "informational"]) {
    if (scores[intent].length > bestCount) {
      bestIntent = intent;
      bestCount = scores[intent].length;
    }
  }

  return {
    primaryIntent: bestIntent,
    matchedSignals: scores[bestIntent],
    confidence: bestCount >= 2 ? "high" : bestCount === 1 ? "medium" : "low",
  };
}

/**
 * Generates deterministic related keyword ideas from the seed keyword
 * and optional page headings/title.
 * @param {string} keyword
 * @param {string} intent
 * @param {ReturnType<typeof parseHtml> | null} pageMetrics
 */
function buildRelatedKeywords(keyword, intent, pageMetrics) {
  const cleanSeed = keyword.trim().replace(/\s+/g, " ");
  const seedLower = cleanSeed.toLowerCase();
  const seen = new Set([seedLower]);
  const suggestions = [];

  const addSuggestion = (term, relevance, source) => {
    const clean = term.trim().replace(/\s+/g, " ");
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) return;
    seen.add(key);
    suggestions.push({ keyword: clean, relevance, source });
  };

  // 1. Extract real terms/phrases from page headings & title if a URL was audited
  if (pageMetrics) {
    const pagePhrases = [
      pageMetrics.title,
      ...pageMetrics.headings.h1,
      ...pageMetrics.headings.h2,
      ...pageMetrics.headings.h3,
    ].filter(Boolean);

    const seedTokens = seedLower.split(/\s+/).filter((t) => t.length > 2 && !STOP_WORDS.has(t));

    for (const phrase of pagePhrases) {
      const words = phrase
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

      const overlap = seedTokens.some((t) => words.includes(t));
      if (overlap && words.length >= 2 && words.length <= 6) {
        addSuggestion(words.join(" "), "high", "page-extracted");
      }
    }
  }

  // 2. Deterministic intent-aware query expansions
  const intentModifiers = {
    informational: [
      { term: "guide", check: /\bguide\b/i },
      { term: "checklist", check: /\bchecklist\b/i },
      { term: "examples", check: /\bexamples?\b/i },
      { term: "best practices", check: /\bbest practices\b/i },
      { term: `how to ${cleanSeed}`, prefix: true, check: /^how to\b/i },
    ],
    commercial: [
      { term: `best ${cleanSeed}`, prefix: true, check: /^best\b/i },
      { term: "comparison", check: /\bcompar(e|ison)\b/i },
      { term: "tools", check: /\btools?\b/i },
      { term: "alternatives", check: /\balternatives?\b/i },
    ],
    transactional: [
      { term: "pricing", check: /\bpricing\b/i },
      { term: "service", check: /\bservices?\b/i },
      { term: `buy ${cleanSeed}`, prefix: true, check: /^buy\b/i },
    ],
    navigational: [
      { term: "login", check: /\blogin\b/i },
      { term: "support", check: /\bsupport\b/i },
      { term: "documentation", check: /\bdocs|documentation\b/i },
    ],
  };

  for (const mod of intentModifiers[intent] || []) {
    if (mod.check.test(seedLower)) continue;
    const formatted = mod.prefix ? mod.term : `${cleanSeed} ${mod.term}`;
    addSuggestion(formatted, "medium", "query-expansion");
  }

  return suggestions.slice(0, 10);
}

/**
 * Evaluates on-page keyword alignment if a target URL was fetched.
 * @param {string} keyword
 * @param {ReturnType<typeof parseHtml>} metrics
 */
function analyzeOnPageKeywordAlignment(keyword, metrics) {
  const needle = keyword.trim().toLowerCase();
  const inTitle = metrics.title.toLowerCase().includes(needle);
  const inMetaDescription = metrics.metaDescription.toLowerCase().includes(needle);
  const inH1 = metrics.headings.h1.some((h) => h.toLowerCase().includes(needle));
  const inSubheadings = [...metrics.headings.h2, ...metrics.headings.h3].some((h) =>
    h.toLowerCase().includes(needle)
  );

  const recommendations = [];
  if (!inTitle) {
    recommendations.push(
      `Include "${keyword}" naturally near the beginning of the <title> tag if it matches the page's primary topic.`
    );
  }
  if (!inH1) {
    recommendations.push(
      `Include "${keyword}" (or a natural variation) in the primary <h1> heading so visitors immediately see topic relevance.`
    );
  }
  if (!inMetaDescription) {
    recommendations.push(
      `Mention "${keyword}" in the meta description to improve snippet clarity (for CTR, not as a direct ranking factor).`
    );
  }
  if (!inSubheadings) {
    recommendations.push(
      `Use related subtopics in <h2>/<h3> headings where helpful to cover the subject thoroughly without keyword stuffing.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      `Target keyword "${keyword}" already appears in title, H1, meta description, and subheadings. Focus on content usefulness rather than repeating the exact phrase.`
    );
  }

  return {
    inTitle,
    inMetaDescription,
    inH1,
    inSubheadings,
    recommendations,
  };
}

/**
 * Performs deterministic keyword research with optional SSRF-safe on-page URL inspection.
 * Never fabricates live search volume, keyword difficulty, CPC, or SERP rankings.
 *
 * @param {string} keyword
 * @param {{
 *   url?: string,
 *   timeoutMs?: number,
 *   fetchImpl?: typeof fetch,
 *   lookup?: Function,
 * }} [options]
 */
export async function researchKeyword(keyword, options = {}) {
  if (typeof keyword !== "string" || !keyword.trim()) {
    throw new Error("A non-empty target keyword is required.");
  }

  const cleanKeyword = keyword.trim().replace(/\s+/g, " ");
  const intent = classifySearchIntent(cleanKeyword);

  let pageInspection = null;
  let onPageAlignment = null;
  let pageMetrics = null;

  if (options.url) {
    const fetchResult = await fetchHtml(options.url, {
      timeoutMs: options.timeoutMs,
      fetchImpl: options.fetchImpl,
      lookup: options.lookup,
    });
    pageMetrics = parseHtml(fetchResult.html, fetchResult.finalUrl);
    onPageAlignment = analyzeOnPageKeywordAlignment(cleanKeyword, pageMetrics);
    pageInspection = {
      url: fetchResult.requestedUrl,
      finalUrl: fetchResult.finalUrl,
      status: fetchResult.status,
      title: pageMetrics.title,
      h1: pageMetrics.headings.h1,
      wordCount: pageMetrics.wordCount,
    };
  }

  const relatedKeywords = buildRelatedKeywords(cleanKeyword, intent.primaryIntent, pageMetrics);

  const generalRecommendations = onPageAlignment
    ? onPageAlignment.recommendations
    : [
        `Align page structure with ${intent.primaryIntent} search intent for "${cleanKeyword}".`,
        `Place the primary topic naturally in <title>, <h1>, and <meta name="description"> without keyword stuffing.`,
        `Provide a target URL (--url) to inspect actual on-page keyword placement.`,
      ];

  return {
    schemaVersion: "1.0",
    keyword: cleanKeyword,
    intent,
    relatedKeywords,
    pageInspection,
    onPageAlignment,
    recommendations: generalRecommendations,
    unavailableMetrics: {
      searchVolume: null,
      keywordDifficulty: null,
      cpc: null,
      liveRankPosition: null,
      reason:
        "Live search volume, keyword difficulty, CPC, and Google rank positions are not available because no external SEO/SERP data API is configured.",
    },
  };
}
