// scripts/kunquwiki.mjs
// Build the KunquWiki data cards (light + dark) for the profile README.
//
// Design rule (user-chosen): the card may only show data returned by ONE call to
//   GET https://kunquwiki.tompp.me/api/stats
// No entity scans, no contributors endpoint, no event page scraping, no stored history.
//
// Usage: node scripts/kunquwiki.mjs
// Optional env:
//   KUNQUWIKI_API_URL       (default: https://kunquwiki.tompp.me/api/stats)
//   KUNQUWIKI_OUT_DIR       (default: <repo>/kunquwiki)
//   KUNQUWIKI_SNAPSHOT_FILE (local JSON fixture, skips the single fetch for tests)
//   KUNQUWIKI_TZ            (default: Asia/Shanghai)
//   KUNQUWIKI_TZ_LABEL      (default: UTC+8)
//   KUNQUWIKI_NOW           (optional ISO time override for deterministic tests)

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const API_URL = process.env.KUNQUWIKI_API_URL || "https://kunquwiki.tompp.me/api/stats";
const OUT_DIR = process.env.KUNQUWIKI_OUT_DIR || resolve(ROOT, "kunquwiki");
const TZ = process.env.KUNQUWIKI_TZ || "Asia/Shanghai";
const TZ_LABEL = process.env.KUNQUWIKI_TZ_LABEL || "UTC+8";
const SNAPSHOT_FILE = process.env.KUNQUWIKI_SNAPSHOT_FILE || "";
const SITE_URL = "https://kunquwiki.tompp.me";
const W = 840;
const H = 480;

const SORA_B64 = (await readFile(resolve(ROOT, "assets/fonts/Sora-Bold.woff2"))).toString("base64");

const THEMES = {
  light: {
    bg: "#ffffff", border: "#d8dee4", text: "#1f2328", muted: "#59636e", faint: "#818b98",
    line: "#d8dee4", track: "#eaeef2", blue: "#0969da", blueSoft: "#8cc0f4",
    blueWash: "#ddf4ff", soft: "#f6f8fa", accent: "#7e2c24",
  },
  dark: {
    bg: "#0d1117", border: "#30363d", text: "#e6edf3", muted: "#8b949e", faint: "#6e7681",
    line: "#30363d", track: "#21262d", blue: "#58a6ff", blueSoft: "#1f6feb",
    blueWash: "#1f6feb", soft: "#161b22", accent: "#7e2c24",
  },
};

const TYPE_ZH = { work: "剧目", person: "人物", troupe: "院团", venue: "剧场", event: "演出", city: "城市", article: "知识", role: "角色" };
const REQUIRED_NUMBERS = [
  "totalPublishedEntries", "totalDraftEntries", "totalArchivedEntries",
  "totalUpcomingEvents", "totalHistoricalEvents", "totalWorks", "totalPeople", "totalTroupes",
];

function fail(message) {
  console.error("kunquwiki: " + message);
  process.exit(1);
}
function esc(value) {
  return String(value).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
  });
}
function fmt(value) { return Number(value).toLocaleString("en-US"); }
function isCount(value) { return typeof value === "number" && Number.isFinite(value) && value >= 0; }

function parseTime(now) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const p = Object.fromEntries(parts.map(function (x) { return [x.type, x.value]; }));
  // Date-only on purpose: an hourly timestamp would force a commit every run even when
  // the numbers did not change. The workflow still checks the API every hour.
  return p.year + "-" + p.month + "-" + p.day;
}

function validate(stats) {
  if (!stats || typeof stats !== "object") fail("API response is not an object");
  for (const key of REQUIRED_NUMBERS) {
    if (!isCount(stats[key])) fail("missing/invalid number: " + key + " = " + JSON.stringify(stats[key]));
  }
  if (!Array.isArray(stats.topWorks) || stats.topWorks.length === 0) fail("missing topWorks");
  if (!Array.isArray(stats.topCities) || stats.topCities.length === 0) fail("missing topCities");
  if (!Array.isArray(stats.draftByType)) fail("missing draftByType");
  for (const item of stats.topWorks) {
    if (typeof item.title !== "string" || !isCount(item.count)) fail("invalid topWorks item");
  }
  for (const item of stats.topCities) {
    if (typeof item.city !== "string" || !isCount(item.count)) fail("invalid topCities item");
  }
  for (const item of stats.draftByType) {
    if (typeof item.entityType !== "string" || !isCount(item.count)) fail("invalid draftByType item");
  }
}

