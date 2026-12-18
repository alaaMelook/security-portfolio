// api/visit.js  —  Vercel serverless function (Node, no dependencies)
// Sends one Telegram message the first time a real visitor opens the portfolio each day.
// The bot token is read from the Vercel environment variable TELEGRAM_BOT_TOKEN.
// Nothing here ever breaks the page: every failure is swallowed and the response is empty.

const crypto = require("crypto");

const DEFAULT_CHAT_ID = "868364767";        // Lolo's own Telegram chat
const TIME_ZONE = "Africa/Cairo";
const MAX_MESSAGES_PER_DAY = 100;           // per running instance, flood insurance
const BOT_RE = /bot|crawl|spider|slurp|scrap|preview|facebookexternalhit|embedly|pinterest|w3c_validator|headless|lighthouse|pingdom|uptime|monitor|statuscake|site24x7|semrush|ahrefs|mj12|dotbot|petalbot|yandex|baidu|bingpreview|applebot|google-inspectiontool|vercel-screenshot|curl\/|wget\/|python-requests|go-http-client|axios|node-fetch|okhttp|java\/|libwww|httpclient|phantomjs/i;

// Best-effort memory for this instance only. The cookie below is the real day guard.
const seen = new Map();
const counter = { day: "", count: 0 };
let lastDebugSend = 0;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  const day = cairoDay();

  // A plain GET in a browser is a self-test, not a visit.
  if (req.method !== "POST") {
    const q = query(req.url);
    if (q.debug === "1") {
      res.status(200).json(await debugInfo(q.send === "1"));
      return;
    }
    res.status(200).json({ ok: true, configured: Boolean(process.env.TELEGRAM_BOT_TOKEN) });
    return;
  }

  try {
    const body = await readBody(req);
    const ua = String(req.headers["user-agent"] || "");

    // Skip obvious non-humans and link previews.
    if (!ua || isPrefetch(req.headers) || BOT_RE.test(ua)) return quiet(res, day);

    // Already pinged from this browser today?
    if (readCookie(req.headers.cookie, "pv_day") === day) return quiet(res, day);

    const key = hash(firstIp(req) + "|" + ua + "|" + day);
    if (seen.has(key)) return quiet(res, day);
    seen.set(key, Date.now());
    if (seen.size > 500) {
      const cutoff = Date.now() - 26 * 60 * 60 * 1000;
      for (const [k, t] of seen) if (t < cutoff) seen.delete(k);
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) return quiet(res, day);

    if (counter.day !== day) { counter.day = day; counter.count = 0; }
    if (counter.count >= MAX_MESSAGES_PER_DAY) return quiet(res, day);

    const text = buildMessage({
      page: cleanPath(body && body.path),
      referrer: String((body && body.referrer) || ""),
      country: countryOf(req.headers),
      ua: ua
    });

    const sent = await sendTelegram(token, process.env.TELEGRAM_CHAT_ID || DEFAULT_CHAT_ID, text);
    if (sent) counter.count += 1;

    return quiet(res, day);
  } catch (err) {
    // Never surface an error to the visitor.
    return quiet(res, day);
  }
};

// ---- diagnostics (GET /api/visit?debug=1 and ?debug=1&send=1) ----
// Never returns the token. Safe to leave in place; remove later if preferred.
function query(url) {
  try {
    const u = new URL(String(url || "/"), "http://localhost");
    const out = {};
    u.searchParams.forEach(function (v, k) { out[k] = v; });
    return out;
  } catch (e) {
    return {};
  }
}

async function tgRaw(method, token, payload) {
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, 8000);
  try {
    const opts = { method: payload ? "POST" : "GET", signal: controller.signal };
    if (payload) {
      opts.headers = { "Content-Type": "application/json" };
      opts.body = JSON.stringify(payload);
    }
    const r = await fetch("https://api.telegram.org/bot" + token + "/" + method, opts);
    const text = await r.text();
    const clean = String(text).split(token).join("[token]");
    try { return { http_status: r.status, answer: JSON.parse(clean) }; }
    catch (e) { return { http_status: r.status, answer: clean.slice(0, 500) }; }
  } catch (e) {
    return { http_status: null, answer: "request failed: " + String(e && e.message ? e.message : e) };
  } finally {
    clearTimeout(timer);
  }
}

async function debugInfo(doSend) {
  const token = process.env.TELEGRAM_BOT_TOKEN || "";
  const chatId = String(process.env.TELEGRAM_CHAT_ID || DEFAULT_CHAT_ID);
  const out = {
    node: process.version,
    fetch: typeof fetch,
    token_present: Boolean(token),
    token_length: token.length,
    chat_id: chatId,
    getMe: null,
    sendMessage: null,
    send_skipped: null
  };
  if (typeof fetch !== "function") {
    out.getMe = "global fetch is missing in this runtime, so nothing can be sent";
    return out;
  }
  if (!token) {
    out.getMe = "TELEGRAM_BOT_TOKEN is empty in this deployment";
    return out;
  }
  out.getMe = await tgRaw("getMe", token, null);
  if (doSend) {
    const now = Date.now();
    if (now - lastDebugSend < 60000) {
      out.send_skipped = "a test send ran less than 60 seconds ago, reload after a minute";
    } else {
      lastDebugSend = now;
      out.sendMessage = await tgRaw("sendMessage", token, {
        chat_id: chatId,
        text: "Test message from your portfolio notifier. If you can read this, the bot and the chat are working."
      });
    }
  }
  return out;
}

