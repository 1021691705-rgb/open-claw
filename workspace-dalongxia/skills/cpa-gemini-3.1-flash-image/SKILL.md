---
name: cpa-gemini-3.1-flash-image
description: "通过本机 CLIProxyAPI / CPA 的 OpenAI-compatible chat/completions 调用 gemini-3.1-flash-image 文生图、参考图生成。"
---

# cpa-gemini-3.1-flash-image 图片生成

## 结论路线

CLIProxyAPI 模型列表已确认存在：

```text
model: gemini-3.1-flash-image
owned_by: antigravity
```

这个模型**不能**走 `/v1/images/generations` 或 `/v1/images/edits`；正确路线是 OpenAI-compatible Chat Completions：

```text
POST http://127.0.0.1:8317/v1/chat/completions
model: gemini-3.1-flash-image
messages[].content[]: text + optional image_url data URL
```

## 尺寸参数

主要控制两个参数：

```text
--aspect-ratio  比例，例如 1:1 / 16:9 / 9:16 / 4:3 / 3:4 / 3:2 / 2:3 / 21:9
--image-size    分辨率档位，例如 1K / 2K / 4K，也可测试 3840x2160 等显式尺寸
```

CPA Gemini 原生 4K 的关键是**顶层 `image_config`**。脚本默认同时传两处：

```json
{
  "image_config": {
    "aspect_ratio": "16:9",
    "image_size": "4K"
  },
  "extra_body": {
    "google": {
      "image_config": {
        "aspect_ratio": "16:9",
        "image_size": "4K"
      }
    }
  }
}
```

实测记录：

- 只传 `extra_body.google.image_config`：4K 请求回落到约 `1376x768` / `1408x768`。
- 同时传顶层 `image_config`：16:9 + 4K 原生返回 `5504x3072`，`verdict=native_meets_requested`。

## 4K 红线

**请求 4K 不等于原生 4K。最终以解码后的 native 像素为准。**

脚本规则：

- 默认只保存模型**原生返回图**。
- 生成后自动读取 native 宽高，并写 sidecar metadata：`<output>.json`。
- 如果请求尺寸高于原生输出，只打印 warning，不静默放大。
- 只有显式传 `--allow-upscale` 或 `--upscale-to WIDTHxHEIGHT`，才允许后处理放大。
- 放大图文件名必须包含 `native-{w}x{h}_upscaled-{W}x{H}`，不能冒充原生 4K。
- 需要严格验证时传 `--fail-if-below-request`。

## 前置条件

- 本机 CLIProxyAPI 正在运行，默认 `http://127.0.0.1:8317/v1`
- `{{MODEL_RELAY_CONFIG_PATH}}` 中：
  - `disable-image-generation: false`
  - `enable-gemini-cli-endpoint: true`
- CPA 当前 `/v1/models` 能看到 `gemini-3.1-flash-image`
- Node.js 18+
- workspace 已安装 `sharp`，用于读取图片尺寸和显式 upscale

## API Key

脚本会按顺序读取：

1. skill 目录 `.env` 中的 `CPA_API_KEY`
2. 环境变量 `CPA_API_KEY` / `CLIPROXY_API_KEY` / `OPENAI_API_KEY`
3. `{{MODEL_RELAY_CONFIG_PATH}}` 的第一个 `api-keys` 值

可选 `.env`：

```bash
CPA_API_KEY=***
CPA_BASE_URL=http://127.0.0.1:8317/v1
```

不要把真实 key 写进 `SKILL.md`、脚本、memory 或聊天总结。

## 快速使用

文生图，保存原生返回并写 metadata：

```bash
node <workspace>/skills/cpa-gemini-3.1-flash-image/scripts/generate_image.js \
  --prompt "高级科技产品海报背景，深蓝渐变，电影级边缘光，无文字" \
  --aspect-ratio 16:9 \
  --image-size 4K \
  --output ./output.png
```

严格检查是否达到请求尺寸；未达到则报错：

```bash
node <workspace>/skills/cpa-gemini-3.1-flash-image/scripts/generate_image.js \
  --prompt "高级科技产品海报背景，深蓝渐变，电影级边缘光，无文字" \
  --aspect-ratio 16:9 \
  --image-size 4K \
  --output ./output.png \
  --fail-if-below-request
```

参考图生成 / 图生图：

```bash
node <workspace>/skills/cpa-gemini-3.1-flash-image/scripts/generate_image.js \
  --prompt "参考产品主体，重做成高级电商广告海报，增强光影和空间层次" \
  --image ./reference.png \
  --aspect-ratio 16:9 \
  --image-size 2K \
  --output ./output.png
```

