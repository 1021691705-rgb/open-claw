
# Partial Image Edit Workflow / 局部重绘完整流程

用于“只改一张图里的某个局部”，不是整张重生。

核心原则：

```text
前置 DINO = 找位置 / 裁 bbox / 给用户确认
生图 = 只重绘 crop
后置贴回 = 按修改类型选择：同 footprint 用原目标 SAM mask 扩大羽化；形状变化用新内容 mask 或 bbox 原位羽化
```

原图旧 mask 只适合同 footprint 的改色/改材质/轻微纹理变化。文字、姿态、动作、换主体或形状变化时，不要用原图旧轮廓当最终贴回区域，否则会露旧内容或切掉新内容。

---

## 触发场景

用户说以下内容时使用本 skill：

- 局部修改、只改这里、只改这个区域
- 裁出来重绘、截取这个位置再拼回去
- 改一块文字、数字、按钮、卖点区、背景块
- 改人物姿态、手势、动作、脸部/手部局部
- 改产品某一块、换颜色/材质/小部件
- 海报/详情页已定稿，只需要改局部

---

## 工具分工

### 1. GroundingDINO

作用：

```text
根据文字描述，在原图或生成图里找目标位置，输出 bbox。
```

前置阶段只用它找原图修改位置，不负责最终贴回。

### 2. SAM-HQ

作用：

```text
根据 bbox / 点位抠出目标 mask。
```

按场景使用：

```text
同 footprint 改色/材质：原图目标 mask → 裁成 crop-space mask → expand + feather → 贴回
形状变化且新内容清楚：edited crop → DINO 找新内容 → SAM-HQ 抠新内容 mask → expand + feather → 贴回
```

### 3. crop_and_stitch.js

路径：

```text
skills/partial-image-edit/scripts/crop_and_stitch.js
```

核心工具：

```text
crop   = 从原图裁出 context crop
stitch = 把 edited crop 拼回原图
annotate = 按需导出标注图
```

### 4. partial_edit_gate.js

路径：

```text
skills/partial-image-edit/scripts/partial_edit_gate.js
```

流程闸门：

```text
check-crop  = 生图前检查 crop 是否合格
check-mask  = 使用 mask 贴回前检查 mask 是否合格
check-final = 交付前检查是否为完整 stitched final
```

### 5. image_generate

只负责重绘 crop，不负责裁切和拼回。

---

## 标准流程图

```text
[1 获取原图]
        ↓
[2 DINO 识别原图目标位置]
输出 bbox，不抠最终 mask
        ↓
[3 用 bbox 裁出 context crop]
工具：crop_and_stitch.js crop
默认正方形，可按需要 --square false
        ↓
[4 发 crop 给用户确认]
必须把 crop-resized.png 或等效 crop 预览发给用户看
用户明确确认区域对不对
不对：先调 DINO 目标词 / bbox / context 重新裁
还不行：再用 image 视觉模型介入判断区域
        ↓
[5 crop gate]
工具：partial_edit_gate.js check-crop
必须在用户确认后运行，并带 --user-confirmed-crop true
用户确认 + GATE_PASS 后才允许生图
        ↓
[6 crop 局部生图/重绘]
工具：image_generate
输入 crop-resized.png
输出 edited-crop.png
        ↓
[7 判断贴回方式]
A. 同 footprint 改色/材质 → 原目标 SAM mask 裁成 crop-space mask，扩大羽化贴回
B. 形状变化且新内容边界清楚 → 生成后 DINO + SAM-HQ 抠新 mask
C. 不适合 SAM → bbox 原位贴回，只羽化 bbox 边缘
        ↓
[8 stitch 拼回原图]
工具：crop_and_stitch.js stitch
        ↓
[9 final gate]
工具：partial_edit_gate.js check-final
        ↓
[10 交付最终完整图]
默认只发 final.png
```

---

## 详细流程

## 1. 获取原图

至少需要：

1. 原图路径或用户上传图片。
2. 用户要改什么。
3. 用户指定区域方式之一：
   - 自然语言位置，例如“左上角的按钮”“人物右手”“胸前文字”；
   - 用户圈选/截图；
   - 像素框 `x,y,w,h`；
   - 百分比框 `x%,y%,w%,h%`。

如果区域完全不明确，先问一句，不要猜大范围。

---

## 2. 原图定位：DINO 只找 bbox

默认先用 `GroundingDINO` 根据用户描述找目标位置，得到 bbox。裁切时必须把定位来源写入 meta：`--locator dino` / `--bbox-source dino`，并尽量记录 `--locator-text`。

本阶段目标：

