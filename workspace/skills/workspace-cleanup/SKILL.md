---
name: workspace-cleanup
description: Unified OpenClaw workspace cleanup and space analysis. Use when the user wants to analyze .openclaw disk usage, clean residual files, reduce workspace size, clean checkpoints, clean old backups, or remove dreaming session residue. Includes routine space analysis with checkpoint reporting, routine junk cleanup for SQLite temp files and orphaned session artifacts, checkpoint cleanup with retention, and a separate dreaming-residue cleanup flow.
---

# Workspace Cleanup

统一处理 OpenClaw 工作目录中的空间分析、常规垃圾清理、checkpoint 清理，以及 dreaming 残留专项清理。

## 核心规则

1. 先分析，再确认，再执行。
2. 不删除活跃数据库、活跃 session 主文件、当前配置、插件运行时二进制。
3. checkpoint 属于空间分析的一部分。
4. dreaming 残留是独立专项，不并入常规空间分析主流程。
5. 如需改配置，必须走 Config Change Loop。
6. 如需停 Gateway 或重启，必须明确说明并做验证。
7. 迁移阶段保留旧 skill，只有在新 skill 验证通过并且用户明确同意后才删除旧 skill。

## 功能

### 1. 空间分析

运行：`scripts/analyze-space.ps1`

分析内容：
- `.openclaw` 顶级目录大小
- `memory/*.tmp-*`
- `agents/*/*.deleted.*`
- `agents/*/*.reset.*`
- `agents/*/*.checkpoint.*`
- `work/backups/*`
- `work/config-backups/global/*`
- Top 大文件

checkpoint 必须在分析结果里明确输出：
- 总 checkpoint 数量和大小
- 每个 agent / session 的 checkpoint 数量和大小
- 按默认保留 3 个时预计可释放空间

### 2. 常规垃圾清理

运行：`scripts/clean-space-junk.ps1`

默认处理明确可安全删除的内容：
- `memory/*.tmp-*`
- `agents/*/*.deleted.*`
- `agents/*/*.reset.*`

可选处理：
- 旧 config 备份
- 明确标记的 legacy 备份目录

默认先用 `-DryRun` 预览，再按用户确认执行。

### 3. Checkpoint 清理

运行：`scripts/clean-checkpoints.ps1`

策略：
- 默认每个 session 保留最近 3 个 checkpoint
- 支持用户指定保留数量
- 支持 Dry Run
- 永远不删除 session 主 `.jsonl`

### 4. Dreaming 残留专项清理

运行：`scripts/clean-dreaming-sessions.ps1`

适用情况：
- `dreaming-narrative-*` session 残留
- `sessions.json` 被 dreaming 污染
- dreaming transcript 残留

必须保留的流程：
1. 停 Gateway
2. 备份 `sessions.json`
3. 删除 dreaming entry
4. 删除对应 transcript
5. 启动 Gateway
6. 验证 Gateway running
7. 验证 dreaming 残留数量

支持：
- `-DryRun`
- `-SkipRestart`

## 推荐工作流

### 用户说“看看还能清什么”
1. 运行 `analyze-space.ps1`
2. 报告 checkpoint、tmp、deleted、reset、旧备份
3. 给出建议
4. 等用户确认

### 用户说“清理空间”
1. 先分析
2. 默认建议先清：
   - `memory/*.tmp-*`
   - `.deleted.*`
   - `.reset.*`
   - checkpoint
3. 按用户确认执行

### 用户说“清理 dreaming 残留”
直接进入 dreaming 专项流程，不必先跑全量空间分析。

## 迁移说明

本 skill 吸收以下旧 skill：
- `checkpoint-cleanup`
- `cleanup-dreaming-sessions`

迁移期间先备份旧 skill 到 `~/.openclaw/work/backups/`，不直接删除旧 skill。只有验证通过并得到用户确认后，才删除旧 skill 目录。
