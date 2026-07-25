/**
 * analyzer.js
 * -----------
 * Pure parsing logic, kept separate from network code on purpose.
 * This is the part Task B asks us to unit test - it takes HTML text
 * (already fetched) and turns it into the report object. Because it
 * doesn't touch the network, we can test it instantly and reliably.
 */

const cheerio = require("cheerio");

/**
 * Turn raw HTML into the audit fields we care about.
 * @param {string} html - raw HTML string of the page
 * @returns {object} extracted fields (title, meta, h1Count, etc.)
 */
function parseHtml(html) {
  const $ = cheerio.load(html);

  // Title
  const title = $("title").first().text().trim() || null;

  // Meta description
  const metaDescription =
    $('meta[name="description"]').attr("content")?.trim() || null;

  // Basic document accessibility / mobile-readiness metadata
  const htmlLang = $("html").attr("lang")?.trim() || "";
  const hasLang = htmlLang.length > 0;
  const hasViewport = $('meta[name="viewport"]').length > 0;
  const hasCharset =
    $("meta[charset]").length > 0 ||
    $('meta[http-equiv="content-type" i]').length > 0;

  // H1 count
  const h1Count = $("h1").length;

  // Images missing alt text (missing attribute OR empty/whitespace-only alt)
  let imagesMissingAlt = 0;
  $("img").each((_, el) => {
    const alt = $(el).attr("alt");
    if (alt === undefined || alt.trim() === "") {
      imagesMissingAlt += 1;
    }
  });

  // Approximate word count: strip script/style tags, then count words
  // in the visible text.
  $("script, style, noscript").remove();
  const bodyText = $("body").text() || "";
  const words = bodyText
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  const wordCount = words.length;

  return {
    title,
    metaDescription,
    hasLang,
    hasViewport,
    hasCharset,
    h1Count,
    imagesMissingAlt,
    wordCount,
  };
}

module.exports = { parseHtml };
