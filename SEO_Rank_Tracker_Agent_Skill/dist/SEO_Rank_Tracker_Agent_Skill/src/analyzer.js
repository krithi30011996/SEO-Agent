const SEVERITY_ORDER = {
  critical: 0,
  warning: 1,
  info: 2,
};

/**
 * Evaluates canonical URL syntax and compares it against the final page URL.
 * @param {string | null} canonicalRaw
 * @param {string} finalUrl
 * @returns {{ status: "missing" | "valid_self" | "valid_other" | "invalid", resolvedUrl: string | null }}
 */
function evaluateCanonical(canonicalRaw, finalUrl) {
  if (canonicalRaw === null) {
    return { status: "missing", resolvedUrl: null };
  }
  if (canonicalRaw.trim() === "") {
    return { status: "invalid", resolvedUrl: null };
  }

  try {
    const resolved = new URL(canonicalRaw, finalUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return { status: "invalid", resolvedUrl: null };
    }
    const normalizedFinal = new URL(finalUrl).href;
    if (resolved.href === normalizedFinal) {
      return { status: "valid_self", resolvedUrl: resolved.href };
    }
    return { status: "valid_other", resolvedUrl: resolved.href };
  } catch {
    return { status: "invalid", resolvedUrl: null };
  }
}

/**
 * Evaluates parsed SEO metrics using deterministic, category-weighted rules.
 *
 * Categories (100 points total):
 * - Technical & Security: 25 pts (HTTP Status 15, HTTPS 10)
 * - Indexability:         25 pts (Robots Indexability 15, Canonical URL 10)
 * - On-Page SEO:          30 pts (Title Tag 15, Meta Description 8, Primary H1 7)
 * - Content & Structure:  20 pts (Image Alt 7, Heading Structure 5, Word Count 4, Internal Links 4)
 *
 * @param {{
 *   status: number,
 *   isHttps: boolean,
 *   finalUrl: string,
 *   xRobotsTag?: string | null,
 * }} fetchMeta
 * @param {ReturnType<import("./parser.js").parseHtml>} parsed
 */
