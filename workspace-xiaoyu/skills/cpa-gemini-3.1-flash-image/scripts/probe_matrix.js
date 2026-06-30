const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const DEFAULT_PROMPT = 'Simple premium commercial technology poster background, clean abstract hero object, no text, no logo, cinematic lighting.';

function parseArgs(argv) {
  const opts = {
    aspects: ['1:1', '16:9', '9:16'],
    sizes: ['1K', '2K', '4K'],
    prompt: DEFAULT_PROMPT,
    outDir: path.join(process.cwd(), 'work', 'cpa-gemini-3.1-flash-image-tests', 'probe-' + timestamp()),
    timeoutMs: '300000',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--aspects') opts.aspects = splitList(argv[++i]);
    else if (a === '--sizes') opts.sizes = splitList(argv[++i]);
    else if (a === '--prompt') opts.prompt = argv[++i] || opts.prompt;
    else if (a === '--out-dir') opts.outDir = argv[++i] || opts.outDir;
    else if (a === '--timeout-ms') opts.timeoutMs = argv[++i] || opts.timeoutMs;
    else if (a === '--help' || a === '-h') { printHelp(); process.exit(0); }
  }
  return opts;
}

function splitList(v) { return String(v || '').split(',').map(s => s.trim()).filter(Boolean); }
function timestamp() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}
function safeName(s) { return String(s).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase(); }
function printHelp() {
  console.log(`Usage:
  node scripts/probe_matrix.js --aspects 1:1,16:9,9:16 --sizes 1K,2K,4K --out-dir ./probe

Runs generate_image.js for each aspect/size pair and writes probe-summary.md/json.
No upscale is used. Native dimensions are read from generated metadata.`);
}

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }

function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(opts.outDir, { recursive: true });
  const gen = path.join(__dirname, 'generate_image.js');
  const rows = [];

  for (const aspect of opts.aspects) {
    for (const size of opts.sizes) {
      const base = `${safeName(aspect)}_${safeName(size)}`;
      const out = path.join(opts.outDir, `${base}.png`);
      const args = [gen, '--prompt', opts.prompt, '--aspect-ratio', aspect, '--image-size', size, '--output', out, '--timeout-ms', opts.timeoutMs, '--quiet'];
      const started = new Date().toISOString();
      const r = spawnSync(process.execPath, args, { encoding: 'utf8', maxBuffer: 1024 * 1024 * 20 });
      let meta = null;
      let metaPath = null;
      const candidates = fs.readdirSync(opts.outDir).filter(n => n.startsWith(base) && n.endsWith('.json') && !n.endsWith('.response.json'));
      if (candidates.length) {
        metaPath = path.join(opts.outDir, candidates.sort((a,b)=>fs.statSync(path.join(opts.outDir,b)).mtimeMs-fs.statSync(path.join(opts.outDir,a)).mtimeMs)[0]);
        try { meta = readJson(metaPath); } catch {}
      }
      rows.push({
        aspect_ratio: aspect,
        image_size: size,
        exit_code: r.status,
        ok: r.status === 0,
        native: meta?.native ? `${meta.native.width}x${meta.native.height}` : '',
        verdict: meta?.verdict || '',
        output: meta?.output?.final_path || out,
        metadata: metaPath || '',
        stderr: (r.stderr || '').trim().slice(0, 1000),
        stdout: (r.stdout || '').trim().slice(0, 1000),
        started,
        ended: new Date().toISOString(),
      });
      console.log(`${aspect} ${size}: ${rows[rows.length-1].native || 'no image'} ${rows[rows.length-1].verdict || 'failed'}`);
    }
  }

  fs.writeFileSync(path.join(opts.outDir, 'probe-summary.json'), JSON.stringify({ prompt: opts.prompt, rows }, null, 2), 'utf8');
  const md = [
    '# CPA Gemini 3.1 Flash Image Probe Summary',
    '',
    `Prompt: ${opts.prompt}`,
    '',
    '| aspect_ratio | image_size | native | verdict | ok | output |',
    '|---|---|---:|---|---|---|',
    ...rows.map(r => `| ${r.aspect_ratio} | ${r.image_size} | ${r.native || '-'} | ${r.verdict || '-'} | ${r.ok ? 'yes' : 'no'} | ${r.output} |`),
    '',
  ].join('\n');
  fs.writeFileSync(path.join(opts.outDir, 'probe-summary.md'), md, 'utf8');
  console.log(`Wrote ${path.join(opts.outDir, 'probe-summary.md')}`);
}

main();
