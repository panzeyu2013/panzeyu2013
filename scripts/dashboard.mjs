// scripts/dashboard.mjs
// Generates the profile's GitHub dashboard (dark + light SVG) from GitHub's GraphQL API.
//
// Usage: GITHUB_TOKEN=... node scripts/dashboard.mjs [login]
// Node 18+ (global fetch), no dependencies.
// Layout inspired by github.com/hexwarrior6's profile dashboard.

import { writeFile, mkdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Display face for the headline numbers (Sora Bold, SIL OFL 1.1 — see assets/fonts/).
// Embedded as a data URL because GitHub serves the SVG inside a sandboxed <img>.
const DISPLAY_FONT = (await readFile(new URL("../assets/fonts/Sora-Bold.woff2", import.meta.url))).toString("base64");

// GitHub avatar shown in the top-left badge. Embedded for the same reason as the font.
const AVATAR = (await readFile(new URL("../assets/avatar.jpg", import.meta.url))).toString("base64");

const LOGIN = process.argv[2] || process.env.DASHBOARD_USER || "panzeyu2013";
const TOKEN = process.env.GITHUB_TOKEN;
const TZ = process.env.DASHBOARD_TZ || "Asia/Shanghai";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = process.env.DASHBOARD_OUT || resolve(ROOT, "dashboard");

// Short display text for repos whose GitHub description is empty (taken from README.md).
const DESCRIPTION_FALLBACK = {
  "dsh-chamber-mcp": "按工作区注入的 MCP 服务器管理器，dsh 插件，设置界面原生管理",
  "dsh-chamber-memcurio": "DeepSeek Harness 原生记忆插件（memcurio）：跨会话、按工作区隔离的持久记忆",
};

if (!TOKEN) {
  console.error("GITHUB_TOKEN is required");
  process.exit(1);
}

const QUERY = [
  "query ($login: String!, $mergedPrs: String!) {",
  "  search(query: $mergedPrs, type: ISSUE, first: 100) {",
  "    nodes { ... on PullRequest { repository { nameWithOwner stargazerCount isPrivate } } }",
  "  }",
  "  user(login: $login) {",
  "    id",
  "    createdAt",
  "    login",
  "    starredRepositories { totalCount }",
  "    repositoriesContributedTo(contributionTypes: [COMMIT, PULL_REQUEST, ISSUE, REPOSITORY]) { totalCount }",
  "    followers { totalCount }",
  "    pullRequests { totalCount }",
  "    issues { totalCount }",
  "    repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100, orderBy: { field: STARGAZERS, direction: DESC }) {",
  "      totalCount",
  "      nodes {",
  "        name",
  "        description",
  "        stargazerCount",
  "        primaryLanguage { name }",
  "        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {",
  "          edges { size node { name } }",
  "        }",
  "      }",
  "    }",
  "    contributionsCollection {",
  "      totalCommitContributions",
  "      totalPullRequestContributions",
  "      totalIssueContributions",
  "      restrictedContributionsCount",
  "      commitContributionsByRepository(maxRepositories: 100) {",
  "        contributions { totalCount }",
  "        repository { name owner { login } isPrivate }",
  "      }",
  "      contributionCalendar {",
  "        totalContributions",
  "        weeks { contributionDays { date contributionCount } }",
  "      }",
  "    }",
  "  }",
  "}",
].join("\n");

// Default-branch commits authored by the user in the past year. Used only for aggregate
// facts (commit clock, line totals, median size); private repo names are never rendered.
const HISTORY = [
  "query ($owner: String!, $name: String!, $author: ID!, $since: GitTimestamp!, $after: String) {",
  "  repository(owner: $owner, name: $name) {",
  "    defaultBranchRef { target { ... on Commit {",
  "      history(first: 100, after: $after, since: $since, author: { id: $author }) {",
  "        pageInfo { hasNextPage endCursor }",
  "        nodes { authoredDate additions deletions messageHeadline }",
  "      }",
  "    } } }",
  "  }",
  "}",
].join("\n");

async function gql(query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: "bearer " + TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify({ query: query, variables: variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) {
    throw new Error("GraphQL error: " + JSON.stringify(json.errors || json).slice(0, 500));
  }
  return json.data;
}

async function fetchData() {
  const data = await gql(QUERY, {
    login: LOGIN,
    mergedPrs: "author:" + LOGIN + " is:pr is:merged -user:" + LOGIN,
  });
  if (!data.user) throw new Error("User not found: " + LOGIN);
  data.user.mergedPrNodes = data.search.nodes;
  return data.user;
}

async function fetchCommits(user, since) {
  const repos = user.contributionsCollection.commitContributionsByRepository.map((c) => c.repository);
  const out = [];
  const queue = repos.slice();
  const worker = async () => {
    for (let r; (r = queue.shift()); ) {
      let after = null;
      for (let page = 0; page < 40; page++) {
        let h;
        try {
          const d = await gql(HISTORY, { owner: r.owner.login, name: r.name, author: user.id, since: since, after: after });
          h = d.repository && d.repository.defaultBranchRef && d.repository.defaultBranchRef.target && d.repository.defaultBranchRef.target.history;
        } catch (e) {
          console.warn("skip " + r.owner.login + "/" + r.name + ": " + e.message.slice(0, 120));
        }
        if (!h) break;
        out.push(...h.nodes.map((c) => ({ ...c, repo: r.owner.login + "/" + r.name, private: r.isPrivate })));
        if (!h.pageInfo.hasNextPage) break;
        after = h.pageInfo.endCursor;
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  return out;
}

function summarize(u, commits) {
  const cc = u.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays);

  // Current streak counts back from the latest day; today may still be empty.
  let i = days.length - 1;
  if (i >= 0 && days[i].contributionCount === 0) i--;
  let streak = 0;
  for (; i >= 0 && days[i].contributionCount > 0; i--) streak++;
  let longest = 0;
  let run = 0;
  for (const day of days) {
    run = day.contributionCount > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  const activeDays = days.filter((day) => day.contributionCount > 0).length;

  const byMonth = new Map();
  for (const day of days) {
    const k = day.date.slice(0, 7);
    byMonth.set(k, (byMonth.get(k) || 0) + day.contributionCount);
  }
  const months = [...byMonth.entries()].slice(-12).map(([key, value]) => ({ key: key, value: value }));

  const repos = u.repositories.nodes;
  const stars = repos.reduce((s, r) => s + r.stargazerCount, 0);
  const langTotals = new Map();
  for (const r of repos) {
    for (const e of r.languages.edges) {
      langTotals.set(e.node.name, (langTotals.get(e.node.name) || 0) + e.size);
    }
  }
  const sorted = [...langTotals.entries()].sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((s, e) => s + e[1], 0) || 1;
  const langs = sorted.slice(0, 3).map(([name, v]) => ({ name: name, pct: v / total }));
  const rest = 1 - langs.reduce((s, l) => s + l.pct, 0);
  if (rest > 0.005) langs.push({ name: "Other", pct: rest });

  const commitByRepo = new Map(cc.commitContributionsByRepository.map((c) => [c.repository.name, c.contributions.totalCount]));
  const topRepos = repos
    .filter((r) => r.name.toLowerCase() !== u.login.toLowerCase() && r.stargazerCount > 0)
    .slice()
    .sort((a, b) => b.stargazerCount - a.stargazerCount || (commitByRepo.get(b.name) || 0) - (commitByRepo.get(a.name) || 0) || a.name.localeCompare(b.name))
    .slice(0, 4)
    .map((r) => ({ name: r.name, desc: r.description || DESCRIPTION_FALLBACK[r.name] || "", stars: r.stargazerCount, lang: r.primaryLanguage ? r.primaryLanguage.name : "" }));

  // Merged PRs to other people's public repos, grouped by repo, ranked by stars.
  const ext = new Map();
  for (const n of u.mergedPrNodes || []) {
    const r = n && n.repository;
    if (!r || r.isPrivate) continue;
    const e = ext.get(r.nameWithOwner) || { name: r.nameWithOwner, stars: r.stargazerCount, prs: 0 };
    e.prs++;
    ext.set(r.nameWithOwner, e);
  }
  const notable = [...ext.values()].sort((a, b) => b.stars - a.stars || b.prs - a.prs).slice(0, 4);

  const hourFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" });
  const hours = Array(24).fill(0);
  for (const c of commits) hours[Number(hourFmt.format(new Date(c.authoredDate))) % 24]++;
  const peakHour = hours.indexOf(Math.max(...hours));
  const night = [22, 23, 0, 1, 2, 3].reduce((s, h) => s + hours[h], 0);
  const byDow = Array(7).fill(0);
  for (const day of days) byDow[new Date(day.date + "T00:00:00Z").getUTCDay()] += day.contributionCount;
  const dowTotal = byDow.reduce((a, b) => a + b, 0) || 1;
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const best = days.reduce((a, b) => (b.contributionCount > a.contributionCount ? b : a), days[0]);
  const adds = commits.reduce((s, c) => s + c.additions, 0);
  const dels = commits.reduce((s, c) => s + c.deletions, 0);
  const sizes = commits.map((c) => c.additions + c.deletions).sort((a, b) => a - b);
  const median = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 0;
  const home = cc.commitContributionsByRepository
    .filter((c) => !c.repository.isPrivate && c.repository.name.toLowerCase() !== u.login.toLowerCase())
    .slice()
    .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)[0];
  const joined = new Date(u.createdAt);
  const pct = (x) => Math.round(x * 100) + "%";
  const publicCommits = cc.commitContributionsByRepository
    .filter((c) => !c.repository.isPrivate)
    .reduce((s, c) => s + c.contributions.totalCount, 0);
  const privateCommits = Math.max(0, cc.totalCommitContributions - publicCommits);

  const facts = [
    { label: "Peak hour", value: commits.length ? String(peakHour).padStart(2, "0") + ":00" : "-" },
    { label: "Night owl · 22–04", value: commits.length ? pct(night / commits.length) : "-" },
    { label: "Busiest weekday", value: weekdays[byDow.indexOf(Math.max(...byDow))] },
    { label: "Weekend share", value: pct((byDow[0] + byDow[6]) / dowTotal) },
    { label: "Best day", value: best.contributionCount + " · " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(best.date.slice(5, 7)) - 1] + " " + Number(best.date.slice(8)) },
    { label: "Lines changed", value: '<tspan fill="ADD">+' + big(adds) + "</tspan> −" + big(dels), raw: true },
    { label: "Typical commit", value: median + " lines" },
    ...(home ? [{ label: "Home base", value: home.repository.name }] : []),
    { label: "Contributed to", value: u.repositoriesContributedTo.totalCount + " repos" },
    { label: "Stars given", value: fmt(u.starredRepositories.totalCount) },
    { label: "On GitHub since", value: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][joined.getUTCMonth()] + " " + joined.getUTCFullYear() },
  ];

  return {
    login: u.login,
    hours: hours,
    peakHour: peakHour,
    commitCount: commits.length,
    facts: facts,
    topRepos: topRepos,
    notable: notable,
    contributions: cc.contributionCalendar.totalContributions,
    activeDays: activeDays,
    privateCommits: privateCommits,
    streak: streak,
    longest: longest,
    grid: [
      { label: "Commits", value: cc.totalCommitContributions },
      { label: "Pull requests", value: cc.totalPullRequestContributions },
      { label: "Issues", value: cc.totalIssueContributions },
      { label: "Stars earned", value: stars },
      { label: "Public repos", value: u.repositories.totalCount },
      { label: "Followers", value: u.followers.totalCount },
    ],
    months: months,
    langs: langs,
  };
}

// ---------------------------------------------------------------------------
// Helpers

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n) => Number(n).toLocaleString("en-US");
const big = (n) => {
  if (n >= 1e6) return (n / 1e6).toFixed(2).replace(/0+$/, "").replace(/\.$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
};
const short = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "") + "k" : String(n));
// Rough text width in px: CJK glyphs are ~1em, Latin ~0.56em.
const textW = (s, size) => [...s].reduce((w, c) => w + (/[\u2E80-\uFFFF]/.test(c) ? 1 : 0.56) * size, 0);
function clip(s, size, max) {
  s = String(s).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/\s+/g, " ").trim();
  if (textW(s, size) <= max) return s;
  let out = "";
  for (const c of s) {
    if (textW(out + c + "…", size) > max) break;
    out += c;
  }
  return out.trimEnd() + "…";
}

