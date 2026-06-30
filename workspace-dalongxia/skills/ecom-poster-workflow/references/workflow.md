# 新版电商详情页 / 海报流程

## 1. 流程总览

```text
老板发起项目
 ↓
小昱新建项目子表 + 项目文件夹
 ↓
老板上传产品图 / 参考图 / 填需求,或直接发图给 agent,或直接把素材放进项目文件夹
 ↓
小昱保存素材
产品图 → product/
参考图 → refs/
路径写回表格
 ↓
按图片编号逐行处理素材
进入反推 / brief 等视觉节点时查阅视觉提示词知识库,记录触发结果与沉淀状态
有参考图:按固定最低结构详细反推,保存 jobs/reverse-XX.md
无参考图:根据用户需求 / 产品属性写 jobs/brief-XX.md
 ↓
主 agent 读取全部 reverse / brief
综合提炼项目级 master-style.md
批量写回母版字体 / 母版风格
 ↓
按图片编号拆成单行提示词任务
一行 = 一张图
 ↓
提示词生成阶段
每张图一个提示词子 agent
 ↓
单图子 agent 执行:
读取本行 reverse / brief
读取项目级 master-style.md
结合产品图 + 用户需求 + 主标题 / 副标题 / 小字 + 图标需求 + 视觉提示词知识库 结果
融合生成最终提示词
 ↓
若后续修改/优化最终提示词
必须回读 reverse-XX.md
必要时重新反推
不能只清洗旧 prompt
写回表格
返回视觉提示词知识库 结果和必要的沉淀建议
 ↓
主 agent 确认视觉提示词知识库 已完成
沉淀写入 / 无需新增 / blocker 以视觉提示词知识库 结果为准
 ↓
提示词确认门槛
除非老板已经明确说"直接生成/直接生图/不用确认提示词",否则必须先把中文审核版最终提示词给老板确认
老板确认前不得启动任何生图 worker
 ↓
生图阶段
每张图一个生图 worker
后台运行并记录 task/process/session/log/output
只执行最终提示词
不再反推
不改提示词
不重复沉淀已覆盖机制
 ↓
完成后生成图片保存到 outputs/
若出现提示词阶段未覆盖的新可迁移机制,再次触发视觉提示词知识库
设计图路径写回表格
生成图和 result 文件真实存在后,任务进度改为已完成
 ↓
小昱确认沉淀状态后统一发图给老板
 ↓
老板反馈修改
 ↓
单图进入修改流程
```

简化版:

```text
建项目 → 存素材 → 视觉节点可选查阅视觉提示词知识库 → 逐行反推/brief → 全部反推后定母版 → 单图融合用户需求、主标题、副标题、小字、图标需求、产品图、反推/brief 和母版写最终提示词 → 主 agent 确认沉淀状态 → 老板确认提示词或已明确授权直接生图 → 单图生图 worker 后台执行 → 完成后回填表格 → 发图 → 修改
```

## 2. 表格定位

```text
表格 = 任务单 + 状态机 + 结果库
```

表格只放:

```text
输入:需求 / 产品图路径 / 参考图路径
统一规则:母版字体 / 母版风格
结果:最终提示词(中文审核版)/ 英文生图 prompt 路径 / 设计图路径
状态:任务进度 / agent备注
```

表格不放:

```text
详细反推过程
reverse-XX.md 内容全文
分析草稿
中间拆解
子 agent 思考
```

## 3. 项目目录与素材接收

素材可以通过四种方式进入项目：