// Build a mixed zh/en definition list as JS strings (kept small and readable).
function svgText(x, y, html, attrs) {
  return '<text x="' + x + '" y="' + y + '"' + (attrs ? " " + attrs : "") + ">" + html + "</text>";
}

function buildCard(stats, t, updatedAt) {
  const published = stats.totalPublishedEntries;
  const drafts = stats.totalDraftEntries;
  const archived = stats.totalArchivedEntries;
  const totalBehind = published + drafts + archived;
  const pct = totalBehind > 0 ? (published / totalBehind * 100) : 0;
  const pctText = pct.toFixed(1) + "%";

  const works = stats.topWorks.slice(0, 5);
  const cities = stats.topCities.slice(0, 4);
  const draftTypes = stats.draftByType
    .filter(function (d) { return d.count > 0 && TYPE_ZH[d.entityType]; })
    .slice().sort(function (a, b) { return b.count - a.count; })
    .slice(0, 4);

  const workMax = Math.max.apply(null, works.map(function (w) { return w.count; }).concat([1]));
  const cityMax = Math.max.apply(null, cities.map(function (c) { return c.count; }).concat([1]));

  const css = [
    '@font-face{font-family:"Sora";font-style:normal;font-weight:700;src:url(data:font/woff2;base64,' + SORA_B64 + ') format("woff2");}',
    ".sora{font-family:'Sora',sans-serif;font-weight:700;font-variant-numeric:tabular-nums;}",
    ".serif{font-family:'Songti SC','Source Han Serif SC','Noto Serif SC','STSong',SimSun,serif;}",
    ".mono{font-family:ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace;}",
    ".muted{fill:" + t.muted + ";}",
    ".faint{fill:" + t.faint + ";}",
    ".blue{fill:" + t.blue + ";}",
    ".t{fill:" + t.text + ";}",
  ].join("");

  const parts = [];
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-labelledby="kw-title kw-desc" font-family="system-ui, -apple-system, \'Segoe UI\', \'PingFang SC\', \'Microsoft YaHei\', sans-serif">');
  parts.push('<title id="kw-title">KunquWiki · 昆曲百科 — data card</title>');
  parts.push('<desc id="kw-desc">KunquWiki 昆曲百科的数据卡片：' + fmt(published) + ' 条已发布词条，' + fmt(stats.totalWorks) + ' 部剧目，' + fmt(stats.totalPeople) + ' 位人物，' + fmt(stats.totalTroupes) + ' 家院团，' + fmt(stats.totalUpcomingEvents) + ' 场近期演出，' + fmt(stats.totalHistoricalEvents) + ' 场历史演出。An openly collaborative Kunqu knowledge and performance site.</desc>');
  parts.push("<style>" + css + "</style>");
  parts.push('<rect x="0.5" y="0.5" width="839" height="' + (H - 1) + '" rx="14" fill="' + t.bg + '" stroke="' + t.border + '"/>');

  // --- masthead -----------------------------------------------------------
  parts.push('<rect x="24" y="20" width="26" height="26" rx="7" fill="' + t.accent + '"/>');
  parts.push('<text x="37" y="38.5" text-anchor="middle" font-size="15.5" font-weight="600" class="serif" fill="#ffffff">昆</text>');
  parts.push('<text x="59" y="32.5" class="sora" font-size="10.5" letter-spacing="1.35" fill="' + t.text + '">KUNQUWIKI</text>');
  parts.push('<text x="59" y="46" font-size="10.5" class="muted">昆曲百科</text>');
  parts.push('<text x="816" y="32.5" text-anchor="end" font-size="11" class="blue">kunquwiki.tompp.me</text>');
  parts.push('<text x="816" y="46" text-anchor="end" font-size="10" class="muted">非开源 · 社区协作制 · Not open source</text>');

  // --- bilingual introduction ---------------------------------------------
  parts.push('<text x="24" y="82" class="serif" font-size="26" font-weight="600" fill="' + t.text + '">昆曲，百戏之祖。</text>');
  parts.push('<text x="24" y="101" font-size="11.2" class="muted">中国最典雅的戏曲声腔之一 · Kunqu, the ancestor of a hundred operas.</text>');
  parts.push('<text x="24" y="126" font-size="12.2" fill="' + t.text + '">一个<tspan font-weight="600">公开可协作</tspan>的昆曲知识与演出信息站：</text>');
  parts.push('<text x="24" y="143" font-size="12.2" fill="' + t.text + '">剧目、人物、院团、剧场、演出记录。所有编辑以提案形式提交、</text>');
  parts.push('<text x="24" y="160" font-size="12.2" fill="' + t.text + '">经审核后发布，力求开放、透明、可追溯。</text>');
  parts.push('<line x1="401" y1="116" x2="401" y2="165" stroke="' + t.line + '" stroke-width="1"/>');
  parts.push('<text x="420" y="126" font-size="10.2" class="muted">An openly collaborative Kunqu knowledge &amp; performance site —</text>');
  parts.push('<text x="420" y="141" font-size="10.2" class="muted">plays, people, troupes, venues and performance records. Every edit</text>');
  parts.push('<text x="420" y="156" font-size="10.2" class="muted">is proposed, reviewed, then published: open, transparent, traceable.</text>');

  parts.push('<line x1="24" y1="174" x2="816" y2="174" stroke="' + t.line + '" stroke-width="1"/>');

  // --- data column 1: headline numbers ------------------------------------
  const col1 = 24, col1r = 270;
  parts.push(svgText(col1, 206, "已发布词条", 'font-size="12" font-weight="600" fill="' + t.text + '"'));
  parts.push(svgText(col1r, 206, "PUBLISHED ENTRIES", 'text-anchor="end" font-size="8.5" class="mono faint" letter-spacing=".5"'));
  parts.push(svgText(col1, 278, fmt(published), 'class="sora" font-size="78" fill="' + t.blue + '" letter-spacing="-3.5"'));
  parts.push(svgText(col1, 299, "总条目 " + fmt(totalBehind) + " · 已归档 " + fmt(archived), 'font-size="11.2" class="muted"'));

  parts.push('<rect x="24" y="306" width="' + (col1r - col1) + '" height="4" rx="2" fill="' + t.track + '"/>');
  parts.push('<rect x="24" y="306" width="' + Math.round((col1r - col1) * pct / 100 * 100) / 100 + '" height="4" rx="2" fill="' + t.blue + '"/>');
  parts.push(svgText(col1, 327, "已发布 " + pctText, 'font-size="10.5" class="muted"'));
  parts.push(svgText(col1r, 327, fmt(published) + " / " + fmt(totalBehind), 'text-anchor="end" font-size="9" class="mono faint"'));

  const kpis = [
    ["剧目", stats.totalWorks], ["人物", stats.totalPeople], ["院团", stats.totalTroupes],
    ["近期演出", stats.totalUpcomingEvents], ["历史演出", stats.totalHistoricalEvents], ["待补充", stats.totalDraftEntries],
  ];
  const kx = [24, 108, 192];
  for (let i = 0; i < kpis.length; i++) {
    const kxpos = kx[i % 3];
    const row = Math.floor(i / 3);
    const ly = row === 0 ? 355 : 400;
    const vy = row === 0 ? 378 : 423;
    parts.push(svgText(kxpos, ly, kpis[i][0], 'font-size="10.5" class="muted"'));
    parts.push(svgText(kxpos, vy, fmt(kpis[i][1]), 'class="sora" font-size="21" fill="' + t.text + '"'));
  }

  // --- data column 2: top works ------------------------------------------
  const col2 = 294, col2r = 538;
  parts.push(svgText(col2, 206, "热门剧目", 'font-size="12" font-weight="600" fill="' + t.text + '"'));
  parts.push(svgText(col2r, 206, "TOP WORKS · BY PERFORMANCES", 'text-anchor="end" font-size="8.5" class="mono faint" letter-spacing=".4"'));
  for (let i = 0; i < works.length; i++) {
    const w = works[i];
    const base = 232 + i * 30;
    parts.push(svgText(col2, base, esc(w.title), 'font-size="13" font-weight="600" fill="' + t.text + '"'));
    parts.push(svgText(col2r, base, '<tspan class="sora" font-size="11.5" fill="' + t.text + '">' + fmt(w.count) + '</tspan><tspan font-size="10" class="muted"> 次</tspan>', 'text-anchor="end"'));
    parts.push('<rect x="' + col2 + '" y="' + (base + 5) + '" width="' + (col2r - col2) + '" height="4" rx="2" fill="' + t.track + '"/>');
    parts.push('<rect x="' + col2 + '" y="' + (base + 5) + '" width="' + Math.max(4, Math.round((col2r - col2) * w.count / workMax * 100) / 100) + '" height="4" rx="2" fill="' + (i === 0 ? t.blue : t.blueSoft) + '"/>');
  }
  parts.push(svgText(col2, 388, "共 " + fmt(stats.totalWorks) + " 部剧目 · 按演出记录排序", 'font-size="10" class="faint"'));

  // --- data column 3: cities + drafts ------------------------------------
  const col3 = 562, col3r = 816;
  parts.push(svgText(col3, 206, "活跃城市", 'font-size="12" font-weight="600" fill="' + t.text + '"'));
  parts.push(svgText(col3r, 206, "TOP CITIES", 'text-anchor="end" font-size="8.5" class="mono faint" letter-spacing=".4"'));
  for (let i = 0; i < cities.length; i++) {
    const c = cities[i];
    const base = 232 + i * 24;
    parts.push(svgText(col3, base, esc(c.city), 'font-size="12.2" fill="' + t.text + '"'));
    parts.push(svgText(col3r, base, '<tspan class="sora" font-size="11" fill="' + t.text + '">' + fmt(c.count) + '</tspan><tspan font-size="10" class="muted"> 场</tspan>', 'text-anchor="end"'));
  }
  parts.push('<line x1="' + col3 + '" y1="316" x2="' + col3r + '" y2="316" stroke="' + t.line + '" stroke-width="1"/>');
  parts.push(svgText(col3, 338, "待补充条目", 'font-size="12" font-weight="600" fill="' + t.text + '"'));
  parts.push(svgText(col3r, 338, fmt(drafts) + " 条", 'text-anchor="end" font-size="10.5" class="muted"'));
  for (let i = 0; i < draftTypes.length; i++) {
    const d = draftTypes[i];
    const base = 360 + i * 19;
    parts.push(svgText(col3, base, TYPE_ZH[d.entityType], 'font-size="11.2" class="muted"'));
    parts.push(svgText(col3r, base, fmt(d.count) + " 条", 'text-anchor="end" font-size="10" class="muted"'));
  }
  if (draftTypes.length === 0) {
    parts.push(svgText(col3, 360, "暂无草稿", 'font-size="11.2" class="muted"'));
  }

  // --- footer -------------------------------------------------------------
  parts.push('<line x1="24" y1="444" x2="816" y2="444" stroke="' + t.line + '" stroke-width="1"/>');
  parts.push(svgText(24, 462, '数据源 kunquwiki.tompp.me/api/stats · 公开 API · 每小时自动刷新', 'font-size="9.5" class="faint"'));
  parts.push(svgText(816, 462, 'UPDATED ' + updatedAt + ' ' + TZ_LABEL, 'text-anchor="end" font-size="9" class="mono faint" letter-spacing=".15"'));
  parts.push("</svg>");

  return parts.join("\n") + "\n";
}

