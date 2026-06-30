const fs = require('fs');
const path = require('path');

const DEFAULT_BASE_URL = "http://127.0.0.1:8317/v1";
const DEFAULT_MODEL = "gpt-image-2";
const DEFAULT_SIZE = "1024x1024";
const DEFAULT_N = 1;
const DEFAULT_OUTPUT_FORMAT = "png";
const ALLOWED_SIZES = new Set([
  // 1K / common OpenAI-compatible sizes
  "1024x1024", "1536x1024", "1024x1536", "1536x1536",
  // 2K square / landscape / portrait
  "2048x2048", "2048x1152", "1152x2048", "1792x1024", "1024x1792",
  // 4K / high-res commercial sizes, same whitelist style as previous image skills
  "2560x2560", "2880x2880", "3072x1728", "3840x2160", "1728x3072", "2160x3840",
  "2560x1920", "3072x2304", "1920x2560", "2304x3072", "2880x1920", "3072x2048",
  "3456x2304", "1920x2880", "2048x3072", "2304x3456", "3072x1536", "3840x1920",
  "1536x3072", "1920x3840", "3840x1280", "1280x3840"
]);

function parseSize(size) {
  const m = String(size || "").trim().match(/^(\d+)x(\d+)$/i);
  if (!m) return null;
  return { width: Number(m[1]), height: Number(m[2]), text: `${Number(m[1])}x${Number(m[2])}` };
}

function normalizeSize(size, quiet) {
  const parsed = parseSize(size);
  if (!parsed || !parsed.width || !parsed.height) {
    console.error(`Error: invalid size: ${size}. Use WIDTHxHEIGHT, for example 1024x1024.`);
    process.exit(1);
  }
  if (!ALLOWED_SIZES.has(parsed.text)) {
    console.error(`Error: size ${parsed.text} is not in the cpa-gpt-image-2 whitelist.`);
    console.error(`Allowed sizes: ${Array.from(ALLOWED_SIZES).join(", ")}`);
    process.exit(1);
  }
  return parsed.text;
}

function skillDir() {
  return path.dirname(path.dirname(__filename));
}

function loadEnvFile() {
  const envPath = path.join(skillDir(), ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf-8").replace(/^\uFEFF/, "");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, "");
    if (!process.env[key] && value && value !== "***") process.env[key] = value;
  }
}

function readCpaKeyFromConfig() {
  const configPath = path.join(process.env.USERPROFILE || "", ".openclaw", "CLIProxyAPI", "config", "config.yaml");
  if (!fs.existsSync(configPath)) return "";
  const text = fs.readFileSync(configPath, "utf-8");
  const lines = text.split(/\r?\n/);
  let inApiKeys = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (/^api-keys\s*:/.test(line)) { inApiKeys = true; continue; }
    if (inApiKeys) {
      const m = line.match(/^-\s*["']?([^"'\s#]+)["']?/);
      if (m) return m[1];
      if (line && !line.startsWith("#") && !line.startsWith("-")) break;
    }
  }
  return "";
}

function getApiKey() {
  loadEnvFile();
  return process.env.CPA_API_KEY || process.env.CLIPROXY_API_KEY || process.env.OPENAI_API_KEY || readCpaKeyFromConfig();
}

function getBaseUrl() {
  loadEnvFile();
  return (process.env.CPA_BASE_URL || process.env.CLIPROXY_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
}

function inferMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/png";
}

