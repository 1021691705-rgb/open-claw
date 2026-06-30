const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const DEFAULT_BASE_URL = 'http://127.0.0.1:8317/v1';
const DEFAULT_MODEL = 'gemini-3.1-flash-image';
const DEFAULT_ASPECT_RATIO = '1:1';
const DEFAULT_IMAGE_SIZE = '1K';
const DEFAULT_OUTPUT_FORMAT = 'png';

function skillDir() { return path.dirname(path.dirname(__filename)); }

function loadEnvFile() {
  const envPath = path.join(skillDir(), '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key] && value && value !== '***') process.env[key] = value;
  }
}

function readCpaKeyFromConfig() {
  const configPath = path.join(process.env.USERPROFILE || '', '.openclaw', 'CLIProxyAPI', 'config', 'config.yaml');
  if (!fs.existsSync(configPath)) return '';
  const text = fs.readFileSync(configPath, 'utf8');
  const lines = text.split(/\r?\n/);
  let inApiKeys = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (/^api-keys\s*:/.test(line)) { inApiKeys = true; continue; }
    if (inApiKeys) {
      const m = line.match(/^-\s*["']?([^"'\s#]+)["']?/);
      if (m) return m[1];
      if (line && !line.startsWith('#') && !line.startsWith('-')) break;
    }
  }
  return '';
}

function getApiKey() {
  loadEnvFile();
  return process.env.CPA_API_KEY || process.env.CLIPROXY_API_KEY || process.env.OPENAI_API_KEY || readCpaKeyFromConfig();
}

function getBaseUrl() {
  loadEnvFile();
  return (process.env.CPA_BASE_URL || process.env.CLIPROXY_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '');
}

function inferMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  return 'image/png';
}

function imagePart(filePath) {
  if (!fs.existsSync(filePath)) {
    console.error(`Error: reference image does not exist: ${filePath}`);
    process.exit(1);
  }
  const mimeType = inferMime(filePath);
  return { type: 'image_url', image_url: { url: `data:${mimeType};base64,${fs.readFileSync(filePath).toString('base64')}` } };
}

function parseArgs(argv) {
  const opts = {
    prompt: '', model: DEFAULT_MODEL, aspectRatio: DEFAULT_ASPECT_RATIO, imageSize: DEFAULT_IMAGE_SIZE,
    temperature: 1.0, topP: 0.95, maxOutputTokens: 8192, images: [], output: '', outputFormat: DEFAULT_OUTPUT_FORMAT,
    quiet: false, timeoutMs: 300000, allowUpscale: false, upscaleTo: '', failIfBelowRequest: false,
    metadata: true, saveResponse: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--prompt' || a === '-p') opts.prompt = argv[++i] || '';
    else if (a === '--model') opts.model = argv[++i] || opts.model;
    else if (a === '--aspect-ratio') opts.aspectRatio = argv[++i] || opts.aspectRatio;
    else if (a === '--image-size') opts.imageSize = argv[++i] || opts.imageSize;
    else if (a === '--temperature') opts.temperature = Number(argv[++i]);
    else if (a === '--top-p') opts.topP = Number(argv[++i]);
    else if (a === '--max-output-tokens') opts.maxOutputTokens = Number(argv[++i]);
    else if (a === '--image' || a === '-i') opts.images.push(argv[++i]);
    else if (a === '--output' || a === '-o') opts.output = argv[++i] || '';
    else if (a === '--output-format') opts.outputFormat = argv[++i] || opts.outputFormat;
    else if (a === '--quiet' || a === '-q') opts.quiet = true;
    else if (a === '--timeout-ms') opts.timeoutMs = Number(argv[++i]);
    else if (a === '--allow-upscale') opts.allowUpscale = true;
    else if (a === '--upscale-to') { opts.upscaleTo = argv[++i] || ''; opts.allowUpscale = true; }
    else if (a === '--fail-if-below-request') opts.failIfBelowRequest = true;
    else if (a === '--no-metadata') opts.metadata = false;
    else if (a === '--save-response') opts.saveResponse = true;
    else if (a === '--help' || a === '-h') { printHelp(); process.exit(0); }
  }
  opts.images = opts.images.filter(Boolean);
  return opts;
}

