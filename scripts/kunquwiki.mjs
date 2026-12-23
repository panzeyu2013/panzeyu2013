// scripts/kunquwiki.mjs
// Build the KunquWiki data cards (light + dark) for the profile README.
//
// Data rules:
//   - The six headline numbers + topWorks come from ONE GET /api/stats.
//   - The 26-week update heatmap reads updatedAt from the public entity list:
//     /api/entities?pageSize=100&page=N (32 pages today). It counts last-updated
//     entries per day, NOT edit events.
// No contributors endpoint, no event-page scraping, no stored history.
//
// Usage: node scripts/kunquwiki.mjs
// Optional env:
//   KUNQUWIKI_API_URL       (default: https://kunquwiki.tompp.me/api/stats)
//   KUNQUWIKI_OUT_DIR       (default: <repo>/kunquwiki)
//   KUNQUWIKI_SNAPSHOT_FILE (local /api/stats JSON fixture, skips that fetch for tests)
//   KUNQUWIKI_ENTITIES_URL  (default: https://kunquwiki.tompp.me/api/entities)
//   KUNQUWIKI_ENTITIES_FILE (local JSON array fixture for the heatmap)
//   KUNQUWIKI_TZ            (default: Asia/Shanghai)
//   KUNQUWIKI_TZ_LABEL      (default: UTC+8)
//   KUNQUWIKI_NOW           (optional ISO time override for deterministic tests)

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const API_URL = process.env.KUNQUWIKI_API_URL || "https://kunquwiki.tompp.me/api/stats";
const ENTITIES_URL = process.env.KUNQUWIKI_ENTITIES_URL || "https://kunquwiki.tompp.me/api/entities";
const ENTITIES_FILE = process.env.KUNQUWIKI_ENTITIES_FILE || "";
const OUT_DIR = process.env.KUNQUWIKI_OUT_DIR || resolve(ROOT, "kunquwiki");
const TZ = process.env.KUNQUWIKI_TZ || "Asia/Shanghai";
const TZ_LABEL = process.env.KUNQUWIKI_TZ_LABEL || "UTC+8";
const SNAPSHOT_FILE = process.env.KUNQUWIKI_SNAPSHOT_FILE || "";
const SITE_URL = "https://kunquwiki.tompp.me";
const W = 840;
const H = 408;

const SORA_B64 = (await readFile(resolve(ROOT, "assets/fonts/Sora-Bold.woff2"))).toString("base64");
const INTER_B64 = (await readFile(resolve(ROOT, "assets/fonts/kunquwiki/Inter-var.woff2"))).toString("base64");
const NOTO_SANS_B64 = (await readFile(resolve(ROOT, "assets/fonts/kunquwiki/NotoSansSC-var.woff2"))).toString("base64");
const NOTO_SERIF_B64 = (await readFile(resolve(ROOT, "assets/fonts/kunquwiki/NotoSerifSC-600.woff2"))).toString("base64");
const JETBRAINS_MONO_B64 = (await readFile(resolve(ROOT, "assets/fonts/kunquwiki/JetBrainsMono-var.woff2"))).toString("base64");

const THEMES = {
  light: {
    bg: "#ffffff", border: "#d8dee4", text: "#1f2328", muted: "#59636e", faint: "#818b98",
    line: "#d8dee4", track: "#eaeef2", blue: "#0969da", blueSoft: "#8cc0f4",
    blueWash: "#ddf4ff", soft: "#f6f8fa", accent: "#7e2c24",
    heat: ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
  },
  dark: {
    bg: "#0d1117", border: "#30363d", text: "#e6edf3", muted: "#8b949e", faint: "#6e7681",
    line: "#30363d", track: "#21262d", blue: "#58a6ff", blueSoft: "#1f6feb",
    blueWash: "#1f6feb", soft: "#161b22", accent: "#7e2c24",
    heat: ["#21262d", "#0e4429", "#006d32", "#26a641", "#39d353"],
  },
};