async function callImagesApi({ prompt, size, n, quality, imagePath, outputFormat, model }) {
  const apiKey = getApiKey();
  const baseUrl = getBaseUrl();
  if (!apiKey) {
    console.error("Error: missing API key. Set CPA_API_KEY in .env, or keep api-keys configured in CLIProxyAPI config.yaml.");
    process.exit(1);
  }
  if (imagePath && !fs.existsSync(imagePath)) {
    console.error(`Error: reference image does not exist: ${imagePath}`);
    process.exit(1);
  }

  const endpoint = imagePath ? "/images/edits" : "/images/generations";
  const headers = { "Authorization": `Bearer ${apiKey}` };
  let body;

  if (imagePath) {
    const form = new FormData();
    form.append("model", model);
    form.append("prompt", prompt);
    form.append("size", size);
    form.append("n", String(n));
    if (quality && quality !== "auto") form.append("quality", quality);
    if (outputFormat) form.append("output_format", outputFormat);
    const buffer = fs.readFileSync(imagePath);
    form.append("image", new Blob([buffer], { type: inferMime(imagePath) }), path.basename(imagePath));
    body = form;
  } else {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify({
      model,
      prompt,
      size,
      n,
      response_format: "b64_json",
      ...(quality && quality !== "auto" ? { quality } : {}),
      ...(outputFormat ? { output_format: outputFormat } : {}),
    });
  }

  const res = await fetch(`${baseUrl}${endpoint}`, { method: "POST", headers, body });
  const text = await res.text();
  if (!res.ok) {
    console.error(`Generation failed: HTTP ${res.status}`);
    console.error(text);
    process.exit(1);
  }
  let json;
  try { json = JSON.parse(text); } catch (e) {
    console.error("Generation failed: response is not JSON.");
    console.error(text.slice(0, 1000));
    process.exit(1);
  }
  const data = json.data || [];
  if (!data.length) {
    console.error(`Generation failed: ${endpoint} returned no image data.`);
    console.error(JSON.stringify(json).slice(0, 1000));
    process.exit(1);
  }
  return { data };
}

async function downloadImage(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`image url fetch failed: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const args = process.argv.slice(2);
  let prompt = "";
  let size = DEFAULT_SIZE;
  let targetSize = "";
  let model = DEFAULT_MODEL;
  let n = DEFAULT_N;
  let quality = "auto";
  let imagePath = "";
  let output = "";
  let outputFormat = DEFAULT_OUTPUT_FORMAT;
  let quiet = false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--prompt" || a === "-p") prompt = args[++i];
    else if (a === "--size") size = args[++i];
    else if (a === "--target-size") targetSize = args[++i];
    else if (a === "--model") model = args[++i];
    else if (a === "--n") n = parseInt(args[++i], 10);
    else if (a === "--quality") quality = args[++i];
    else if (a === "--image" || a === "-i") imagePath = args[++i];
    else if (a === "--output" || a === "-o") output = args[++i];
    else if (a === "--output-format") outputFormat = args[++i];
    else if (a === "--quiet" || a === "-q") quiet = true;
  }

  if (!prompt) {
    console.error("Error: --prompt is required.");
    process.exit(1);
  }
  if (!Number.isFinite(n) || n < 1) n = DEFAULT_N;
  if (n > 4) n = 4;

  const actualSize = normalizeSize(targetSize || size, quiet);
  if (!quiet) {
    console.log(imagePath ? "Generating with /images/edits..." : "Generating with /images/generations...");
    console.log(`Model: ${model}`);
    console.log(`Prompt: ${prompt}`);
    console.log(`Size: ${actualSize}`);
  }

  const result = await callImagesApi({ prompt, size: actualSize, n, quality, imagePath, outputFormat, model });
  const data = result.data || [];

  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    let imageBuffer;
    if (item.b64_json) imageBuffer = Buffer.from(item.b64_json, "base64");
    else if (item.url) imageBuffer = await downloadImage(item.url);
    else if (item.result) imageBuffer = Buffer.from(item.result, "base64");
    else {
      console.error("Generation failed: response item has no b64_json, url, or result.");
      process.exit(1);
    }

    if (output) {
      let outPath = output;
      if (n > 1) {
        const ext = path.extname(output) || `.${outputFormat || "png"}`;
        const base = output.slice(0, -ext.length);
        outPath = `${base}_${i + 1}${ext}`;
      }
      const dir = path.dirname(outPath);
      if (dir && dir !== ".") fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(outPath, imageBuffer);
      console.log(quiet ? "OK" : `Saved to: ${outPath}`);
    } else {
      console.log(quiet ? "OK" : `\nImage ${i + 1} base64: ${imageBuffer.toString("base64")}`);
    }
  }
}

main().catch(e => {
  console.error(`Error: ${e.message}`);
  process.exit(1);
});
