<!--
  panzeyu2013 / panzeyu2013 · GitHub Profile README · v1.2
  =========================================================
  使用方法：把本文件内容粘贴到仓库 panzeyu2013/panzeyu2013 的 README.md 并 push。
  后续维护：
  1. BANNER（先留空）：想加摄影 banner 时，把图片直接放进本仓库（如 assets/banner.jpg），
     再取消注释下面这行即可（相对路径引用，无需外链图床）：
     <img src="assets/banner.jpg" width="100%" alt="banner" />
     建议：横向 1280×360+ 的自摄作品，压深色蒙版后再叠文字，与深色主题协调。
  2. 数据卡颜色：title_color / icon_color / text_color / bg_color 可自行微调。
  3. 二期升级：明暗双主题（<picture> + prefers-color-scheme），见文末注释。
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

- 📊 **3100+** 词条 · **369** 剧目 · **439** 人物 · **14** 院团 · *3100+ entries · 369 plays · 439 people · 14 troupes*
- 🔗 https://kunquwiki.tompp.me
- 💡 非开源 · 社区协作制 · *Not open source · community-driven*

---

## 📊 GitHub Stats · 数据

<div align="center">

<img src="https://github-stats-extended.vercel.app/api?username=panzeyu2013&show_icons=true&theme=dark&hide_border=true&bg_color=0d1117&title_color=58a6ff&icon_color=58a6ff&text_color=c9d1d9&card_width=450&line_height=20&show=prs_merged,prs_merged_percentage,all_time_contribs" alt="GitHub Stats" />

<img src="https://github-stats-extended.vercel.app/api/top-langs/?username=panzeyu2013&layout=compact&langs_count=8&theme=dark&hide_border=true&bg_color=0d1117&title_color=58a6ff&text_color=c9d1d9&card_width=420" alt="Top Languages" /> <img src="https://streak-stats.demolab.com/?user=panzeyu2013&theme=github-dark-blue&hide_border=true&background=0d1117&card_width=420&card_height=190" alt="GitHub Streak" />

</div>

<!--
  二期增强（README 内容稳定后再启用，上线前请核对组件官方文档的最新部署地址）：
  - 成就奖杯：https://github-profile-trophy.vercel.app/?username=panzeyu2013&theme=onedark&no-bg=true&no-frame=true
  - 活动图：github-readme-activity-graph（github-dark 主题）
  - 明暗双主题：用 <picture> + prefers-color-scheme 为每张卡提供深浅两套 URL
-->

---

## 📮 Contact · 联系

📧 [1971614652@qq.com](mailto:1971614652@qq.com) · 🌐 [panzeyu2013.github.io](https://panzeyu2013.github.io) · 🐙 [github.com/panzeyu2013](https://github.com/panzeyu2013)

---

<div align="center">

<sub>Code · Camera · Kunqu —— 代码、相机与昆曲 ✨</sub>

</div>