function printHelp() {
  console.log(`Usage:
  node scripts/generate_image.js --prompt "..." --output ./output.png
  node scripts/generate_image.js --prompt "..." --image ./ref.png --aspect-ratio 16:9 --image-size 2K --output ./output.png

Options:
  --prompt, -p              Prompt text, required
  --image, -i               Reference image path, repeatable
  --model                   Default: ${DEFAULT_MODEL}
  --aspect-ratio            Default: ${DEFAULT_ASPECT_RATIO}; examples: 1:1, 16:9, 9:16, 3:4
  --image-size              Requested image size sent to CPA; examples: 1K, 2K, 4K, 3840x2160
  --allow-upscale           Allow explicit postprocess upscale when native output is below requested size
  --upscale-to              Explicit upscale target WIDTHxHEIGHT, for example 3840x2160; implies --allow-upscale
  --fail-if-below-request   Exit with error if decoded native pixels are below the requested size
  --no-metadata             Do not write sidecar .json metadata
  --save-response           Save sanitized raw response JSON beside metadata
  --temperature             Default: 1.0
  --top-p                   Default: 0.95
  --max-output-tokens       Default: 8192
  --output, -o              Output image path
  --output-format           Used when --output has no extension; default: png
  --quiet, -q               Print only OK on success, warnings still go to stderr
  --timeout-ms              Request timeout in milliseconds; default: 300000

Important: requested 4K is not native 4K proof. The script decodes each returned image and records actual native width/height. It never silently upscales.
`);
}

function buildChatCompletionsUrl(baseUrl) {
  const clean = baseUrl.replace(/\/$/, '');
  if (/\/chat\/completions$/i.test(clean)) return clean;
  if (/\/v1$/i.test(clean)) return `${clean}/chat/completions`;
  return `${clean}/v1/chat/completions`;
}

