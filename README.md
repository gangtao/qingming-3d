# 三维《清明上河图》：同一份提示词，不同模型的输出

用 three.js 把北宋张择端的《清明上河图》做成可以拖动浏览的三维长卷，每个人物、牲口、车船都会动。这个仓库用来比较不同模型拿到同一份提示词后的输出。

**在线对照：<https://gangtao.github.io/qingming-3d/>**

## 目录

- [仓库里有什么](#仓库里有什么)
- [各版本一览](#各版本一览)
- [全卷全景](#全卷全景)
- [对照数据](#对照数据)
- [各版本是怎么做出来的](#各版本是怎么做出来的)
- [发布前做过的修复](#发布前做过的修复)
- [怎么看](#怎么看)
- [素材和许可](#素材和许可)

## 仓库里有什么

- [`PROMPT.md`](PROMPT.md)：给模型的提示词。它是事后把多轮版八轮对话的要求合成的一份。2026-12-18 在“每个人物都会动”下补了两条：行人互相避让、船沿河真的航行，因为这是各版本最常见的两个问题。此前收录的版本用的都是补充前的提示词（见 git 历史）。2026-12-22 删掉了“慢工出细活：不赶时间”，因为它没有给出可以判断的完成标准，并在末尾加了三条“完成标准”；此前收录的版本用的都是改动前的提示词。
- [`ref/`](ref/)：原画参照图（故宫本全卷）。`overview.jpg` 是全卷缩略，`tile-01.jpg` 到 `tile-16.jpg` 从卷首（最右）排到卷尾（最左）。
- 每个版本一个目录，里面至少有一个能直接打开的 `index.html`，外加源码和 `preview/` 截图。
- `index.html`：在线对照页的首页。

## 各版本一览

| 目录 | 模型 | 生成方式 | 轮数 | 发布前有无修复 |
| --- | --- | --- | ---: | --- |
| [`fable-5.2/`](fable-5.2/) | Claude Fable 5.2 | 有人反馈的多轮对话，逐步改成 | 8 | 无 |
| [`fable-5.2-ink/`](fable-5.2-ink/) | Claude Fable 5.2 | 在多轮版基础上继续按反馈改进：白描淡彩画风、船只航行、更贴近原画 | 8 + 后续多轮 | 无 |
| [`fable-5.2-oneshot/`](fable-5.2-oneshot/) | Claude Fable 5.2 | 独立子任务，有运行环境，自己截图自查 | 1 | 无 |
| [`fable-5.2-max/`](fable-5.2-max/) | Claude Fable 5.2（max） | Claude Code 主会话，推理强度 max，有运行环境，自己截图自查 | 1 | 无 |
| [`opus-5.5/`](opus-5.5/) | Claude Opus 5.5 | 独立子任务，有运行环境，自己截图自查 | 1 | 无 |
| [`opus-5.6/`](opus-5.6/) | Claude Opus 5.6 | 独立子任务，有运行环境，自己截图并写脚本自查 | 1 | 无 |
| [`opus-5.6-max/`](opus-5.6-max/) | Claude Opus 5.6（max） | 独立子任务，推理强度 max，有运行环境，自己截图并写脚本自查 | 1 | 无 |
| [`sonnet-5.5/`](sonnet-5.5/) | Claude Sonnet 5.5 | 独立子任务，有运行环境，自己截图自查 | 1 | 无 |
| [`haiku-5.5/`](haiku-5.5/) | Claude Haiku 5.5 | 独立子任务，有运行环境，自己截图自查 | 1 | 无 |
| [`gpt-6-astra/`](gpt-6-astra/) | GPT-6 Astra | Codex CLI，额度中断后在原会话续跑 | 1（续跑一次） | 有，两处渲染修复 |
| [`gpt-6-2-astra/`](gpt-6-2-astra/) | GPT-6.2 Astra | Codex 参照原画分图布景，用 Chrome 离线截图自查 | 1 | 无 |
| [`gpt-6-3-astra/`](gpt-6-3-astra/) | GPT-6.3 Astra | Codex 按合并提示词独立建模，Chrome 断网截图自查 | 1 | 无 |
| [`gpt-6-3-astra-xhigh/`](gpt-6-3-astra-xhigh/) | GPT-6.3 Astra（xhigh） | Codex 按同一份提示词和原画重新建模，Chrome 断网检查 | 1 | 无 |
| [`gpt-6-3-astra-ultra/`](gpt-6-3-astra-ultra/) | GPT-6.3 Astra（ultra） | Codex 依据十六张分图独立重建，Chrome 断网检查桌面与模拟触屏 | 1（续跑两次） | 无 |
| [`gpt-6-3-astra-ultra-motion/`](gpt-6-3-astra-ultra-motion/) | GPT-6.3 Astra（ultra 动态版） | 在 ultra 版基础上改进行人和舟车的运动，增加全景缩放 | 1 + 3 次反馈 | 无 |
| [`gemini-4-hydrogen/`](gemini-4-hydrogen/) | Gemini 4 Hydrogen | Google AI Studio 应用构建，有运行环境，自己截图自查 | 1 | 无 |
| [`gemini-4-carbon/`](gemini-4-carbon/) | Gemini 4 Carbon | Google AI Studio 应用构建，有运行环境 | 1 | 无（单页由它的构建脚本重新打包） |
| [`deepseek/`](deepseek/) | DeepSeek（网页版，版本号不详） | chat.deepseek.com 对话，没有运行环境 | 13 | 有，补一个缺失的几何体 |
| [`deepseek-v4.1-flash/`](deepseek-v4.1-flash/) | DeepSeek V4.1 Flash | WorkBuddy AI 会话，有运行环境，自己构建并用无头 Chrome 截图自查 | 1 | 无 |
| [`hy4-flash/`](hy4-flash/) | Hy4 Flash | WorkBuddy AI 会话，有运行环境，自己构建并用无头 Chrome 截图自查 | 1 | 无 |
| [`qwen4-max/`](qwen4-max/) | Qwen4-Max | WorkBuddy AI 会话，有运行环境，自己构建并用无头 Chrome 截图自查 | 1 | 无 |
| [`kimi-k3.2-flash/`](kimi-k3.2-flash/) | Kimi K3.2 Flash | WorkBuddy AI 会话，有运行环境，自己构建并用无头 Chrome 截图自查 | 1 | 无 |

比较时请留意条件并不完全对等：

- `fable-5.2/` 经八轮对话逐步完成。`fable-5.2-ink/` 和 `gpt-6-3-astra-ultra-motion/` 分别在多轮版和 ultra 版基础上按反馈继续改进。比较一轮生成的结果时，请看 Fable 的一次性版和 Astra 的 ultra 原版。
- Claude 的四个一轮版、各 Astra 版、两个 Gemini 版、DeepSeek V4.1 Flash、Hy4 Flash、Qwen4-Max 和 Kimi K3.2 Flash 有运行环境，可以自己构建、改错；网页版 DeepSeek 只能在对话里写代码，不能运行。
- `fable-5.2-max/` 也是一轮生成，同样有运行环境，和一次性版用的是同一个模型。差别在运行方式：它是在 Claude Code 主会话里以 max 推理强度做的，用时和 token 都多出很多（见[对照数据](#对照数据)）。
- `opus-5.6/` 和 Claude 的四个一轮版做法相同，但用的是 2026-12-18 补充后的提示词，多了行人避让和船只航行两条要求，任务说明也要求它用脚本检查这两条。和 Opus 5.5 比较时，这两方面的差别有一部分来自提示词。
- `opus-5.6-max/` 和 `opus-5.6/` 的模型、提示词、素材相同，任务说明除目录名外一字不差，差别只在推理强度：前者设为 max，后者是默认强度。两版各只做了一次，差别里也有偶然的成分。任务说明里有“慢工出细活，不赶时间，发现不好就改”，没有给停止标准：默认强度那版 2 小时 20 分停下，max 版 25 小时才停下。
- DeepSeek 打不开参照图的 GitHub 链接，全卷图是后来在对话里另外附上的。
- DeepSeek V4.1 Flash 是同一个模型在 WorkBuddy AI 里做的，和网页版 DeepSeek 的差别在运行环境，不是模型版本的新旧对比。它直接复用了仓库里已有的 three.js r128、霞鹜文楷完整字库和 `ref/overview.jpg`，字体没有做子集。
- Hy4 Flash 也在 WorkBuddy AI 里做，同样复用仓库里已有的 three.js 和字体。它按原画的阅读方向布置场景（左边城门、右边郊野），缩略图不用翻转。
- Qwen4-Max 同样在 WorkBuddy AI 里做、复用仓库素材，也按原画方向布置（左城门、右郊野）。它给每艘摇橹的船配了可见的船工，补上了前两版“摇橹船没有船工”的缺项；这一版不在免费期内，实际扣了信用点（见[对照数据](#对照数据)）。
- Kimi K3.2 Flash 也在 WorkBuddy AI 里做，只读 `PROMPT.md` 和 `ref/`，没有读其他版本的代码。它复用仓库里的 three.js r128 和 `ref/overview.jpg`，字体另做了子集（248 KB）。方向与 Qwen4-Max 一致（左城门、右郊野，缩略图不翻转）。它自带 38 项离线自查，全部通过后才发布；会话记录里实际扣费信用点为 0（见[对照数据](#对照数据)）。

## 全卷全景

除另有标注的界面截图外，全景采用统一机位，斜俯 20 度，视场 30 度，正对卷心，拉远到刚好装下各自整卷的宽度。

**Fable 5.2 多轮版**

[![Fable 5.2 多轮版 全卷全景](fable-5.2/preview/panorama.jpg)](fable-5.2/)

**Fable 5.2 多轮版（白描改进版，界面截图，非同一机位）**

[![Fable 5.2 白描改进版 全卷](fable-5.2-ink/preview/all.jpg)](fable-5.2-ink/)

**Fable 5.2（一次性）**

[![Fable 5.2（一次性） 全卷全景](fable-5.2-oneshot/preview/panorama.jpg)](fable-5.2-oneshot/)

**Fable 5.2（max）**

[![Fable 5.2（max）全卷全景](fable-5.2-max/preview/panorama.jpg)](fable-5.2-max/)

**Opus 5.5**

[![Opus 5.5 全卷全景](opus-5.5/preview/panorama.jpg)](opus-5.5/)

**Opus 5.6**

[![Opus 5.6 全卷全景](opus-5.6/preview/panorama.jpg)](opus-5.6/)

**Opus 5.6（max）**

[![Opus 5.6（max）全卷全景](opus-5.6-max/preview/panorama.jpg)](opus-5.6-max/)

**Sonnet 5.5**

[![Sonnet 5.5 全卷全景](sonnet-5.5/preview/panorama.jpg)](sonnet-5.5/)

**Haiku 5.5**

[![Haiku 5.5 全卷全景](haiku-5.5/preview/panorama.jpg)](haiku-5.5/)

**GPT-6 Astra**

[![GPT-6 Astra 全卷全景](gpt-6-astra/preview/panorama.jpg)](gpt-6-astra/)

**GPT-6.3 Astra（xhigh）**

[![GPT-6.3 Astra（xhigh）全卷全景](gpt-6-3-astra-xhigh/preview/panorama.jpg)](gpt-6-3-astra-xhigh/)

**GPT-6.3 Astra（ultra）**

[![GPT-6.3 Astra（ultra）全卷全景](gpt-6-3-astra-ultra/preview/panorama.jpg)](gpt-6-3-astra-ultra/)

**GPT-6.3 Astra（ultra 动态版）**

[![GPT-6.3 Astra（ultra 动态版）全卷全景](gpt-6-3-astra-ultra-motion/preview/comparison.jpg)](gpt-6-3-astra-ultra-motion/)

**Gemini 4 Hydrogen**

[![Gemini 4 Hydrogen 全卷全景](gemini-4-hydrogen/preview/panorama.jpg)](gemini-4-hydrogen/)

**Gemini 4 Carbon**

[![Gemini 4 Carbon 全卷全景](gemini-4-carbon/preview/panorama.jpg)](gemini-4-carbon/)

**DeepSeek**

[![DeepSeek 全卷全景](deepseek/preview/panorama.jpg)](deepseek/)

**DeepSeek V4.1 Flash**

[![DeepSeek V4.1 Flash 全卷全景](deepseek-v4.1-flash/preview/panorama.jpg)](deepseek-v4.1-flash/)

**Hy4 Flash**

[![Hy4 Flash 全卷全景](hy4-flash/preview/panorama.jpg)](hy4-flash/)

**Qwen4-Max**

[![Qwen4-Max 全卷全景](qwen4-max/preview/panorama.jpg)](qwen4-max/)

**Kimi K3.2 Flash**

[![Kimi K3.2 Flash 全卷全景](kimi-k3.2-flash/preview/panorama.jpg)](kimi-k3.2-flash/)

截图说明：

- 为避开各版缩放上限和远景雾的影响，统一机位的截图用无头浏览器加载各版场景，另设镜头并关闭远景雾。场景本身没有改动。Opus 页面上叠的那层绢纹照原样叠回。
- ultra 动态版也可以在页面内直接缩放至全卷。[界面截图](gpt-6-3-astra-ultra-motion/preview/panorama.jpg)保留了操作面板，俯角与上方对照图不同。
- 观看方向取各版页面默认的方向。Haiku 和两版 DeepSeek 的场景里卷首（郊野）在左、城门在右，和原画左右相反，这是它们本来的布局。Hy4 Flash、Qwen4-Max 和 Kimi K3.2 Flash 则把城门放在左、郊野放在右，和原画全卷缩略图一致。
- 各版场景的进深不同，图片按各自内容裁掉了上下的空地，所以高度不一样。
- 多轮版平时只显示镜头附近的分块，截图时把全部分块都显示了出来。
- 软件渲染下 Gemini 两版会自己关掉阴影和抗锯齿。

## 对照数据

### 规模

| 版本 | 人物 | 牲口 | 船 | 建筑 | 数字来源 |
| --- | ---: | ---: | ---: | ---: | --- |
| Fable 5.2（一次性） | 1012 | 62 | 28 | 307 | 模型自报 |
| Fable 5.2（max） | 1152 | 75 | 34 | 98 | 页面实测 |
| Opus 5.5 | 1149 | 143 | 23 | 137 | 模型自报 |
| Opus 5.6 | 1165 | 88 | 25 | 145 | 页面实测 |
| Opus 5.6（max） | 1408 | 67 | 31 | 80 | 页面实测 |
| Sonnet 5.5 | 756 | 66 | 22 | 409 | 模型自报 |
| Haiku 5.5 | 375 | 17 | 12 | 72 | 模型自报 |
| GPT-6 Astra | 695 | 27 | 22 | 67 | 模型自报 |
| GPT-6.3 Astra（xhigh） | 1004 | 40 | 21 | 91 | 页面实测 |
| GPT-6.3 Astra（ultra） | 1328 | 47 | 22 | 100 | 页面实测 |
| GPT-6.3 Astra（ultra 动态版） | 1522 | 49 | 22 | 100 | 页面实测 |
| Gemini 4 Hydrogen | 329 | 32 | 17 | 43 | 页面实测 |
| Gemini 4 Carbon | 607 | 29 | 17 | 44 | 页面实测 |
| DeepSeek | 148 | 9 | 6 | 29 | 页面实测 |
| DeepSeek V4.1 Flash | 1045 | 79 | 16 | 132 | 页面实测 |
| Hy4 Flash | 801 | 70 | 15 | 90 | 页面实测 |
| Qwen4-Max | 763 | 74 | 15 | 70 | 页面实测 |
| Kimi K3.2 Flash | 1144 | 100 | 25 | 54 | 页面实测 |

- “模型自报”是各模型完成时自己汇报的数字，没有逐项核对。
- Opus 5.6 两版的数字从各自页面里的统计接口读出，收录时另行打开页面读过一次，结果一致。
- 其余“页面实测”是在页面里数的（DeepSeek 用修复后的页面）：加载时创建人物、牲口、船和房屋的函数各被调用了多少次。细分见各自目录的说明。
- 多轮版 `fable-5.2/` 没有统计。

### Token 和用时

| 版本 | 实际模型 | 模型调用 | 工具调用 | 输出 | 新输入 | 缓存读取 | 合计 | 用时 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Fable 5.2（一次性） | `claude-fable-5-2` | 66 | 99 | 332,792 | 1,185,516 | 11,651,722 | 13,170,030 | 约 67 分钟 |
| Fable 5.2（max） | `claude-fable-5-2` | 429 | 522 | 1,300,890 | 2,877,935 | 151,250,659 | 155,429,484 | 约 4 小时 7 分 |
| Opus 5.5 | `claude-opus-5-5` | 80 | 122 | 248,004 | 994,829 | 13,424,698 | 14,667,531 | 约 54 分钟 |
| Opus 5.6 | Claude Opus 5.6 | 92 | 165 | 352,633 | 1,006,045 | 20,334,488 | 21,693,166 | 约 2 小时 20 分 |
| Opus 5.6（max） | Claude Opus 5.6 | 1,800 | 2,965 | 3,279,047 | 20,253,151 | 403,333,319 | 426,865,517 | 约 25 小时 22 分 |
| Sonnet 5.5 | `claude-sonnet-5-5` | 44 | 67 | 198,409 | 385,819 | 9,512,834 | 10,097,062 | 约 31 分钟 |
| Haiku 5.5 | `claude-haiku-5-5` | 36 | 47 | 171,928 | 332,063 | 7,137,262 | 7,641,253 | 约 16 分钟 |
| GPT-6 Astra | `gpt-6-astra` | 29 | 28 | 42,566 | 79,081 | 2,442,880 | 2,564,527 | 约 12 分钟 |
| GPT-6.3 Astra（ultra） | `gpt-6.3-astra` | 242 | 228 | 125,618 | 624,071 | 22,645,504 | 23,395,193 | 28 分 46 秒 |
| GPT-6.3 Astra（ultra 动态版，仅后续改进） | `gpt-6.3-astra` | 237 | 218 | 103,703 | 885,654 | 32,409,199 | 33,398,556 | 3 小时 9 分 42 秒（含工具等待） |
| Gemini 4 Hydrogen | `gemini-4-hydrogen` | 不详 | 不详 | 不详 | 不详 | — | 不详 | 7 分 21 秒（页面显示） |
| Gemini 4 Carbon | `gemini-4-carbon` | 不详 | 不详 | 不详 | 不详 | — | 不详 | 50 分 9 秒（页面显示） |
| DeepSeek | 不详（网页版） | 14 | 0 | 不详 | 不详 | — | 不详 | 不详 |
| DeepSeek V4.1 Flash | `deepseek-v4.1-flash` | 119 | 148 | 188,485 | 293,593 | 18,580,736 | 19,062,814 | 28 分 53 秒 |
| Hy4 Flash | `hy4-flash-free` | 90 | 97 | 71,160 | 221,049 | 16,020,736 | 16,312,945 | 18 分 16 秒 |
| Qwen4-Max | `qwen4-max` | 49 | 78 | 60,623 | 158,194 | 5,678,848 | 5,897,665 | 16 分 31 秒 |
| Kimi K3.2 Flash | `kimi-k3.2-flash` | 316 | 574 | 571,764 | 1,602,725 | 45,642,496 | 47,816,985 | 3 小时 0 分 46 秒（不含中途 7 小时 58 分 31 秒停顿） |

“新输入”是没有命中缓存的输入加上写入缓存的部分。“缓存读取”是每一步重复带上的对话上下文，按次累计，所以数字很大，计费时比新输入便宜得多。

### 统计口径

各行的来源不同，不能都直接相比：

- **Claude 的四个一轮版**：从子任务的运行记录里按模型调用去重后逐条加总，用时是子任务从开始到结束的时间。
- **Opus 5.6**：口径同上。用时包含它自己跑的长时间避让和航行检查，不含收录时的验收和全景截图。
- **Opus 5.6（max）**：口径同上。运行中自动压缩上下文 28 次，生成压缩摘要的调用不在这份记录里，没有计入。用时是首尾跨度，包含它自己跑的大量模拟检查和截图，中间云端机器重启过一次，它自己接着做完。工具调用不含最后交回报告的那一次。
- **Fable 5.2（max）**：取 Claude Code 主会话的本地记录，按消息 ID 去重后逐条加总，没有子任务。统计截止时会话已自动压缩 8 次上下文，生成压缩摘要的 9 次调用记在另一份记录里，也一并计入（这部分共 3,810,201 个 token）。统计从提出要求算起，截止到把这一行写进表里之前，之后收尾的几次调用没有计入。用时是这段时间的首尾跨度，包含构建、无头浏览器截图和验收等工具执行，中间没有超过 10 分钟的停顿。
- **GPT-6 Astra**：取 Codex CLI 会话日志的最后一笔累计值。模型调用数以累计用量发生变化的记录计，工具调用数取 CLI 中完成的工具事件（含失败的工具执行）。输出含 5,847 个推理 token。前期多轮试跑另记录 2,143,888 token（含 2,060,800 缓存读取和 41,720 输出），未计入表中。浏览器验收和随后的两处渲染修复在该会话之外完成。运行时长的细分见[下文](#gpt-6-astra)。
- **GPT-6.3 Astra（ultra）** 的统计覆盖主会话和三个并行子任务，截止到交付三维长卷，未计入之后的 PR 工作。按响应 ID 去重后，主会话使用 13,352,775 个 token，三个子任务共使用 10,042,418 个。输出含 22,979 个推理 token。工具调用按调用 ID 去重，包含任务分派和协作消息。用时取主会话三段运行时间之和，并行时间只算一次。
- **GPT-6.3 Astra（ultra 动态版）** 沿用上一行的去重方式，只统计从提出运动改进到交付全景缩放的五段运行，排除原版制作、段间中断和 PR 工作。主会话使用 17,353,516 个 token，三个子任务共使用 16,045,040 个。两次录制预览的工具调用从发出到返回共约 2 小时 40 分 32 秒，计入表中用时。扣除这两段后，其余运行时间约 29 分 10 秒。
- **Gemini 4 Hydrogen**：AI Studio 的应用构建页面不显示 token 用量，也看不到模型调用和工具调用次数。用时取页面上显示的 “Ran for 7m 21s”；项目缓存里参照图和自查截图的时间戳前后跨了约 16 分钟。
- **Gemini 4 Carbon**：同样是 AI Studio 的应用构建页面，不显示 token 用量和调用次数。用时取页面上显示的 “Ran for 50m 9s”。
- **DeepSeek**：网页版不显示 token 数和用时，这两项无法统计。能数的只有文字量，14 次回答合计约 33.8 万字符。
- **DeepSeek V4.1 Flash**：取 WorkBuddy AI 本机会话记录，从收到制作要求（09:46:29）到创建 PR（10:15:22）按响应逐条加总，不含此前的问答和之后的评审沟通。模型调用 119 次，均记为 `deepseek-v4.1-flash`，其中包含中途自动压缩上下文后的续做。工具调用按记录条数计 148 次（Bash 75、看图 35、写文件 18、改文件 12、读文件 8）。输出含 94,535 个推理 token。用时取这段记录的首尾跨度，包含构建、无头浏览器截图和自查。页面实测的规模数字细分见[该目录的说明](deepseek-v4.1-flash/README.md)。
- **Hy4 Flash**：同一份会话记录，从切换模型（09:30:13）到生成完预览截图，不含最后的 PR 收尾。模型调用 90 次，均记为 `hy4-flash-free`；工具调用 97 次。用时 18 分 16 秒，包含构建、无头浏览器自查和截图。这一版和 DeepSeek V4.1 Flash 都在限时免费期内，实际扣费为 0；按原价分别相当于约 6.58 和 25.45 个信用点，不能当作实际成本比较。细分见[该目录的说明](hy4-flash/README.md)。
- **Qwen4-Max**：同一份会话记录，从收到制作要求（11:55:30）到生成完预览截图，不含之后的 PR 收尾。模型调用 49 次，均记为 `qwen4-max`；工具调用 78 次（Bash 19、改文件 24、写文件 12、看图 12、读文件 5、任务管理 6）。输出含 14,914 个推理 token。用时 16 分 31 秒，包含构建、无头浏览器自查和截图。这一版不在限时免费期内，实际扣费约 86.56 个信用点。页面实测的规模数字细分见[该目录的说明](qwen4-max/README.md)。
- **Kimi K3.2 Flash**：取 WorkBuddy AI 本机会话记录，从收到制作要求（11:19:51）到创建 PR（22:19:08，GitHub `createdAt` 换算本地时区），不含此前的问答和之后的评审沟通。模型调用按携带用量记录（`providerData.usage`）的消息 ID 去重计 316 次，均记为 `kimi-k3.2-flash`（窗口内最后一笔模型调用在 22:19:03）；另有 4 次窗口内自动压缩上下文的摘要生成（11:48:06、12:33:19、21:10:12、22:09:21），摘要调用本身未写入 `usage` 记录，未计入上述模型调用次数和 token。工具调用按 `function_call` 记录条数计 574 次（`callId` 无重复：Bash 235、改文件 119、看图 101、读文件 44、Grep 30、写文件 27、任务管理 12、Glob 6）。输出含 288,042 个推理 token；“新输入”是 `inputTokens` 减 `cached_tokens`（缓存写入为 0）。用时 3 小时 0 分 46 秒，是首尾两段运行时间之和（11:19:51.519–12:35:01.372 为 1 小时 15 分 10 秒，20:33:31.958 续跑到 22:19:08.000 为 1 小时 45 分 36 秒；中间有 7 小时 58 分 31 秒无人操作停顿，首尾跨度 10 小时 59 分 16 秒），包含构建、无头浏览器自查、软件渲染截图以及 README 与 PR 收尾。若只算到生成完全部预览截图（22:06:49），则为模型调用 280 次、工具调用 509 次、合计 43,673,843 个 token、实际运行 2 小时 48 分 27 秒。会话记录里每笔实际扣费信用点 `credit` 均为 0（原价参考字段 `original_credit` 合计约 163.76）。页面实测的规模数字细分见[该目录的说明](kimi-k3.2-flash/README.md)。
- **多轮版 `fable-5.2/`**：是在一个同时做别的事的长对话里改出来的，用量分不开，没有列入。

## 各版本是怎么做出来的

### Fable 5.2 多轮版

它不是一次生成的，而是八轮对话逐步改出来的。原始的八轮要求依次是：

1. 用 three.js 做 3D 版清明上河图，每个人物都会动。
2. 视角太高看不到河，细节不够，近看远看差别小。
3. 我希望更贴近原画。你可以慢慢做，慢工出细活。
4. 能不能把近看和远看做成手工控制观看视角和缩放。
5. 可以去掉自动播放，改为用鼠标拖动。
6. 下面的进度条应该可以用鼠标拖到具体的位置，同时给一个缩略图在进度条上，方便定位，就像有时间轴的折线图那种。
7. 建筑、船只、树木等的建模能不能更细致一些，更接近真实的原画？控件的布局也改得合理一些。
8. 把其他人物、物体的建模也同样细化。

目录结构：

- `index.html`：成品，three.js 和字体都内嵌，离线可用。
- `src/`：源码。`python3 src/build.py` 把各模块拼成单页（需要 `pip install fonttools brotli`）。
  - `e1.js` 渲染器和基础零件，`detail.js` 程序贴图和网格合并，`world.js` 坐标、汴河、大路、虹桥、城墙，`e2.js` 人物、牲口、车轿、房屋、树，`boat.js` 船，`fx.js` 炊烟飞鸟，`layoutA.js` / `layoutB.js` 十六段布景和路上的行人车马，`ui.js` 镜头和界面，`page.html` 页面和样式。
- `preview/`：截图。

只在软件渲染的无头浏览器里检查过画面，没有在真机上测过帧率。

### Claude 的四个一轮版

Fable 5.2（一次性）、Opus 5.5、Sonnet 5.5、Haiku 5.5 的流程完全相同：各起一个独立的子任务（Opus、Sonnet、Haiku 在 2026-11-13，Fable 在 2026-11-14，说明文字一字不差），只给 `PROMPT.md` 和 `ref/`，看不到多轮版 `fable-5.2/` 的代码，也看不到彼此的。它们有运行环境，自己构建、截图、自查，一轮做完，没有人工反馈，发布前也没有人工改动。

### Opus 5.6

[打开三维长卷](opus-5.6/index.html) · [全卷全景](opus-5.6/preview/panorama.jpg) · [使用与构建说明](opus-5.6/README.md)

2026-12-21 由一个独立子任务完成，只给 `PROMPT.md`（补充后的版本）、`ref/`、three.js r128 和霞鹜文楷字体，没有读其他版本的代码。一轮做完，没有人工反馈，发布前也没有人工改动。

场景有 1165 个人物、88 头牲口、19 辆车轿、25 艘船（9 艘航行，16 艘系泊）和 145 座房屋。行人先选不会撞上的方向和速度，落步前再查一次；船随橹和篙的节奏沿河弯前进，上水客船由纤夫牵引，近桥时解纤、放桅。

收录时另写脚本复查，推进 300 秒、每 0.2 秒量一次：不同组的人、牲口和车轿没有相交，船与船没有相碰，9 艘行船各走了 209 到 244 米，390 个行人都走出 20 米以上。断网打开没有报错，也没有外部请求。这次复查用的是页面自己给出的位置和半径，不能查出衣袖、货担的擦碰。

已知不足：没有在真显卡和真手机上测过帧率；最挤的地方行人占地半径会临时缩小；堵住太久、又不在画面里的行人会被换到别处重新出发；车轿在几处窄路会擦进障碍边缘，最深 0.54 米；柳树偏枯黄；近看人脸和手较简单，剖开的房屋切口有颗粒感。完整清单见该目录的说明。

[郊野春色](opus-5.6/preview/country.jpg) · [汴河虹桥](opus-5.6/preview/bridge.jpg) · [漕船](opus-5.6/preview/boat.jpg) · [拉纤](opus-5.6/preview/tow.jpg) · [人物近景](opus-5.6/preview/figures.jpg) · [车马](opus-5.6/preview/cart.jpg) · [城门](opus-5.6/preview/gate.jpg) · [城内](opus-5.6/preview/city.jpg) · [孙羊正店](opus-5.6/preview/street.jpg) · [题签](opus-5.6/preview/names.jpg) · [拉到最远](opus-5.6/preview/overview.jpg) · [窄屏视图](opus-5.6/preview/mobile.jpg)

### Opus 5.6（max）

[打开三维长卷](opus-5.6-max/index.html) · [全卷全景](opus-5.6-max/preview/panorama.jpg) · [使用与构建说明](opus-5.6-max/README.md)

2026-12-21 至 22 日由一个独立子任务完成，推理强度 `max`，其他条件和上面的 Opus 5.6 一样：只给 `PROMPT.md`（补充后的版本）、`ref/`、three.js r128 和霞鹜文楷字体，没有读其他版本的代码。一轮做完，中途没有人工反馈，也没有人叫停，发布前没有人工改动。

场景有 1408 个人物、67 头牲口、21 辆车轿、31 艘船（8 艘航行，23 艘系泊）、80 座房屋和 227 棵树。

它先把整卷做完，再反复拿十六段分图和成品并排比，哪里不像就重做哪里：城门、虹桥、漕船、临河酒家、郊外老柳都重做过。中间还停下来修过一次车马在路口互相卡死的问题。

![Opus 5.6 默认强度与 max 对比](opus-5.6-max/preview/compare-default-vs-max.jpg)

上图左边是默认强度，右边是 max。前四行按原画坐标取同一处、同一机位，截图时关掉了两版各自“剖开挡视线的房屋”的功能；后两行是各版自己交的截图。和默认强度那版比：

| | 默认强度 | max |
| --- | --- | --- |
| 用时 | 约 2 小时 20 分 | 约 25 小时 22 分 |
| 输出 token | 35 万 | 328 万 |
| 源码 | 压缩排版 | 30 个模块，约 2.8 万行 |
| 老柳 | 枝条偏黄，树干短 | 照原画描树干和瘤子，直条向上放射，更像原画 |
| 城门 | 砖台多半埋在土坡里，这个角度看不到门洞 | 砖台高耸，看得见门洞、慢道和朱栏 |
| 船 | 船身和篷顶较简 | 有桅索、绞关、窗里的乘客，漕船和客船分得开 |
| 色调 | 偏亮偏黄 | 偏暗，接近旧绢 |
| 行人检查 | 300 秒没有相交 | 300 秒没有相交；它自查 16 颗种子各 1 小时也没有 |

收录时另写脚本复查，推进 300 秒、每 0.2 秒量一次：不同组的人、牲口和车轿没有相交，也没有瞬移；524 个行动体都走了 75 米以上，8 艘行船在这段时间里各走了 160 到 268 米。断网打开没有报错，也没有外部请求。把目录拷到别处重新构建，结果和发布的文件逐字节相同。位置和半径取自页面自己的接口，查不出衣袖、货担的擦碰。

已知不足：**有几对靠岸的船停得太近，船头船尾叠在一起**，这是收录时查出来的，它自己只查了行船和泊船、没有查泊船之间；没有在真显卡和真手机上测过帧率，压低镜头顺着长卷看时一帧约 247 万个三角形，老手机可能会卡；车马过路口、城门和桥头有时要等一到两分钟；人物的脸和手仍较概括；普通人家屋里的陈设是它自己补的，原画上没有。完整清单见该目录的说明。

[郊野春色](opus-5.6-max/preview/country.jpg) · [汴河虹桥](opus-5.6-max/preview/bridge.jpg) · [漕船](opus-5.6-max/preview/boat.jpg) · [人物近景](opus-5.6-max/preview/figures.jpg) · [城门](opus-5.6-max/preview/city.jpg) · [街市](opus-5.6-max/preview/street.jpg) · [题签](opus-5.6-max/preview/names.jpg) · [窄屏视图](opus-5.6-max/preview/mobile.jpg)

### Fable 5.2（max）

[打开三维长卷](fable-5.2-max/index.html) · [全卷全景](fable-5.2-max/preview/panorama.jpg) · [使用与构建说明](fable-5.2-max/README.md)

2026-12-18 在 Claude Code 主会话里做的，模型 `claude-fable-5-2`，推理强度 `max`，没有分派子任务。输入只有 `PROMPT.md` 和 `ref/`，没有读其他版本的代码。一轮做完，没有人工反馈，发布前也没有人工改动。会话中途多次自动压缩上下文（统计截止时 8 次），每次压缩后自行续做。

先对照十六张分图，把河岸、道路、桥、城门、铺面和人群的位置记成原画坐标，再按坐标摆放。静态场景按分块合并网格，人物、牲口和车轿用实例化绘制，骨架动画在显卡上算，一帧 24 到 29 次绘制调用。页面按创建次数统计了 1152 个人物、75 头牲口、19 辆车轿、34 艘船和 98 座房屋（含城楼），另有 9 座棚子和 131 棵树。拉到最远可以看到整幅长卷。

自查都在本机的无头 Chrome 里做。全卷分八段渲染正交俯视图，和原画并排比对布局。对最终单页跑了 56 项自动检查，全部通过，内容包括不请求任何外部资源、不自动播放、每个人物和牲口都在动、鼠标键盘和模拟触屏操作、导航条、视角面板和窄屏布局。另把浏览器切到离线打开过一次，加载和渲染正常。没有在真机上测过帧率。行人沿路线往返，互不避让，拥挤处会穿插；船只在原地摇晃，不沿河航行。全景图保留了画幅边缘的淡出。

在仓库根目录运行 `python3 fable-5.2-max/build.py` 可从模块源码重建离线单页，只用 Python 标准库。改动中文文案后，用 `fable-5.2-max/tools/make_assets.py` 重新提取字形，需要 `pillow`、`fonttools`、`brotli` 和霞鹜文楷的字体文件。

[卷首郊野](fable-5.2-max/preview/country.jpg) · [老柳林](fable-5.2-max/preview/willows.jpg) · [码头卸粮](fable-5.2-max/preview/port.jpg) · [纤夫和摇橹](fable-5.2-max/preview/trackers.jpg) · [汴河虹桥](fable-5.2-max/preview/bridge.jpg) · [放桅过桥的漕船](fable-5.2-max/preview/boat.jpg) · [桥上人物](fable-5.2-max/preview/figures.jpg) · [十千脚店](fable-5.2-max/preview/inn.jpg) · [城门](fable-5.2-max/preview/city.jpg) · [驼队](fable-5.2-max/preview/camels.jpg) · [孙羊正店](fable-5.2-max/preview/street.jpg) · [十字街题签](fable-5.2-max/preview/names.jpg) · [拉到最远](fable-5.2-max/preview/far.jpg) · [窄屏视图](fable-5.2-max/preview/mobile.jpg)

### GPT-6 Astra

Astra 使用 Codex CLI 和 High 推理强度，输入为合并版 `PROMPT.md` 正文、同一套 `ref/` 原画，以及 Three.js r128 和霞鹜文楷。额度中断后在原会话续跑。浏览器验收时补了实例颜色缓冲的初始化，并将河面抬高 0.01 个场景单位以消除重叠条纹。场景包含 695 个人物、27 头牲畜、22 艘船和 67 座建筑。

在仓库根目录运行 `python3 gpt-6-astra/build.py` 即可从模块源码重新生成离线单页。构建使用仓库内的原画缩略图、Three.js 和已生成的字体子集。[预览截图](gpt-6-astra/preview)来自 Chrome 断网模式下的软件渲染。

运行时长：

| 运行 | 首次运行 | 续跑 | 运行合计 |
| --- | ---: | ---: | ---: |
| 合并提示词正式版 | 4 分 00 秒 | 8 分 13 秒 | **12 分 13 秒** |
| 前期多轮试跑（第 2 轮中止） | 8 分 38 秒 | 3 分 10 秒 | **11 分 48 秒** |

以上为 Codex CLI 各段从启动到结束或中止的时间，包含段内工具执行。正式版从首次启动到续跑结束共 **10 小时 54 分 57 秒**，其中 **10 小时 42 分 44 秒**为两段之间的间隔。两次实验的运行合计为 **24 分 02 秒**，按原始时间戳求和后取整。会话之外的浏览器验收和渲染修复另行完成。

### GPT-6.2 Astra

Codex 按 `PROMPT.md` 对照 `ref/` 的十六张分图布景。打开页面时，镜头停在虹桥；点击底部的原画缩略图，可以向右到郊野，向左进城。在仓库根目录运行 `python3 gpt-6-2-astra/build.py` 可从模块源码重建离线单页。

三个段落都在 Chrome 断网模式下打开并截图检查。[郊野春色](gpt-6-2-astra/preview/country.jpg) · [汴河虹桥](gpt-6-2-astra/preview/bridge.jpg) · [城门街市](gpt-6-2-astra/preview/city.jpg)

### GPT-6.3 Astra

[打开三维长卷](gpt-6-3-astra/index.html)。初始镜头停在虹桥，沿底部原画向右可到郊野，向左可到城门。近看时会隐藏挡住视线的前排房屋。场景按原画分段近似布置，人物动作采用循环动画。

在仓库根目录运行 `python3 gpt-6-3-astra/build.py`，脚本会把 `src/` 中的模块、仓库已有的 three.js r128 和文楷字库子集、`ref/overview.jpg` 合成离线单页。Chrome 断网检查时共生成 891 个人物。

[郊野春色](gpt-6-3-astra/preview/country.jpg) · [汴河虹桥](gpt-6-3-astra/preview/bridge.jpg) · [城门街市](gpt-6-3-astra/preview/city.jpg) · [孙羊正店近景](gpt-6-3-astra/preview/street.jpg) · [窄屏视图](gpt-6-3-astra/preview/mobile.jpg)

### GPT-6.3 Astra（xhigh）

[打开 xhigh 版](gpt-6-3-astra-xhigh/index.html) · [打开此前版本](gpt-6-3-astra/index.html)。这次 Codex 的本地配置为 `gpt-6.3-astra` 和 `xhigh`。两版均从虹桥开始。可以先对照虹桥的两张截图（[xhigh 版](gpt-6-3-astra-xhigh/preview/bridge.jpg) · [此前版本](gpt-6-3-astra/preview/bridge.jpg)），再点底栏的段名跳转。两版的相机参数各自设定，此前版本的推理强度未在仓库中标明。

根据十六张分图独立布置场景，用全卷缩略图的横坐标定位桥、城门和店铺。按区块合并网格，逐帧更新关节、船身和橹的位置，并用深度差勾边。页面初始化时按人物、牲畜、船只、房屋和城楼的创建次数计数。人物位置和动作是近似重建，采用局部循环，拥挤处会有穿插。已在离线 Chrome 中检查桌面窗口和模拟触屏，未测真机帧率。

在仓库根目录运行 `python3 gpt-6-3-astra-xhigh/build.py` 可重建离线单页。脚本读取本版 `src/`、文楷子集、仓库已有的 Three.js r128 及 `ref/overview.jpg`。改动中文文案后，安装 `fonttools` 和 `brotli`，再加 `--font` 重新提取字形。

[郊野春色](gpt-6-3-astra-xhigh/preview/country.jpg) · [漕船](gpt-6-3-astra-xhigh/preview/boat.jpg) · [桥上人物](gpt-6-3-astra-xhigh/preview/figures.jpg) · [城门](gpt-6-3-astra-xhigh/preview/city.jpg) · [孙羊正店](gpt-6-3-astra-xhigh/preview/street.jpg) · [题签](gpt-6-3-astra-xhigh/preview/names.jpg) · [窄屏视图](gpt-6-3-astra-xhigh/preview/mobile.jpg)

### GPT-6.3 Astra（ultra）

[打开三维长卷](gpt-6-3-astra-ultra/index.html) · [全卷全景](gpt-6-3-astra-ultra/preview/panorama.jpg)。本次会话记录的模型为 `gpt-6.3-astra`，推理强度为 `ultra`。收到同一份提示词后独立制作，中途按用户的“继续”指令续跑两次，没有收到画面修改意见。

首次运行 13 分 37 秒，两次续跑分别用时 12 分 15 秒和 2 分 54 秒，合计 **28 分 46 秒**。从开始到交付共跨 15 小时 47 分 35 秒，其中两次中断合计 15 小时 18 分 49 秒。

先将十六张分图与全卷对齐，按横坐标布置虹桥、城门与店面，再依据遮挡关系估算街巷进深。人物、建筑和船桥分模块并行建模。页面按区域合并网格，共享关节变换，近看时隐藏遮挡视线的前景房屋和树木。人物在各自的活动范围内循环，拥挤处偶有穿插。

Chrome 断网加载后，按创建次数统计了 1328 个人物、47 头牲畜、23 辆车轿、22 艘船和 100 座建筑（含城楼）。另有 96 棵树。已检查桌面操作与模拟触屏，未测手机真机帧率。全景采用同一组俯角和视场参数，关闭远景雾和局部日影，保留画幅边缘的淡化效果。

在仓库根目录运行 `python3 gpt-6-3-astra-ultra/build.py` 可重建离线单页。脚本读取本版模块与文楷子集、仓库内的 Three.js r128 和 `ref/overview.jpg`。修改中文文案后，安装 `fonttools` 和 `brotli`，加 `--font` 重新提取字形。

[郊野春色](gpt-6-3-astra-ultra/preview/country.jpg) · [汴河虹桥](gpt-6-3-astra-ultra/preview/bridge.jpg) · [漕船落桅](gpt-6-3-astra-ultra/preview/boat.jpg) · [桥上人物](gpt-6-3-astra-ultra/preview/figures.jpg) · [十千脚店](gpt-6-3-astra-ultra/preview/inn.jpg) · [席篷牛车](gpt-6-3-astra-ultra/preview/cart.jpg) · [城门](gpt-6-3-astra-ultra/preview/city.jpg) · [驼队](gpt-6-3-astra-ultra/preview/camels.jpg) · [孙羊正店](gpt-6-3-astra-ultra/preview/street.jpg) · [十字街题签](gpt-6-3-astra-ultra/preview/names.jpg) · [窄屏视图](gpt-6-3-astra-ultra/preview/mobile.jpg)

### GPT-6.3 Astra（ultra 动态版）

[打开动态版](gpt-6-3-astra-ultra-motion/index.html) · [对照 ultra 原版](gpt-6-3-astra-ultra/index.html) · [观看 30 秒动画](gpt-6-3-astra-ultra-motion/preview/motion.mp4) · [使用与构建说明](gpt-6-3-astra-ultra-motion/README.md)

最初的 ultra 版里，行人和舟车只在原地附近循环活动。动态版沿用原来的场景，让人物和舟车沿路行进。针对行人排成一列的反馈，又加入了结伴、侧让和停留。最后把缩放范围扩展到整幅长卷。

把镜头停在虹桥，可以看到骑手和轿夫错身、漕船落桅过桥。全卷有 15 条陆路和两条航线，27 辆车轿沿街行进，22 艘船中有 16 艘航行、6 艘系泊。脚步、蹄步和车轮转动跟随实际路程。避让采用简化的身体和车身范围，拥挤处偶有交叠。

在“视角”面板点击“全景”可看到整幅长卷，再点一次回到原视角。全景下点选底部原画，可以直接拉近到对应位置。已在 Chrome 断网模式下检查桌面和模拟触屏操作。

[虹桥近景](gpt-6-3-astra-ultra-motion/preview/crowd.jpg) · [十字街口](gpt-6-3-astra-ultra-motion/preview/street.jpg) · [全景界面](gpt-6-3-astra-ultra-motion/preview/panorama.jpg) · [手机画面](gpt-6-3-astra-ultra-motion/preview/mobile.jpg)

### Gemini 4 Hydrogen

来自 Google AI Studio 的应用构建（Build）项目。和聊天对话不同，这里它有运行环境：自己写文件、构建、用无头浏览器截图自查。输入是合并提示词和原画参照图。发布的 `index.html` 就是它自己打包出来的离线单页，没有改动；导出的项目源码在 `gemini-4-hydrogen/project/`。它用的是 three.js 0.187。这一版替换了之前收录的聊天对话版，旧版在提交历史里。详见[该目录的说明](gemini-4-hydrogen/README.md)。

### Gemini 4 Carbon

同样来自 Google AI Studio 的应用构建（Build）项目，一轮完成，用的是 three.js 0.187。导出的项目里 `standalone/index.html` 是个空文件，发布的 `index.html` 是收录时用它自己的构建脚本 `scripts/build-standalone.mjs` 原样重新打包出来的，源码和脚本都没有改动；导出的项目源码在 `gemini-4-carbon/project/`。这一版替换了之前收录的聊天对话版（7 轮，没有运行环境，要补实例颜色才能完整显示），旧版在提交历史里。详见[该目录的说明](gemini-4-carbon/README.md)。

### DeepSeek

来自 DeepSeek 网页版的一次对话，开了联网搜索。它每轮只做一步，靠“已确认”“继续”“先做细节”“做性能优化”这类简短回复推进，共 13 轮，每轮都重新给出一份完整的单页 HTML，收录的是最后一份。详见[该目录的说明](deepseek/README.md)。

### DeepSeek V4.1 Flash

[打开三维长卷](deepseek-v4.1-flash/index.html) · [全卷全景](deepseek-v4.1-flash/preview/panorama.jpg) · [使用与构建说明](deepseek-v4.1-flash/README.md)

2026-12-20 在 WorkBuddy AI 会话里做的，模型 `deepseek-v4.1-flash`，有运行环境，一轮做完，没有人工反馈。输入是 `PROMPT.md` 和 `ref/`，three.js r128、霞鹜文楷完整字库和全卷缩略图复用仓库里已有的文件。源码按 11 个模块写在 `src/` 里，`build.py` 只用 Python 标准库把它们拼成单页。

从收到制作要求到创建 PR 用时 28 分 53 秒，模型调用 119 次、工具调用 148 次，合计 19,062,814 个 token（输出 188,485，新输入 293,593，缓存读取 18,580,736）。

开场停在虹桥，向左是郊野，向右是城门街市。静态场景合并成一份带顶点色的网格，人物、牲口、车轿用实例化绘制，一帧 29 次绘制调用、约 47 万个三角形。页面按创建次数统计了 1045 个人物（其中 38 个坐在店前摊边）、79 头牲口、11 辆车轿、16 艘船（9 艘航行、7 艘系泊）、132 座建筑（含城楼）和 109 棵树，另有 71 个摊子和 36 把大伞。9 艘航行的船沿河道曲线走，过虹桥前放倒桅杆，其中 3 艘由岸上的纤夫拉着。行人沿路线靠右走，迎面侧让、慢者被超、跟车减速；自查时 978 个行走者里距离小于 0.45 的约 19 对，拥挤处仍有交叠。

用 `tools/selftest.mjs` 在无头 Chrome 里跑过拖动、转视角、滚轮、导航条、滑杆、题签、复位、键盘和标题变化，全部通过，没有控制台报错；截图逐张看过。没有在真机上测过帧率。长卷左右与原画相反（郊野在左），底部缩略图做了水平翻转来对齐场景和段名。6 艘摇橹的船没有配摇橹的船工。

在仓库根目录运行 `python3 deepseek-v4.1-flash/build.py` 可重建离线单页。修改界面后重新截图用 `node deepseek-v4.1-flash/tools/capture.mjs`，交互自查用 `node deepseek-v4.1-flash/tools/selftest.mjs`，两者需要 `playwright-core` 和本机 Chrome。

[郊野春色](deepseek-v4.1-flash/preview/country.jpg) · [码头泊船](deepseek-v4.1-flash/preview/boat.jpg) · [汴河虹桥](deepseek-v4.1-flash/preview/bridge.jpg) · [桥上人物](deepseek-v4.1-flash/preview/figures.jpg) · [孙羊正店](deepseek-v4.1-flash/preview/street.jpg) · [城门街市](deepseek-v4.1-flash/preview/city.jpg) · [街市题签](deepseek-v4.1-flash/preview/names.jpg) · [窄屏视图](deepseek-v4.1-flash/preview/mobile.jpg)

### Hy4 Flash

[打开三维长卷](hy4-flash/index.html) · [全卷全景](hy4-flash/preview/panorama.jpg) · [使用与构建说明](hy4-flash/README.md)

2026-12-20 在 WorkBuddy AI 会话里从 DeepSeek V4.1 Flash 切换到 Hy4 Flash 后做的，有运行环境，一轮做完，没有人工反馈。输入仍是 `PROMPT.md` 和 `ref/`，three.js r128、完整字库和全卷缩略图复用仓库里已有的文件。这一版按原画方向布置：左边城门街市，右边郊野春色，缩略图不用翻转。

从切换模型到生成完预览截图用时 18 分 16 秒，模型调用 90 次、工具调用 97 次，合计 16,312,945 个 token（输出 71,160，新输入 221,049，缓存读取 16,020,736）。

场景是低多边形、偏水墨的简化造型。静态场景合并成一份带顶点色的网格，人物、牲口用实例化绘制，一帧 66 次绘制调用、约 28 万个三角形。页面按创建次数统计了 801 个人物（766 个行走、22 个附着在车轿上、13 个坐定）、70 头牲口、11 辆车轿、15 艘船（8 艘航行、7 艘系泊）、90 座建筑（含城楼）和 165 棵树，另有 35 个摊子和 22 把大伞。2 艘纤船由岸上纤夫拉着，过虹桥的船会放倒桅杆。行人靠右走，迎面侧让、慢者被超、跟车减速；自查时 779 个行走者里距离小于 0.45 的约 10 到 18 对，拥挤处仍有交叠。

用 `tools/selftest.mjs` 在无头 Chrome 里跑过拖动、转视角、滚轮、导航条、滑杆、题签、复位、键盘和标题变化，全部通过，没有控制台报错；截图逐张看过。没有在真机上测过帧率。6 艘摇橹的船没有配摇橹的船工，人物和屋顶没有做细部。

在仓库根目录运行 `python3 hy4-flash/build.py` 可重建离线单页。预览和自查脚本分别是 `node hy4-flash/tools/capture.mjs` 与 `node hy4-flash/tools/selftest.mjs`，需要 `playwright-core` 和本机 Chrome。

[郊野春色](hy4-flash/preview/country.jpg) · [码头泊船](hy4-flash/preview/boat.jpg) · [汴河虹桥](hy4-flash/preview/bridge.jpg) · [桥上人物](hy4-flash/preview/figures.jpg) · [孙羊正店](hy4-flash/preview/street.jpg) · [城门街市](hy4-flash/preview/city.jpg) · [街市题签](hy4-flash/preview/names.jpg) · [窄屏视图](hy4-flash/preview/mobile.jpg)

### Qwen4-Max

[打开三维长卷](qwen4-max/index.html) · [全卷全景](qwen4-max/preview/panorama.jpg) · [使用与构建说明](qwen4-max/README.md)

2026-12-20 在 WorkBuddy AI 会话里从 Hy4 Flash 切换到 Qwen4-Max 后做的，有运行环境，一轮做完，没有人工反馈。输入仍是 `PROMPT.md` 和 `ref/`，three.js r128、完整字库和全卷缩略图复用仓库里已有的文件。这一版也按原画方向布置：左边城门街市，右边郊野春色，缩略图不用翻转。

从收到制作要求到生成完预览截图用时 16 分 31 秒，模型调用 49 次、工具调用 78 次，合计 5,897,665 个 token（输出 60,623，新输入 158,194，缓存读取 5,678,848）。这一版不在免费期内，实际扣费约 86.56 个信用点。

静态场景合并成一份带顶点色的网格，人物、牲口、车轿用实例化绘制，一帧 63 次绘制调用、约 24.1 万个三角形。页面按创建次数统计了 763 个人物（713 个行走、20 个附着在车轿或纤绳上、18 个坐定、12 个摇橹船工）、74 头牲口、10 辆车轿、15 艘船（8 艘航行、7 艘系泊）、70 座建筑（含城楼）和 130 棵树，另有 26 个摊子和 12 把大伞。8 艘航行的船沿河道曲线走，过虹桥前放倒人字桅；2 艘由岸上纤夫拉着，6 艘摇橹的船各配 2 个可见的船工，船速随橹的相位脉动。行人靠右走，迎面侧让、慢者被超、跟车减速，每人有固定横向偏好、折返点各自错开；自查时 761 个行走者里距离小于 0.45 的约 27 到 34 对，拥挤处仍有交叠。缩放滑杆用对数刻度，近看调节更细。

用 `tools/selftest.mjs` 在无头 Chrome 里跑过拖动、转视角、滚轮、导航条、滑杆、题签、复位、键盘和标题变化，全部通过，没有控制台报错；截图逐张看过。没有在真机上测过帧率。造型偏简化，十字街口两条路线垂直相交处偶尔有人重叠。

在仓库根目录运行 `python3 qwen4-max/build.py` 可重建离线单页。预览和自查脚本分别是 `node qwen4-max/tools/capture.mjs` 与 `node qwen4-max/tools/selftest.mjs`，需要 `playwright-core` 和本机 Chrome。

[城门街市](qwen4-max/preview/city.jpg) · [孙羊正店](qwen4-max/preview/street.jpg) · [汴河虹桥](qwen4-max/preview/bridge.jpg) · [桥上人物](qwen4-max/preview/figures.jpg) · [漕船与船工](qwen4-max/preview/boat.jpg) · [郊野春色](qwen4-max/preview/country.jpg) · [街市题签](qwen4-max/preview/names.jpg) · [窄屏视图](qwen4-max/preview/mobile.jpg)

### Kimi K3.2 Flash

[打开三维长卷](kimi-k3.2-flash/index.html) · [全卷全景](kimi-k3.2-flash/preview/panorama.jpg) · [使用与构建说明](kimi-k3.2-flash/README.md)

2026-12-23 在 WorkBuddy AI 会话里做的，模型 `kimi-k3.2-flash`，有运行环境，一轮做完，没有人工反馈。输入只有 `PROMPT.md` 和 `ref/`，没有读其他版本的代码。three.js r128 和全卷缩略图复用仓库已有文件，霞鹜文楷另做了 248 KB 子集。方向按原画：左边城门街市，右边郊野春色，缩略图不用翻转。

从收到制作要求到创建 PR（22:19:08），实际运行合计用时 3 小时 0 分 46 秒（中间另有 7 小时 58 分 31 秒无人操作停顿，首尾跨度 10 小时 59 分 16 秒），模型调用 316 次、工具调用 574 次，合计 47,816,985 个 token（输出 571,764，新输入 1,602,725，缓存读取 45,642,496；不含 4 次未写入本机用量记录的自动压缩摘要调用）。若只算到生成完全部预览截图（22:06:49），则为实际运行 2 小时 48 分 27 秒、模型调用 280 次、工具调用 509 次、合计 43,673,843 个 token。会话记录里实际扣费信用点为 0。

静态场景按 9 种材质桶合并成带顶点色的网格，人物、牲口、车轿、船只部件和植被用实例化绘制，一帧 84 次绘制调用、约 276.7 万个三角形。页面实测 1144 个人物（890 个沿路行走/挑担、79 个随车轿、58 个船上船员、15 个纤夫、102 个固定站立或坐定）、100 头牲口、32 辆车轿、25 艘船（12 艘航行、13 艘系泊）、54 座建筑（53 座房屋加城门城楼）和 515 棵树，另有 25 个摊子和 27 把大伞。行人靠右走并做前向/侧向分解避让加位置式动力学（PBD）碰撞分离，非沿街牲口道和田埂路另设建筑与树木走廊。12 艘航船沿河行驶，摇橹和撑篙都有可见船工，4 艘拉纤船配岸上纤夫；过虹桥前放倒人字桅，穿桥后竖起，系泊船拴缆停在岸边不走。

自带 `tools/selftest.mjs` 在本机 Chrome 断网（SwiftShader 软件渲染）下跑了 38 项自动检查，全部通过：包括零外部请求、零运行报错、不自动播放、120 秒模拟里最近间距小于 0.45m 次数为 0、进屋/落水/越出桥栏/车辆入河均为 0、船只不重叠且过桥落桅、27 条路线不穿房跨河、鼠标键盘触屏与模拟手势、导航条和视角面板等。10 张预览截图逐张人工看过，没有在真机 GPU 上测过帧率。已知不足（桥头摊档密集处仍有少数行人走得慢、航船在河道端头折返、放倒的人字桅前伸较长）见[该目录的说明](kimi-k3.2-flash/README.md)。

在仓库根目录运行 `python3 kimi-k3.2-flash/build.py` 可重建离线单页。自查用 `node kimi-k3.2-flash/tools/selftest.mjs`，重新生成预览用 `node kimi-k3.2-flash/tools/preview.mjs`（均需 `playwright-core` 和本机 Chrome）；改动中文文案后可用 `tools/subset_font.py` 重新提取字体子集。

[汴河虹桥](kimi-k3.2-flash/preview/bridge.jpg) · [放桅过桥的漕船](kimi-k3.2-flash/preview/boat.jpg) · [桥上人物](kimi-k3.2-flash/preview/figures.jpg) · [城门街市](kimi-k3.2-flash/preview/city.jpg) · [孙羊正店](kimi-k3.2-flash/preview/names.jpg) · [十千脚店](kimi-k3.2-flash/preview/inn.jpg) · [城门](kimi-k3.2-flash/preview/gate.jpg) · [郊野春色](kimi-k3.2-flash/preview/country.jpg) · [窄屏视图](kimi-k3.2-flash/preview/mobile.jpg)

## 发布前做过的修复

DeepSeek 没有运行环境，给出的代码原样打开是黑屏。为了能对照观看，发布的 `index.html` 做了一处最小修复，原样的版本保留为 `index.original.html`。

| 版本 | 原样打开的表现 | 修复 |
| --- | --- | --- |
| DeepSeek | 黑屏，`THREE.CapsuleGeometry is not a constructor` | 加一段脚本补 `CapsuleGeometry` |

GPT-6 Astra 的两处渲染修复（实例颜色缓冲初始化、河面抬高）见[上文](#gpt-6-astra)。Claude 各版、两个 Gemini 版、DeepSeek V4.1 Flash、Hy4 Flash、Qwen4-Max 和 Kimi K3.2 Flash 的代码没有人工改动；其中 Gemini 4 Carbon 导出的单页是空文件，发布的单页是用它自己的构建脚本重新打包的。

### DeepSeek

报错 `TypeError: THREE.CapsuleGeometry is not a constructor`：它指定加载 three.js r128，而 r128 里没有 `CapsuleGeometry`，驴马的身子和头用到了它。发布的页面没有改它的代码，只在 three.js 之后加了一小段脚本，给 r128 补一个同参数的 `CapsuleGeometry`，并把 three.js 从 cdnjs 加载换成内嵌同一个文件：

```js
if(!THREE.CapsuleGeometry){THREE.CapsuleGeometry=function(r,len,capSeg,radSeg){ /* 用 LatheGeometry 旋转出胶囊形 */ }}
```

## 怎么看

在线看：<https://gangtao.github.io/qingming-3d/>。

或者下载或克隆之后，直接用浏览器打开对应目录下的 `index.html`，不需要服务器。各版的操作大同小异：左键拖动平移，右键或 Shift 加拖动转视角，滚轮缩放；底部的缩略图条可以点击或拖动定位。

## 素材和许可

本仓库的代码、文档和预览图采用 [MIT 许可](LICENSE)：可以自由使用、修改和商用，只需在副本中保留版权声明和许可全文。如果方便，欢迎注明出处：Gang Tao，<https://github.com/gangtao/qingming-3d>。

以下第三方素材不在上述许可范围内，各自沿用原来的许可：

- 原画参照图（`ref/` 以及各版导航条用的缩略图）来自维基共享资源上的故宫本《清明上河图》全卷扫描，原作属于公有领域。
- 字体是霞鹜文楷（LXGW WenKai），[SIL OFL 1.1](licenses/LXGW-WenKai-OFL.txt)，页面里只内嵌用到的字。这些子集只供网页显示；要在别的软件或游戏里用这款字体，请到[字体的官方仓库](https://github.com/lxgw/LxgwWenKai)下载完整版。
- three.js，[MIT 许可](licenses/three.js-MIT.txt)，多数版本用 r128。
