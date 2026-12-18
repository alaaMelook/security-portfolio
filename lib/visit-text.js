// lib/visit-text.js  —  wording for the portfolio visit messages.
// Everything is plain Egyptian Arabic; product and platform names stay in English
// (Chrome, Android, LinkedIn, GitHub ...) because that is how she reads them.

const TIME_ZONE = "Africa/Cairo";

const CITY_AR = {
  "cairo": "القاهرة",
  "alexandria": "الإسكندرية",
  "giza": "الجيزة",
  "6th of october city": "6 أكتوبر",
  "sixth of october city": "6 أكتوبر",
  "new cairo": "القاهرة الجديدة",
  "nasr city": "مدينة نصر",
  "maadi": "المعادي",
  "helwan": "حلوان",
  "tanta": "طنطا",
  "el mansoura": "المنصورة",
  "mansoura": "المنصورة",
  "damanhour": "دمنهور",
  "damanhur": "دمنهور",
  "zagazig": "الزقازيق",
  "shibin el kom": "شبين الكوم",
  "banha": "بنها",
  "benha": "بنها",
  "faiyum": "الفيوم",
  "fayoum": "الفيوم",
  "minya": "المنيا",
  "assiut": "أسيوط",
  "sohag": "سوهاج",
  "qena": "قنا",
  "luxor": "الأقصر",
  "aswan": "أسوان",
  "port said": "بورسعيد",
  "suez": "السويس",
  "ismailia": "الإسماعيلية",
  "damietta": "دمياط",
  "sharm el sheikh": "شرم الشيخ",
  "hurghada": "الغردقة",
  "riyadh": "الرياض",
  "jeddah": "جدة",
  "dammam": "الدمام",
  "dubai": "دبي",
  "abu dhabi": "أبو ظبي",
  "doha": "الدوحة",
  "kuwait city": "الكويت",
  "manama": "المنامة",
  "amman": "عمّان",
  "beirut": "بيروت",
  "london": "لندن",
  "new york": "نيويورك",
  "paris": "باريس",
  "berlin": "برلين",
  "toronto": "تورونتو",
  "amsterdam": "أمستردام",
  "frankfurt": "فرانكفورت",
  "dublin": "دبلن",
  "istanbul": "إسطنبول"
};

const SITE_AR = {
  "linkedin.com": "LinkedIn",
  "github.com": "GitHub",
  "google.com": "Google",
  "google.co.uk": "Google",
  "gmail.com": "Gmail",
  "facebook.com": "Facebook",
  "instagram.com": "Instagram",
  "twitter.com": "Twitter",
  "x.com": "X",
  "t.co": "X",
  "whatsapp.com": "WhatsApp",
  "bing.com": "Bing",
  "medium.com": "Medium",
  "tryhackme.com": "TryHackMe",
  "vercel.app": "الموقع نفسه"
};

const SECTION_AR = {
  "Intro": "المقدمة",
  "Machines and rooms": "الأجهزة والرومات",
  "Reports and engagements": "التقارير"
};

const STATUS_AR = {
  "Solved": "محلولة",
  "Completed": "مكتملة",
  "In Progress": "شغال عليها",
  "All": "كل حاجة"
};

const LABEL_AR = {
  "Writeup": "Writeup",
  "Report": "التقرير",
  "Open": "اللينك",
  "Demo": "الديمو"
};

function clean(value, max) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max || 90);
}

function countryAr(code) {
  const c = String(code || "").toUpperCase();
  if (!c || c.length !== 2) return "";
  try {
    const name = new Intl.DisplayNames(["ar"], { type: "region" }).of(c);
    if (name && name !== c) return name;
  } catch (e) {}
  return c;
}

function cityAr(raw) {
  const name = clean(raw, 60);
  if (!name) return "";
  const hit = CITY_AR[name.toLowerCase()];
  return hit || name;
}

function whereAr(headers) {
  let city = "";
  try { city = decodeURIComponent(String(headers["x-vercel-ip-city"] || "")); } catch (e) { city = ""; }
  if (city === "undefined") city = "";
  const parts = [cityAr(city), countryAr(headers["x-vercel-ip-country"])].filter(Boolean);
  return parts.join("، ");
}