export function analyzeSeo(fetchMeta, parsed) {
  const issues = [];
  const scoreBreakdown = [];

  const categoryScores = {
    technicalSecurity: { label: "Technical & Security", score: 0, maxScore: 25 },
    indexability: { label: "Indexability", score: 0, maxScore: 25 },
    onPageSeo: { label: "On-Page SEO", score: 0, maxScore: 30 },
    contentStructure: { label: "Content & Structure", score: 0, maxScore: 20 },
  };

  const recordRule = ({
    categoryKey,
    rule,
    earned,
    max,
    passed,
    detail,
    issue = null,
  }) => {
    const boundedEarned = Math.max(0, Math.min(max, earned));
    if (categoryKey && max > 0) {
      categoryScores[categoryKey].score += boundedEarned;
    }

    scoreBreakdown.push({
      category: categoryKey ? categoryScores[categoryKey].label : "Advisory",
      rule,
      earned: boundedEarned,
      max,
      passed,
      detail,
    });

    if (issue) {
      issues.push(issue);
    }
  };

  // =========================================================================
  // 1. Technical & Security (25 points)
  // =========================================================================

  // 1a. HTTP Status (15 pts)
  const status = fetchMeta.status;
  if (status >= 200 && status < 300) {
    recordRule({
      categoryKey: "technicalSecurity",
      rule: "HTTP Status",
      earned: 15,
      max: 15,
      passed: true,
      detail: `HTTP ${status}`,
    });
  } else if (status >= 300 && status < 400) {
    recordRule({
      categoryKey: "technicalSecurity",
      rule: "HTTP Status",
      earned: 8,
      max: 15,
      passed: false,
      detail: `HTTP ${status}`,
      issue: {
        id: "http-status-redirect",
        severity: "warning",
        category: "Technical & Security",
        message: `Page returned non-2xx HTTP status ${status}.`,
        recommendation: "Ensure the target URL resolves cleanly to an HTTP 200 OK destination.",
      },
    });
  } else {
    recordRule({
      categoryKey: "technicalSecurity",
      rule: "HTTP Status",
      earned: 0,
      max: 15,
      passed: false,
      detail: `HTTP ${status}`,
      issue: {
        id: "http-status-error",
        severity: "critical",
        category: "Technical & Security",
        message: `Page returned HTTP error status ${status}.`,
        recommendation: "Fix the server or routing error so crawlers and users receive HTTP 200 OK.",
      },
    });
  }

  // 1b. HTTPS (10 pts)
  recordRule({
    categoryKey: "technicalSecurity",
    rule: "HTTPS Encryption",
    earned: fetchMeta.isHttps ? 10 : 0,
    max: 10,
    passed: fetchMeta.isHttps,
    detail: fetchMeta.isHttps ? "HTTPS enabled" : "HTTP only",
    issue: fetchMeta.isHttps
      ? null
      : {
          id: "https-disabled",
          severity: "warning",
          category: "Technical & Security",
          message: "Page is not served over HTTPS.",
          recommendation: "Enable HTTPS with a valid TLS certificate and redirect HTTP traffic to HTTPS.",
        },
  });

  // 1c. Viewport Meta Tag (Advisory Warning — 0-pt check to preserve 15+10=25 weight)
  if (!parsed.hasViewport) {
    recordRule({
      categoryKey: null,
      rule: "Viewport Meta Tag",
      earned: 0,
      max: 0,
      passed: false,
      detail: "Missing viewport meta tag",
      issue: {
        id: "viewport-missing",
        severity: "warning",
        category: "Technical & Security",
        message: "Missing <meta name=\"viewport\"> tag.",
        recommendation:
          "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> for mobile-friendly rendering.",
      },
    });
  } else {
    recordRule({
      categoryKey: null,
      rule: "Viewport Meta Tag",
      earned: 0,
      max: 0,
      passed: true,
      detail: parsed.viewport,
    });
  }

  // =========================================================================
  // 2. Indexability (25 points)
  // =========================================================================

  // 2a. Robots Indexability (15 pts) — checks both HTML meta and X-Robots-Tag header
  const metaRobotsLower = (parsed.robots || "").toLowerCase();
  const headerRobotsLower = (fetchMeta.xRobotsTag || "").toLowerCase();
  const metaNoindex = metaRobotsLower.includes("noindex");
  const headerNoindex = headerRobotsLower.includes("noindex");
  const hasNoindex = metaNoindex || headerNoindex;

  const noindexSources = [];
  if (metaNoindex) noindexSources.push(`meta robots ("${parsed.robots}")`);
  if (headerNoindex) noindexSources.push(`X-Robots-Tag header ("${fetchMeta.xRobotsTag}")`);

  recordRule({
    categoryKey: "indexability",
    rule: "Robots Indexability",
    earned: hasNoindex ? 0 : 15,
    max: 15,
    passed: !hasNoindex,
    detail: hasNoindex
      ? `Blocked (${noindexSources.join(" & ")})`
      : parsed.robots || fetchMeta.xRobotsTag || "Indexable by default",
    issue: hasNoindex
      ? {
          id: "robots-noindex",
          severity: "critical",
          category: "Indexability",
          message: `Explicit "noindex" directive detected in ${noindexSources.join(" and ")}.`,
          recommendation:
            "Search engines will not index this page. Confirm whether \"noindex\" is intentional (e.g., login, admin, or staging page); if this page should rank, remove the noindex directive.",
        }
      : null,
  });

  // 2b. Canonical URL (10 pts)
  const canonicalEval = evaluateCanonical(parsed.canonical, fetchMeta.finalUrl);
  if (canonicalEval.status === "valid_self") {
    recordRule({
      categoryKey: "indexability",
      rule: "Canonical URL",
      earned: 10,
      max: 10,
      passed: true,
      detail: `Self-referencing (${canonicalEval.resolvedUrl})`,
    });
  } else if (canonicalEval.status === "valid_other") {
    recordRule({
      categoryKey: "indexability",
      rule: "Canonical URL",
      earned: 8,
      max: 10,
      passed: true,
      detail: `Points to ${canonicalEval.resolvedUrl}`,
      issue: {
        id: "canonical-cross-url",
        severity: "info",
        category: "Indexability",
        message: `Canonical URL points to a different address (${canonicalEval.resolvedUrl}) than the final URL (${fetchMeta.finalUrl}).`,
        recommendation:
          "Verify this cross-URL canonical is intentional (for example, consolidating duplicate parameter variants).",
      },
    });
  } else if (canonicalEval.status === "missing") {
    recordRule({
      categoryKey: "indexability",
      rule: "Canonical URL",
      earned: 7,
      max: 10,
      passed: true,
      detail: "Not set",
      issue: {
        id: "canonical-missing",
        severity: "info",
        category: "Indexability",
        message: "No <link rel=\"canonical\"> tag found.",
        recommendation:
          "Consider adding a self-referencing canonical tag if this page is accessible via multiple URLs or query parameters.",
      },
    });
  } else {
    recordRule({
      categoryKey: "indexability",
      rule: "Canonical URL",
      earned: 0,
      max: 10,
      passed: false,
      detail: `Invalid (${parsed.canonical})`,
      issue: {
        id: "canonical-invalid",
        severity: "warning",
        category: "Indexability",
        message: `Canonical URL "${parsed.canonical}" is empty or not a valid HTTP/HTTPS URL.`,
        recommendation: "Fix the <link rel=\"canonical\"> href to use a valid, absolute HTTP/HTTPS URL.",
      },
    });
  }

  // =========================================================================
  // 3. On-Page SEO (30 points)
  // =========================================================================

  // 3a. Title Tag (15 pts)
  if (parsed.titleLength === 0) {
    recordRule({
      categoryKey: "onPageSeo",
      rule: "Title Tag",
      earned: 0,
      max: 15,
      passed: false,
      detail: "Missing or empty",
      issue: {
        id: "title-missing",
        severity: "warning",
        category: "On-Page SEO",
        message: "Missing or empty <title> tag.",
        recommendation:
          "Add a unique, descriptive <title> tag (roughly 30–60 characters) summarizing the page topic.",
      },
    });
  } else if (parsed.titleLength < 30 || parsed.titleLength > 60) {
    recordRule({
      categoryKey: "onPageSeo",
      rule: "Title Tag",
      earned: 10,
      max: 15,
      passed: false,
      detail: `${parsed.titleLength} chars`,
      issue: {
        id: "title-length",
        severity: "warning",
        category: "On-Page SEO",
        message: `Title length is ${parsed.titleLength} characters (recommended range: 30–60).`,
        recommendation:
          parsed.titleLength < 30
            ? "Consider expanding the <title> tag if it does not clearly describe the page topic."
            : "Consider shortening the <title> tag under ~60 characters to reduce truncation risk in search results.",
      },
    });
  } else {
    recordRule({
      categoryKey: "onPageSeo",
      rule: "Title Tag",
      earned: 15,
      max: 15,
      passed: true,
      detail: `${parsed.titleLength} chars`,
    });
  }

  // 3b. Meta Description (8 pts)
  if (parsed.metaDescriptionLength === 0) {
    recordRule({
      categoryKey: "onPageSeo",
      rule: "Meta Description",
      earned: 2,
      max: 8,
      passed: false,
      detail: "Missing or empty",
      issue: {
        id: "meta-description-missing",
        severity: "warning",
        category: "On-Page SEO",
        message: "Missing or empty meta description.",
        recommendation:
          "Add a clear <meta name=\"description\"> summary (roughly 70–160 characters) to improve search snippet presentation.",
      },
    });
  } else if (parsed.metaDescriptionLength < 70 || parsed.metaDescriptionLength > 160) {
    recordRule({
      categoryKey: "onPageSeo",
      rule: "Meta Description",
      earned: 5,
      max: 8,
      passed: true,
      detail: `${parsed.metaDescriptionLength} chars`,
      issue: {
        id: "meta-description-length",
        severity: "info",
        category: "On-Page SEO",
        message: `Meta description length is ${parsed.metaDescriptionLength} characters (typical display range: 70–160).`,
        recommendation:
          parsed.metaDescriptionLength < 70
            ? "Optionally expand the meta description so search snippets provide more context."
            : "Optionally trim the meta description to ~155–160 characters to reduce snippet truncation.",
      },
    });
  } else {
    recordRule({
      categoryKey: "onPageSeo",
      rule: "Meta Description",
      earned: 8,
      max: 8,
      passed: true,
      detail: `${parsed.metaDescriptionLength} chars`,
    });
  }

  // 3c. Primary H1 (7 pts) — evaluates non-empty H1s
  const nonEmptyH1Count = parsed.headings.nonEmptyH1Count;
  if (nonEmptyH1Count === 0) {
    const hasEmptyH1Tag = parsed.headings.counts.h1 > 0;
    recordRule({
      categoryKey: "onPageSeo",
      rule: "Primary H1",
      earned: 0,
      max: 7,
      passed: false,
      detail: hasEmptyH1Tag ? "Empty H1 tag" : "0 H1 tags",
      issue: {
        id: hasEmptyH1Tag ? "h1-empty" : "h1-missing",
        severity: "warning",
        category: "On-Page SEO",
        message: hasEmptyH1Tag
          ? "Found an <h1> tag, but it contains no visible text."
          : "No <h1> heading found on the page.",
        recommendation:
          "Provide a clear, non-empty primary <h1> heading describing the main topic of the page.",
      },
    });
  } else if (nonEmptyH1Count > 1) {
    recordRule({
      categoryKey: "onPageSeo",
      rule: "Primary H1",
      earned: 5,
      max: 7,
      passed: true,
      detail: `${nonEmptyH1Count} H1 tags`,
      issue: {
        id: "h1-multiple",
        severity: "info",
        category: "On-Page SEO",
        message: `Found ${nonEmptyH1Count} non-empty <h1> headings.`,
        recommendation:
          "Modern search engines support multiple <h1> tags, though using one primary <h1> with <h2>–<h3> subheadings can improve document clarity.",
      },
    });
  } else {
    recordRule({
      categoryKey: "onPageSeo",
      rule: "Primary H1",
      earned: 7,
      max: 7,
      passed: true,
      detail: "1 non-empty H1 tag",
    });
  }

  // =========================================================================
  // 4. Content & Structure (20 points)
  // =========================================================================

  // 4a. Image Alt Coverage (7 pts) — empty alt="" is valid for decorative images
  const { total: totalImages, missingAlt, emptyAlt, withAlt } = parsed.images;
  if (totalImages === 0) {
    recordRule({
      categoryKey: "contentStructure",
      rule: "Image Alt Coverage",
      earned: 7,
      max: 7,
      passed: true,
      detail: "No images on page",
    });
  } else if (missingAlt === 0) {
    recordRule({
      categoryKey: "contentStructure",
      rule: "Image Alt Coverage",
      earned: 7,
      max: 7,
      passed: true,
      detail: `${withAlt} descriptive, ${emptyAlt} empty alt=""`,
      issue:
        emptyAlt > 0
          ? {
              id: "images-empty-alt",
              severity: "info",
              category: "Content & Structure",
              message: `${emptyAlt} of ${totalImages} image(s) use an empty alt="" attribute.`,
              recommendation:
                "Empty alt=\"\" is valid for purely decorative images. Verify none of these images convey essential information.",
            }
          : null,
    });
  } else {
    const validAltCount = totalImages - missingAlt;
    const earnedAlt = Math.round(7 * (validAltCount / totalImages));
    recordRule({
      categoryKey: "contentStructure",
      rule: "Image Alt Coverage",
      earned: earnedAlt,
      max: 7,
      passed: false,
      detail: `${missingAlt}/${totalImages} missing alt attribute`,
      issue: {
        id: "images-missing-alt",
        severity: "warning",
        category: "Content & Structure",
        message: `${missingAlt} of ${totalImages} image(s) are missing an alt attribute.`,
        recommendation:
          "Add descriptive alt text to informative <img> elements, or alt=\"\" for purely decorative images.",
      },
    });
  }

  // 4b. Heading Structure (5 pts)
  const hasH2 = parsed.headings.counts.h2 > 0;
  const hasH3WithoutH2 = parsed.headings.counts.h3 > 0 && !hasH2;
  if (hasH3WithoutH2) {
    recordRule({
      categoryKey: "contentStructure",
      rule: "Heading Structure",
      earned: 2,
      max: 5,
      passed: false,
      detail: `H2: 0, H3: ${parsed.headings.counts.h3}`,
      issue: {
        id: "heading-hierarchy-skip",
        severity: "warning",
        category: "Content & Structure",
        message: "<h3> headings appear without any <h2> headings.",
        recommendation: "Maintain sequential heading levels (use <h2> before <h3>) for accessibility and structure.",
      },
    });
  } else if (!hasH2 && parsed.wordCount >= 300) {
    recordRule({
      categoryKey: "contentStructure",
      rule: "Heading Structure",
      earned: 3,
      max: 5,
      passed: true,
      detail: `H2: 0 on ${parsed.wordCount}-word page`,
      issue: {
        id: "h2-missing-long-content",
        severity: "info",
        category: "Content & Structure",
        message: "No <h2> subheadings found on a page with 300+ visible words.",
        recommendation: "Consider adding <h2> subheadings to break long content into scannable sections.",
      },
    });
  } else {
    recordRule({
      categoryKey: "contentStructure",
      rule: "Heading Structure",
      earned: 5,
      max: 5,
      passed: true,
      detail: `H2: ${parsed.headings.counts.h2}, H3: ${parsed.headings.counts.h3}`,
    });
  }

  // 4c. Visible Word Count (4 pts) — context-dependent, mild score impact
  if (parsed.wordCount >= 300) {
    recordRule({
      categoryKey: "contentStructure",
      rule: "Visible Word Count",
      earned: 4,
      max: 4,
      passed: true,
      detail: `${parsed.wordCount} words`,
    });
  } else {
    recordRule({
      categoryKey: "contentStructure",
      rule: "Visible Word Count",
      earned: 2,
      max: 4,
      passed: true,
      detail: `${parsed.wordCount} words`,
      issue: {
        id: "word-count-low",
        severity: "info",
        category: "Content & Structure",
        message: `Extracted ${parsed.wordCount} visible words from server-returned HTML.`,
        recommendation:
          "Low word count is normal for utility, login, or landing pages (or client-rendered SPAs). For informational pages, ensure sufficient helpful content is visible.",
      },
    });
  }

  // 4d. Internal Links (4 pts) — context-dependent, mild score impact
  if (parsed.links.internal > 0) {
    recordRule({
      categoryKey: "contentStructure",
      rule: "Internal Links",
      earned: 4,
      max: 4,
      passed: true,
      detail: `${parsed.links.internal} internal, ${parsed.links.external} external`,
    });
  } else {
    recordRule({
      categoryKey: "contentStructure",
      rule: "Internal Links",
      earned: 2,
      max: 4,
      passed: true,
      detail: `0 internal, ${parsed.links.external} external`,
      issue: {
        id: "internal-links-none",
        severity: "info",
        category: "Content & Structure",
        message: "No internal links detected in server-returned HTML.",
        recommendation:
          "Single-page sites may not need internal links, but multi-page sites benefit from internal navigation links to related pages.",
      },
    });
  }

  // =========================================================================
  // 5. Additional Context Observations (0-pt Info Checks)
  // =========================================================================

  if (!parsed.htmlLang) {
    recordRule({
      categoryKey: null,
      rule: "HTML Language Attribute",
      earned: 0,
      max: 0,
      passed: false,
      detail: "Missing lang attribute on <html>",
      issue: {
        id: "html-lang-missing",
        severity: "info",
        category: "Content & Structure",
        message: "Missing lang attribute on the <html> element.",
        recommendation: "Add <html lang=\"en\"> (or the appropriate language code) for accessibility and language clarity.",
      },
    });
  } else {
    recordRule({
      categoryKey: null,
      rule: "HTML Language Attribute",
      earned: 0,
      max: 0,
      passed: true,
      detail: `lang="${parsed.htmlLang}"`,
    });
  }

  if (parsed.hasSpaRootShell && parsed.wordCount < 50) {
    recordRule({
      categoryKey: null,
      rule: "Client-Side Rendering Heuristic",
      earned: 0,
      max: 0,
      passed: false,
      detail: "SPA root container with minimal server HTML text",
      issue: {
        id: "spa-shell-detected",
        severity: "info",
        category: "Technical & Security",
        message:
          "Detected an SPA root container (#root, #app, or #__next) with very little server-rendered text.",
        recommendation:
          "This tool inspects server-returned HTML without executing JavaScript. Client-rendered content, headings, and links may be missing from this audit.",
      },
    });
  }

  // Cap each category and sum deterministically
  for (const cat of Object.values(categoryScores)) {
    cat.score = Math.max(0, Math.min(cat.maxScore, cat.score));
  }

  const totalScore = Math.max(
    0,
    Math.min(
      100,
      Object.values(categoryScores).reduce((sum, cat) => sum + cat.score, 0)
    )
  );

  issues.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  return {
    score: totalScore,
    maxScore: 100,
    categoryScores,
    scoreBreakdown,
    issues,
  };
}