const REQUIRED_NUMBERS = [
  "totalPublishedEntries", "totalUpcomingEvents", "totalHistoricalEvents",
  "totalWorks", "totalPeople", "totalTroupes",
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
  for (const item of stats.topWorks) {
    if (typeof item.title !== "string" || !isCount(item.count)) fail("invalid topWorks item");
  }
}

// --- heatmap data: all-published entity scan (single endpoint, several pages) -----
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

function dayKeyInTz(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  return dayFmt.format(new Date(t));
}

const ENTITY_PAGE_SIZE = 100;

async function fetchAllEntities() {
  const join = ENTITIES_URL.indexOf("?") >= 0 ? "&" : "?";
  const headers = { accept: "application/json", "user-agent": "panzeyu2013-profile-kunquwiki/1.0" };
  const firstRes = await fetch(ENTITIES_URL + join + "page=1&pageSize=" + ENTITY_PAGE_SIZE, {
    headers, signal: AbortSignal.timeout(20000),
  });
  if (!firstRes.ok) fail("entities HTTP " + firstRes.status + " from " + ENTITIES_URL);
  const first = await firstRes.json();
  if (!Array.isArray(first.items) || !isCount(first.total)) fail("invalid entities response");
  const pageCount = Math.ceil(first.total / Number(first.pageSize || ENTITY_PAGE_SIZE));
  if (!Number.isFinite(pageCount) || pageCount < 1 || pageCount > 200) fail("unexpected entities page count: " + pageCount);

  const byId = new Map();
  function take(item) {
    if (!item || typeof item !== "object" || typeof item.updatedAt !== "string") fail("invalid entity item");
    if (!dayKeyInTz(item.updatedAt)) fail("invalid updatedAt: " + item.updatedAt);
    byId.set(item.id || (item.slug + "|" + item.updatedAt), item);
  }
  first.items.forEach(take);
  for (let page = 2; page <= pageCount; page++) {
    const res = await fetch(ENTITIES_URL + join + "page=" + page + "&pageSize=" + ENTITY_PAGE_SIZE, {
      headers, signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) fail("entities HTTP " + res.status + " on page " + page);
    const j = await res.json();
    if (!Array.isArray(j.items) || j.items.length === 0) fail("empty entities page " + page);
    j.items.forEach(take);
  }
  console.log("kunquwiki: entities: " + byId.size + " items across " + pageCount + " pages");
  return Array.from(byId.values());
}

function buildHeatmap(entities, endDate) {
  const counts = new Map();
  for (const e of entities) {
    const d = dayKeyInTz(e.updatedAt);
    counts.set(d, (counts.get(d) || 0) + 1);
  }
  const end = new Date(endDate + "T00:00:00Z");
  if (Number.isNaN(end.getTime())) fail("invalid heatmap end date: " + endDate);
  const dow = (end.getUTCDay() + 6) % 7; // Monday = 0
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - dow - 25 * 7);

  const columns = [];
  let activeDays = 0, totalCount = 0, maxCount = 0;
  for (let c = 0; c < 26; c++) {
    const col = [];
    for (let r = 0; r < 7; r++) {
      const dd = new Date(start);
      dd.setUTCDate(start.getUTCDate() + c * 7 + r);
      const key = dd.toISOString().slice(0, 10);
      const future = dd > end;
      let count = 0, level = -1;
      if (!future) {
        count = counts.get(key) || 0;
        level = count === 0 ? 0 : count < 5 ? 1 : count < 20 ? 2 : count < 60 ? 3 : 4;
        if (count > 0) activeDays++;
        totalCount += count;
        if (count > maxCount) maxCount = count;
      }
      col.push({ date: key, count: count, level: level, future: future });
    }
    columns.push(col);
  }
  return { weeks: 26, columns: columns, activeDays: activeDays, totalCount: totalCount, maxCount: maxCount };
}