// 24x24 line icons, drawn at 14px next to the fun-fact labels.
const FACT_ICONS = {
  "Peak hour": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  "Night owl · 22–04": '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  "Busiest weekday": '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10.5h16M8 3.5v4M16 3.5v4"/>',
  "Weekend share": '<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M8 3.5v5M16 3.5v5M4 12h16"/>',
  "Best day": '<path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a3 3 0 0 0 3 3M16 6h3a3 3 0 0 1-3 3M12 13v4M8.5 20h7"/>',
  "Lines changed": '<path d="M5 8h14M5 16h14M8 5v6M16 13v6"/>',
  "Typical commit": '<circle cx="12" cy="12" r="4"/><path d="M2.5 12h5.5M16 12h5.5"/>',
  "Home base": '<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5"/>',
  "Contributed to": '<circle cx="6" cy="5.5" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M6 8v4a2 2 0 0 0 2 2h8v2"/>',
  "Stars given": '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z"/>',
  "On GitHub since": '<path d="M4 20V5M4 5h13l-2.5 4L17 13H4"/>',
};

// GitHub-ish themes: the dark one matches the README's #0d1117, the light one GitHub light.
const THEMES = {
  dark: {
    bg: "#0d1117", line: "#1f2a37", text: "#e6edf3", muted: "#8b949e", faint: "#6e7681",
    accent: "#58a6ff", bar: "#22384e",
    langs: ["#58a6ff", "#bc8cff", "#3fb950", "#30363d"],
  },
  light: {
    bg: "#ffffff", line: "#d8dee4", text: "#1f2328", muted: "#59636e", faint: "#818b98",
    accent: "#0969da", bar: "#c8daf1",
    langs: ["#0969da", "#8250df", "#1a7f37", "#d0d7de"],
  },
};