function quiet(res, day) {
  if (day) {
    res.setHeader(
      "Set-Cookie",
      "pv_day=" + day + "; Path=/; Max-Age=86400; SameSite=Lax; Secure; HttpOnly"
    );
  }
  res.status(204).end();
}

function isPrefetch(h) {
  const marks = [h["purpose"], h["sec-purpose"], h["x-purpose"], h["x-moz"], h["x-vercel-sc-headers"]];
  return marks.some(function (v) {
    return typeof v === "string" && /prefetch|prerender|preview/i.test(v);
  });
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  if (typeof req.body === "string") {
    try { return Promise.resolve(JSON.parse(req.body)); } catch (e) { return Promise.resolve({}); }
  }
  return new Promise(function (resolve) {
    let raw = "";
    let settled = false;
    const finish = function () {
      if (settled) return;
      settled = true;
      try { resolve(JSON.parse(raw || "{}")); } catch (e) { resolve({}); }
    };
    req.on("data", function (chunk) {
      raw += chunk;
      if (raw.length > 10000) { finish(); req.destroy(); }
    });
    req.on("end", finish);
    req.on("error", finish);
  });
}

function readCookie(header, name) {
  if (!header) return "";
  const parts = String(header).split(";");
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].trim();
    if (p.indexOf(name + "=") === 0) return p.slice(name.length + 1);
  }
  return "";
}

function firstIp(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  if (fwd) return fwd;
  const real = String(req.headers["x-real-ip"] || "").trim();
  if (real) return real;
  return (req.socket && req.socket.remoteAddress) || "";
}

function hash(s) {
  return crypto.createHash("sha256").update(s).digest("hex").slice(0, 32);
}

function cleanPath(p) {
  let s = String(p || "/").split("?")[0].split("#")[0];
  if (!s.startsWith("/")) s = "/" + s;
  if (s.length > 120) s = s.slice(0, 120);
  return s;
}

function refLabel(ref) {
  const raw = String(ref || "").trim();
  if (!raw) return "direct (no referrer)";
  try {
    const host = new URL(raw).hostname.replace(/^www\./, "");
    return host.slice(0, 80) || "direct (no referrer)";
  } catch (e) {
    return raw.slice(0, 80);
  }
}

function deviceOf(ua) {
  const os = /iPhone|iPod/.test(ua) ? "iPhone"
    : /iPad/.test(ua) ? "iPad"
    : /Android/.test(ua) ? "Android"
    : /Windows/.test(ua) ? "Windows"
    : /Macintosh|Mac OS X/.test(ua) ? "Mac"
    : /Linux/.test(ua) ? "Linux" : "";
  const br = /Edg\//.test(ua) ? "Edge"
    : /OPR\/|Opera/.test(ua) ? "Opera"
    : /Firefox\//.test(ua) ? "Firefox"
    : /Chrome\//.test(ua) ? "Chrome"
    : /Safari\//.test(ua) ? "Safari" : "";
  return [os, br].filter(Boolean).join(" ");
}

function countryOf(h) {
  const code = String(h["x-vercel-ip-country"] || "").toUpperCase();
  let city = "";
  try { city = decodeURIComponent(String(h["x-vercel-ip-city"] || "")); } catch (e) { city = ""; }
  if (city === "undefined") city = "";
  return [code, city].filter(Boolean).join(" - ");
}

function cairoDay() {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit"
    }).format(new Date());
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

function cairoNow() {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: TIME_ZONE, weekday: "short", day: "2-digit", month: "short",
      hour: "2-digit", minute: "2-digit", hour12: true
    }).format(new Date()).replace(/\b(am|pm)\b/i, function (m) { return m.toUpperCase(); }) + " (Cairo)";
  } catch (e) {
    return new Date().toISOString();
  }
}

function buildMessage(info) {
  const lines = ["New visit to your portfolio", cairoNow(), "Page: " + info.page, "From: " + refLabel(info.referrer)];
  const where = [info.country, deviceOf(info.ua)].filter(Boolean).join(" | ");
  if (where) lines.push(where);
  return lines.join("\n");
}

async function sendTelegram(token, chatId, text) {
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, 4000);
  try {
    const r = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: text, disable_web_page_preview: true }),
      signal: controller.signal
    });
    return r.ok;
  } catch (e) {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
