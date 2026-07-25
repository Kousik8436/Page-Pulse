const form         = document.getElementById("analyze-form");
const input        = document.getElementById("url-input");
const btn          = document.getElementById("analyze-btn");
const btnSpinner   = document.getElementById("btn-spinner");
const btnLabel     = document.getElementById("btn-label");
const btnArrow     = document.getElementById("btn-arrow");
const statusLine   = document.getElementById("status-line");
const report       = document.getElementById("report");
const featuresStrip = document.getElementById("features-strip");
const summaryList  = document.getElementById("summary-list");
const finalUrlRow  = document.getElementById("final-url-row");
const ringFill     = document.getElementById("ring-fill");
const scoreNumber  = document.getElementById("score-number");
const scoreBadge   = document.getElementById("score-badge");
const scoreBreakdownList = document.getElementById("score-breakdown-list");
const accessibilityList  = document.getElementById("accessibility-list");
const demoUrlGrid        = document.getElementById("demo-url-grid");
const copyOriginalUrlBtn = document.getElementById("copy-original-url");
const copyFinalUrlBtn    = document.getElementById("copy-final-url");

const fields = {
  url:        document.getElementById("f-url"),
  finalUrl:   document.getElementById("f-final-url"),
  analyzedAt: document.getElementById("f-analyzed-at"),
  status:     document.getElementById("f-status"),
  time:       document.getElementById("f-time"),
  timeLabel:  document.getElementById("f-time-label"),
  h1:         document.getElementById("f-h1"),
  alt:        document.getElementById("f-alt"),
  words:      document.getElementById("f-words"),
  title:      document.getElementById("f-title"),
  meta:       document.getElementById("f-meta"),
};

// ── HEALTH SCORE CALCULATION ──────────────────────────────────────────────────
function calcScore(data) {
  const score = getScoreBreakdown(data).reduce((total, item) => total + item.earned, 0);
  return Math.max(0, Math.min(100, score));
}

function getScoreBreakdown(data) {
  const missingAltPenalty = data.imagesMissingAlt > 0
    ? Math.min(data.imagesMissingAlt * 3, 15)
    : 0;
  const responsePenalty = data.responseTimeMs > 3000
    ? 10
    : data.responseTimeMs > 1500
      ? 5
      : 0;

  return [
    {
      label: data.httpStatus && data.httpStatus < 400 ? "Website reachable" : "HTTP error or unreachable",
      earned: data.httpStatus && data.httpStatus < 400 ? 30 : 0,
      max: 30,
      ok: data.httpStatus && data.httpStatus < 400,
    },
    {
      label: data.title ? "Page title present" : "Page title missing",
      earned: data.title ? 15 : 0,
      max: 15,
      ok: Boolean(data.title),
    },
    {
      label: data.metaDescription ? "Meta description present" : "Meta description missing",
      earned: data.metaDescription ? 15 : 0,
      max: 15,
      ok: Boolean(data.metaDescription),
    },
    {
      label: data.h1Count === 1 ? "Exactly one H1" : data.h1Count === 0 ? "No H1 found" : "Multiple H1 tags",
      earned: data.h1Count === 1 ? 10 : data.h1Count === 0 ? 0 : 5,
      max: 10,
      ok: data.h1Count === 1,
    },
    {
      label: missingAltPenalty ? `${data.imagesMissingAlt} image alt issue${data.imagesMissingAlt > 1 ? "s" : ""}` : "Image alt text clean",
      earned: 15 - missingAltPenalty,
      max: 15,
      ok: missingAltPenalty === 0,
    },
    {
      label: responsePenalty ? "Response time penalty" : "Fast response time",
      earned: 15 - responsePenalty,
      max: 15,
      ok: responsePenalty === 0,
    },
  ];
}

function responseTimeLabel(ms) {
  if (ms <= 1500) return { text: "Fast", cls: "good" };
  if (ms <= 3000) return { text: "Moderate", cls: "warn" };
  return { text: "Slow", cls: "bad" };
}

function scoreLabel(s) {
  if (s >= 85) return { text: "Excellent", cls: "excellent" };
  if (s >= 65) return { text: "Good",      cls: "good" };
  if (s >= 40) return { text: "Fair",      cls: "fair" };
  return              { text: "Poor",      cls: "poor" };
}

