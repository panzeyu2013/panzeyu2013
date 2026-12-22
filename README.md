<!--
  panzeyu2013 / panzeyu2013 · GitHub Profile README · v1.5
  =========================================================
  使用方法：把本文件内容粘贴到仓库 panzeyu2013/panzeyu2013 的 README.md 并 push。
  后续维护：
  1. BANNER（先留空）：想加摄影 banner 时，把图片直接放进本仓库（如 assets/banner.jpg），
     再取消注释下面这行即可（相对路径引用，无需外链图床）：
     <img src="assets/banner.jpg" width="100%" alt="banner" />
     建议：横向 1280×360+ 的自摄作品，压深色蒙版后再叠文字，与深色主题协调。
  2. 数据卡配色：改 scripts/dashboard.mjs 里的 THEMES（dark / light 两套）。
  3. GitHub Stats 数据区：dashboard/ 下明暗两张 SVG 由 scripts/dashboard.mjs 生成，
     GitHub Actions 每小时刷新（需仓库 secret METRICS_TOKEN）。
  4. 数字字体：主数字用 Sora Bold（assets/fonts/，SIL OFL 1.1），由脚本内嵌进 SVG。
  5. 顶栏头像：assets/avatar.jpg（GitHub 头像），由脚本以 base64 内嵌进 SVG。
  6. KunquWiki 数据卡：kunquwiki/ 下明暗两张 SVG 由 scripts/kunquwiki.mjs 生成，
     只读一次 GET https://kunquwiki.tompp.me/api/stats 的数据；GitHub Actions 每小时 :43 刷新（无需额外 secret）。
-->

<div align="center">

# Hi, I'm Tom 👋 · 嗨，我是 Tom

**AI 工具开发者 · 科研人 · 摄影师 · 昆曲爱好者**
*Builder of AI tools · Researcher · Photographer · Kunqu enthusiast*

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=22&duration=3000&pause=800&color=58A6FF&center=true&vCenter=true&width=620&lines=AI+Tool+Builder;Researcher+%40+Video+Understanding;Photographer;Kunqu+Wiki+Maintainer" alt="Typing SVG" />

</div>

---

## 👋 About Me · 关于我

