# KunquWiki 数据卡字体

这些是用 Google Fonts 的 `text=` 接口做过字形子集化的 WOFF2，只包含当前卡片实际用到的字（以及当前 topWorks / topCities 的全部名称，共约 240 个字符）。由 `scripts/kunquwiki.mjs` base64 内嵌到 SVG，保证 GitHub 的 `<img>` 沙箱里也能稳定显示。

| 文件 | 字体 | 用途 |
|---|---|---|
| `Inter-var.woff2` | Inter（variable 100–900） | 英文正文、英文标签 |
| `NotoSansSC-var.woff2` | Noto Sans SC（variable 400–600） | 中文正文、小标题 |
| `NotoSerifSC-600.woff2` | Noto Serif SC 600 | 「昆曲，百戏之祖。」衬线标题 |
| `JetBrainsMono-var.woff2` | JetBrains Mono（variable 400–500） | 等宽英文微标签、UPDATED |

各字体的 SIL OFL 1.1 许可证在对应的 `OFL-*.txt`。

子集之外的字形会回退到系统字体。如果卡片文案变了、出现了新汉字，可以重新向 Google Fonts 取子集；正文的中文目前由 Noto Sans SC 负责，标题由 Noto Serif SC 负责。