function scoreColor(s) {
  if (s >= 85) return "var(--good)";
  if (s >= 65) return "var(--accent)";
  if (s >= 40) return "var(--warn)";
  return "var(--bad)";
}

function animateScore(score) {
  const circumference = 339.29; // 2π × 54
  const offset = circumference - (score / 100) * circumference;
  const color  = scoreColor(score);

  ringFill.style.stroke = color;

  let current = 0;
  const step = score / 60;
  const timer = setInterval(() => {
    current = Math.min(current + step, score);
    scoreNumber.textContent = Math.round(current);
    scoreNumber.style.color = color;
    if (current >= score) clearInterval(timer);
  }, 18);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      ringFill.style.strokeDashoffset = offset;
    });
  });

  const lbl = scoreLabel(score);
  scoreBadge.textContent = lbl.text;
  scoreBadge.className   = `score-badge ${lbl.cls}`;
}

// ── AUDIT CHECKLIST ───────────────────────────────────────────────────────────
function buildSummary(data) {
  const checks = [];
  if (data.httpStatus && data.httpStatus < 400)
    checks.push({ ok: true,  text: "Website is reachable and responding" });
  else
    checks.push({ ok: false, text: `Server returned error: ${data.httpStatusText}` });

  checks.push({ ok: true, text: "HTML page detected successfully" });

  if (data.title)
    checks.push({ ok: true,  text: "Page title is present" });
  else
    checks.push({ ok: false, text: "Page title is missing" });

  if (data.metaDescription)
    checks.push({ ok: true,  text: "Meta description is present" });
  else
    checks.push({ ok: false, text: "Meta description is missing — bad for SEO" });

  if (data.h1Count === 1)
    checks.push({ ok: true,  text: "Exactly one H1 tag found (ideal)" });
  else if (data.h1Count === 0)
    checks.push({ ok: false, text: "No H1 tag found — important for SEO" });
  else
    checks.push({ ok: false, text: `${data.h1Count} H1 tags found — should be exactly 1` });

  if (data.imagesMissingAlt === 0)
    checks.push({ ok: true,  text: "All images have alt text" });
  else
    checks.push({ ok: false, text: `${data.imagesMissingAlt} image${data.imagesMissingAlt > 1 ? "s" : ""} missing alt text — accessibility issue` });

  if (data.responseTimeMs <= 1500)
    checks.push({ ok: true,  text: `Fast response time (${data.responseTimeMs} ms)` });
  else
    checks.push({ ok: false, text: `Slow response time (${data.responseTimeMs} ms) — may affect UX` });

  return checks;
}

function renderSummary(data) {
  summaryList.innerHTML = "";
  buildSummary(data).forEach(({ ok, text }, i) => {
    const li = document.createElement("li");
    li.className = ok ? "ok" : "warn";
    li.style.animationDelay = `${i * 0.07}s`;
    li.innerHTML = `<span class="check-icon">${ok ? "✓" : "!"}</span>${text}`;
    summaryList.appendChild(li);
  });
}

function renderScoreBreakdown(data) {
  scoreBreakdownList.innerHTML = "";
  const breakdown = getScoreBreakdown(data);
  const score = calcScore(data);

  const total = document.createElement("div");
  total.className = "score-total-row";
  total.innerHTML = `<span>Earned points</span><strong>${score}/100</strong>`;
  scoreBreakdownList.appendChild(total);

  breakdown.forEach((item) => {
    const row = document.createElement("div");
    row.className = `score-breakdown-row ${item.ok ? "ok" : "warn"}`;
    row.innerHTML = `
      <span class="breakdown-status">${item.ok ? "OK" : "Fix"}</span>
      <span class="breakdown-label">${item.label}</span>
      <strong class="breakdown-points">${item.earned}/${item.max}</strong>
    `;
    scoreBreakdownList.appendChild(row);
  });
}