function looksLikeUrl(value) { return /^https?:\/\//i.test(value || ''); }
function looksLikeBase64(value) { return typeof value === 'string' && /^[A-Za-z0-9+/=\r\n]+$/.test(value) && value.replace(/\s/g, '').length > 128; }
function parseWxH(value) { const m = String(value || '').match(/^(\d+)x(\d+)$/i); return m ? { width: Number(m[1]), height: Number(m[2]) } : null; }

function parseRatio(ratio) {
  const m = String(ratio || '').match(/^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const w = Number(m[1]); const h = Number(m[2]);
  return w > 0 && h > 0 ? { w, h, value: w / h } : null;
}

function targetFromRequest(imageSize, aspectRatio) {
  const explicit = parseWxH(imageSize);
  if (explicit) return { ...explicit, source: 'explicit' };
  const ratio = parseRatio(aspectRatio) || { w: 1, h: 1, value: 1 };
  const size = String(imageSize || '').toUpperCase();
  let longEdge = 0;
  if (size === '1K') longEdge = 1024;
  else if (size === '2K') longEdge = 2048;
  else if (size === '4K') longEdge = ratio.value >= 1.3 || ratio.value <= 0.77 ? 3840 : 4096;
  else return null;
  if (ratio.value >= 1) return { width: longEdge, height: Math.round(longEdge / ratio.value), source: size };
  return { width: Math.round(longEdge * ratio.value), height: longEdge, source: size };
}

function dimensionsMeet(native, target) {
  if (!native || !target) return null;
  return native.width >= target.width && native.height >= target.height;
}

function verdictFor(native, target, upscaled) {
  if (!target) return upscaled ? 'upscaled_explicit_no_target_check' : 'native_saved_no_target_check';
  if (dimensionsMeet(native, target)) return 'native_meets_requested';
  return upscaled ? 'native_below_requested_upscaled_explicitly' : 'native_below_requested_no_upscale';
}

async function downloadImage(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`image url fetch failed: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

function collectImagesFromValue(value, images = [], jsonPath = '$') {
  if (!value) return images;
  if (typeof value === 'string') {
    const dataMatch = value.match(/data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=\r\n]+/i);
    if (dataMatch) images.push({ data: dataMatch[0], mimeType: dataMatch[0].slice(5, dataMatch[0].indexOf(';')), path: jsonPath });
    return images;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => collectImagesFromValue(item, images, `${jsonPath}[${idx}]`));
    return images;
  }
  if (typeof value !== 'object') return images;

  const imageUrl = value.image_url?.url || value.imageUrl?.url || (typeof value.url === 'string' ? value.url : '');
  const b64 = value.b64_json || value.base64 || (typeof value.data === 'string' ? value.data : '');
  const mimeType = value.mime_type || value.mimeType || 'image/png';
  if (imageUrl && (looksLikeUrl(imageUrl) || /^data:image\//i.test(imageUrl))) images.push({ data: imageUrl, mimeType, path: `${jsonPath}.image_url.url` });
  else if (b64 && looksLikeBase64(b64)) images.push({ data: b64, mimeType, path: `${jsonPath}.data` });

  for (const key of ['images', 'content', 'output', 'data', 'choices', 'message']) {
    if (value[key] && value[key] !== b64) collectImagesFromValue(value[key], images, `${jsonPath}.${key}`);
  }
  return images;
}

function collectInlineImages(json) {
  const images = collectImagesFromValue(json, [], '$');
  for (let c = 0; c < (json.candidates || []).length; c++) {
    const candidate = json.candidates[c];
    const parts = candidate.content?.parts || [];
    for (let p = 0; p < parts.length; p++) {
      const part = parts[p];
      const data = part.inlineData?.data || part.inline_data?.data;
      const mimeType = part.inlineData?.mimeType || part.inline_data?.mime_type || part.inlineData?.mime_type || 'image/png';
      if (data) images.push({ data, mimeType, path: `$.candidates[${c}].content.parts[${p}].inlineData.data` });
    }
  }
  return images;
}

function extensionForMime(mimeType, fallback) {
  if (/jpeg|jpg/i.test(mimeType)) return 'jpg';
  if (/webp/i.test(mimeType)) return 'webp';
  if (/gif/i.test(mimeType)) return 'gif';
  return fallback || 'png';
}

function pathWithSuffix(filePath, suffix, extOverride = '') {
  const ext = extOverride ? `.${extOverride.replace(/^\./, '')}` : (path.extname(filePath) || '');
  const base = ext ? filePath.slice(0, -ext.length) : filePath;
  return `${base}${suffix}${ext}`;
}

async function bufferFromImageItem(item) {
  if (/^data:image\//i.test(item.data)) {
    const idx = item.data.indexOf(',');
    return Buffer.from(item.data.slice(idx + 1).replace(/\s/g, ''), 'base64');
  }
  if (looksLikeUrl(item.data)) return await downloadImage(item.data);
  if (looksLikeBase64(item.data)) return Buffer.from(item.data.replace(/\s/g, ''), 'base64');
  throw new Error('returned image data is neither URL nor base64 image data');
}

async function metadataForBuffer(buffer) {
  const meta = await sharp(buffer).metadata();
  return { width: meta.width, height: meta.height, format: meta.format, channels: meta.channels, sizeBytes: buffer.length };
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

async function saveImages(images, opts, requestInfo, responseInfo, rawJson) {
  const saved = [];
  const target = targetFromRequest(opts.imageSize, opts.aspectRatio);
  for (let i = 0; i < images.length; i++) {
    const item = images[i];
    const nativeBuffer = await bufferFromImageItem(item);
    const nativeMeta = await metadataForBuffer(nativeBuffer);
    const meets = dimensionsMeet(nativeMeta, target);
    const actualExt = extensionForMime(`image/${nativeMeta.format || ''}`, opts.outputFormat);

    let outPath = opts.output;
    if (!outPath) {
      console.log(nativeBuffer.toString('base64'));
      continue;
    }
    if (images.length > 1) outPath = pathWithSuffix(outPath, `_${i + 1}`);
    if (!path.extname(outPath)) outPath = `${outPath}.${actualExt}`;
    else {
      const requestedExt = path.extname(outPath).slice(1).toLowerCase();
      if (actualExt && requestedExt && requestedExt !== actualExt) outPath = pathWithSuffix(outPath, '', actualExt);
    }

    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, nativeBuffer);

    let finalPath = outPath;
    let finalMeta = nativeMeta;
    let upscaled = false;
    let upscaleTarget = null;

    if (meets === false) {
      const targetText = target ? `${target.width}x${target.height}` : 'unknown target';
      console.error(`Warning: requested ${opts.imageSize} ${opts.aspectRatio} maps to ${targetText}, but native output is ${nativeMeta.width}x${nativeMeta.height}. No silent upscale performed.`);
      if (opts.failIfBelowRequest && !opts.allowUpscale) {
        throw new Error(`native output ${nativeMeta.width}x${nativeMeta.height} is below requested ${targetText}`);
      }
      if (opts.allowUpscale) {
        upscaleTarget = parseWxH(opts.upscaleTo) || target;
        if (!upscaleTarget) throw new Error('--allow-upscale needs a known target; pass --upscale-to WIDTHxHEIGHT or use image-size 1K/2K/4K with a valid aspect ratio.');
        const upscalePath = pathWithSuffix(outPath, `_native-${nativeMeta.width}x${nativeMeta.height}_upscaled-${upscaleTarget.width}x${upscaleTarget.height}`, 'png');
        await sharp(nativeBuffer).resize(upscaleTarget.width, upscaleTarget.height, { fit: 'fill', kernel: 'lanczos3' }).png({ compressionLevel: 6 }).toFile(upscalePath);
        finalPath = upscalePath;
        finalMeta = await sharp(upscalePath).metadata();
        upscaled = true;
      }
    }

    const record = {
      model: opts.model,
      route: '/v1/chat/completions',
      requested: { image_size: opts.imageSize, aspect_ratio: opts.aspectRatio, target_pixels: target, request_shape: requestInfo.request_shape },
      native: nativeMeta,
      output: { native_path: outPath, final_path: finalPath, final_width: finalMeta.width, final_height: finalMeta.height, final_format: finalMeta.format },
      postprocess: { upscaled, target: upscaleTarget, silent_upscale: false },
      response: responseInfo,
      response_image_path: item.path,
      verdict: verdictFor(nativeMeta, target, upscaled),
      generated_at: new Date().toISOString(),
    };
    if (opts.metadata) writeJson(`${finalPath}.json`, record);
    if (opts.saveResponse) writeJson(`${finalPath}.response.json`, sanitizeResponse(rawJson));

    saved.push(record);
    if (!opts.quiet) {
      console.log(`Saved native to: ${outPath}`);
      if (upscaled) console.log(`Saved explicit upscale to: ${finalPath}`);
      console.log(`Native size: ${nativeMeta.width}x${nativeMeta.height}; verdict: ${record.verdict}`);
    }
  }
  if (opts.quiet && saved.length) console.log('OK');
  return saved;
}

function sanitizeResponse(json) {
  return JSON.parse(JSON.stringify(json, (key, value) => {
    if (typeof value === 'string' && value.length > 500 && (/base64|b64|url|data/i.test(key) || /^data:image\//.test(value))) return `[redacted image data, length=${value.length}]`;
    return value;
  }));
}

function shouldRetryWithoutExtraBody(status, text) {
  if (status < 400 || status >= 500) return false;
  return /extra_body|extra body|image_config|unsupported|unknown|invalid/i.test(text || '');
}

async function postJson(url, body, apiKey, signal) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  return { res, text: await res.text() };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.prompt) { console.error('Error: --prompt is required.'); process.exit(1); }
  const apiKey = getApiKey();
  if (!apiKey) { console.error('Error: missing API key. Set CPA_API_KEY in .env, or keep api-keys configured in CLIProxyAPI config.yaml.'); process.exit(1); }

  const content = [{ type: 'text', text: opts.prompt }, ...opts.images.map(imagePart)];
  const imageConfig = { aspect_ratio: opts.aspectRatio, image_size: opts.imageSize };
  const body = {
    model: opts.model,
    messages: [{ role: 'user', content }],
    stream: false,
    temperature: Number.isFinite(opts.temperature) ? opts.temperature : 1.0,
    top_p: Number.isFinite(opts.topP) ? opts.topP : 0.95,
    max_tokens: Number.isFinite(opts.maxOutputTokens) ? opts.maxOutputTokens : 8192,
    // CPA Gemini currently needs the top-level image_config for native 4K output.
    // Keep extra_body.google.image_config as compatibility, but do not rely on it alone.
    image_config: imageConfig,
    extra_body: { google: { image_config: imageConfig } },
  };
  const fallbackBody = { ...body }; delete fallbackBody.extra_body;

  if (!opts.quiet) {
    console.error(opts.images.length ? 'Generating image-to-image with CPA chat/completions...' : 'Generating text-to-image with CPA chat/completions...');
    console.error(`Model: ${opts.model}`);
    console.error(`Requested aspect ratio: ${opts.aspectRatio}`);
    console.error(`Requested image size: ${opts.imageSize}`);
    if (opts.allowUpscale) console.error(`Explicit upscale allowed: ${opts.upscaleTo || 'request target'}`);
    if (opts.images.length) console.error(`Reference images: ${opts.images.join(', ')}`);
  }

  const url = buildChatCompletionsUrl(getBaseUrl());
  const controller = new AbortController();
  const timeoutMs = Number.isFinite(opts.timeoutMs) && opts.timeoutMs > 0 ? opts.timeoutMs : 300000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res, text, usedFallback = false;
  try {
    ({ res, text } = await postJson(url, body, apiKey, controller.signal));
    if (!res.ok && shouldRetryWithoutExtraBody(res.status, text)) {
      if (!opts.quiet) console.error('CPA rejected extra_body; retrying without structured image_config...');
      usedFallback = true;
      ({ res, text } = await postJson(url, fallbackBody, apiKey, controller.signal));
    }
  } catch (err) {
    if (err.name === 'AbortError') throw new Error(`request timed out after ${timeoutMs} ms`);
    throw err;
  } finally { clearTimeout(timer); }

  if (!res.ok) { console.error(`Generation failed: HTTP ${res.status}`); console.error(text); process.exit(1); }
  let json;
  try { json = JSON.parse(text); } catch { throw new Error(`API returned non-JSON response: ${text.slice(0, 500)}`); }
  const images = collectInlineImages(json);
  if (!images.length) { console.error('Generation failed: response contained no image data.'); console.error(JSON.stringify(sanitizeResponse(json), null, 2).slice(0, 2000)); process.exit(1); }

  await saveImages(images, opts, { body_used_extra_body: !usedFallback, url, request_shape: { top_level_image_config: true, extra_body_google_image_config: !usedFallback } }, { id: json.id, object: json.object, model: json.model, choices_count: json.choices?.length || 0 }, json);
}

main().catch(err => { console.error(`Error: ${err.message}`); process.exit(1); });
