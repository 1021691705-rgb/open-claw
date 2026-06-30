# Ecom Poster Hard Gates

本文件是详情页 / 海报流程的最短硬门槛。触发 `ecom-poster-workflow` 后先读本文件；任何 reference 与本文件冲突，以本文件为准。

## 1. 文件化与上下文

- 多图详情页必须文件化：项目状态、任务包、反推、brief、母版、prompt、result、日志都写入项目 `jobs/` / `status.md` / `generation-log.md` / `prompt-history.md`。
- 主会话只保留摘要和路径；不得把完整 prompt、完整反推、完整 JSON、长日志持续贴回聊天。
- 超过 4 张图、素材/参考图较多、或上下文已堆积时，必须使用一次性隔离子 agent / worker 滑动窗口。子任务不可用时停止并记录 blocker，不得在主会话硬写。

## 2. 子任务隔离

- 一图一任务：反推/brief、最终提示词、生图 worker 都按图片编号独立执行。
- 反推/brief 和最终提示词默认使用一次性隔离子 agent；没有任务包和子任务记录的产物只算草稿。
- 子 agent 不直接回填表格、不发图、不写 Wiki、不启动生图；只写文件和返回待回填摘要。
- 主 agent 负责正式表格 API 回填、读回验证、发图、delivery ledger 和最终状态。

## 3. 视觉来源链

- 未完成需求拆解、素材落盘、路径回填和产品角度标签，不得开始反推/brief。
- 有参考图必须先完成 `reverse-XX.md`；无参考图必须完成 `brief-XX.md`。
- 全部可用 reverse/brief 完成后，主 agent 才能生成 `master-style.md`。
- 最终提示词必须读取本行 reverse/brief、项目 master-style、copy-lock、产品图路径/角度和视觉检索沉淀结果。

## 4. 最终提示词质量门

- 最终提示词必须是 rich clean 成片画面正文，不是方向稿、分镜说明、需求复述、字段拼接、摘要、骨架或内部文档壳。
- 必须具体覆盖：画面定位、版式构图、主体/产品关系、文案层级、信息承载、背景场景、材质细节、光影色彩、商业后期、本图相关负向边界。
- 信息承载不等于标注装置；卡片、箭头、引导线、callout、标签、放大镜、虚线/测量线只在明确标注需求或客观讲解需求下使用。
- Hard fail：空泛风格词堆、只改写用户需求、只列卖点清单、缺具体版式/光影/信息承载、无依据标注装置、含 Markdown 标题/路径/字段说明/任务状态、含“按参考图/follow reference”等引用式表达。
- `prompt-clean-check-XX.md` 必须做实质门槛判断；只打勾覆盖字段不算通过。

## 5. 并发门槛

- 反推/brief 默认 active 槽位 = 3。
- 最终提示词默认 active 槽位 = 2-3。
- 重图、图生图、多参考图生图默认 active worker = 1-2。
- 只有老板明确要求加速且渠道近期稳定时，才逐步提高并发；最大不超过 5。
- 任何阶段出现限流、网关压力、投递拥塞、连续空跑或连续失败，立即降并发并记录原因。

## 6. 表格回填前门槛

回填表格「最终提示词」前必须满足：

- 有隔离子 agent 任务包和子任务记录；或任务包记录老板明确批准的非隔离例外。
- 有本行 `reverse-XX.md` 或 `brief-XX.md`。
- 有项目级 `master-style.md`，或老板手填母版并记录来源。
- 有 `final-prompt-XX-cn-clean.md`、`prompt-XX-en-clean.txt`、`prompt-clean-check-XX.md`。
- clean check 结论通过，且不是只打勾。
- 中文审核版无 Markdown 标题、路径、字段说明、任务状态、内部检查清单、引用式表达。
- 状态只能进入 `待确认提示词`；除非已有明确直接生图授权，不得推进到 `待生图`。
- 回填后必须读回验证并记录。

## 7. 生图门槛

- 老板未确认中文审核版、且未明确说直接生图时，不得启动生图 worker。
- 生图 worker 只读取已确认/已授权的 `prompt-XX-en-clean.txt`；不得改 prompt、不得补反推、不得自行修 prompt。
- 目标尺寸不被渠道原生支持时，暂停询问；不得自动裁切/缩放。
- `Background task started`、completion 计划句、空摘要不算完成。
- 只有 output 文件存在且非空、result/task 状态 done、表格已回填并读回验证，才算完成。

## 8. 交付门槛

- worker 默认不发图，主 agent 统一发图。
- 同一图片编号 + 版本 + 文件路径发送前必须查 delivery ledger；已发送不重复发。
- 企业微信同一张图一次只走一个发送字段，不混用 `MEDIA:`、attachments 和 filePath。