```text
1. 老板直接在聊天里发给 agent：agent 保存到当前项目 product/ 或 refs/，并回填产品图路径 / 参考图路径。若 `media://inbound/...` 或聊天附件不能直接读取,不要立刻判 unavailable;先按媒体 UUID/hash/最近时间搜索 `{{OPENCLAW_HOME}}\media\inbound`,找到后复制到项目目录再继续。
2. 老板直接放进项目文件夹：agent 检查 product/ 和 refs/，按图片编号或文件名说明绑定到对应行，并回填路径字段。
3. 老板直接在表格图片列上传：agent 从表格读取/下载/导出图片到 product/ 或 refs/，再回填本地路径字段。
4. 老板提供 xlsx/表格文件素材包：agent 先把原文件保存到 inbox/source/，解析行需求和字段，提取表格内嵌图片和行数据，生成 extraction-manifest，再按图片编号/列名/上下文分类到 product/ 或 refs/，最后创建或回填项目子表任务行。
```

统一规则:

```text
产品图 → product/
参考图 → refs/
生成图 → outputs/
反推、brief、母版和任务包 → jobs/
```

xlsx/表格文件素材包处理规则：

```text
1. 原 xlsx 保存到 inbox/source/，不直接当作已完成素材或已完成需求表。
2. 解析所有工作表，识别每一行的需求字段、标题字段、尺寸/渠道字段、图标需求、备注、图片锚点、所在行/列、附近单元格文字、图片尺寸和顺序。
3. 将 xlsx 行数据映射到项目子表字段：图片编号、用户需求、主标题、副标题、小字、图像尺寸、生图渠道、图标需求、产品图路径、参考图路径、agent备注；产品图同时记录可识别角度/视角标签。
4. 如果项目子表已有对应行，则按图片编号/行号/标题匹配并回填；如果没有对应行，则根据 xlsx 行自动创建或补齐任务行，不要求老板重新输入需求。
5. 内嵌图片先提取到 inbox/extracted/，命名包含 sheet、row、col、index。
6. 能明确判断为产品图的，迁移或复制到 product/，并记录角度/视角标签；能明确判断为参考图的，迁移或复制到 refs/。
7. 无法判断类型、图号或字段含义的，留在 inbox/，在 agent备注/status.md 标记待确认；只追问缺失项，不让老板重复填写已能解析的需求。
8. 写 `jobs/material-extraction-manifest.md` 或 `.json`：记录原文件、sheet、row、col、解析出的需求字段、提取图路径、分类结果、产品图角度/视角标签、绑定图片编号、回填字段、无法判断项。
9. 完成需求拆解、product/refs 落盘和项目子表回填后，才允许进入反推/brief。
```

禁止把 xlsx 文件存在项目里就视为素材或需求已处理；禁止在没有解析行需求、没有提取表格内嵌图片、没有回填 `用户需求 / 主标题 / 副标题 / 小字 / 图标需求 / 产品图路径 / 参考图路径` 时开始反推。

聊天里发送的素材必须绑定项目和图片编号。若无法判断是产品图还是参考图、无法判断归属项目、或无法判断图号，先放入项目 `inbox/` 或追问老板；不得随便写进某一行。

路径字段优先于图片列；图片列主要给人看。产品图路径 / 参考图路径可以是具体文件，也可以是目录。若为目录，当前图任务按目标画面角度和需求选择最合适产品图或参考图。产品目录内有多张产品图时，必须维护或读取角度索引，例如 `jobs/product-angle-index.md` 或 material-extraction-manifest 中的角度标签。

项目目录：

```text
work/ecom-poster-projects/{项目名}/
├─ product/           # 产品图
├─ refs/              # 参考图
├─ inbox/             # 未绑定项目/图号/类型的临时素材
├─ jobs/              # reverse-XX.md / brief-XX.md / master-style.md / prompts / job.json
├─ outputs/           # design-XX-vN.png；旧 output/ 只作历史兼容，不写新产物
├─ status.md          # 项目状态、当前进度、产物、决策、问题、下一步
├─ generation-log.md  # 生图批次、成功失败、输出路径、简短质量备注
└─ prompt-history.md  # 每次最终 prompt / 修改 prompt 的索引和路径摘要
```

复杂详情页任务必须把状态写进文件,不能只存在 session。主会话只保留摘要,不贴完整反推、完整 prompt、完整工具 JSON、长日志或重复图片 metadata。若 OpenClaw 进入 memory flush 或其他限制导致项目文件写入失败,必须如实说明项目文件未写成功;只能写 memory 文件时,记录原计划写入路径、失败原因、需要恢复后补写的摘要和当前真实状态,不得声称 `status.md`、`generation-log.md` 或 result/task 文件已更新。恢复后再补写项目文件。

`status.md` 最少包含:

```text
# Task Status

## Goal
用户目标

## Current Status
当前进度

## Outputs
产物路径列表

## Decisions
关键设计 / 执行决策

## Problems
问题和失败原因

