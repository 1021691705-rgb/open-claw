---
name: partial-image-edit
metadata:
  allowed-tools: image_generate, image, read, write, exec, message, wiki_search, wiki_get, wiki_lint
  category: image-editing
user-invocable: true
description: "局部修改图片：DINO/bbox 定位裁切，crop 局部重绘，生成后按新内容 mask 或 bbox 原位羽化贴回。"
---

# Partial Image Edit / 局部重绘

用于“只改一张图里的某个局部”，不是整张重生。

核心口径：

```text
前置 DINO = 找位置 / 出 bbox / 裁 crop / 给用户确认
生图 = 只重绘 crop
后置贴回 = 先判断是否同 footprint；同 footprint 用原目标 SAM mask 扩大羽化，形状变化用新内容 mask 或 bbox 原位羽化
```

**贴回 mask 分两类，不要混用。**

- 同 footprint 改色/改材质/小幅纹理变化：可以并且优先用原图 DINO/SAM 得到的目标轮廓 mask，裁成 crop-space mask 后 `--keep-mask-expand` 扩大、`--blend` 羽化，再 stitch。因为目标形状不变，原轮廓就是最稳的贴回边界。
- 换主体、改姿态、改形状、改文字/信息模块：不要用原图旧轮廓当最终贴回区域。应使用生成后新内容 mask，或用覆盖旧内容完整 footprint 的 keep-box / reviewed full-crop，否则容易露旧内容或切掉新内容。

---

## 触发

用户说这些就用本 skill：

- 局部修改、只改这里、裁出来重绘、截取这个位置再拼回去。
- 改文字/数字/按钮/卡片/卖点区/背景块。
- 改人物姿态、手势、动作、手部、脸部局部。
- 改产品某一块、颜色、材质、小部件。
- 海报/详情页/产品图已定稿，只改局部。

---

## 工具分工

- `GroundingDINO`：根据文字找目标 bbox。前置负责定位裁切；后置可用于在生成图里找新内容。
- `SAM-HQ`：根据 bbox/点位抠 mask。同 footprint 改色/材质时可用原目标 mask；形状变化时默认在**生成后**抠新内容 mask。
- `scripts/crop_and_stitch.js crop`：从原图裁出 context crop；默认正方形，长条区域可 `--square false`。
- `scripts/crop_and_stitch.js stitch`：把 edited crop 用 `keep-mask` / `keep-box` / reviewed `full-crop` 拼回原图。
- `scripts/partial_edit_gate.js`：`check-crop`、`check-mask`、`check-final`。
- `image_generate`：只重绘 crop，不负责裁切和拼回。

命令示例见：`references/commands.md`。完整解释见：`references/workflow.md`。

---

## 标准流程

```text
1 获取原图
2 DINO 在原图找目标 bbox
3 用 bbox 裁 context crop，并在 crop meta 里记录 `--locator dino` / `--bbox-source dino`
4 必须先把 crop 发给用户确认；用户没确认前不能生图
5 用户说不准：调 DINO/bbox/context 重裁；还不行再用 image 视觉模型辅助
6 用户确认后再 check-crop，必须带 `--user-confirmed-crop true`；gate 会校验 locator 是否为 DINO。若 DINO 失败，必须记录 `--dino-attempted true --manual-fallback-reason <reason>` 才能作为 fallback 通过
7 生成后判断贴回方式
8 stitch 拼回原图
9 check-final 通过后，只交付最终完整图
```

### 生图前硬闸门

必须满足：

- 有原图本地路径。
- 有明确 bbox。
- bbox 来源必须是 DINO/GroundingDINO，并在 crop meta 中记录 `locator=dino`；若不是，必须先实际尝试 DINO，并记录明确 fallback 原因。
- 已把 `crop-resized.png` 或等效 crop 预览发给用户确认。
- 用户明确确认 crop 区域正确；不能只靠内部视觉检查或脚本 gate 代替用户确认。
- crop 只包含目标和必要上下文，不是半张图/整图。
- `partial_edit_gate.js check-crop --reviewed-crop true --user-confirmed-crop true` 得到 `GATE_PASS`。

没有 DINO locator、用户明确确认、`GATE_PASS`，不得调用 `image_generate`。`--reviewed-crop true` 只代表内部检查，不代表用户确认。人工 bbox 只能作为“DINO 已尝试但失败”的显式 fallback，不能静默替代 DINO。

---

## 贴回决策

生成后先判断：这次修改是否保持原目标 footprint。

### A. 同 footprint：原目标 SAM mask 扩大羽化贴回

适合：

- 产品整体改色、改材质、轻微纹理变化。
- 局部部件颜色变化，形状/尺寸/位置不变。
- 需要精细保留周围背景、文字、人物和光影关系。

流程：

```text
原图 DINO/SAM 目标 mask → 按 meta.cropBox 裁成 crop-space mask → edited-crop.png → keep-mask-expand → blend → keep-mask stitch
```

要求：

- `--keep-mask` 必须是 crop-space mask：和 crop 原始区域同坐标/同尺寸，或已经裁成 crop 尺寸。不要把整张原图 mask 直接传给 stitch，让脚本整图缩放成 crop mask。
- mask 要适度扩大，覆盖抗锯齿、旧边缘、阴影和接触面；产品改色常用 `--keep-mask-expand 8-24`，`--blend 6-14`。
- 旧边缘露出时先增加 `keep-mask-expand`；边缘硬再增加 `blend`。不要先用大 keep-box 顶。

### B. 形状变化且新内容边界清楚：生成后 DINO + SAM 抠新内容贴回

