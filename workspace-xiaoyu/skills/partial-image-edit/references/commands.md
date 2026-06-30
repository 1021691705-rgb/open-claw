# Partial Image Edit Commands

本文件只放命令示例。执行原则见 `../SKILL.md`，完整解释见 `workflow.md`。

## Crop: bbox 裁切

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js crop `
  --input original.png `
  --subject-box x,y,w,h `
  --locator dino `
  --locator-text "woman" `
  --output-dir job/crop `
  --target 1024 `
  --context 1.25 `
  --padding 32
```

长条文字、按钮、banner 可加：

```powershell
--square false
```

## Crop gate

```powershell
node skills/partial-image-edit/scripts/partial_edit_gate.js check-crop `
  --meta job/crop/meta.json `
  --reviewed-crop true `
  --user-confirmed-crop true
```

没有用户明确确认 + `GATE_PASS` 不得生图。`--reviewed-crop true` 只代表内部检查，不代表用户确认。

## Stitch: 同 footprint 改色/材质，原目标 SAM mask 贴回

原图 SAM mask 必须先按 `meta.cropBox` 裁成 crop-space mask；不要把整张原图 mask 直接传给 stitch。

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js stitch `
  --input original.png `
  --edit edited-crop.png `
  --meta job/crop/meta.json `
  --output final.png `
  --keep-mask target-mask-crop.png `
  --keep-mask-expand 12 `
  --blend 8
```

## Stitch: 生成后新 mask 贴回

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js stitch `
  --input original.png `
  --edit edited-crop.png `
  --meta job/crop/meta.json `
  --output final.png `
  --keep-mask new-content-mask-crop.png `
  --keep-mask-expand 16 `
  --blend 18
```

复杂主体/产品/人物局部建议先检查 mask：

```powershell
node skills/partial-image-edit/scripts/partial_edit_gate.js check-mask `
  --meta job/crop/meta.json `
  --mask new-content-mask.png `
  --reviewed-mask true
```

## Stitch: bbox 原位羽化贴回

从 1024 `crop-resized.png` 上估算 keep 区：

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

从原图坐标估算 keep 区：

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

已换算成 crop-space：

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

## Stitch: reviewed full-crop 兜底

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

## Final gate

```powershell
node skills/partial-image-edit/scripts/partial_edit_gate.js check-final `
  --meta job/crop/meta.json `
  --final final.png `
  --stitch-mode keep-mask|keep-box|full-crop-reviewed
```

没有 `GATE_PASS` 不得交付或声称完成。

## Annotate 按需标注

矩形贴回：

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js annotate `
  --input final.png `
  --meta job/crop/meta.json `
  --output feather-annotated.png `
  --keep-box x,y,w,h `
  --blend 10
```

真实 mask 贴回：

```powershell
node skills/partial-image-edit/scripts/crop_and_stitch.js annotate `
  --input original.png `
  --meta job/crop/meta.json `
  --output annotated-mask.png `
  --keep-mask new-content-mask.png `
  --blend 18 `
  --true-mask true
```