```text
找到要裁切的局部位置
```

不是：

```text
抠原图旧主体作为最终贴回 mask
```

### DINO 失败时的处理

优先级：

```text
改目标词 / 改阈值 / 扩 bbox / 手工微调 bbox
→ 重新裁 crop 给用户确认
→ 仍不行，再用 image 视觉模型判断区域
```

不要一开始就用视觉模型或人工 bbox 替代 DINO；视觉模型/人工 bbox 只能是 DINO 已实际尝试失败后的兜底。兜底时必须记录 `--dino-attempted true --manual-fallback-reason <reason>`，否则 crop gate 不能通过。

---

## 3. 裁出 context crop

使用：

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js crop `
  --input original.png `
  --subject-box x,y,w,h `
  --locator dino `
  --locator-text "target phrase" `
  --output-dir job/crop `
  --target 1024 `
  --context 1.25 `
  --padding 32
```

说明：

- `subject-box` 是用户要修改的主体/旧内容 bbox，不是已经外扩后的 context 框。
- `context crop` 是给模型看的区域，要包含目标、边缘上下文、接触阴影、遮挡关系、附近材质和光源线索。
- 默认裁正方形：`--square true`。
- 长条文字、横向按钮、窄长参数条、banner，可用 `--square false`。
- 默认输出 `crop-resized.png` 给生图模型。

输出：

```text
crop.png
crop-resized.png
crop-mask.png
crop-mask-resized.png
meta.json
```

---

## 4. 用户确认 crop

默认给用户看实际 crop，不默认发黑白 mask。

这是硬闸门：必须把 `crop-resized.png` 或等效 crop 预览发给用户确认；不能只靠内部视觉检查或脚本 gate 代替用户确认。

用户只需要判断：

```text
这个裁切区域是不是我要改的地方？
```

如果不对：

```text
先重新 DINO/bbox/crop
还不行，再用 image 视觉模型辅助定位
```

用户明确确认通过后，才运行 `check-crop --reviewed-crop true --user-confirmed-crop true`，再进入生图。

---

## 5. 生图前 crop gate

必须跑：

```powershell
node skills/partial-image-edit/scripts/partial_edit_gate.js check-crop `
  --meta job/crop/meta.json `
  --reviewed-crop true `
  --user-confirmed-crop true
```

没有 `GATE_PASS` 不得调用 `image_generate`。

检查重点：

- crop 不能过大，不能半张图/整张图。
- crop 必须只包含目标和必要上下文。
- crop 不能包含大量无关文字/logo/人物/商品。
- 若 crop 不合格，重裁，不要硬生图。

---

## 6. 写局部重绘 prompt

prompt 只描述 crop 内要改的内容。

通用模板：

```text
Edit only this cropped region while preserving the surrounding context.
Keep the same perspective, lighting direction, color temperature, texture grain, depth of field, and commercial poster style.
Modify: {具体修改}
Preserve: {必须保留的局部元素、边缘、背景、产品结构}
The edited crop must blend seamlessly when pasted back into the original image.
Do not redesign the whole poster. Do not change unrelated areas. Keep edges natural and continuous.
```

文字/数字：

```text
Replace only the text inside the selected region with exact clean typography: "{文案}".
Match the original font weight, spacing, alignment, glow/shadow, and hierarchy.
Keep the background and nearby graphic elements consistent.
```

人物姿态/手势：

```text
Redraw the selected body/gesture area naturally within this crop.
Keep the same person identity, clothing style, lighting direction, and camera perspective.
Make the new pose anatomically natural and consistent with the surrounding body.
```

产品/材质：

```text
Only adjust the selected product part: {局部要求}.
Match the original material response, highlights, contact shadows, camera angle, and surrounding reflections.
```

视觉提示词知识库检索可在写 prompt 前完成；它只辅助 prompt 和沉淀，不参与 bbox/mask 定位。

---

## 7. crop 局部生图

使用当前项目/表格/用户指定的生图渠道。没有指定时，按小昱 `AGENTS.md` 中的 Agent-level default image-generation skill 执行；本 skill 不单独写死默认模型。

输入：

```text
crop-resized.png
```

输出：

```text
edited-crop.png
```

禁止直接把整图给模型做 whole-image edit，除非明确标注为整图编辑 fallback。

---

## 8. 生成后选择贴回方式

这是新版流程的关键分岔。

### A. 同 footprint：原目标 SAM mask 扩大羽化贴回

适合：

- 产品整体改色、改材质、轻微纹理变化。
- 局部部件颜色变化，形状/尺寸/位置不变。
- 需要精细保留周围背景、文字、人物和光影关系。

