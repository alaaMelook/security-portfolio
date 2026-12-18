// api/activity.js  —  Vercel serverless function (Node, no dependencies)
// The follow-up to the arrival ping: one Telegram message per visit saying what that
// visitor actually did (sections seen, filters, search, entries and links opened,
// time on site, scroll depth). The first report sends a new message; later reports
// from the same visit edit that message, so she gets one message per visit.
// The bot token is read from the Vercel environment variable TELEGRAM_BOT_TOKEN.

const crypto = require("crypto");
const t = require("../lib/visit-text");

const DEFAULT_CHAT_ID = "868364767";        // Lolo's own Telegram chat
const MAX_TEXT = 1200;
const MAX_EDITS_PER_VISIT = 25;

const edits = new Map();                     // best-effort, per instance: mid -> { n, text }

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method !== "POST") {
    res.status(200).json({ ok: true });
    return;
  }

  try {
    const body = await readBody(req);
    const session = readSession(body && body.sid);
    if (!session) return done(res, 204);

    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) return done(res, 204);

    const ua = String(req.headers["user-agent"] || "");
    const text = buildActivity(body.act || {}, { ua: ua, headers: req.headers });
    const chatId = process.env.TELEGRAM_CHAT_ID || DEFAULT_CHAT_ID;
    const mid = Number(body.mid) || 0;

    if (mid > 0) {
      const state = edits.get(mid) || { n: 0, text: "" };
      if (state.n < MAX_EDITS_PER_VISIT && state.text !== text) {
        const edited = await telegram(token, "editMessageText", {
          chat_id: chatId, message_id: mid, text: text, disable_web_page_preview: true
        });
        if (edited) {
          edits.set(mid, { n: state.n + 1, text: text });
          if (edits.size > 200) {
            const keep = Array.from(edits.keys()).slice(-100);
            for (const k of Array.from(edits.keys())) if (keep.indexOf(k) === -1) edits.delete(k);
          }
          return done(res, 200, { ok: true, mid: mid, edited: true });
        }
      } else if (state.text === text) {
        return done(res, 200, { ok: true, mid: mid, edited: true, same: true });
      }
    }

    const sent = await telegram(token, "sendMessage", {
      chat_id: chatId, text: text, disable_web_page_preview: true
    });
    if (sent && sent.message_id) {
      edits.set(sent.message_id, { n: 0, text: text });
      return done(res, 200, { ok: true, mid: sent.message_id });
    }

    return done(res, 204);
  } catch (err) {
    return done(res, 204);
  }
};

function done(res, code, payload) {
  if (code === 200 && payload) { res.status(200).json(payload); return; }
  res.status(204).end();
}

function sessionKey() {
  return String(process.env.TRACK_SECRET || process.env.TELEGRAM_BOT_TOKEN || "");
}

function readSession(sid) {
  const key = sessionKey();
  const raw = String(sid || "");
  if (!key || !raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot < 1) return null;
  const payload = raw.slice(0, dot);
  const mac = raw.slice(dot + 1);
  const expect = crypto.createHmac("sha256", key).update(payload).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expect);
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  let data = null;
  try { data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")); } catch (e) { return null; }
  if (!data || typeof data !== "object") return null;
  // Sessions are good for a day.
  if (!data.t || Date.now() - Number(data.t) > 26 * 60 * 60 * 1000) return null;
  return data;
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

function text(value, max) {
  const s = String(value == null ? "" : value).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return s.slice(0, max || 80);
}

function list(value, max) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value) {
    const s = text(item, 90);
    if (s && out.indexOf(s) === -1 && out.length < max) out.push(s);
  }
  return out;
}

function duration(seconds) {
  const s = Math.max(0, Math.min(86400, Math.round(Number(seconds) || 0)));
  if (s < 60) return s + "s";
  const m = Math.floor(s / 60);
  const rest = s % 60;
  if (m < 60) return rest ? m + "m " + rest + "s" : m + "m";
  const h = Math.floor(m / 60);
  return h + "h " + (m % 60) + "m";
}

function buildActivity(act, ctx) {
  const lines = ["الزائر ده عمل إيه"];

  const where = [t.whereAr(ctx.headers), t.deviceAr(ctx.ua)].filter(Boolean).join(" · ");
  if (where) lines.push(where);

  const stayed = t.stayedAr(act.seconds);
  lines.push(act.left
    ? "قفل الصفحة بعد " + stayed + " · " + t.scrollAr(act.scroll)
    : "لسه موجود · قعد " + stayed + " · " + t.scrollAr(act.scroll));

  const sections = list(act.sections, 6).map(t.sectionAr).filter(Boolean);
  if (sections.length) lines.push("شاف: " + sections.join("، "));

  const filters = list(act.filters, 8).map(t.filterAr).filter(Boolean);
  if (filters.length) lines.push("فلتر: " + filters.join(" · "));

  const search = t.clean(act.search, 60);
  const results = t.resultsAr(act.results);
  if (search) lines.push('بحث عن "' + search + '"' + (results ? " · ظهرله " + results : ""));
  else if (results) lines.push("اللي ظاهر: " + results);

  const entries = list(act.entries, 8).map(t.entryAr).filter(Boolean);
  if (entries.length) lines.push("فتح: " + entries.join("، "));

  const links = list(act.links, 8).map(t.linkAr).filter(Boolean);
  if (links.length) lines.push("لينكات: " + links.join("، "));

  if (lines.length <= 3) lines.push("لسه بيتفرج ومضغطش على حاجة");

  return lines.join("\n").slice(0, MAX_TEXT);
}

async function telegram(token, method, payload) {
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, 4000);
  try {
    const r = await fetch("https://api.telegram.org/bot" + token + "/" + method, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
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