function renderAccessibility(data) {
  const checks = [
    {
      ok: data.imagesMissingAlt === 0,
      label: data.imagesMissingAlt === 0 ? "All images have alt text" : `${data.imagesMissingAlt} image alt issue${data.imagesMissingAlt > 1 ? "s" : ""}`,
    },
    {
      ok: data.hasLang,
      label: data.hasLang ? "HTML lang attribute found" : "Missing HTML lang attribute",
    },
    {
      ok: Boolean(data.title),
      label: data.title ? "Document title found" : "Missing document title",
    },
    {
      ok: data.h1Count === 1,
      label: data.h1Count === 1 ? "Heading structure starts well" : data.h1Count === 0 ? "Missing H1 heading" : "Multiple H1 headings",
    },
    {
      ok: data.hasViewport,
      label: data.hasViewport ? "Viewport meta tag found" : "Missing viewport meta tag",
    },
    {
      ok: data.hasCharset,
      label: data.hasCharset ? "Charset declared" : "Missing charset declaration",
    },
  ];

  accessibilityList.innerHTML = "";
  checks.forEach((check) => {
    const row = document.createElement("div");
    row.className = `accessibility-row ${check.ok ? "ok" : "warn"}`;
    row.innerHTML = `
      <span class="accessibility-dot">${check.ok ? "✓" : "!"}</span>
      <span>${check.label}</span>
    `;
    accessibilityList.appendChild(row);
  });
}