流程：

```text
原图 DINO/SAM 目标 mask
→ 按 meta.cropBox 裁成 crop-space mask
→ edited-crop.png
→ keep-mask-expand
→ blend
→ keep-mask stitch 回原图
```

注意：

- `--keep-mask` 必须是 crop-space mask；不要把整张原图 mask 直接传给 stitch。
- mask 要扩大，覆盖抗锯齿、旧边缘、阴影和接触面。
- 旧边缘露出时先增加 `keep-mask-expand`，边缘硬再增加 `blend`。

推荐：

```text
mask expand 8-24px
blend 6-14px
```

### B. 形状变化且新内容边界清楚：生成后 DINO + SAM 抠新内容贴回

适合：

- 换成另一个清晰主体。
- 新主体边界清楚，适合轮廓贴回。
- 需要避免盖住周围文字/logo/背景。

流程：

```text
edited-crop.png
→ DINO 在生成图里找新目标 bbox
→ SAM-HQ 抠新内容 mask
→ mask expand
→ mask feather
→ keep-mask stitch 回原图
```

注意：

- 这里抠的是**生成后的新内容**，不是原图旧主体。
- mask 要扩大，覆盖抗锯齿、旧边缘、阴影和接触面。
- mask 太紧会露旧内容。
- mask 污染无关文字/logo/背景时，先修 mask 或改用 bbox 贴回。

推荐：

```text
mask expand 12-24px 或 3%-5%
blend 12-24px
```

### C. 不适合 SAM：bbox 原位羽化贴回

适合：

- 改字、改数字。
- 按钮、卡片、信息模块重排。
- 人物动作、姿态、手势变化。
- 主体形状明显变化。
- 生成结果是一整块局部重绘，不是一个可稳定抠出的主体。
- 需要覆盖旧内容和周围重绘背景。

流程：

```text
edited-crop.png
→ resize 回 crop 原始尺寸
→ 按旧内容 bbox / keep-box 原位贴回
→ 只羽化 bbox 边缘
```

不要再跑 SAM。否则容易：

- 原文字露出。
- 原手臂/原姿态露出。
- 新内容被 mask 切掉。
- 旧边缘残留。

推荐：

```text
keep-box 覆盖旧内容完整 footprint
keep-expand 12-24px 或 3%-5%
文字/数字 blend 6-12px
姿态/背景块 blend 18-32px
```

### C. 最后兜底：reviewed full-crop

只在以下情况使用：

- 新内容和局部背景必须作为整体贴回。
- keep-mask 贴不住。
- keep-box 仍露旧内容或边缘不自然。
- 用户/人工确认 crop 整体可以覆盖回去。

必须显式：

```text
--full-crop true --reviewed-full-crop true
```

不能默认 full-crop。

---

## 9. 拼回原图

### A. 生成后新 mask 贴回

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js stitch `
  --input original.png `
  --edit edited-crop.png `
  --meta job/crop/meta.json `
  --output final.png `
  --keep-mask new-content-mask.png `
  --blend 18
```

使用前确认 mask 是生成后新内容的 mask，不是原图旧主体 mask。

复杂主体/产品/人物局部建议先跑 mask gate：

```powershell
node skills/partial-image-edit/scripts/partial_edit_gate.js check-mask `
  --meta job/crop/meta.json `
  --mask new-content-mask.png `
  --reviewed-mask true
```

### B. bbox 原位羽化贴回

如果 keep 区来自 1024 的 `crop-resized.png` 预览图：

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js stitch `
  --input original.png `
  --edit edited-crop.png `
  --meta job/crop/meta.json `
  --output final.png `
  --keep-box-target x,y,w,h `
  --keep-expand 16 `
  --blend 10
```

如果 keep 区来自原图坐标：

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js stitch `
  --input original.png `
  --edit edited-crop.png `
  --meta job/crop/meta.json `
  --output final.png `
  --keep-box-original x,y,w,h `
  --keep-expand 16 `
  --blend 10
```

如果 keep 区已换算成 crop-space：

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js stitch `
  --input original.png `
  --edit edited-crop.png `
  --meta job/crop/meta.json `
  --output final.png `
  --keep-box x,y,w,h `
  --keep-expand 16 `
  --blend 10
```

### C. reviewed full-crop 兜底

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js stitch `
  --input original.png `
  --edit edited-crop.png `
  --meta job/crop/meta.json `
  --output final.png `
  --full-crop true `
  --reviewed-full-crop true `
  --blend 18
```

---

## 10. 贴回判断与调整

常见问题：