适合：

- 换成另一个清晰主体。
- 新主体边界清楚，适合轮廓贴回。
- 需要避免盖住周围文字/logo/背景。

流程：

```text
edited-crop.png → DINO 找新内容 bbox → SAM-HQ 抠新 mask → expand → feather → keep-mask stitch
```

要求：

- 抠的是**生成后的新内容**，不是原图旧主体。
- mask 要扩大，覆盖抗锯齿、旧边缘、阴影和接触面；stitch 时用 `--keep-mask-expand`。
- mask 太紧、污染文字/logo/背景，先修 mask；修不好改用 bbox 贴回。
- 复杂主体/产品/人物局部建议跑 `check-mask`。

### C. 不适合 SAM：bbox 原位羽化贴回

适合：

- 改字、改数字。
- 按钮、卡片、信息模块重排。
- 人物动作、姿态、手势变化。
- 主体形状明显变化。
- 生成结果是一整块局部重绘，不是可稳定抠出的主体。
- 需要覆盖旧内容和周围重绘背景。

流程：

```text
edited-crop.png → resize 回 crop 原始尺寸 → 按旧内容 bbox/keep-box 原位贴回 → 只羽化 bbox 边缘
```

不要再跑 SAM，否则容易露原文字、原手臂、旧姿态边缘，或把新内容切掉。

推荐：

- `keep-box` 覆盖旧内容完整 footprint。
- `keep-expand 12-24px` 或 `3%-5%`。
- 文字/数字 `blend 6-12px`；姿态/背景块 `blend 18-32px`。

### D. 最后兜底：reviewed full-crop

只在 keep-mask / keep-box 都贴不住，且人工确认 crop 整体可以覆盖回去时使用：

```text
--full-crop true --reviewed-full-crop true
```

不能默认 full-crop。

---

## 拼回调整速记

```text
旧内容露出 → 先扩大 keep-box / mask expand，不要先加大羽化
边缘太硬 → 增大 blend
文字糊/边缘脏 → 减小 blend，文字通常 6-12px
新内容被切掉 → mask 不适合，改 keep-box 或 full-crop
动作/姿态残留旧肢体 → 不要 SAM，用 bbox 原位贴回并扩大 keep 区
整体错位 → 修 bbox/坐标，不靠羽化遮
周围误改 → 缩小 keep-box 或改用新内容 mask
```

羽化原则：

```text
keep 中心 = 100% 编辑图
keep 外部 = 100% 原图
边缘 = blend 过渡
```

不是把整张 crop 降透明度贴回。

---

## 交付规则

交付前必须跑：

```text
partial_edit_gate.js check-final --stitch-mode keep-mask|keep-box|full-crop-reviewed
```

没有 `GATE_PASS` 不得交付或声称完成。

`GATE_PASS` 之后不要反复做额外视觉/像素核验拖慢交付；老板会检查成品，有问题再按反馈返修。交付前只确认输出文件存在、尺寸等于原图、`check-final` 通过。

**不要转发生成中间图。** 局部修改中，`image_generate` 完成事件返回的 edited crop / generated crop 只当作内部素材；不得按完成事件默认提示把该 crop 直接用 `message` 发给老板。必须先 stitch 回原图并通过 `check-final`，老板明确要求看过程图时才单独发送 crop/mask/羽化标注。

产品改色/材质类优先用目标 SAM 轮廓 `keep-mask`：先由 DINO/SAM 得到目标遮罩，按 crop 裁出同坐标 crop-space mask，再在 stitch 时用 `--keep-mask` + 适度 `--keep-mask-expand` + `--blend` 做扩大和羽化。不要默认用大 `keep-box` 硬贴。只有 SAM mask 明显不准、漏边或无法覆盖旧内容时，才使用紧贴目标 footprint 的 `keep-box` 作为 fallback，并明确记录原因。

最终只交付贴回原图后的完整 `final.png`。不要默认发 crop、mask、bbox、羽化标注图、中间生成图，尤其不要把 `image_generate` 返回的 edited crop / 剪切后的生成图当作成品发给用户。

如果收到生图完成事件，先把 edited crop 按本流程 stitch 回原图并通过 final gate；只发送贴回后的 final full image。用户要求看过程、羽化遮罩、剪切范围或需要排查贴回问题时，再按需导出并发送标注图/过程图。标注图默认用三层清晰口径：蓝色虚线框 = `CROP CONTEXT` / 裁切上下文，黄色虚线框或半透明框 = `FEATHER <n>px` / 羽化过渡区，红色实线框 = `KEEP AREA` / 实际替换区；标签用箭头或引线标清楚。红色 keep 区必须视觉上位于蓝色 crop context 内，避免让用户误解为贴回超过剪切区。

---

## 模型与依赖

模型权重不放 skill 内，固定放：

```text
models/segment_anything/
  grounding-dino/
  sams/
```

默认：`GroundingDINO_SwinT_OGC + sam_hq_vit_b`；复杂边缘备用 `sam_hq_vit_l`。

Windows / CUDA / VS Build Tools 细节见：`references/grounded-sam-hq-windows.md`。

Node/sharp 首次安装或环境变化时检查：

```powershell
npm --prefix skills/partial-image-edit install
npm --prefix skills/partial-image-edit run check
```

日常任务不要每张图重复自检。

---

## 词块沉淀

局部重绘完成后，按视觉提示词知识库 轻量收尾：

- 只是技术流程、贴回策略、模型行为，不强行沉淀视觉词块。
- 产生可复用视觉机制时，再查重和沉淀。
