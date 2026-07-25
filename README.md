# 🫀 Page Pulse — Website Health Checker

> Paste a URL. Get an instant SEO & performance audit report.

![Page Pulse](https://img.shields.io/badge/PagePulse-v1.0-6c8fff?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-Express-green?style=for-the-badge&logo=node.js)
![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)

---

## ✨ Features

- ⚡ **Response Time** — measures how fast the site responds
- 🔍 **SEO Audit** — checks title, meta description, H1 tags
- ♿ **Accessibility** — detects images missing alt text
- 📊 **Health Score** — animated score ring (0–100)
- 🖼️ **Google SERP Preview** — see how the page looks in Google search
- 📋 **Audit Checklist** — clear pass/fail checks with color coding
- 🔁 **Redirect Detection** — shows if URL was redirected

---

## 🚀 Getting Started

```bash
# 1. Go into the project folder
cd page-pulse

# 2. Install dependencies
npm install

# 3. Start the server
npm start
```

Then open **http://localhost:3000** in your browser.

---

## 🧪 Running Tests

```bash
cd page-pulse
npm test
```

---

## 📡 API

### `POST /api/analyze`

**Request**
```json
{ "url": "https://example.com" }
```

**Response**
```json
{
  "url": "https://example.com",
  "httpStatus": 200,
  "httpStatusText": "200 OK",
  "responseTimeMs": 183,
  "title": "Example Domain",
  "metaDescription": "This is an example page.",
  "h1Count": 1,
  "imagesMissingAlt": 0,
  "wordCount": 28,
  "wasRedirected": false,
  "analyzedAt": "2026-07-25T12:00:00.000Z"
}
```

---

## 🗂️ Project Structure

```
page-pulse/
├── public/
│   ├── index.html      # Frontend UI
│   ├── style.css       # Modern glassmorphism styles
│   ├── script.js       # Frontend logic + SERP preview
│   └── favicon.svg     # App icon
├── test/
│   └── analyzer.test.js  # Unit tests
├── analyzer.js         # Pure HTML parsing logic
├── server.js           # Express backend
└── package.json
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express |
| HTML Parsing | Cheerio |
| HTTP Client | Axios |
| Frontend | Vanilla JS + CSS |
| Testing | Jest |

---

## 👨‍💻 Built by

**Kousik Maity** — Digital Heroes Internship Task