```text
旧内容露出来
→ 先扩大 keep-box / mask expand，覆盖旧内容完整 footprint；不要先加大羽化。

边缘太硬
→ 增大 blend。

边缘糊、文字不锐
→ 减小 blend，文字通常 6-12px。

新内容被切掉
→ mask 不适合，改 keep-box 或 full-crop。

动作/姿态残留旧肢体
→ 不要 SAM；用 bbox 原位贴回并扩大 keep 区。

整体错位
→ 修 bbox/坐标，不要靠羽化遮。

周围误改
→ 缩小 keep-box 或改用新内容 mask。
```

羽化原则：

```text
keep 中心 = 100% 编辑图
keep 外部 = 100% 原图
边缘 = blend 过渡
```

不是把整张 crop 降透明度贴回。

---

## 11. final gate

交付前必须跑：

```powershell
node skills/partial-image-edit/scripts/partial_edit_gate.js check-final `
  --meta job/crop/meta.json `
  --final final.png `
  --stitch-mode keep-mask|keep-box|full-crop-reviewed
```

没有 `GATE_PASS` 不得交付或声称完成。

确认：

- final 是完整原图尺寸。
- 不是 crop 图。
- 不是未拼回的生成图。
- 未修改 keep 区域外内容。
- 边缘自然。
- 旧内容没有露出。

---

## 12. 交付

默认只交付：

```text
final.png
```

不要默认发：

- crop 图
- mask 图
- bbox 图
- 羽化标注图
- 中间生成图

只有用户要求看过程，或需要排查贴回问题时，才导出标注图。

---

## 按需标注区域

矩形贴回标注：

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js annotate `
  --input final.png `
  --meta job/crop/meta.json `
  --output feather-annotated.png `
  --keep-box x,y,w,h `
  --blend 10
```

真实 mask 贴回标注：

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js annotate `
  --input original.png `
  --meta job/crop/meta.json `
  --output annotated-mask.png `
  --keep-mask new-content-mask.png `
  --blend 18 `
  --true-mask true
```

标注说明：

```text
蓝色虚线 = context crop，模型看到的区域
红色 = keep 核心区，最终使用编辑图
黄色 = blend/feather 过渡区
```

---

## 决策速记

```text
先问：这次修改需要改完后的新内容按轮廓贴回吗？

是：
  生成后 DINO + SAM 抠新内容
  expand mask
  feather 贴回

否：
  不用 SAM
  edited crop 按 bbox 原位贴回
  羽化 bbox 边缘
```

```text
改字/数字/卡片/按钮/姿态/动作/大形变
= bbox 原位羽化贴回

产品/衣服/鞋包/首饰/同位置局部材质或颜色
= 可尝试生成后新内容 mask 贴回
```

---

## 模型与依赖

自动定位/抠图模型目录固定为：

```text
models/segment_anything/
  grounding-dino/
    GroundingDINO_SwinT_OGC.cfg.py
    groundingdino_swint_ogc.pth
  sams/
    sam_hq_vit_b.pth
    sam_hq_vit_l.pth
```

模型权重不放进 skill。

默认：

```text
GroundingDINO_SwinT_OGC + sam_hq_vit_b
```

复杂边缘备用：

```text
sam_hq_vit_l
```

下载脚本：

```powershell
powershell -ExecutionPolicy Bypass -File skills/partial-image-edit/scripts/download_segment_anything_models.ps1
```

Windows 编译、`_C` 扩展、CUDA 12.1 / VS Build Tools 兼容修复和完整验证命令见：

```text
skills/partial-image-edit/references/grounded-sam-hq-windows.md
```

Node/sharp 依赖：

```powershell
npm --prefix skills/partial-image-edit install
npm --prefix skills/partial-image-edit run check
```

首次安装、换机器、删除 `node_modules`、Node/sharp 报错时才需要跑依赖检查。日常任务不要每张图都重复自检。

---

## 边界与风险

- 扩散模型不保证小字完全准确；关键文字可后期排版覆盖。
- 如果修改会影响全图透视、光源、主体关系，局部重绘可能不够，应升级为整图重生或明确 fallback。
- 不要覆盖原图，始终输出新文件。
- 不要把模型返回的 crop 当最终图交付。
- 不要把整图编辑 fallback 说成严格局部重绘。

---

## 词块沉淀

局部重绘完成后，按视觉提示词知识库 做轻量收尾：

- 如果只是技术流程、贴回策略、模型行为，不强行沉淀视觉词块。
- 如果产生可复用的视觉机制，再做查重和沉淀。
- 最终回复可简洁，不默认展开过程。
