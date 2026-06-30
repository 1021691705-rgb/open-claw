# Ecom Poster Phase Index

先读 `hard-gates.md`。之后只按当前阶段读取对应文件/小节，避免把长 reference 全量塞进上下文。

## 新项目 / 建表 / 字段

- `table-schema.md`：字段、状态、定位、路径、审核字段规则。
- `workflow.md`：项目目录与素材接收、表格字段、状态流转、图片编号定位。

## 素材包 / xlsx / 图片落盘

- `workflow.md`：项目目录与素材接收。
- `table-schema.md`：路径规则。
- 产物：`jobs/material-extraction-manifest.md|json`、`jobs/material-audit.md|json`。

## 队列 / 上下文降载

- `workflow.md`：主控瘦身与安全下放、可恢复并发调度、上下文降载与恢复。
- `subagent-contracts.md`：Task Package Record、辅助 worker、队列监督 worker。

## 反推 / brief

- `subagent-contracts.md`：Task Package Record、提示词子 agent 契约、单图反推 / brief 要求。
- `workflow.md`：检索沉淀 视觉提示词知识库参考、单图反推 / brief 要求。

## 母版

- `workflow.md`：母版规则。
- 进入最终提示词前必须已有 `jobs/master-style.md` 或老板手填母版来源。

## 最终提示词

- `subagent-contracts.md`：提示词子 agent 契约、最终提示词要求、clean check、完成条件。
- `workflow.md`：提示词阶段、最终提示词要求、提示词确认门槛。
- `table-schema.md`：审核字段语言规则。

## 生图

- `subagent-contracts.md`：生图 worker 契约、job.json、result.json、完成条件。
- `workflow.md`：生图阶段、并发规则、尺寸支持与后处理确认、版本化输出。

## 表格回填 / 验证

- `table-schema.md`：状态、生成图路径与版本、审核字段语言规则。
- `subagent-contracts.md`：主 agent 完成条件、表格更新准备 worker。

## 发图 / 交付

- `workflow.md`：发图规则。
- `subagent-contracts.md`：发图规则。
- 必须先查 `jobs/delivery-ledger.json`。

## 修改单图

- `workflow.md`：修改流程。
- `subagent-contracts.md`：提示词子 agent 契约、最终提示词要求、生图 worker 契约。