// ── META DESCRIPTION INTERACTIVE ────────────────────────────────────────────
function updateMetaSection(data) {
  const metaText   = data.metaDescription || "";
  const titleText  = data.title || "(No title found)";
  const pageUrl    = data.finalUrl || data.originalUrl || data.url || "";
  let hostname = "unknown";

  try {
    hostname = pageUrl ? new URL(pageUrl).hostname : "unknown";
  } catch {
    hostname = pageUrl || "unknown";
  }

  // Text block
  const fMeta = document.getElementById("f-meta");
  if (metaText) {
    fMeta.textContent = metaText;
    fMeta.classList.remove("missing");
  } else {
    fMeta.textContent = "No meta description found — this hurts SEO rankings.";
    fMeta.classList.add("missing");
  }

  // Char count + bar
  const len     = metaText.length;
  const maxBar  = 200;
  const pct     = Math.min((len / maxBar) * 100, 100);
  const bar     = document.getElementById("meta-length-bar");
  const counter = document.getElementById("meta-char-count");

  counter.textContent = `${len} chars`;
  bar.style.width = pct + "%";
  bar.className = "meta-length-bar";
  if (len >= 120 && len <= 160)      bar.classList.add("ok");
  else if (len > 0 && len < 120)     bar.classList.add("warn");
  else if (len > 160)                bar.classList.add("warn");

  // SERP preview
  document.getElementById("serp-site").textContent  = hostname;
  document.getElementById("serp-title").textContent = titleText.length > 60
    ? titleText.slice(0, 57) + "..."
    : titleText;
  document.getElementById("serp-desc").textContent  = metaText
    ? (metaText.length > 160 ? metaText.slice(0, 157) + "..." : metaText)
    : "No meta description — Google will auto-generate a snippet.";

  // Copy button
  const copyBtn = document.getElementById("meta-copy-btn");
  copyBtn.classList.remove("copied");
  copyBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`;
  copyBtn.onclick = () => {
    if (!metaText) return;
    navigator.clipboard.writeText(metaText).then(() => {
      copyBtn.classList.add("copied");
      copyBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Copied!`;
      setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`;
      }, 2000);
    });
  };
}
function colorStatCard(id, isGood, isBad) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("good-card", "warn-card", "bad-card");
  if (isGood)      el.classList.add("good-card");
  else if (isBad)  el.classList.add("bad-card");
  else             el.classList.add("warn-card");
}

function setCopyButton(btn, value) {
  if (!btn) return;
  btn.classList.remove("copied");
  btn.onclick = () => {
    if (!value) return;
    navigator.clipboard.writeText(value).then(() => {
      btn.classList.add("copied");
      setTimeout(() => btn.classList.remove("copied"), 1400);
    });
  };
}

const demoUrls = [
  { label: "Healthy", url: "https://github.com", hint: "Rich metadata + images" },
  { label: "Simple", url: "https://example.com", hint: "Weak SEO baseline" },
  { label: "Error", url: "https://httpbin.org/status/503", hint: "Server error handling" },
  { label: "Non-HTML", url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf", hint: "PDF rejection" },
  { label: "Content-rich", url: "https://en.wikipedia.org/wiki/Artificial_intelligence", hint: "Large word count" },
  { label: "Redirect", url: "http://github.com", hint: "Original vs final URL" },
];

function renderDemoUrls() {
  if (!demoUrlGrid || demoUrlGrid.children.length) return;
  demoUrls.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "demo-url-btn";
    button.innerHTML = `
      <span>${item.label}</span>
      <strong>${item.url}</strong>
      <small>${item.hint}</small>
    `;
    button.addEventListener("click", () => {
      input.value = item.url;
      input.focus();
    });
    demoUrlGrid.appendChild(button);
  });
}

// ── HELPERS ───────────────────────────────────────────────────────────────────
function formatTimestamp(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    + ", " + d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

function setStatus(msg, kind) {
  statusLine.textContent = msg;
  statusLine.className = `status-line ${kind || ""}`;
}

// ── LOADING / ERROR / REPORT STATES ──────────────────────────────────────────
function showLoading() {
  btn.disabled = true;
  btnLabel.textContent = "Analyzing…";
  btnSpinner.classList.remove("hidden");
  btnArrow.style.display = "none";
  setStatus("Fetching and reading the page…", "loading");
  report.classList.add("hidden");
}

function showError(message) {
  btn.disabled = false;
  btnLabel.textContent = "Analyze";
  btnSpinner.classList.add("hidden");
  btnArrow.style.display = "";
  setStatus(`✕  ${message}`, "error");
  report.classList.add("hidden");
}

function showReport(data) {
  btn.disabled = false;
  btnLabel.textContent = "Analyze";
  btnSpinner.classList.add("hidden");
  btnArrow.style.display = "";
  setStatus(`✔  Analysis complete — ${data.responseTimeMs ?? "?"} ms`, "ok");

  // Populate fields
  fields.url.textContent        = data.originalUrl || data.url || "—";
  fields.analyzedAt.textContent = formatTimestamp(data.analyzedAt);
  fields.title.textContent      = data.title || "(none found)";
  fields.meta.textContent       = data.metaDescription || "(none found)";
  fields.status.textContent     = data.httpStatus ? `${data.httpStatus}` : "—";
  fields.time.textContent       = `${data.responseTimeMs ?? "—"} ms`;
  const timeState = responseTimeLabel(data.responseTimeMs ?? 0);
  fields.timeLabel.textContent  = timeState.text;
  fields.timeLabel.className    = `stat-note ${timeState.cls}`;
  fields.h1.textContent         = data.h1Count ?? "—";
  fields.alt.textContent        = data.imagesMissingAlt ?? "—";
  fields.words.textContent      = (data.wordCount ?? "—").toLocaleString?.() ?? data.wordCount;

  if (data.wasRedirected && data.finalUrl) {
    fields.finalUrl.textContent = data.finalUrl;
    finalUrlRow.style.display = "";
  } else {
    finalUrlRow.style.display = "none";
  }

  // Color stat cards
  const ms = data.responseTimeMs;
  colorStatCard("card-status", data.httpStatus < 400, data.httpStatus >= 400);
  colorStatCard("card-time",   ms <= 1500, ms > 3000);
  colorStatCard("card-h1",     data.h1Count === 1, data.h1Count === 0);
  colorStatCard("card-alt",    data.imagesMissingAlt === 0, data.imagesMissingAlt > 2);
  colorStatCard("card-words",  data.wordCount > 300, data.wordCount < 50);

  // Score ring
  animateScore(calcScore(data));

  // Score and accessibility details
  renderScoreBreakdown(data);
  renderAccessibility(data);

  // Checklist
  renderSummary(data);

  // Meta description details and Google search preview
  updateMetaSection(data);

  // URL copy buttons and demo URL launcher
  setCopyButton(copyOriginalUrlBtn, data.originalUrl || data.url || "");
  setCopyButton(copyFinalUrlBtn, data.finalUrl || "");
  renderDemoUrls();

  // Hide features strip, show report
  featuresStrip.style.display = "none";
  report.classList.remove("hidden");
}

renderDemoUrls();

// ── FORM SUBMIT ───────────────────────────────────────────────────────────────
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const url = input.value.trim();
  if (!url) return;

  showLoading();

  try {
    const res  = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    const data = await res.json();

    if (!res.ok) { showError(data.error || "Something went wrong."); return; }
    showReport(data);
  } catch {
    showError("Could not reach the server. Is it running?");
  }
});