显式后处理放大，必须如实标记：

```bash
node <workspace>/skills/cpa-gemini-3.1-flash-image/scripts/generate_image.js \
  --prompt "高级科技产品海报背景，深蓝渐变，电影级边缘光，无文字" \
  --aspect-ratio 16:9 \
  --image-size 4K \
  --output ./output.png \
  --upscale-to 3840x2160
```

## 参数

- `--prompt`：必填，完整提示词。
- `--image` / `-i`：可重复传入；有参考图时仍走 `/chat/completions`，图片转为 `image_url` data URL。
- `--model`：默认 `gemini-3.1-flash-image`。
- `--aspect-ratio`：默认 `1:1`；常用 `1:1`、`16:9`、`9:16`、`4:3`、`3:4`、`3:2`、`2:3`、`21:9`。
- `--image-size`：默认 `1K`；常用 `1K` / `2K` / `4K`。
- `--allow-upscale`：允许显式后处理放大，目标默认使用请求尺寸推导值。
- `--upscale-to WIDTHxHEIGHT`：显式放大目标，如 `3840x2160`；会自动启用 `--allow-upscale`。
- `--fail-if-below-request`：如果原生输出低于请求尺寸，退出报错。
- `--no-metadata`：不写 sidecar metadata。
- `--save-response`：保存脱敏后的响应 JSON，便于调试字段路径。
- `--temperature`：默认 `1.0`。
- `--top-p`：默认 `0.95`。
- `--max-output-tokens`：默认 `8192`。
- `--output` / `-o`：输出图片路径；不传则打印 base64。
- `--output-format`：输出文件无扩展名时使用，默认 `png`；实际扩展名会按返回 MIME 校正。
- `--quiet` / `-q`：只输出 `OK`；warning 仍会输出到 stderr。
- `--timeout-ms`：默认 `300000`。

## Metadata 判读

每次生成默认写：

```text
<final-output-path>.json
```

关键字段：

```json
{
  "requested": {
    "image_size": "4K",
    "aspect_ratio": "16:9",
    "target_pixels": { "width": 3840, "height": 2160 },
    "request_shape": {
      "top_level_image_config": true,
      "extra_body_google_image_config": true
    }
  },
  "native": { "width": 5504, "height": 3072, "format": "jpeg" },
  "postprocess": { "upscaled": false, "silent_upscale": false },
  "response_image_path": "$.choices[0].message.images[0].image_url.url",
  "verdict": "native_meets_requested"
}
```

常见 verdict：

- `native_meets_requested`：原生尺寸达到请求。
- `native_below_requested_no_upscale`：原生尺寸低于请求，未放大。
- `native_below_requested_upscaled_explicitly`：原生尺寸低于请求，但用户显式允许后处理放大。

## Probe 矩阵工具

新增脚本：

```text
scripts/probe_matrix.js
```

用于测试不同比例和档位的真实 native 尺寸，不做 upscale：

```bash
node <workspace>/skills/cpa-gemini-3.1-flash-image/scripts/probe_matrix.js \
  --aspects 1:1,16:9,9:16,3:4 \
  --sizes 1K,2K,4K \
  --out-dir ./work/cpa-gemini-probe
```

输出：

```text
probe-summary.md
probe-summary.json
每张图 + 每张图的 metadata json
```

记录表包含：

```text
aspect_ratio | image_size | native size | verdict | output
```

## 工作流程

1. 准备自包含 prompt：主体、构图、文字区域、背景、光影、材质、风格、输出比例。
2. 如有参考图，用 `--image` 传入。
3. 调用 `scripts/generate_image.js`。
4. 脚本从 chat/completions 响应中提取 `message.images`、data URL、base64 或图片 URL。
5. 保存原生图，读取 native 像素，写 metadata。
6. 如果需要 4K 交付，先检查 metadata；只有 `native_meets_requested` 才能称为原生 4K。显式 upscale 必须说明是后处理。

## 注意

- 这是 CPA / CLIProxyAPI 的 Antigravity/Gemini 图像模型路由，不是 OpenAI Images API，也不是 GeekNow。
- 文生图和图生图都走 `/v1/chat/completions`。
- 顶层 `image_config` 是当前 CPA Gemini 原生 4K 的关键参数；`extra_body.google.image_config` 只是兼容保留。
- 如果 CPA 拒绝 `extra_body`，脚本会去掉 `extra_body` 重试，但仍保留顶层 `image_config`。
- 不要把“请求 4K”写成“生成 4K”；必须看 metadata native 像素。
- 大图生成可能较慢，外层任务给足超时时间。