function deviceAr(ua) {
  const kind = /iPad|Tablet/i.test(ua) ? "تابلت"
    : /Mobile|iPhone|Android/i.test(ua) ? "موبايل" : "كمبيوتر";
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
  return [kind, os].filter(Boolean).join(" ") + (br ? " · " + br : "");
}

function refAr(ref) {
  const raw = String(ref || "").trim();
  if (!raw) return "";
  try {
    const host = new URL(raw).hostname.replace(/^www\./, "").toLowerCase();
    return SITE_AR[host] || host.slice(0, 60);
  } catch (e) {
    return clean(raw, 60);
  }
}

function cairoNowAr() {
  try {
    const when = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
      timeZone: TIME_ZONE, weekday: "long", day: "numeric", month: "long",
      hour: "2-digit", minute: "2-digit", hour12: true
    }).format(new Date()).replace(" في ", "، ");
    return when + " (القاهرة)";
  } catch (e) {
    return new Date().toISOString();
  }
}

function arSec(n) {
  if (n === 1) return "ثانية واحدة";
  if (n === 2) return "ثانيتين";
  if (n <= 10) return n + " ثواني";
  return n + " ثانية";
}

function arMin(n) {
  if (n === 1) return "دقيقة";
  if (n === 2) return "دقيقتين";
  if (n <= 10) return n + " دقايق";
  return n + " دقيقة";
}

function arHour(n) {
  if (n === 1) return "ساعة";
  if (n === 2) return "ساعتين";
  if (n <= 10) return n + " ساعات";
  return n + " ساعة";
}

function stayedAr(seconds) {
  const s = Math.max(0, Math.min(86400, Math.round(Number(seconds) || 0)));
  if (s < 60) return arSec(s);
  const m = Math.floor(s / 60);
  const rest = s % 60;
  if (m < 60) return arMin(m) + (rest ? " و" + arSec(rest) : "");
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return arHour(h) + (mm ? " و" + arMin(mm) : "");
}

function scrollAr(percent) {
  const p = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  if (p >= 90) return "نزل لآخر الصفحة";
  if (p >= 30) return "نزل " + p + "% من الصفحة";
  return "لسه في أول الصفحة";
}

function sectionAr(name) {
  return SECTION_AR[name] || clean(name, 40);
}

function filterAr(token) {
  const t = clean(token, 90);
  if (!t) return "";
  if (t === "cleared the filters") return "مسح الفلاتر";
  const src = t.match(/^Source:\s*(.+)$/i);
  if (src) {
    const v = src[1].trim();
    return "المصدر " + (v === "All" ? "كل حاجة" : v);
  }
  const st = t.match(/^Status:\s*(.+)$/i);
  if (st) {
    const v = st[1].trim();
    return "الحالة " + (STATUS_AR[v] || v);
  }
  return t;
}

function entryAr(token) {
  const t = clean(token, 120);
  if (!t) return "";
  const m = t.match(/^(.*?)\s*\[(.*?)\]$/);
  if (!m) return t;
  const name = m[1].trim();
  const label = m[2].trim();
  if (!name) return label;
  if (!label || label === "Open") return name;
  const ar = LABEL_AR[label] || label;
  return ar + " بتاع " + name;
}

function linkAr(token) {
  const t = clean(token, 120);
  if (!t) return "";
  const jump = t.match(/^jumped to\s+(.+)$/i);
  if (jump) return "روح لقسم " + jump[1];
  const mail = t.match(/^email/i);
  if (mail) return "الإيميل";
  const site = SITE_AR[t.toLowerCase()];
  if (site) return site;
  return t;
}

function resultsAr(raw) {
  const t = clean(raw, 60);
  if (!t) return "";
  const m = t.match(/(\d+)\s*(?:of|\/)\s*(\d+)/i);
  if (m) return m[1] + " من " + m[2];
  return t;
}

module.exports = {
  clean, countryAr, cityAr, whereAr, deviceAr, refAr, cairoNowAr,
  stayedAr, scrollAr, sectionAr, filterAr, entryAr, linkAr, resultsAr
};
