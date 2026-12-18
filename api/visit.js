// api/visit.js  —  Vercel serverless function (Node, no dependencies)
// Sends one Telegram message the first time a real visitor opens the portfolio each day,
// then hands the page a signed session so /api/activity can report what that visitor did.
// The bot token is read from the Vercel environment variable TELEGRAM_BOT_TOKEN.
// Nothing here ever breaks the page: every failure is swallowed and the response is empty.

const crypto = require("crypto");
const t = require("../lib/visit-text");

const DEFAULT_CHAT_ID = "868364767";        // Lolo's own Telegram chat
const TIME_ZONE = "Africa/Cairo";
const MAX_MESSAGES_PER_DAY = 100;           // per running instance, flood insurance
const BOT_RE = /bot|crawl|spider|slurp|scrap|preview|facebookexternalhit|embedly|pinterest|w3c_validator|headless|lighthouse|pingdom|uptime|monitor|statuscake|site24x7|semrush|ahrefs|mj12|dotbot|petalbot|yandex|baidu|bingpreview|applebot|google-inspectiontool|vercel-screenshot|curl\/|wget\/|python-requests|go-http-client|axios|node-fetch|okhttp|java\/|libwww|httpclient|phantomjs/i;

// Best-effort memory for this instance only. The cookie below is the real day guard.
const seen = new Map();
const counter = { day: "", count: 0 };

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  const day = cairoDay();

  // A plain GET in a browser is a self-test, not a visit.
  if (req.method !== "POST") {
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
      headers: req.headers,
      ua: ua
    });

    const sent = await sendTelegram(token, process.env.TELEGRAM_CHAT_ID || DEFAULT_CHAT_ID, text);

    if (sent && sent.message_id) {
      counter.count += 1;
      const sid = signSession({ mid: sent.message_id, day: day, t: Date.now() });
      if (sid) {
        setDayCookie(res, day);
        res.status(200).json({ ok: true, sid: sid, mid: sent.message_id });
        return;
      }
    }

    return quiet(res, day);
  } catch (err) {
    // Never surface an error to the visitor.
    return quiet(res, day);
  }
};

function setDayCookie(res, day) {
  if (!day) return;
  res.setHeader(
    "Set-Cookie",
    "pv_day=" + day + "; Path=/; Max-Age=86400; SameSite=Lax; Secure; HttpOnly"
  );
}

function quiet(res, day) {
  setDayCookie(res, day);
  res.status(204).end();
}

// A session token for the activity endpoint: base64url payload + HMAC.
// The key is the bot token itself (never in the repo), so a visitor cannot forge one.
function sessionKey() {
  return String(process.env.TRACK_SECRET || process.env.TELEGRAM_BOT_TOKEN || "");
}

function signSession(obj) {
  const key = sessionKey();
  if (!key) return "";
  const payload = Buffer.from(JSON.stringify(obj)).toString("base64url");
  const mac = crypto.createHmac("sha256", key).update(payload).digest("base64url");
  return payload + "." + mac;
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
      if (raw.length > 20000) { finish(); req.destroy(); }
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

function cairoDay() {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit"
    }).format(new Date());
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

function buildMessage(info) {
  const lines = ["حد فتح البورتفوليو بتاعك", t.cairoNowAr()];

  const ref = t.refAr(info.referrer);
  lines.push(ref ? "جاي من " + ref : "دخل على طول من غير لينك");

  const where = [t.whereAr(info.headers), t.deviceAr(info.ua)].filter(Boolean).join(" · ");
  if (where) lines.push(where);

  if (info.page && info.page !== "/") lines.push("الصفحة: " + info.page);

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
    if (!r.ok) return null;
    const data = await r.json().catch(function () { return null; });
    return data && data.ok ? data.result : null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