// ---------------------------------------------------------------------------
// Render

function render(d, t, updated) {
  const W = 840, H = 500;
  const LX = 24, LR = 298;      // left column: contributions + languages
  const RX = 324, R = 574;      // middle column: repos + notable contributions
  const FX = 600, FR = 816;     // right column: commit clock + fun facts
  const o = [];
  const fontAttr = "font-family=\"system-ui, -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif\"";
  const num = "style=\"font-variant-numeric: tabular-nums\"";
  const display = "font-family=\"'Sora', system-ui, sans-serif\"";

  function text(x, y, inner, opt) {
    opt = opt || {};
    const size = opt.size == null ? 11 : opt.size;
    const fill = opt.fill || t.muted;
    const anchor = opt.anchor || "start";
    const weight = opt.weight == null ? 400 : opt.weight;
    const extra = opt.extra || "";
    o.push('<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="' + weight + '" fill="' + fill + '" text-anchor="' + anchor + '" ' + extra + '>' + inner + '</text>');
  }
  function hline(x1, x2, y) {
    o.push('<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '" stroke="' + t.line + '"/>');
  }

  o.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" ' + fontAttr + ' role="img" aria-label="' + esc(d.login) + ' GitHub dashboard">');
  o.push('<title>' + esc(d.login) + ' · GitHub dashboard</title>');
  o.push('<defs><style>@font-face{font-family:"Sora";font-style:normal;font-weight:700;src:url(data:font/woff2;base64,' + DISPLAY_FONT + ') format("woff2");}</style><clipPath id="avatar-clip"><rect x="24" y="12" width="26" height="26" rx="8"/></clipPath></defs>');
  o.push('<rect x="0.5" y="0.5" width="' + (W - 1) + '" height="' + (H - 1) + '" rx="14" fill="' + t.bg + '" stroke="' + t.line + '"/>');

  // Header. Everything sits on the header band's centreline (y = 25).
  o.push('<image href="data:image/jpeg;base64,' + AVATAR + '" x="24" y="12" width="26" height="26" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar-clip)"/>');
  o.push('<rect x="24" y="12" width="26" height="26" rx="8" fill="none" stroke="' + t.line + '"/>');
  text(58, 30, '<tspan font-weight="600" fill="' + t.text + '">' + esc(d.login) + '</tspan><tspan fill="' + t.muted + '">  /  GitHub dashboard</tspan>', { size: 13.5, fill: t.muted });
  text(FR, 29, "Updated " + updated, { size: 11, fill: t.faint, anchor: "end" });
  hline(LX, FR, 50);
  for (const x of [(LR + RX) / 2, (R + FX) / 2]) {
    o.push('<line x1="' + x + '" y1="64" x2="' + x + '" y2="460" stroke="' + t.line + '"/>');
  }

  // ---- Left column: the headline numbers --------------------------------
  text(LX, 76, "Contributions in the past year");
  text(LX - 1, 118, fmt(d.contributions), { size: 46, weight: 700, fill: t.accent, extra: display });
  text(LX, 137, d.activeDays + " active days" + (d.privateCommits > 0 ? " · incl. private" : ""), { fill: t.faint });

  [["Current streak", d.streak], ["Longest streak", d.longest]].forEach(([k, v], j) => {
    const y = 84 + j * 34;
    text(LR, y, k, { anchor: "end" });
    text(LR, y + 18, fmt(v) + '<tspan font-size="11" font-family="system-ui, sans-serif" fill="' + t.faint + '"> d</tspan>', { size: 16.5, weight: 700, fill: t.text, anchor: "end", extra: display });
  });
  hline(LX, LR, 154);

  const cw = (LR - LX) / 3;
  d.grid.forEach((s, idx) => {
    const col = idx % 3, row = Math.floor(idx / 3);
    const x = LX + col * cw + (col ? 12 : 0), y = 176 + row * 46;
    if (col) o.push('<line x1="' + (LX + col * cw) + '" y1="' + (y - 11) + '" x2="' + (LX + col * cw) + '" y2="' + (y + 20) + '" stroke="' + t.line + '"/>');
    text(x, y, esc(s.label));
    text(x, y + 20, fmt(s.value), { size: 18.5, weight: 700, fill: t.text, extra: display });
  });
  hline(LX, LR, 258);

  text(LX, 280, "Monthly activity");
  const bTop = 292, bH = 48, n = d.months.length, gap = 5;
  const bw = (LR - LX - gap * (n - 1)) / n;
  const mMax = Math.max(1, ...d.months.map((m) => m.value));
  d.months.forEach((m, idx) => {
    const h = m.value ? Math.max(2, (m.value / mMax) * bH) : 1;
    const x = LX + idx * (bw + gap);
    o.push('<rect x="' + x.toFixed(2) + '" y="' + (bTop + bH - h).toFixed(2) + '" width="' + bw.toFixed(2) + '" height="' + h.toFixed(2) + '" rx="2" fill="' + (idx === n - 1 ? t.accent : t.bar) + '"><title>' + m.key + ': ' + m.value + '</title></rect>');
    text((x + bw / 2).toFixed(2), bTop + bH + 13, MONTHS[Number(m.key.slice(5)) - 1][0], { size: 9.5, fill: t.faint, anchor: "middle" });
  });
  hline(LX, LR, 370);

  text(LX, 392, "Top languages · public repos");
  const by = 402, bwid = LR - LX;
  o.push('<clipPath id="langbar"><rect x="' + LX + '" y="' + by + '" width="' + bwid + '" height="6" rx="3"/></clipPath><g clip-path="url(#langbar)">');
  let bx = LX;
  d.langs.forEach((l, i) => {
    o.push('<rect x="' + bx.toFixed(2) + '" y="' + by + '" width="' + (l.pct * bwid).toFixed(2) + '" height="6" fill="' + t.langs[i] + '"/>');
    bx += l.pct * bwid;
  });
  o.push("</g>");
  d.langs.forEach((l, i) => {
    const x = LX + (i % 2) * (bwid / 2 + 6), y = by + 26 + Math.floor(i / 2) * 17;
    const colR = i % 2 ? LR : LX + bwid / 2 - 6;
    o.push('<rect x="' + x + '" y="' + (y - 7) + '" width="7" height="7" rx="1.5" fill="' + t.langs[i] + '"/>');
    text(x + 12, y, esc(l.name), { size: 11, fill: t.text });
    text(colR, y, (l.pct * 100).toFixed(0) + "%", { size: 11, fill: t.faint, anchor: "end", extra: num });
  });

  // ---- Middle column: repositories ---------------------------------------
  const RW = R - RX;
  const starCount = (y, v) => {
    text(R, y, '<tspan fill="' + t.accent + '" font-size="10.5">★</tspan> ' + short(v), { size: 11.5, fill: t.text, anchor: "end", extra: num });
  };

  text(RX, 76, "Top repositories");
  text(R, 76, "by stars", { fill: t.faint, anchor: "end" });
  d.topRepos.forEach((r, i) => {
    const y = 100 + i * 39;
    text(RX, y, esc(clip(r.name, 12.5, RW - 60)), { size: 12.5, weight: 600, fill: t.text });
    starCount(y, r.stars);
    const sub = [r.lang, r.desc].filter(Boolean).join(" · ");
    text(RX, y + 16, esc(clip(sub, 10.5, RW)), { size: 10.5, fill: t.faint });
  });
  hline(RX, R, 252);

  text(RX, 278, "Notable contributions");
  text(R, 278, "merged PRs", { fill: t.faint, anchor: "end" });
  if (!d.notable.length) text(RX, 302, "No merged PRs to other repos yet", { fill: t.faint });
  d.notable.forEach((r, i) => {
    const y = 302 + i * 39;
    const parts = r.name.split("/");
    const owner = parts[0], name = parts.slice(1).join("/");
    const ownerTxt = clip(owner, 12.5, RW * 0.45);
    text(RX, y, '<tspan fill="' + t.muted + '" font-weight="400">' + esc(ownerTxt) + '/</tspan>' + esc(clip(name, 12.5, RW - 60 - textW(ownerTxt + "/", 12.5))), { size: 12.5, weight: 600, fill: t.text });
    starCount(y, r.stars);
    text(RX, y + 16, r.prs + " merged PR" + (r.prs > 1 ? "s" : ""), { size: 10.5, fill: t.faint });
  });

  // ---- Right column: commit clock + fun facts ----------------------------
  text(FX, 76, "Commit clock");
  text(FR, 76, fmt(d.commitCount) + " commits", { fill: t.faint, anchor: "end" });
  const cTop = 88, cH = 34, cg = 2;
  const cbw = (FR - FX - cg * 23) / 24;
  const hMax = Math.max(1, ...d.hours);
  d.hours.forEach((v, h) => {
    const bh = v ? Math.max(2, (v / hMax) * cH) : 1;
    const x = FX + h * (cbw + cg);
    o.push('<rect x="' + x.toFixed(2) + '" y="' + (cTop + cH - bh).toFixed(2) + '" width="' + cbw.toFixed(2) + '" height="' + bh.toFixed(2) + '" rx="1.5" fill="' + (h === d.peakHour ? t.accent : t.bar) + '"><title>' + h + ':00 · ' + v + '</title></rect>');
  });
  [0, 6, 12, 18].forEach((h) => text((FX + h * (cbw + cg)).toFixed(2), cTop + cH + 13, String(h).padStart(2, "0"), { size: 9.5, fill: t.faint }));
  text(FR, cTop + cH + 13, "24", { size: 9.5, fill: t.faint, anchor: "end" });
  hline(FX, FR, 154);

  text(FX, 176, "Fun facts");
  const rows = d.facts.slice(0, 11);
  const rTop = 200, rEnd = 452;
  const rStep = rows.length > 1 ? (rEnd - rTop) / (rows.length - 1) : 0;
  rows.forEach((f, i) => {
    const y = rTop + i * rStep;
    const icon = FACT_ICONS[f.label];
    if (icon) o.push('<g transform="translate(' + (FX - 1) + ' ' + (y - 11) + ') scale(' + (14 / 24).toFixed(4) + ')" fill="none" stroke="' + t.faint + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + icon + '</g>');
    text(FX + (icon ? 17 : 0), y, esc(f.label), { size: 11 });
    const v = f.raw ? f.value.replace("ADD", t.accent) : esc(clip(f.value, 12, FR - FX - 96));
    text(FR, y, v, { size: 12, weight: 600, fill: t.text, anchor: "end", extra: num });
  });

  // Footer.
  hline(LX, FR, 466);
  text(LX, 484, "Auto-generated from GitHub GraphQL · updated hourly", { size: 10.5, fill: t.faint });
  text(FR, 484, "github.com/" + d.login, { size: 10.5, fill: t.faint, anchor: "end" });

  o.push("</svg>");
  return o.join("\n");
}

// ---------------------------------------------------------------------------
// Main

const user = await fetchData();
const days = user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
const since = days.length ? days[0].date + "T00:00:00Z" : new Date(Date.now() - 365 * 864e5).toISOString();
const commits = await fetchCommits(user, since);
const data = summarize(user, commits);
const updated = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

await mkdir(OUT_DIR, { recursive: true });
for (const [name, theme] of Object.entries(THEMES)) {
  const file = resolve(OUT_DIR, "dashboard-" + name + ".svg");
  await writeFile(file, render(data, theme, updated) + "\n");
  console.log("wrote " + file);
}
