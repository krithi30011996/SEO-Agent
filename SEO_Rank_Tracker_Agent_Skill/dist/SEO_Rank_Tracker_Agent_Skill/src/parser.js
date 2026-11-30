import * as cheerio from "cheerio";

/**
 * Normalizes whitespace in extracted text.
 * @param {string} value
 * @returns {string}
 */
function cleanText(value) {
  return (value || "").replace(/\s+/g, " ").trim();
}

/**
 * Normalizes a hostname for internal link comparison (treats www. and apex as same domain).
 * @param {string} hostname
 * @returns {string}
 */
function normalizeHostname(hostname) {
  return (hostname || "").toLowerCase().replace(/^www\./, "");
}

/**
 * Extracts SEO-relevant metadata, headings, visible word count, images, and links
 * from a server-returned HTML document using Cheerio.
 *
 * @param {string} html
 * @param {string} baseUrl - The final resolved URL used for classifying internal vs. external links.
 * @returns {{
 *   title: string,
 *   titleLength: number,
 *   metaDescription: string,
 *   metaDescriptionLength: number,
 *   canonical: string | null,
 *   robots: string | null,
 *   viewport: string | null,
 *   hasViewport: boolean,
 *   htmlLang: string | null,
 *   hasSpaRootShell: boolean,
 *   headings: {
 *     h1: string[],
 *     h2: string[],
 *     h3: string[],
 *     nonEmptyH1Count: number,
 *     counts: { h1: number, h2: number, h3: number, h4: number, h5: number, h6: number },
 *   },
 *   wordCount: number,
 *   images: {
 *     total: number,
 *     withAlt: number,
 *     emptyAlt: number,
 *     missingAlt: number,
 *   },
 *   links: {
 *     total: number,
 *     internal: number,
 *     external: number,
 *   },
 * }}
 */
export function parseHtml(html, baseUrl) {
  if (typeof html !== "string") {
    throw new Error("HTML input must be a string.");
  }

  const $ = cheerio.load(html);

  const title = cleanText($("head > title").first().text() || $("title").first().text());
  const metaDescription = cleanText(
    $('meta[name="description" i]').first().attr("content") || ""
  );

  const canonicalAttr = $('link[rel="canonical" i]').first().attr("href");
  const canonical = canonicalAttr !== undefined ? cleanText(canonicalAttr) : null;

  const robotsAttr = $('meta[name="robots" i]').first().attr("content");
  const robots = robotsAttr ? cleanText(robotsAttr) : null;

  const viewportAttr = $('meta[name="viewport" i]').first().attr("content");
  const viewport = viewportAttr ? cleanText(viewportAttr) : null;
  const hasViewport = Boolean(viewport);

  const htmlLangAttr = $("html").first().attr("lang");
  const htmlLang = htmlLangAttr ? cleanText(htmlLangAttr) : null;

  const hasSpaRootShell = $("#root, #app, #__next").length > 0;

  const extractHeadingTexts = (tag) =>
    $(tag)
      .map((_, el) => cleanText($(el).text()))
      .get()
      .filter((t) => t.length > 0);

  const h1 = extractHeadingTexts("h1");
  const h2 = extractHeadingTexts("h2");
  const h3 = extractHeadingTexts("h3");

  const headings = {
    h1,
    h2,
    h3,
    nonEmptyH1Count: h1.length,
    counts: {
      h1: $("h1").length,
      h2: $("h2").length,
      h3: $("h3").length,
      h4: $("h4").length,
      h5: $("h5").length,
      h6: $("h6").length,
    },
  };

  // Visible text word count: exclude non-visible elements
  const $bodyClone = $("body").length ? $("body").clone() : $.root().clone();
  $bodyClone.find("script, style, noscript, svg, template").remove();
  $bodyClone
    .find("p, div, li, h1, h2, h3, h4, h5, h6, br, td, th, section, article, header, footer")
    .each((_, el) => {
      $(el).prepend(" ").append(" ");
    });
  const visibleText = cleanText($bodyClone.text());
  const wordCount = visibleText ? visibleText.split(" ").filter((w) => w.length > 0).length : 0;

  // Image alt-text audit: distinguish missing alt attribute vs empty alt="" vs non-empty alt
  const allImages = $("img");
  let missingAlt = 0;
  let emptyAlt = 0;
  let withAlt = 0;

  allImages.each((_, el) => {
    const alt = $(el).attr("alt");
    if (alt === undefined) {
      missingAlt += 1;
    } else if (alt.trim() === "") {
      emptyAlt += 1;
    } else {
      withAlt += 1;
    }
  });
  const totalImages = allImages.length;

  // Internal vs. External links (normalizing www. vs apex)
  let baseDomain = "";
  try {
    baseDomain = normalizeHostname(new URL(baseUrl).hostname);
  } catch {
    baseDomain = "";
  }

  let internalLinks = 0;
  let externalLinks = 0;

  $("a[href]").each((_, el) => {
    const rawHref = ($(el).attr("href") || "").trim();
    if (
      !rawHref ||
      rawHref.startsWith("#") ||
      rawHref.startsWith("mailto:") ||
      rawHref.startsWith("tel:") ||
      rawHref.startsWith("javascript:")
    ) {
      return;
    }

    try {
      const resolved = new URL(rawHref, baseUrl);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
        return;
      }
      if (baseDomain && normalizeHostname(resolved.hostname) === baseDomain) {
        internalLinks += 1;
      } else {
        externalLinks += 1;
      }
    } catch {
      // Ignore malformed hrefs
    }
  });

  return {
    title,
    titleLength: title.length,
    metaDescription,
    metaDescriptionLength: metaDescription.length,
    canonical,
    robots,
    viewport,
    hasViewport,
    htmlLang,
    hasSpaRootShell,
    headings,
    wordCount,
    images: {
      total: totalImages,
      withAlt,
      emptyAlt,
      missingAlt,
    },
    links: {
      total: internalLinks + externalLinks,
      internal: internalLinks,
      external: externalLinks,
    },
  };
}
