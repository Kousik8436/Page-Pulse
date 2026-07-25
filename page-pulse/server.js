/**
 * server.js
 * ---------
 * Page Pulse backend. One endpoint: POST /api/analyze { url }
 * Fetches the page, reads the HTML, and returns a JSON audit report.
 */

const express = require("express");
const cors = require("cors");
const axios = require("axios");
const path = require("path");
const { parseHtml } = require("./analyzer");

const app = express();
const PORT = process.env.PORT || 3000;
const FETCH_TIMEOUT_MS = 8000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

/**
 * Common HTTP status codes mapped to their human-readable reason phrase.
 * Not exhaustive - covers the codes this tool is realistically going to see.
 * Falls back to just the number if a code isn't in this table.
 */
const STATUS_TEXT = {
  200: "OK",
  201: "Created",
  204: "No Content",
  301: "Moved Permanently",
  302: "Found",
  304: "Not Modified",
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  408: "Request Timeout",
  429: "Too Many Requests",
  500: "Internal Server Error",
  502: "Bad Gateway",
  503: "Service Unavailable",
  504: "Gateway Timeout",
};

function describeStatus(code) {
  return STATUS_TEXT[code] ? `${code} ${STATUS_TEXT[code]}` : `${code}`;
}

/**
 * Basic sanity check on the URL before we ever hit the network.
 * Catches things like "example.com" (no protocol) or garbage strings
 * early, with a clear error instead of a confusing network failure.
 */
function isValidUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

app.post("/api/analyze", async (req, res) => {
  const { url } = req.body || {};

  if (!url || typeof url !== "string") {
    return res.status(400).json({ error: "Please provide a 'url' field." });
  }

  if (!isValidUrl(url)) {
    return res.status(400).json({
      error:
        "That doesn't look like a valid URL. Include the protocol, e.g. https://example.com",
    });
  }

  const startedAt = Date.now();

  try {
    const response = await axios.get(url, {
      timeout: FETCH_TIMEOUT_MS,
      // Some sites block requests with no User-Agent
      headers: { "User-Agent": "PagePulse/1.0 (+audit tool)" },
      // Don't throw on 4xx/5xx - we want to report the real status
      validateStatus: () => true,
      // Cap how much we download so a huge page can't hang the request
      maxContentLength: 5 * 1024 * 1024, // 5 MB
    });

    const responseTimeMs = Date.now() - startedAt;
    const contentType = response.headers["content-type"] || "";

    // axios (via follow-redirects) exposes the URL actually reached after
    // any redirects on response.request.res.responseUrl. Fall back to the
    // original URL if that's not available for some reason.
    const finalUrl = response.request?.res?.responseUrl || url;
    const wasRedirected = finalUrl !== url;

    if (!contentType.includes("text/html")) {
      const ct = contentType.toLowerCase();
      let friendlyType = "a non-HTML file";
      if (ct.includes("pdf"))        friendlyType = "a PDF document";
      else if (ct.includes("image")) friendlyType = "an image file";
      else if (ct.includes("json"))  friendlyType = "a JSON data file";
      else if (ct.includes("xml"))   friendlyType = "an XML file";
      else if (ct.includes("video")) friendlyType = "a video file";
      else if (ct.includes("audio")) friendlyType = "an audio file";

      return res.status(422).json({
        error: `This URL points to ${friendlyType}, not an HTML webpage. Page Pulse can only audit HTML pages.`,
        httpStatus: response.status,
        httpStatusText: describeStatus(response.status),
        responseTimeMs,
        originalUrl: url,
        finalUrl,
        wasRedirected,
      });
    }

    const fields = parseHtml(response.data);

    return res.json({
      url,
      originalUrl: url,
      finalUrl,
      wasRedirected,
      httpStatus: response.status,
      httpStatusText: describeStatus(response.status),
      responseTimeMs,
      analyzedAt: new Date().toISOString(),
      ...fields,
    });
  } catch (err) {
    const responseTimeMs = Date.now() - startedAt;

    if (err.code === "ECONNABORTED") {
      return res.status(504).json({
        error: `The site took longer than ${FETCH_TIMEOUT_MS / 1000}s to respond.`,
        responseTimeMs,
      });
    }

    if (err.code === "ENOTFOUND" || err.code === "EAI_AGAIN") {
      return res
        .status(404)
        .json({ error: "Could not resolve that domain. Check the URL and try again." });
    }

    if (err.code === "ECONNREFUSED") {
      return res
        .status(502)
        .json({ error: "Connection was refused by the server at that URL." });
    }

    // Fallback: never crash, always return a clean JSON error
    console.error("Unexpected error while analyzing URL:", err.message);
    return res.status(500).json({
      error: "Something went wrong while analyzing that URL. Please try again.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Page Pulse running at http://localhost:${PORT}`);
});
