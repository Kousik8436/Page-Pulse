# Page Pulse

A small tool that audits any URL: HTTP status, response time, page title,
meta description, H1 count, images missing alt text, and approximate word
count. Paste a URL, click Analyze, get a report.

## Setup

```bash
npm install
npm start
```

Then open `http://localhost:3000`.

## Running tests

```bash
npm test
```

## API contract

### `POST /api/analyze`

**Request body**

```json
{ "url": "https://example.com" }
```

**Success response — `200 OK`**

```json
{
  "url": "https://example.com",
  "httpStatus": 200,
  "responseTimeMs": 183,
  "title": "Example Domain",
  "metaDescription": null,
  "h1Count": 1,
  "imagesMissingAlt": 0,
  "wordCount": 28
}
```

**Error responses**

| Status | When |
|---|---|
| `400` | Missing `url`, or the URL is malformed / not http(s) |
| `422` | The URL resolved, but the response wasn't HTML (e.g. a PDF or JSON API) |
| `502` | Connection refused by the target server |
| `504` | The target site took longer than 8 seconds to respond |
| `500` | Any other unexpected failure — the server never crashes, it always returns JSON |

## Design decisions

1. **Parsing logic is a separate, pure module (`analyzer.js`) from the
   network code (`server.js`).** `parseHtml(html)` takes a string and
   returns fields — no network calls inside it. That means the unit tests
   run instantly and don't depend on any website being up or reachable,
   which is exactly what Task B asks for.

2. **`validateStatus: () => true` on the outgoing request**, instead of
   letting axios throw on 4xx/5xx. A 404 or 500 from the target site is a
   normal, useful audit result — not a tool failure — so it's reported in
   the JSON rather than being caught as an "error."

3. **Content-type is checked before parsing.** If a URL returns a PDF,
   image, or JSON instead of HTML, the tool returns a clear `422` message
   rather than trying to run an HTML parser on non-HTML bytes and
   producing garbage output.

## Where AI was used

[Fill this in with your own honest note — e.g. "Used Claude to scaffold
the Express endpoint and error-handling branches, then adjusted the word
count logic and added the content-type check myself after testing against
a PDF URL that broke the first version."]

## What I'd change with more time

[Your own note for the Loom — e.g. rate limiting per IP, caching repeat
requests, or a Puppeteer-based fetch for JS-rendered pages.]