// Build a mixed zh/en definition list as JS strings (kept small and readable).
function svgText(x, y, html, attrs) {
  return '<text x="' + x + '" y="' + y + '"' + (attrs ? " " + attrs : "") + ">" + html + "</text>";
}

function buildCard(stats, t, updatedAt, heat) {
  const published = stats.totalPublishedEntries;
  const works = stats.topWorks.slice(0, 10);
  const workMax = Math.max.apply(null, works.map(function (w) { return w.count; }).concat([1]));

  const css = [
    '@font-face{font-family:"Sora";font-style:normal;font-weight:700;src:url(data:font/woff2;base64,' + SORA_B64 + ') format("woff2");}',
    '@font-face{font-family:"Inter";font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,' + INTER_B64 + ') format("woff2");}',
    '@font-face{font-family:"Noto Sans SC";font-style:normal;font-weight:400 600;font-display:swap;src:url(data:font/woff2;base64,' + NOTO_SANS_B64 + ') format("woff2");}',
    '@font-face{font-family:"Noto Serif SC";font-style:normal;font-weight:600;font-display:swap;src:url(data:font/woff2;base64,' + NOTO_SERIF_B64 + ') format("woff2");}',
    '@font-face{font-family:"JetBrains Mono";font-style:normal;font-weight:400 500;font-display:swap;src:url(data:font/woff2;base64,' + JETBRAINS_MONO_B64 + ') format("woff2");}',
    ".sora{font-family:'Sora',sans-serif;font-weight:700;font-variant-numeric:tabular-nums;}",
    ".serif{font-family:'Noto Serif SC','Songti SC','Source Han Serif SC','Noto Serif CJK SC',STSong,SimSun,serif;}",
    ".mono{font-family:'JetBrains Mono',ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace;}",
    ".muted{fill:" + t.muted + ";}",
    ".faint{fill:" + t.faint + ";}",
    ".blue{fill:" + t.blue + ";}",
  ].join("");

  const parts = [];
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-labelledby="kw-title kw-desc" font-family="Inter, Noto Sans SC, system-ui, -apple-system, Segoe UI, PingFang SC, Microsoft YaHei, sans-serif">');
  parts.push('<title id="kw-title">KunquWiki · 昆曲百科 — data card</title>');
  parts.push('<desc id="kw-desc">KunquWiki 昆曲百科的数据卡片：' + fmt(published) + ' 条已发布词条，' + fmt(stats.totalWorks) + ' 部剧目，' + fmt(stats.totalPeople) + ' 位人物，' + fmt(stats.totalTroupes) + ' 家院团，' + fmt(stats.totalUpcomingEvents) + ' 场近期演出，' + fmt(stats.totalHistoricalEvents) + ' 场历史演出。另附近 26 周更新热力图。An openly collaborative Kunqu knowledge and performance site.</desc>');
  parts.push("<style>" + css + "</style>");
  parts.push('<rect x="0.5" y="0.5" width="839" height="' + (H - 1) + '" rx="14" fill="' + t.bg + '" stroke="' + t.border + '"/>');

  // --- wordmark + link (no icon, no "数据面板" title) ----------------------
  parts.push(svgText(24, 26, '<tspan class="sora" font-size="10.5" letter-spacing="1.35">KUNQUWIKI</tspan><tspan font-size="11.2" class="muted"> · 昆曲百科</tspan>', 'fill="' + t.text + '"'));
  parts.push('<a href="' + SITE_URL + '" target="_blank" rel="noopener noreferrer">' +
    svgText(816, 26, 'kunquwiki.tompp.me ↗', 'text-anchor="end" font-size="11" fill="' + t.blue + '" text-decoration="underline"') + '</a>');
  parts.push(svgText(816, 42, '非开源 · 社区协作制 · Not open source', 'text-anchor="end" font-size="10" class="muted"'));

  // --- bilingual introduction ---------------------------------------------
  parts.push(svgText(24, 55, '昆曲，百戏之祖。', 'class="serif" font-size="24" font-weight="600" fill="' + t.text + '"'));
  parts.push(svgText(24, 73, '中国最典雅的戏曲声腔之一 · Kunqu, the ancestor of a hundred operas.', 'font-size="10.4" class="muted"'));
  parts.push(svgText(24, 94, '一个<tspan font-weight="600">公开可协作</tspan>的昆曲知识与演出信息站：剧目、人物、院团、剧场、演出记录。', 'font-size="12.2" fill="' + t.text + '"'));
  parts.push(svgText(24, 111, '所有编辑以提案形式提交、经审核后发布，力求开放、透明、可追溯。', 'font-size="12.2" fill="' + t.text + '"'));
  parts.push(svgText(24, 127, 'An openly collaborative Kunqu knowledge &amp; performance site — every edit proposed, reviewed, then published; open and traceable.', 'font-size="10.2" class="muted"'));

  parts.push('<line x1="24" y1="143" x2="816" y2="143" stroke="' + t.line + '" stroke-width="1"/>');

  // --- six-column headline strip (same rhythm as the GitHub stats strip) --
  const strip = [
    ['已发布词条', 'PUBLISHED', published, 40],
    ['剧目', 'WORKS', stats.totalWorks, 28],
    ['人物', 'PEOPLE', stats.totalPeople, 28],
    ['院团', 'TROUPES', stats.totalTroupes, 28],
    ['近期演出', 'UPCOMING', stats.totalUpcomingEvents, 28],
    ['历史演出', 'HISTORICAL', stats.totalHistoricalEvents, 28],
  ];
  const sx = [24, 177, 306, 435, 563, 691];
  const seps = [164, 293, 422, 550, 678];
  for (let i = 0; i < strip.length; i++) {
    const s = strip[i];
    parts.push(svgText(sx[i], 160,
      s[0] + '<tspan dx="4" font-size="7.8" letter-spacing=".3" class="mono faint">' + s[1] + '</tspan>',
      'font-size="11.2" font-weight="600" fill="' + t.text + '"'));
    parts.push(svgText(sx[i], 202, fmt(s[2]), 'class="sora" font-size="' + s[3] + '" fill="' + (i === 0 ? t.blue : t.text) + '" letter-spacing="' + (i === 0 ? '-1.6' : '-.4') + '"'));
  }
  for (let i = 0; i < seps.length; i++) {
    parts.push('<line x1="' + seps[i] + '" y1="154" x2="' + seps[i] + '" y2="211" stroke="' + t.line + '" stroke-width="1"/>');
  }
  parts.push('<line x1="24" y1="220" x2="816" y2="220" stroke="' + t.line + '" stroke-width="1"/>');

  // --- left: top works, two five-row columns ------------------------------
  const wxs = [24, 290];
  const wEnds = [268, 534];
  parts.push(svgText(24, 242, '热门剧目', 'font-size="12" font-weight="600" fill="' + t.text + '"'));
  parts.push(svgText(534, 242, 'TOP 10 · BY PERFORMANCES', 'text-anchor="end" font-size="8.5" class="mono faint" letter-spacing=".4"'));
  for (let i = 0; i < works.length; i++) {
    const w = works[i];
    const cx = wxs[Math.floor(i / 5)];
    const cr = wEnds[Math.floor(i / 5)];
    const base = 264 + (i % 5) * 29;
    const cw = cr - cx;
    parts.push(svgText(cx, base, '<tspan class="mono faint" font-size="9">' + String(i + 1).padStart(2, '0') + '</tspan><tspan dx="7" font-size="12.6" font-weight="600" fill="' + t.text + '">' + esc(w.title) + '</tspan>', ''));
    parts.push(svgText(cr, base, '<tspan class="sora" font-size="11.5" fill="' + t.text + '">' + fmt(w.count) + '</tspan><tspan font-size="10" class="muted"> 次</tspan>', 'text-anchor="end"'));
    parts.push('<rect x="' + cx + '" y="' + (base + 5) + '" width="' + cw + '" height="4" rx="2" fill="' + t.track + '"/>');
    parts.push('<rect x="' + cx + '" y="' + (base + 5) + '" width="' + Math.max(4, Math.round(cw * w.count / workMax * 100) / 100) + '" height="4" rx="2" fill="' + (i === 0 ? t.blue : t.blueSoft) + '"/>');
  }

  // --- right: 26-week update heatmap (replaces the old 活跃城市 block) ----
  const col3 = 558, col3r = 816;
  parts.push('<line x1="546" y1="232" x2="546" y2="404" stroke="' + t.line + '" stroke-width="1"/>');
  parts.push(svgText(col3, 242, '更新热力图', 'font-size="12" font-weight="600" fill="' + t.text + '"'));
  parts.push(svgText(col3r, 242, '近 26 周', 'text-anchor="end" font-size="8.5" class="mono faint" letter-spacing=".4"'));

  const heatCell = 8, heatGap = 2, heatTop = 254;
  const heatRects = [];
  for (let c = 0; c < heat.columns.length; c++) {
    for (let r = 0; r < 7; r++) {
      const cell = heat.columns[c][r];
      if (cell.future) continue;
      heatRects.push('<rect x="' + (col3 + c * (heatCell + heatGap)) + '" y="' + (heatTop + r * (heatCell + heatGap)) + '" width="' + heatCell + '" height="' + heatCell + '" rx="2" fill="' + t.heat[cell.level] + '"/>');
    }
  }
  parts.push('<g aria-hidden="true">' + heatRects.join("") + '</g>');

  parts.push(svgText(col3, 344,
    '<tspan class="sora" font-size="11" fill="' + t.text + '">' + fmt(heat.activeDays) + '</tspan> 天有更新 · <tspan class="sora" font-size="11" fill="' + t.text + '">' + fmt(heat.totalCount) + '</tspan> 条',
    'font-size="10.5" class="muted"'));

  const lgx = 741;
  parts.push(svgText(lgx, 344, '少', 'font-size="8.5" class="faint"'));
  for (let i = 0; i < 5; i++) {
    parts.push('<rect x="' + (lgx + 12 + i * 10) + '" y="337" width="8" height="8" rx="2" fill="' + t.heat[i] + '"/>');
  }
  parts.push(svgText(lgx + 65, 344, '多', 'font-size="8.5" class="faint"'));

  parts.push(svgText(816, 365, 'UPDATED ' + updatedAt + ' ' + TZ_LABEL, 'text-anchor="end" font-size="9" class="mono faint" letter-spacing=".15"'));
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

let entities;
if (ENTITIES_FILE) {
  entities = JSON.parse(await readFile(ENTITIES_FILE, "utf8"));
  if (!Array.isArray(entities)) fail("KUNQUWIKI_ENTITIES_FILE is not a JSON array");
  console.log("kunquwiki: entities fixture = " + ENTITIES_FILE);
} else {
  entities = await fetchAllEntities();
}
const heat = buildHeatmap(entities, updatedAt);
console.log("kunquwiki: heatmap = " + heat.activeDays + " active days, " + heat.totalCount + " updates in 26 weeks");

await mkdir(OUT_DIR, { recursive: true });
for (const name of ["light", "dark"]) {
  const svg = buildCard(stats, THEMES[name], updatedAt, heat);
  await writeFile(resolve(OUT_DIR, "kunquwiki-" + name + ".svg"), svg, "utf8");
  console.log("kunquwiki: wrote kunquwiki-" + name + ".svg (" + svg.length + " bytes)");
}
console.log("kunquwiki: stats source = " + sourceLabel);
console.log("kunquwiki: published = " + stats.totalPublishedEntries + ", works = " + stats.totalWorks + ", people = " + stats.totalPeople + ", troupes = " + stats.totalTroupes);