- 🛠️ 构建 **AI 编程工具**：Agent 工具链与 Harness 生态（dsh 桌面连接管理器、Codex 账号管理、MCP 服务器、agent 记忆系统、异步任务插件）· *Building AI tooling — agent toolchains & harness ecosystem (dsh desktop session manager, Codex account manager, MCP servers, agent memory, async task plugins)*
- 🔬 做 **科研**：视频理解方向（零样本视频描述）· *Research in video understanding (zero-shot video captioning)*
- 📷 业余 **摄影师**：维护自己的影像工作流（Nikon N-RAW / NEF 处理、选片与编目）· *Amateur photographer — Nikon N-RAW / NEF workflows, photo culling & cataloging*
- 🎭 **昆曲爱好者**：维护 [KunquWiki](https://kunquwiki.tompp.me)，一个公开可协作的昆曲知识与演出信息站 · *Kunqu enthusiast — maintaining KunquWiki, an open collaborative knowledge base & performance calendar*

> **Now** · 最近在做：`KunquWiki` · `dsh-chamber` · `dsh-chamber-mcp` · `dsh-chamber-memcurio` · `Gather`

---

> 情不知所起，一往而深。—— 汤显祖《牡丹亭》
> *"Love, once begun, runs deep." — Tang Xianzu, The Peony Pavilion*

---

## 🧰 Tech Stack · 技术栈

<div align="center">

<img src="https://skillicons.dev/icons?i=cpp,ts,py,rust,swift,html,nodejs,react,nextjs,docker,git,linux,vscode" alt="Tech Stack" />

</div>

---

## 🚀 Projects · 项目

### 🤖 AI Tools · AI 工具

- [dsh-chamber](https://github.com/panzeyu2013/dsh-chamber) — DeepSeek Harness (dsh) 桌面连接管理器：多服务器 SSH / 认证 Gateway 接入，一个窗口统一导航 · *Desktop connection manager for dsh — multi-server SSH & authenticated gateway*（Swift · TypeScript）
- [dsh-chamber-mcp](https://github.com/panzeyu2013/dsh-chamber-mcp) — 按工作区注入的 MCP 服务器管理器，dsh 插件，设置界面原生管理 · *Workspace-scoped MCP server manager for dsh*（TypeScript）
- [dsh-chamber-memcurio](https://github.com/panzeyu2013/dsh-chamber-memcurio) — DeepSeek Harness 原生记忆插件（memcurio）：跨会话、按工作区隔离的持久记忆 · *Native memory plugin for dsh — workspace-scoped persistent memory across sessions*（TypeScript）
- [TaskWake](https://github.com/panzeyu2013/TaskWake) — Harness 内异步任务插件：发出即忘，完成即醒 · *Async task plugin — dispatch, defer, wake*（TypeScript）
- [sharelatex-mcp](https://github.com/panzeyu2013/sharelatex-mcp) — 自建 ShareLaTeX 的 MCP 服务器 · *MCP server for self-hosted ShareLaTeX*（Python）

### 🤝 Contributing · 贡献

- [Codex-Manager](https://github.com/panzeyu2013/Codex-Manager) — Codex CLI 账号管理与切换，本地网关转发 · *Codex CLI account manager with local gateway proxy*（Rust · fork）
- [openchamber](https://github.com/panzeyu2013/openchamber) — OpenCode AI Agent 的桌面与 Web 界面 · *Desktop & web interface for OpenCode*（TypeScript · fork）

### 🔬 Research · 科研

- [MVP](https://github.com/ZJUSCL/MVP) — CVPR 2026 · 多视角预测提升 GUI 定位 · *CVPR 2026 · Multiple View Prediction improves GUI grounding*（Python）
- [SGCap](https://github.com/panzeyu2013/SGCap) · [arXiv](https://arxiv.org/abs/2508.01270) — 零样本视频描述 SGCap 官方实现 · *Official implementation: Decoding Semantic Group for Zero-shot Video Captioning*（Python）

### 📷 Photography · 摄影

- [nraw-archive](https://github.com/panzeyu2013/nraw-archive) — Nikon N-RAW (.NEV) 转单文件 HEVC (x265 Main10) 归档 · *N-RAW to single-file HEVC archive tool*（C++）
- [nef2jpg](https://github.com/panzeyu2013/nef2jpg) — NEF → JPEG 批量转换，macOS 用尼康官方 SDK 解码 · *NEF→JPEG batch converter (Nikon official SDK)*（C++）
- [Gather](https://github.com/panzeyu2013/Gather) — 本地优先的 macOS 原生选片与编目工具，Capture One 伴侣 · *Local-first native photo culling & catalog companion for Capture One*（Swift）

### 🏫 Courses · 课程

- [CSON](https://github.com/panzeyu2013/CSON) — 计算机组成原理课程实践（Verilator + cocotb-test 仿真）· *Computer organization course practice*（fork）
- [subdivision-algorthm-for-cg-assignment](https://github.com/panzeyu2013/subdivision-algorthm-for-cg-assignment) — 计算机图形学课设：细分曲面算法 · *Subdivision algorithm (CG course assignment)*（C++）

### 🌐 Website · 网站

- [panzeyu2013.github.io](https://panzeyu2013.github.io) — 个人网站 · *Personal website*（GitHub Pages）

---

## 🎭 KunquWiki · 昆曲百科

> 昆曲，百戏之祖 —— 中国最典雅的戏曲声腔之一。
> *Kunqu, "the ancestor of a hundred operas" — China's most refined opera style.*

一个**公开可协作**的昆曲知识与演出信息站：剧目、人物、院团、剧场、演出记录。所有编辑以提案形式提交、经审核后发布，力求开放、透明、可追溯。· *An openly collaborative Kunqu knowledge & performance site — every edit proposed, reviewed, then published; open and traceable.*

<div align="center">

<a href="https://kunquwiki.tompp.me">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="kunquwiki/kunquwiki-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="kunquwiki/kunquwiki-light.svg" />
  <img src="kunquwiki/kunquwiki-light.svg" width="840" alt="KunquWiki 昆曲百科数据卡片：中英双语简介，以及已发布词条、剧目、人物、院团、演出与热门剧目、活跃城市统计" />
</picture>
</a>

<sub>数据来自 [KunquWiki 公开 API](https://kunquwiki.tompp.me/api/stats)，由 [`scripts/kunquwiki.mjs`](scripts/kunquwiki.mjs) 生成，GitHub Actions 每小时自动刷新。</sub>

</div>

- 🔗 [kunquwiki.tompp.me](https://kunquwiki.tompp.me)
- 💡 非开源 · 社区协作制 · *Not open source · community-driven*

---

## 📊 GitHub Stats · 数据

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="dashboard/dashboard-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="dashboard/dashboard-light.svg" />
  <img src="dashboard/dashboard-light.svg" width="840" alt="panzeyu2013 的 GitHub 数据面板：近一年贡献、月度活跃、语言占比、代表仓库与提交时钟" />
</picture>

<sub>数据面板由 [`scripts/dashboard.mjs`](scripts/dashboard.mjs) 生成，GitHub Actions 每小时自动刷新。</sub>

</div>

---

## 📮 Contact · 联系

📧 [1971614652@qq.com](mailto:1971614652@qq.com) · 🌐 [panzeyu2013.github.io](https://panzeyu2013.github.io) · 🐙 [github.com/panzeyu2013](https://github.com/panzeyu2013)

---

<div align="center">

<sub>Code · Camera · Kunqu —— 代码、相机与昆曲 ✨</sub>

</div>