## Next Steps
下一步
```

每完成一个阶段都更新 `status.md`;每次生图更新 `generation-log.md`;每次提示词生成/修改只在主会话报告 prompt 文件路径,完整内容写入 `jobs/` 或 `prompt-history.md`。

## 3.1 主控瘦身与安全下放

主会话只做调度、验收、最终决策和对老板汇报。凡是能写成结构化输入/输出、不会直接改表最终状态、不会发图、不会写 Wiki 的工作,都优先下放给一次性隔离子任务。

硬要求：详情页/多图任务不得由主会话连续亲自完成多张反推或最终提示词。超过 4 张图、素材/参考图较多、或上下文已开始堆积完整 prompt/JSON/日志时，必须使用 `sessions_spawn` 一次性隔离子 agent 滑动窗口，并把输入输出写入 `jobs/`。如果子 agent 不可用，必须记录 blocker 并暂停，不得为了赶进度在主会话硬写导致上下文爆炸。

标准减负文件流:

```text
jobs/queue-state.json                  # 并发槽位和补位记录
jobs/material-audit.json               # 素材路径、图号绑定、角度标签审计
jobs/visual-phrase-trigger-XX.md       # 单图查阅视觉提示词知识库 的结果摘要
jobs/reverse-summary.json              # 反推/brief 完成摘要
jobs/prompt-summary.json               # prompt/copy-lock/clean-check 完成摘要
jobs/phrase-deposit-status.json       # 多图沉淀状态汇总;具体查重/写 Wiki 由视觉提示词知识库 控制
jobs/image-XX-vN-result.json           # 生图 worker 直接路径、尺寸、版本、失败原因
jobs/qa-XX-vN.json                     # 轻量验收结论;异常时才升级深度视觉 QA
jobs/table-update-records.json         # 待回填 records,主 agent 执行 API
jobs/table-update-verify.md            # 表格读回验证摘要
jobs/delivery-ledger.json              # 发图去重和 messageId 记录
```

主 agent 在聊天里只汇报这些文件的摘要,不粘贴完整 JSON。

可安全下放:

```text
素材审计 worker = 检查 product/refs/inbox、路径是否存在、图片编号绑定、角度标签;输出 material-audit.json/md,不改表最终状态。
反推/brief 子 agent = 单图看图、触发视觉提示词知识库、写 reverse-XX.md 或 brief-XX.md。
提示词子 agent = 单图 copy-lock、读取视觉提示词知识库 结果、clean 中文/英文 prompt、prompt-clean-check、必要的沉淀建议。
生图 worker = 只读 clean 英文 prompt,生成版本化 raw/final/result,不发图、不回填已完成。
单图轻量验收 worker = 只做低 token 文件门槛检查:文件存在/非空、尺寸、result 字段、版本、是否未经批准裁切/缩放、copy-lock 必填词是否明显缺失或拼错;只有触发异常才做深度视觉 QA。
表格更新准备 worker = 读取 result/轻量验收,生成 table-update-records.json 和 table-update-verify-plan,不直接调用表格 API。
沉淀状态汇总 worker = 汇总所有视觉提示词知识库 结果和子 agent 建议;主 agent 只确认沉淀状态,具体写入规则以视觉提示词知识库 为准。
```

必须留在主 agent:

```text
复制/重建项目子表的最终决定
向老板确认缺失信息、尺寸不支持、裁切/缩放、是否交付
生成或批准项目级 master-style 的最终版本
正式回填表格 API
正式发图和 delivery ledger 最终写入
正式 Wiki 写入和 wiki_lint
把任务进度改为已完成
```

下放前必须给子任务一个任务包;子任务完成必须写文件路径和结构化 result。主 agent 只读摘要和 result,不把完整反推、完整 prompt、完整工具 JSON 拉回聊天。

一次性隔离子 agent 启动记录必须进入对应 `jobs/task-XX-*.md|json`，至少写入 session/task id、输入路径、预期输出路径、状态和失败恢复说明。没有任务包或没有隔离子任务记录的反推/提示词产物，默认只算草稿，不得回填为最终结果。

## 3.2 可恢复并发调度

反推、提示词和生图都必须使用可审计队列,不能只在聊天里说“已并发启动”。

```text
反推默认 active 槽位 = 3
最终提示词默认 active 槽位 = 2-3
重图/图生图/多参考图生图默认 active 槽位 = 1-2
执行方式 = 完成一个补一个
记录位置 = status.md / generation-log.md / jobs/queue-*.json 或 log.md
必须记录 = queued / active / completed / failed / refilled / concurrency_limit / 降并发原因
```

若出现限流、网关压力、投递拥塞、连续 worker 空跑或 completion event 混乱,主 agent 必须降并发并记录原因。生图阶段不沿用反推/提示词并发默认值;只有老板明确要求加速且渠道近期稳定时,才从 1-2 逐步提高,最大不超过 5。

## 3.3 尺寸支持与后处理确认

不得自动裁切或缩放到最终尺寸。生图前必须检查所选生图渠道是否原生支持表格 `图像尺寸`。

如果不支持目标尺寸,必须暂停并向老板确认方案:

```text
1. 改用渠道原生支持尺寸
2. 换生图渠道
3. 先生成近似 raw 尺寸,但不裁切/缩放,待老板确认
4. 老板明确批准裁切/缩放到目标尺寸
```

只有有项目级或单图明确批准时,才允许裁切/缩放。批准后必须保留 raw 和 final 两份,记录 raw size、final size、crop/resize strategy 和批准来源。未批准时,raw 只能作为待确认产物,不得回填为最终图。

## 3.4 版本化输出

所有生成图必须版本化且不可覆盖。

```text
首次生成:outputs/design-XX-v1.png
首次 raw:outputs/design-XX-v1-raw.png
重生/修改:outputs/design-XX-v2.png、outputs/design-XX-v3.png ...
```

旧版本不得删除。表格 `设计图路径` 写当前交付版本;历史版本、raw、失败产物和上一版路径写入 `generation-log.md`、`prompt-history.md` 或 `jobs/image-XX-vN-result.json`。若为了兼容需要 current 副本,必须是额外副本或索引,不能替代版本文件。


## 4. 表格字段

> 本节是字段识别 / 验收参考,不是建表来源。新建项目优先复制最新模板子表;当前 MCP 不支持复制子表时,不要用脚本手搓替代,请老板在企微端复制,或等老板明确接受降级方案后再创建。字段名、字段类型、单选选项、模板示例行默认值、排序和状态选项以模板实时结构为准。模板变更时,以模板为准,不要求先改 Skill 文档。

当前模板字段参考:

```text
图片编号
人员
任务进度
agent备注
用户需求
主标题
副标题
小字
图像尺寸
生图渠道
图标需求
产品图
产品图路径
参考图
参考图路径
母版字体
母版风格
最终提示词
设计图路径
```

字段职责:

```text
老板填写 / 上传:用户需求、主标题、副标题、小字、图像尺寸、生图渠道(可选,为空按模板示例行默认值)、图标需求、产品图、参考图
agent 维护:人员、任务进度、agent备注、产品图路径、参考图路径、母版字体、母版风格、最终提示词、设计图路径
人员字段:写当前执行 agent 自己的名字,例如小昱执行写「小昱」、二蛋执行写「二蛋」,不照搬模板示例行人员值。
```

生图渠道规则:

```text
字段值:从当前项目子表读取。
字段为空:读取模板示例行默认值;模板示例行也无默认值时,按小昱 `AGENTS.md` 中的 Agent-level default image-generation skill 执行。
合法选项:以当前模板「生图渠道」字段的单选选项为准。
用户聊天中最新指定优先,并同步回填字段;若指定值不在模板选项里,先报缺少选项/询问是否更新模板,不要手写一个不存在的选项。
本流程只读取、校验和传递「生图渠道」,不在这里写死底层模型名、接口路线、尺寸白名单或渠道选项;字段和模板都未指定时,按小昱 `AGENTS.md` 中的 Agent-level default image-generation skill 执行;具体调用细节以对应生图 skill / runner 的当前版本为准。
```

图片列不稳定时,不阻塞流程,只写路径字段;当前流程不要求回填「生成图像」图片列:

```text
产品图路径
参考图路径
设计图路径
```

## 4.1 生图问题分类与处理

生图阶段必须把问题写成可恢复 failure_reason,不要只写“失败”。

```text
delivery_failed_after_success = 生成成功但 completion delivery 投递失败;先登记 mediaPath,不要直接重生
duplicate_or_late_event = completion event 晚到或重复;先查 delivery ledger 和 result,已处理则忽略
worker_incomplete = worker 返回但没有 output/result;不释放完成状态,标失败或重派
state_mismatch = 外层 worker 状态与 image_generate/provider 状态不一致;以 output/result 文件和 provider completion 为准
unsupported_target_size = 渠道不原生支持目标尺寸;暂停请老板确认,不得自动裁切/缩放
text_render_error = 核心可见文字拼写、字形或乱码硬伤;按 hard fail 或进入后期排字方案
rate_limited_or_congested = 限流、网关压力或投递拥塞;降并发并记录
prompt_invalid = prompt 缺失、自相矛盾或仍含引用式表达;不得由 worker 擅自改 prompt
```

每类问题都要写入 result/task/generation-log,并说明是否已重试、是否需要老板确认、是否已降并发。

## 5. 状态流转

```text
待处理 → 提示词生成中 → 待确认提示词 → 待生图 → 生图中 → 已完成
```

修改:

```text
修改中 → 待确认提示词 → 待生图 → 生图中 → 已完成
```

失败:

```text
任务进度 = 失败
agent备注 = 失败原因
```

## 6. 图片编号定位

图片编号是业务定位依据。record_id 只是 API 写表技术 ID。

用户说"改第 X 张"时:

```text
按 图片编号 = X 找行
再用该行 record_id 更新
```

用户说"重新排列图片编号"时:

```text
按当前项目表格记录顺序批量重写图片编号为 1、2、3...
只更新表格里的图片编号字段,不按左侧视图行号直接定位单图任务
重排后继续以图片编号作为老板口头说"图几"的定位依据
```

注意:重排图片编号只改变表格业务图号;已存在的本地文件名(如 `jobs/reverse-03.md`、`prompt-03-en.txt`、`design-03.png`)不自动改名。后续任务仍以表格图片编号、record_id 和路径字段共同确认,避免改错旧素材。

禁止按以下方式定位:

```text
API 返回第 X 条
表格当前显示第 X 行
当前视图排序第 X 条
```

## 7. 检索沉淀 视觉提示词知识库参考

详情页流程不直接定义 Wiki 检索、adopted phrase blocks、沉淀查重或写 Wiki 细则；这些由 视觉提示词知识库 控制。

以下节点可选执行视觉词块检索/沉淀；本 starter pack 未内置视觉提示词知识库 时跳过:

```text
反推参考图
无参考图时生成 brief / 视觉方向
生成项目级 master-style
写最终提示词
优化 / 修改最终提示词
生图前需要补视觉检索
生图 / 改图后出现新可迁移机制
最终交付前确认沉淀状态
```

本流程只要求记录:

```text
触发节点
对应图片编号 / record_id
触发结果摘要或结果文件路径
沉淀状态 = 已新增 / 无需新增 / 待老板判断 / blocked
blocked 原因和恢复动作
```

子 agent 任务包必须明确写入:

```text
先读取并参考视觉提示词知识库;
完成后返回视觉提示词知识库 的结果摘要、沉淀建议或无需新增理由;
不得直接写 Wiki,除非主 agent 另行授权。
```

## 8. 母版规则

母版是项目级统一风格,不是某一行参考图的版式复刻。主 agent 必须在所有可用 `jobs/reverse-XX.md` 和 `jobs/brief-XX.md` 完成后,再读取全部反推/brief,综合提炼:

```text
jobs/master-style.md
母版字体
母版风格
```

母版字段写给老板看,必须使用中文审核版:

```text
母版字体 = 中文说明整套详情页的字体体系、字重、字号层级、颜色、可读性规则
母版风格 = 中文说明整套详情页的色彩、背景语言、光影、图标/信息模块、产品材质处理和商业调性
```

`jobs/master-style.md` 最低必须包含 6 块,缺一块不得进入最终提示词阶段:

```text
Visual Direction = 项目整体视觉气质、商业完成度、目标用户感
Background & Scene System = 背景类型、场景语言、空间层次、环境承载的卖点证明方式
Color & Lighting = 主色、辅助色、明度/饱和度倾向、光影方式
Typography = 字体风格、字重、标题/副标题/参数文字层级;不规定每张图标题坐标
Module Language = 信息承载语言的统一气质、层级和可读性规则;具体词块采用参考视觉提示词知识库
Series Consistency = 整套图之间的背景语言、文字层级、模块气质、商业完成度统一规则
```

生成母版前确认全部 reverse/brief 已完成，并确认相关视觉节点已经查阅视觉提示词知识库。母版不是重新搜一遍大词后拍脑袋定风格；它必须说明哪些单图机制升格为系列统一规则，哪些机制只保留为单图差异。

英文视觉词块可以作为内部参考,用于后续英文生图 prompt,但不要把整段英文母版直接写进表格。

母版控制:

```text
整套详情页统一视觉气质
字体系统
色调
背景语言
光影气质
icon / 信息模块风格
留白和商业调性
后期质感
系列一致性
```

母版不强行控制:

```text
每张图的具体构图
标题具体位置
产品角度
产品位置
局部特写方式
单图特殊表现
单图模块坐标
```

母版里的信息模块只定义信息承载的统一气质、层级和可读性规则,不能把检索到的视觉词块直接升格为每张图默认元素。具体词块是否采用,参考视觉提示词知识库。

老板手动填写母版时,agent 不覆盖。

## 9. 提示词阶段

```text
一张图 = 一个提示词子 agent
```

提示词子 agent 负责:

```text
只处理当前图片编号 / record_id 对应的一行
读取本行产品图 / 参考图 / 需求 / 文案
读取本行 jobs/reverse-XX.md 或 jobs/brief-XX.md
读取项目级 jobs/master-style.md
结合产品图 + 本行反推/brief + 项目级母版 + 视觉提示词知识库 结果
生成 rich clean 中文审核版最终提示词,不是摘要、骨架、字段清单或 Markdown 文档壳
生成 rich clean 英文生图 prompt
中文审核版完整正文保存到 jobs/final-prompt-XX-cn-clean.md,并生成待回填摘要/记录,不得直接调用表格 API
英文生图 prompt 保存到 jobs/prompt-XX-en-clean.txt
写 prompt-clean-check-XX.md
返回视觉提示词知识库 结果、必要的沉淀建议和待主 agent 回填的字段摘要
```

提示词子 agent 不得跨行决策、不得修改 `master-style.md`、不得更新其他行、不得直接生图、不得直接写 Wiki。

修改或优化已有最终提示词时,提示词子 agent 仍按同一流程执行:先读取本图 `jobs/reverse-XX.md` 或 `jobs/brief-XX.md`,再读取项目级 `jobs/master-style.md`,核对旧 prompt 是否遗漏本行画面机制或项目统一风格;若修改要求影响画面结构、产品动作、版式、光影、字体、信息模块或母版统一性,必须补充/重做反推或 brief,再生成新版中文审核版和英文生图版。不得只在旧 prompt 上删词、压缩或做规则清洗。

主 agent 负责:

```text
派发子 agent
确认子 agent 已产出规定文件路径
按 hard-gates 确认必要文件、clean check 结论和禁止项
正式回填表格「最终提示词」/任务进度/agent备注,并读回验证
汇总沉淀建议
把中文审核版最终提示词提交给老板确认;除非老板明确授权直接生图,不得启动生图 worker
维护表格状态、路径和日志
```

主 agent 不直接代替子 agent 写最终提示词。若临时人工补救,必须标记为"需子 agent 复核",不能视为完成。老板确认是强制生图门槛:老板未明确说直接生成时,提示词阶段完成后必须等待老板确认中文审核版最终提示词。

## 10. 单图反推 / brief 要求

最终提示词前,或任何最终提示词的优化/压缩/修改前,都必须生成或读取单图来源产物:

```text
有参考图:jobs/reverse-XX.md
无参考图:jobs/brief-XX.md
```

有参考图时,反推前可查阅视觉提示词知识库。视觉提示词知识库 的反推模板和相关视觉词块只作为补充;本 Skill 固化的最低反推结构必须完整执行。

`jobs/reverse-XX.md` 必须足够详细,能够支撑后续提示词生成;重点记录从参考图中可迁移到本项目的画面机制、商业质感和不可照抄内容。反推过程不回填表格,只保存到项目 `jobs/`。

`jobs/reverse-XX.md` 最低必须包含:

```text
画面定位 = 图片类型、核心卖点、在详情页中的作用
产品呈现 = 产品位置、占比、角度、材质/真实感、在画面中的角色
构图布局 = 标题区、主视觉区、信息区、前中后景、阅读动线
背景/场景 = 背景类型、场景语言、主色、明度、饱和度、层次关系
主视觉内容 = 最大视觉爆点、功能证明方式、场景动作或效果展示
文字与字体 = 主标题/副标题/小字/标签、字号层级、字体气质、颜色对比
信息模块 = 如本图需求或参考图存在额外信息承载,记录其功能、层级、位置和含义;具体词块采用参考视觉提示词知识库
光影与质感 = 主光源、阴影、反射、边缘光、屏幕光、环境光、商业质感
色彩系统 = 主色、辅助色、强调色、冷暖关系、色彩服务的卖点
可迁移机制 = 可复用的构图、光影、信息模块、材质、商业表达机制
一次性细节 = 只属于参考图的具体文案、品牌、数值、装饰或场景细节,不进入最终 prompt
提示词骨架 = 可转化为最终提示词的画面底稿,不是最终 prompt
```

无参考图时,`jobs/brief-XX.md` 记录:

```text
该行用户需求
产品属性 / 可见卖点
主标题 / 副标题 / 小字
根据产品属性自拟的视觉方向
背景/场景设定
构图与信息模块设想
光影与色彩方向
可迁移机制 = 可用于最终 prompt 的画面机制
缺失信息和假设
```

如果既没有参考图也没有用户需求,允许根据产品属性自拟视觉方向,但必须在 `brief-XX.md` 和 `agent备注` 中说明"无参考图、无明确需求,已根据产品属性自拟"。

修改最终提示词时,必须把 `reverse-XX.md` 或 `brief-XX.md` 当作单图来源,把 `master-style.md` 当作项目统一风格来源;新版 prompt 不是旧 prompt 的简单清洗。

## 11. 最终提示词要求

最终提示词分 clean 两份:

```text
表格「最终提示词」= rich clean 中文审核版完整画面正文,给老板看和确认
jobs/final-prompt-XX-cn-clean.md = 中文审核版文件备份
jobs/prompt-XX-en-clean.txt = 生图执行版,给模型调用
jobs/prompt-clean-check-XX.md = clean 自检记录
```

旧版 `final-prompt-XX-cn.md` / `prompt-XX-en.txt` 如果存在,只能作为历史参考,不得作为生图入口。生图阶段只读取 `jobs/prompt-XX-en-clean.txt`。

两份都必须自包含,读提示词就能想象画面结构。中文审核版必须是成熟商业出图提示词,不是工作记录、摘要、清单或只给内部看的骨架;英文生图版用于实际生成。最终提示词不是旧 prompt 的简单改写,也不是单独照搬母版。写、优化、压缩或修改时,必须先回读本行 `reverse-XX.md` 或 `brief-XX.md`,再读取项目级 `master-style.md`,以本行反推/brief 为画面底稿,把母版字体、母版风格、统一色调、光影、信息模块风格和商业质感融合进去。若缺失本行画面机制或项目级统一风格,必须补齐后才能回填。

### 11.0 提示词质量下限

`clean` 只表示去掉任务元数据和引用式表达,不表示压缩、简写或降细节。最终提示词必须 rich clean。

中文审核版和英文生图版必须具体覆盖:

```text
1. 画面定位:这张图在详情页中的作用、核心卖点、目标情绪和商业调性。
2. 版式构图:画面比例、主视觉区/标题区/信息区/留白区、阅读动线、网格或模块关系。
3. 主体呈现:产品/人物/场景主体的位置、占比、角度、姿态、与空间/道具/信息模块的关系。
4. 文案层级:主标题、副标题、小字、参数/标签的出现方式、字号/字重关系、位置和可读性安全区。
5. 信息承载:写清本图文字、图标、参数条、卖点块或对比区的功能、层级、位置、间距和可读性;视觉词块不是检索到就直接使用,必须按需求搭配和采用。卡片、箭头、引导线、callout、标签、放大镜、虚线/测量线属于标注装置,只在明确标注需求或客观讲解需求下使用。
6. 背景场景:空间层次、前中后景、承载卖点的环境细节、低噪控制和边界。
7. 材质与细节:产品关键材质、纹理、结构、反射/高光/阴影、与卖点相关的近景细节。
8. 光影色彩:主光/辅光/边缘光、冷暖、明度、饱和度、品牌主辅色和强调色。
9. 商业后期:摄影/渲染质感、锐度、景深、统一调色、边缘干净度、电商成片完成度。
10. 负向边界:仅写与本图风险相关的禁止项,避免泛泛堆一长串无关负面词。
```

以下情况视为提示词简陋,必须打回重写:

```text
只写大方向和风格词,缺少具体版式/模块/光影/材质执行
只是把用户需求改写成几段描述,没有吸收 reverse/brief 的可迁移机制
只列 copy-lock 或卖点清单,没有转成画面语言
表格「最终提示词」包含 Markdown 标题、Copy-lock 小节、检查清单、路径、任务说明或内部状态
英文 prompt 比中文审核版明显更丰富,中文审核版只是摘要
prompt-clean-check 只打勾覆盖字段,没有判断画面机制密度和商业出图可执行性
无依据地把视觉词库里的 cards / arrows / guide lines / leader lines / callout / labels / magnifier insets / measurement marks 套进不需要标注的画面
```

### 11.1 提示词确认门槛

写完中文审核版和英文生图 prompt 后,默认只进入等待确认,不得自动生图。

只有以下任一条件满足,才允许进入生图阶段:

```text
老板在项目级或单图级明确说:直接生成 / 直接生图 / 不用确认提示词 / 按你写的直接出图
老板已看过中文审核版最终提示词并明确确认
```

必须记录确认来源:

```text
prompt_approval = confirmed_by_boss | direct_generation_requested
approval_scope = project | image-XX
approval_source = 老板原话摘要 / 消息时间 / 表格字段或任务备注来源
approval_record_path = status.md / prompt-history.md / jobs/task-XX-generate.json
```

如果没有确认来源,主 agent 必须停止在提示词阶段,把 rich clean 中文审核版最终提示词发给老板确认。不得只发摘要给老板确认;不得因为英文 prompt 已保存、任务进度是 `待生图`、worker 队列空闲或 API 可用就自动启动生图。

反推不是最终提示词。反推里的产品呈现、构图布局、阅读动线、背景/场景、主视觉、文字字体、信息模块、光影质感、色彩系统和可迁移机制,必须被转写为干净画面描述;不得把分析口吻、字段说明、任务说明、项目名、图片编号、record_id、路径、生图渠道、Markdown 标题写进最终提示词。禁止写 `按参考图`、`参考图风格`、`follow the reference`、`based on reference`、`reference layout` 等引用式表达。

产品图作为生图输入素材传给生图任务;最终提示词不要写产品一致性保护词,不要写 `only use the provided product image`、`do not redesign the product`、`keep all original features`、`maintain recognizable product appearance` 等约束句,也不要写中文等价强约束如“严格保持一致 / 必须沿用 / 不能改变产品 / 同一款产品不变 / 产品身份保持统一”。有产品图输入时,产品主体交给产品图锁定;prompt 只轻量描述产品在画面中的角色、位置、占比、目标角度、姿态、光影和商品锚点关系,不得长篇复述包装结构、包装文字、颜色块、规格或零件细节,避免诱导模型重绘产品。提示词重点写画面比例、产品在画面中的位置/占比/目标角度、对应角度产品图路径、文字内容、字体风格、信息模块、背景、光影、色调、商业质感和语言限制。

产品词正确写法是“观察式锚点”,不是“保护式命令”。例如可写:

```text
绿色迷彩犬用胸背作为三角度展示主体,黑色织带、黑色包边和银灰反光边线作为可见结构锚点。
侧面视角表现胸背的包覆厚度和腹部织带路径,背面视角表现顶部提手与背部面板关系。
```

不要写:

```text
严格保持产品完全一致
必须沿用所有原始结构
不能改变产品
三件必须是同一款产品不变
```

必须写清:

```text
产品身份(轻量观察式锚点,不写成产品保护声明或一致性命令)
画面比例
本行反推/brief 中的核心画面机制
项目级母版中的统一字体、色调、光影、信息模块和商业质感
构图
产品位置 / 占比 / 目标角度 / 对应角度产品图路径
前中后景
文字内容和文字区域
字体风格
icon / 信息模块数量和位置
背景场景
光影材质
色调
商业质感
语言限制
语言限制 / 合规限制 / 画面边界
```

主 agent 在提示词阶段只做硬门槛验收:必要文件是否存在、`prompt-clean-check` 是否给出通过结论、中文审核版是否含 Markdown 标题/路径/字段说明/任务状态/引用式表达等禁止项。不得新增多图人工复核流程;老板未确认时不得生图。

禁止写引用式表达:

```text
按参考图
参考图风格
follow the reference
based on reference
reference layout
```

## 12. 沉淀状态

沉淀动作由 视觉提示词知识库 控制。详情页流程只做调度和验收:

```text
确认每个视觉节点已触发视觉提示词知识库
汇总子 agent 返回的沉淀状态
主 agent 按视觉提示词知识库 的规则执行或确认 Wiki 写入
在 status.md / prompt-history.md / generation-log.md 记录沉淀状态
发图或最终回复前报告:已新增 / 无需新增 / 待老板判断 / blocked
```

生图如果只是执行已完成沉淀检查的 clean prompt,不重复沉淀同一批机制；生图/改图后若出现提示词阶段未覆盖的新可迁移机制,再次查阅视觉提示词知识库。

## 13. 生图阶段

```text
一张图 = 一个生图 worker
```

生图 worker 是独立执行单元,可以是:

```text
OpenClaw 原生 image_generate 后台任务
后台 runner / 本地 API 脚本进程
必要时的一次性子任务
```

生图任务负责:

```text
读取 jobs/prompt-XX-en-clean.txt
按生图渠道调用生图工具 / runner
等待 completion event 或后续可恢复检查拿到真实生成文件
保存/复制图片到 outputs/
写 jobs/image-XX-result.json
更新 jobs/task-XX-generate.json
更新 generation-log.md / log.md / status.md
返回 output 路径、result 路径和 worker 输入记录
```

生图 worker 默认不回填表格、不发图。主 agent 确认 output/result 存在后统一回填 `设计图路径`、`任务进度`、`agent备注` 并发图。

生图 worker 启动前必须有提示词确认记录。若 `jobs/task-XX-generate.json` 或等价任务包里没有 `prompt_approval`、`approval_scope` 和 `approval_source`,worker 必须返回 `prompt_not_confirmed`,不得调用生图工具。只有老板明确授权直接生图或确认过中文审核版最终提示词,才可以执行英文 prompt。

`已完成` 只表示生成图已真实落盘、result/task 已写完成、设计图路径已回填。worker 不单独把"生成结束"、completion announcement、`Background task started` 或计划句当成"已完成"。

生图任务不负责:

```text
不反推
不改提示词
不写 Wiki
不直接发图
```

生图阶段只执行提示词阶段生成并保存、且已获老板确认或已明确授权直接生成的 clean 英文生图 prompt。若缺少提示词确认记录,生图任务必须返回 `prompt_not_confirmed` 并写 pending_confirmation result/task;不得调用生图工具。如果英文 prompt 缺失、自相矛盾、仍含"参考 master-style / 按 reverse"这类引用式表达,或明显不可执行,生图任务必须返回 `prompt_invalid` 并写 failed result/failure_reason;不得擅自修 prompt。要改提示词,必须回到提示词阶段,同时更新表格中文审核版和 `jobs/prompt-XX-en-clean.txt`。

长耗时生图不阻塞主会话等待完成。主 agent 发起生图后,立即把表格任务进度改为 `生图中`,并在 `status.md` / `generation-log.md` 写入:

```text
图片编号
生图渠道
prompt 路径
预期 output 路径
taskId / processId / sessionId
log 路径
启动时间
当前状态
```

OpenClaw 原生 `image_generate` 可直接作为后台生图任务,等待 completion event 或按需查 status 后统一记录和回填。`Background task started` 只代表已启动,不代表成功;completion 失败(限流、超时、provider 错误)必须写 failed result 和 failure_reason,不标完成。YGAPI / API 脚本 runner 当前是同步 CLI 时,不要在主会话 `Wait-Job` 长等;应后台启动,记录 process/session/log/output,由 runner、完成事件或后续检查流程完成回填。

如果 worker/subagent 返回但没有 output/result,视为空跑失败,不是完成。记录失败原因后,按策略重派、降并发、切换主会话受控直连或使用 durable TaskFlow;不得假装成功。

每张图必须有独立生图 worker。worker 可以由 OpenClaw 原生 `image_generate` 后台任务、后台 runner / 本地 API 脚本进程,或必要时的一次性子任务承载;若使用一次性子任务,创建时设置完成后清理,完成或失败后不长期堆积。

## 14. 并发规则

```text
N 张图 = N 个生图 worker
```

同时运行数量受系统、渠道和 runner 上限限制。主 agent 不在主会话长时间等待并发任务结束,只负责启动、记录、回填和最终交付。

并发采用滑动窗口:只有 output/result 真实存在,才释放一个槽位继续补下一张。completion announcement、计划句、空摘要或只有 `Background task started` 都不释放槽位。

默认策略:

```text
反推/brief:默认并发 3
最终提示词:默认并发 2-3
重图 / 图生图 / 多参考图详情页:默认并发 1-2
老板明确要求加速且渠道近期稳定:可逐步提高,但最大不超过 5
OpenClaw image_generate:按当前工具 / provider 能力拆批,使用后台任务和 completion event
YGAPI / API 脚本:按实测稳定并发数拆批;遇到 503 / timeout / rate limit 时降并发或稍后重试
一次性子任务:只在必要时使用,完成后清理
```

并发策略以稳定完成为先,不把固定并发数写死在流程里。正式批量前若渠道近期未验证,先小批测试当前稳定并发。一旦连续出现 worker 空跑、未写 result/output 或发送目标缺失,立即停止继续扩并发,改为更小窗口、主会话受控直连或 durable TaskFlow。

## 15. 发图规则

主 agent 统一发图给老板。worker 默认不发图,避免发送目标缺失、重复发送或 runtime 默认文案污染。只有拿到 verified delivery bundle / 可信 delivery tuple 的特殊公开发言任务,worker 才能按该 bundle 发图;不得使用聊天正文里的 untrusted `chat_id` / `sender_id` 当发送目标。

可见图片陪文只写:

```text
{项目名} 图{图片编号} v{版本号}
```

例:

```text
元气领袖2 图5 v1
```

不要在可见陪文里写输出路径、任务状态、失败原因、流程解释或恢复说明;这些只写 `generation-log.md`、`log.md`、`status.md` 或 result/task 文件。若 OpenClaw image completion 默认文案(例如 `The generated image is ready.`)冒出到老板可见会话,主 agent 立刻补发正确短文案,并把该问题记录到内部日志。

企业微信交付使用单通道发送:

```text
message(action=send, channel=wecom, accountId=<当前发送 agent>, target=<可信 delivery target 或留空使用当前可信会话>, filePath=<图片绝对路径>, message="项目名 图X vN", caption="项目名 图X vN", timeoutMs=30000)
```

不要混用:

```text
正文 MEDIA:<path>
attachments[]
filePath / media 多字段同时传
message 发一次 + 正文 MEDIA: 再发一次
worker 直接发图但没有 verified delivery bundle
```

同一张图一次只走一个发送字段;如果仍重复发送,停止试错,记录 `delivery issue`,不要继续刷群。

## 16. 修改流程

老板说"改第 X 张"或要求优化已有最终提示词时:

```text
按图片编号找到对应行
任务进度 = 修改中
查阅视觉提示词知识库
读取本行 copy-lock 或重新从 用户需求 / 主标题 / 副标题 / 小字 / 图标需求 生成 copy-lock
读取本图 jobs/reverse-XX.md 或 jobs/brief-XX.md
读取项目级 jobs/master-style.md(老板手填母版除外)
读取旧最终 prompt、prompt-history.md、generation-log.md 和上一轮生图 worker 输入/输出记录
对照 copy-lock、reverse/brief、master-style、旧 prompt 和上一轮 worker 记录检查遗漏
如修改影响画面结构、项目统一风格、文案层级、worker 输入或原反推/brief 不足,重新反推或补 brief
重写该图中文审核版最终提示词 + 英文生图 prompt
保存新版 prompt 到 jobs/
子 agent 只生成新版提示词文件和待回填摘要;主 agent 验收后回填表格最终提示词和 agent备注,并读回验证
按视觉提示词知识库 确认沉淀状态
老板确认新版提示词后再重新生图,或按老板明确要求直接生图
回填新设计图路径
发给老板
```

修改仍按单图任务执行,不影响其他图片。修改最终提示词不得只做文字清洗、删除语言/合规/画面边界、替换产品一致性句式或压缩旧 prompt;必须回到本行 copy-lock、reverse/brief、项目级 master-style、旧 prompt 和上一轮 worker 记录,把文案锁定、画面机制、统一风格和生图输入重新融合完整。

## 17. 落地重点

```text
1. 图片编号定位,不能按表格顺序。
2. 每张图独立任务,不能一锅端。
3. 有参考图必须先触发视觉提示词知识库,再按固定最低结构详细反推;无参考图写 brief;反推/brief 不回填表格。
4. 母版必须在读取全部 reverse/brief 后项目级整合,保存 master-style.md,再回填母版字段。
5. 最终提示词必须自包含,不能写"按参考图";修改最终提示词时必须回读 copy-lock、reverse/brief、master-style、旧 prompt 和上一轮 worker 记录,不能只改旧 prompt。
6. 生图只执行已获老板确认或已明确授权直接生成的最终提示词,不临时改;prompt 未确认返回 `prompt_not_confirmed`,prompt 不可执行时返回 `prompt_invalid`;长耗时生图后台运行,不阻塞主会话等待。
7. 图片列不稳定时,只写设计图路径。
8. 生图必须一张图一个独立 worker;必要时使用一次性子任务,完成后清理,避免堆积。
9. 主 agent 统一发图,单通道交付,避免重复发送。
10. 状态、反推、brief、master-style、prompt、长日志必须落盘,主会话只放摘要和文件路径,避免上下文爆掉。
```

## 18. 上下文降载与恢复

出现以下情况时,必须主动降载:

```text
Context overflow
tool loop overflow
compaction 后仍 overflow
主会话已经堆积大量 prompt / JSON / 图片 metadata / 子任务长回报
```

处理方式:

```text
1. 停止继续往主会话堆长内容。
2. 立即更新 status.md / generation-log.md / prompt-history.md。
3. 主会话只报告:当前状态、产物路径、关键问题、下一步、详细日志文件路径。
4. 必要时新开干净上下文,用 Recovery Summary 恢复。
```

Recovery Summary 格式:

```text
# Recovery Summary

## Task
用户原始目标

## Current Progress
已完成内容

## Outputs
产物路径列表

## Known Problems
已知问题

## Important Decisions
关键决策

## Files to Read
- status.md
- generation-log.md
- prompt-history.md
- jobs/reverse-XX.md / jobs/brief-XX.md / jobs/master-style.md
- jobs/prompt-XX-en-clean.txt
- jobs/visual-phrase-trigger-XX.md
- jobs/phrase-deposit-status.md

## Next Action
下一步动作
```

恢复时不要复制完整聊天历史,不要贴完整工具 JSON,不要把所有 prompt 全部塞回 session。

