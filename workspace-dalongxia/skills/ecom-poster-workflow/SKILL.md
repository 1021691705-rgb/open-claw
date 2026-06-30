---
name: ecom-poster-workflow
description: "Ecommerce poster and product-detail visual workflow with table state, project files, visual-phrase skill triggers, per-image prompt subagent, and per-image generation worker."
---

# Ecom Poster Workflow

本 Skill 是电商详情页 / 海报 / 产品卖点图的执行入口。入口文件只保留红线；完整步骤读 references。

## 先读

- `references/hard-gates.md`：最短硬门槛；触发后先读。
- `references/phase-index.md`：阶段读取索引；用它决定接下来读哪一小节。
- `references/workflow.md`：流程、素材、队列、母版、修改、交付细则。
- `references/table-schema.md`：字段、状态、路径、回填规则。
- `references/subagent-contracts.md`：反推/提示词子 agent 与生图 worker 契约。

若 reference 与本文件冲突，以本文件为准；若长 reference 与 `hard-gates.md` 冲突，以 `hard-gates.md` 为准。触发本 Skill 后，只强制先读 `hard-gates.md` + `phase-index.md`；之后按阶段读取对应小节，不要把所有长 reference 全量塞进主会话。

## 角色边界

```text
表格 = 任务单 + 状态机 + 结果库
项目文件夹 = 素材和产物库
视觉提示词知识库 = 可选参考库，用于检索可复用视觉词块和反推模板；本 starter pack 不内置独立视觉提示词知识库
主 agent = 调度 / 项目级母版 / 沉淀 / 汇总 / 回填 / 发图
提示词子 agent = 单图反推或 brief + 单图最终提示词
生图 worker = 只执行已获老板确认或已明确授权直接生成的 clean 英文 prompt + 保存图片 + 写 result/log
```

## 硬红线

硬红线集中维护在 `references/hard-gates.md`，入口不再复制长规则，避免读取漏项。必须先读 hard-gates；执行到某阶段时再按需读取长 reference 的对应小节。

最短摘要：

1. 表格 = 任务单 + 状态机 + 结果库；项目文件夹 = 素材和产物库。
2. 先拆需求、存素材、回填路径和角度标签；未完成不得反推。
3. 多图任务文件化，主会话只保留摘要和路径。
4. 反推/brief、最终提示词、生图 worker 默认一图一个一次性隔离子任务。
5. 子 agent 只写文件和待回填摘要；正式回填表格、读回验证、发图都由主 agent 做。
6. 最终词必须 rich clean；方向稿、需求复述、字段拼接、空泛风格词、引用式表达都 hard fail。
7. 未经老板确认中文审核版、且无明确直接生图授权，不得启动生图。
8. output/result/task/表格读回验证不完整，不算完成。
9. worker 默认不发图；主 agent 查 delivery ledger 后单通道交付。

阶段细节位置：

- 建表/字段/状态/路径：`references/table-schema.md`
- 素材、队列、母版、修改、交付：`references/workflow.md`
- 反推/brief、提示词、生图 worker 输入输出：`references/subagent-contracts.md`

## 标准目录

```text
work/ecom-poster-projects/{项目名}/
├─ product/      # 产品图
├─ refs/         # 参考图
├─ jobs/         # reverse/brief/master-style/prompt/job.json
└─ outputs/      # 生成图；旧 output/ 只作历史兼容，不写新产物
```

## 一句话流程

```text
建项目 → 拆需求/存素材 → 视觉节点可选查阅视觉提示词知识库 → 单图反推或 brief → 汇总 master-style → 单图提示词子 agent 锁定表格字段并写 clean 中英 prompt → 主 agent 确认沉淀状态 → 老板确认提示词或已明确授权直接生图 → 单图生图 worker 后台执行并落盘/result → 主 agent 回填表格 → 主 agent 短陪文发图 → 按单图修改流程返工
```
