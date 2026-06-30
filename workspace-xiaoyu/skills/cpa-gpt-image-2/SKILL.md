---
name: cpa-gpt-image-2
description: "通过本机 CLIProxyAPI / CPA 的 OpenAI Images 兼容接口调用 gpt-image-2 文生图、参考图改图。"
---

# cpa-gpt-image-2 图片生成

## 结论路线

把 CLIProxyAPI 当成本地 OpenAI-compatible image endpoint 使用：

```text
POST http://127.0.0.1:8317/v1/images/generations
model: gpt-image-2
```

参考图改图使用：

```text
POST http://127.0.0.1:8317/v1/images/edits
model: gpt-image-2
multipart/form-data: image + prompt + size
```

`cpa-codex/gpt-5.5` 是对话/识图模型，不直接当生图模型封装。CPA 的图片接口会代理到 Codex `/responses` 的 hosted `image_generation`。

## 前置条件

- 本机 CLIProxyAPI 正在运行，默认 `http://127.0.0.1:8317/v1`
- `{{MODEL_RELAY_CONFIG_PATH}}` 中 `disable-image-generation` 不是 `true`
- Node.js 18+（Windows 当前优先使用 `scripts/generate_image.js`）
- Python 3 可选；`scripts/generate_image.py` 只是同参数 wrapper，会转交给 Node 脚本

## 配置 API Key

在 skill 目录下的 `.env` 文件中配置本机 CPA key：

```bash
# <workspace>/skills/cpa-gpt-image-2/.env
CPA_API_KEY=***
CPA_BASE_URL=http://127.0.0.1:8317/v1
```

也可使用环境变量：

```bash
set CPA_API_KEY=***
```

不要把 API Key 写进 `SKILL.md`、脚本、memory 或聊天总结。

## 快速使用

```bash
# 文生图
node <workspace>/skills/cpa-gpt-image-2/scripts/generate_image.js \
  --prompt "一张高级感科技海报，深色背景，蓝色光效" \
  --size 1024x1024 \
  --output ./output.png

# 横版文生图
node <workspace>/skills/cpa-gpt-image-2/scripts/generate_image.js \
  --prompt "高端商业广告海报，产品居中，电影级布光" \
  --size 1536x1024 \
  --output ./output.png

# 参考图改图，走 /images/edits
node <workspace>/skills/cpa-gpt-image-2/scripts/generate_image.js \
  --image ./reference.png \
  --prompt "保留主体构图，改成赛博朋克风格，蓝紫霓虹光效" \
  --size 1024x1024 \
  --output ./output.png
```

Python wrapper 同参数：

```bash
python <workspace>/skills/cpa-gpt-image-2/scripts/generate_image.py --prompt "..." --size 1024x1024 --output ./output.png
```

## 参数说明

- `--prompt`：图片生成提示词，必填。
- `--model`：默认 `gpt-image-2`。
- `--size`：目标尺寸，默认 `1024x1024`；必须使用尺寸白名单。
- `--target-size`：目标尺寸，优先级高于 `--size`。
- `--n`：生成数量，最多 4。
- `--quality`：质量参数；若接口报不支持，保持 `auto` 或不要传。
- `--image`：参考图片路径；传入后走 `/images/edits`。
- `--output`：输出文件路径；多图时自动加 `_1`、`_2` 后缀。
- `--output-format`：输出格式，常用 `png` / `jpeg` / `webp`，默认 `png`。
- `--quiet`：只输出 `OK` 或错误。

## 尺寸白名单

1K / 常用尺寸：

- `1024x1024`
- `1536x1024`
- `1024x1536`
- `1536x1536`

2K 常用尺寸：

- `2048x2048`
- `2048x1152`
- `1152x2048`
- `1792x1024`
- `1024x1792`

4K / 高清商业尺寸：

- 方图：`2560x2560`、`2880x2880`
- 横版：`3840x2160`、`3840x1920`、`3456x2304`、`3072x2048`、`3072x1728`、`3072x1536`、`3840x1280`
- 竖版：`2160x3840`、`1920x3840`、`2304x3456`、`2048x3072`、`1728x3072`、`1536x3072`、`1280x3840`
- 4:3 / 3:4：`2560x1920`、`3072x2304`、`1920x2560`、`2304x3072`
- 3:2 / 2:3：`2880x1920`、`1920x2880`

## 使用流程

1. 准备完整 prompt。
2. 默认用 `gpt-image-2`。
3. 用 `--size <width>x<height>` 指定尺寸。
4. 需要参考图时传 `--image`；脚本会自动走 `/images/edits`。
5. 执行脚本生成图片。
6. 交付图片时，当前会话可用 `MEDIA:<path>`；外部主动发送时按 trusted delivery 使用 `message`，不要重复发送同一张图。

## 常见问题

- 401 / Unauthorized：检查 `CPA_API_KEY` 是否正确，且没有多余空格。
- 404：检查 API URL 必须是兼容 `/v1` 根地址，例如 `http://127.0.0.1:8317/v1`，并确认 CLIProxyAPI 正在运行。
- 400 size not allowed：换成常用尺寸，如 `1024x1024`、`1536x1024`、`1024x1536`、`2048x2048`。
- 没有返回图片：查看返回体中的 `error`。
- 不要把参考图 base64 塞进 `/images/generations`；参考图改图必须走 `/images/edits`。