// --- main -----------------------------------------------------------------
let stats;
let sourceLabel;
if (SNAPSHOT_FILE) {
  stats = JSON.parse(await readFile(SNAPSHOT_FILE, "utf8"));
  sourceLabel = "fixture " + SNAPSHOT_FILE;
} else {
  const res = await fetch(API_URL, {
    headers: { accept: "application/json", "user-agent": "panzeyu2013-profile-kunquwiki/1.0" },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) fail("API HTTP " + res.status + " from " + API_URL);
  stats = await res.json();
  sourceLabel = API_URL;
}
validate(stats);

const now = process.env.KUNQUWIKI_NOW ? new Date(process.env.KUNQUWIKI_NOW) : new Date();
if (Number.isNaN(now.getTime())) fail("invalid KUNQUWIKI_NOW");
const updatedAt = parseTime(now);

await mkdir(OUT_DIR, { recursive: true });
for (const name of ["light", "dark"]) {
  const svg = buildCard(stats, THEMES[name], updatedAt);
  await writeFile(resolve(OUT_DIR, "kunquwiki-" + name + ".svg"), svg, "utf8");
  console.log("kunquwiki: wrote kunquwiki-" + name + ".svg (" + svg.length + " bytes)");
}
console.log("kunquwiki: source = " + sourceLabel);
console.log("kunquwiki: published = " + stats.totalPublishedEntries + ", drafts = " + stats.totalDraftEntries + ", works = " + stats.totalWorks + ", cities = " + stats.topCities.length);
