#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

function parseArgs() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  const opts = {};
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith("--")) {
        opts[key] = next;
        i++;
      } else {
        opts[key] = true;
      }
    }
  }
  return { cmd, opts };
}

async function getImageInfo(inputPath) {
  const img = sharp(inputPath);
  const meta = await img.metadata();
  return { width: meta.width, height: meta.height };
}

async function loadMaskGrayscale(maskPath, w, h) {
  const buf = await sharp(maskPath)
    .resize(w, h, { fit: "fill", kernel: sharp.kernel.nearest })
    .grayscale()
    .raw()
    .toBuffer();
  return { buf, w, h };
}

function findMaskBBox(buf, w, h, hipass = 10) {
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = buf[y * w + x];
      if (v > hipass) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (minX > maxX) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function expandBox(box, imgW, imgH, factor) {
  const f = Math.max(1, Number.isFinite(factor) ? factor : 1);
  const targetW = Math.round(box.w * f);
  const targetH = Math.round(box.h * f);
  const padX = Math.round((targetW - box.w) / 2);
  const padY = Math.round((targetH - box.h) / 2);
  let x1 = Math.max(0, box.x - padX);
  let y1 = Math.max(0, box.y - padY);
  let x2 = Math.min(imgW, box.x + box.w + padX);
  let y2 = Math.min(imgH, box.y + box.h + padY);
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

function areaRatio(box, imgW, imgH) {
  return (box.w * box.h) / (imgW * imgH);
}

function maxSideRatio(box, imgW, imgH) {
  return Math.max(box.w / imgW, box.h / imgH);
}

function cropReviewStats(cropBox, imgW, imgH, opts) {
  const maxAreaRatioValue = parseFloat(opts["max-area-ratio"] || "0.45");
  const maxSideRatioValue = parseFloat(opts["max-side-ratio"] || "0.82");
  const cropAreaRatio = areaRatio(cropBox, imgW, imgH);
  const cropMaxSideRatio = maxSideRatio(cropBox, imgW, imgH);
  const isLargeCrop = cropAreaRatio > maxAreaRatioValue || cropMaxSideRatio > maxSideRatioValue;
  return { maxAreaRatio: maxAreaRatioValue, maxSideRatio: maxSideRatioValue, cropAreaRatio, cropMaxSideRatio, isLargeCrop };
}

function assertCropIsReasonable(cropBox, imgW, imgH, opts) {
  const stats = cropReviewStats(cropBox, imgW, imgH, opts);
  if (!stats.isLargeCrop) return stats;
  const allow = opts["allow-large-crop"] === "true" || opts["allow-large-crop"] === true;
  const reviewed = opts["reviewed-large-crop"] === "true" || opts["reviewed-large-crop"] === true || Boolean(opts["review-note"]);
  if (allow && reviewed) return stats;
  throw new Error(
    `context crop too large: crop=${cropBox.x},${cropBox.y},${cropBox.w},${cropBox.h}, ` +
    `areaRatio=${stats.cropAreaRatio.toFixed(3)}, maxSideRatio=${stats.cropMaxSideRatio.toFixed(3)}. ` +
    `Tighten --box/--mask, reduce --context, use --square false. ` +
    `Only use --allow-large-crop with --reviewed-large-crop true or --review-note after explicit crop review.`
  );
}

function ensureSquare(box, imgW, imgH) {
  const size = Math.max(box.w, box.h);
  let x1 = box.x + Math.floor((box.w - size) / 2);
  let y1 = box.y + Math.floor((box.h - size) / 2);
  let x2 = x1 + size;
  let y2 = y1 + size;
  if (x1 < 0) { x2 -= x1; x1 = 0; }
  if (y1 < 0) { y2 -= y1; y1 = 0; }
  if (x2 > imgW) { x1 -= (x2 - imgW); x2 = imgW; }
  if (y2 > imgH) { y1 -= (y2 - imgH); y2 = imgH; }
  if (x1 < 0) x1 = 0;
  if (y1 < 0) y1 = 0;
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

function padToMultiple(box, imgW, imgH, multiple) {
  let w2 = Math.ceil(box.w / multiple) * multiple;
  let h2 = Math.ceil(box.h / multiple) * multiple;
  let x1 = box.x - Math.floor((w2 - box.w) / 2);
  let y1 = box.y - Math.floor((h2 - box.h) / 2);
  let x2 = x1 + w2;
  let y2 = y1 + h2;
  if (x1 < 0) { x2 -= x1; x1 = 0; }
  if (y1 < 0) { y2 -= y1; y1 = 0; }
  if (x2 > imgW) { x1 -= (x2 - imgW); x2 = imgW; }
  if (y2 > imgH) { y1 -= (y2 - imgH); y2 = imgH; }
  if (x1 < 0) x1 = 0;
  if (y1 < 0) y1 = 0;
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

async function doCrop(opts) {
  const inputPath = opts.input;
  const maskPath = opts.mask;
  const userBox = parseBoxValue(opts["subject-box"] || opts.box, opts["subject-box"] ? "subject-box" : "box");
  if (!maskPath && !userBox) {
    throw new Error("crop requires either --mask mask.png or --box x,y,w,h");
  }
  const outDir = path.resolve(opts["output-dir"] || path.dirname(opts.output || opts.meta || "./crop.png"));
  fs.mkdirSync(outDir, { recursive: true });

  const targetSize = parseInt(opts.target || "1024", 10);
  const contextFactor = parseFloat(opts.context || "1.25");
  const hipass = parseInt(opts.hipass || "10", 10);
  const maskExpand = parseInt(opts["mask-expand"] || "8", 10);
  const padding = parseInt(opts.padding || "32", 10);
  const square = opts.square !== "false";

  const { width: imgW, height: imgH } = await getImageInfo(inputPath);

  let bbox;
  let maskCropSource;
  if (maskPath) {
    const { buf: maskBuf, w: maskW, h: maskH } = await loadMaskGrayscale(maskPath, imgW, imgH);
    bbox = findMaskBBox(maskBuf, maskW, maskH, hipass);
    if (!bbox) throw new Error("No mask area found above hipass threshold");
    maskCropSource = sharp(maskPath).resize(imgW, imgH, { fit: "fill", kernel: sharp.kernel.nearest });
  } else {
    bbox = clampBox(userBox, imgW, imgH);
    if (bbox.w <= 0 || bbox.h <= 0) throw new Error("box is outside image area");
    maskCropSource = sharp(Buffer.from(`<svg width=\"${imgW}\" height=\"${imgH}\"><rect x=\"${bbox.x}\" y=\"${bbox.y}\" width=\"${bbox.w}\" height=\"${bbox.h}\" fill=\"white\"/></svg>`));
  }

  // Expand mask
  bbox = {
    x: Math.max(0, bbox.x - maskExpand),
    y: Math.max(0, bbox.y - maskExpand),
    w: Math.min(imgW - bbox.x + maskExpand * 2, bbox.w + maskExpand * 2),
    h: Math.min(imgH - bbox.y + maskExpand * 2, bbox.h + maskExpand * 2),
  };

  // Expand context
  let cropBox = expandBox(bbox, imgW, imgH, contextFactor);

  // Ensure square if requested
  if (square) {
    cropBox = ensureSquare(cropBox, imgW, imgH);
  }

  // Pad to multiple
  if (padding > 0) {
    cropBox = padToMultiple(cropBox, imgW, imgH, padding);
  }

  const cropStats = assertCropIsReasonable(cropBox, imgW, imgH, opts);

  // Extract crop
  const cropPath = opts.output || path.join(outDir, "crop.png");
  await sharp(inputPath)
    .extract({ left: cropBox.x, top: cropBox.y, width: cropBox.w, height: cropBox.h })
    .toFile(cropPath);

  // Extract mask crop
  const maskCropPath = opts["mask-output"] || path.join(outDir, "crop-mask.png");
  await maskCropSource
    .extract({ left: cropBox.x, top: cropBox.y, width: cropBox.w, height: cropBox.h })
    .toFile(maskCropPath);

  // Resize to target
  const resizedPath = path.join(outDir, "crop-resized.png");
  const maskResizedPath = path.join(outDir, "crop-mask-resized.png");
  await sharp(cropPath)
    .resize(targetSize, targetSize, { fit: "fill", kernel: sharp.kernel.lanczos3 })
    .toFile(resizedPath);
  await sharp(maskCropPath)
    .resize(targetSize, targetSize, { fit: "fill", kernel: sharp.kernel.nearest })
    .toFile(maskResizedPath);

  const meta = {
    originalSize: [imgW, imgH],
    subjectBox: [userBox ? userBox.x : bbox.x, userBox ? userBox.y : bbox.y, userBox ? userBox.w : bbox.w, userBox ? userBox.h : bbox.h],
    maskBox: [bbox.x, bbox.y, bbox.w, bbox.h],
    cropBox: [cropBox.x, cropBox.y, cropBox.w, cropBox.h],
    targetSize: [targetSize, targetSize],
    scale: targetSize / cropBox.w,
    cropToTargetScale: targetSize / cropBox.w,
    targetToCropScale: cropBox.w / targetSize,
    maxAreaRatio: cropStats.maxAreaRatio,
    maxSideRatio: cropStats.maxSideRatio,
    cropAreaRatio: cropStats.cropAreaRatio,
    cropMaxSideRatio: cropStats.cropMaxSideRatio,
    isLargeCrop: cropStats.isLargeCrop,
    largeCropReviewed: Boolean(opts["reviewed-large-crop"] === "true" || opts["reviewed-large-crop"] === true || opts["review-note"]),
    reviewNote: opts["review-note"] || null,
    cropReviewed: Boolean(opts["reviewed-crop"] === "true" || opts["reviewed-crop"] === true),
    contextFactor,
    maskExpand,
    hipass,
    padding,
    square,
    locator: opts.locator || opts["bbox-source"] || null,
    locatorText: opts["locator-text"] || opts.text || null,
    dinoAttempted: Boolean(opts["dino-attempted"] === "true" || opts["dino-attempted"] === true),
    manualFallbackReason: opts["manual-fallback-reason"] || null,
    paths: {
      original: path.resolve(inputPath),
      mask: maskPath ? path.resolve(maskPath) : null,
      crop: path.resolve(cropPath),
      maskCrop: path.resolve(maskCropPath),
      resized: path.resolve(resizedPath),
      maskResized: path.resolve(maskResizedPath),
    },
  };

  const metaPath = opts.meta || path.join(outDir, "meta.json");
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf-8");

  console.log("CROP_OK");
  console.log(JSON.stringify({ cropPath, maskCropPath, resizedPath, maskResizedPath, metaPath }, null, 2));
}

function parseBoxValue(value, name = "box") {
  if (!value) return null;
  const parts = String(value).split(",").map((v) => Number(v.trim()));
  if (parts.length !== 4 || parts.some((v) => !Number.isFinite(v))) {
    throw new Error(`${name} must be x,y,w,h`);
  }
  const [x, y, w, h] = parts.map((v) => Math.round(v));
  if (w <= 0 || h <= 0) throw new Error(`${name} width/height must be positive`);
  return { x, y, w, h };
}

function clampBox(box, w, h) {
  const x1 = Math.max(0, Math.min(w, box.x));
  const y1 = Math.max(0, Math.min(h, box.y));
  const x2 = Math.max(0, Math.min(w, box.x + box.w));
  const y2 = Math.max(0, Math.min(h, box.y + box.h));
  return { x: x1, y: y1, w: Math.max(0, x2 - x1), h: Math.max(0, y2 - y1) };
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function createRectFeatherMask(cw, ch, box, feather) {
  const b = clampBox(box, cw, ch);
  if (b.w <= 0 || b.h <= 0) throw new Error("keep-box is outside crop area");
  const f = Math.max(0, Math.round(feather || 0));
  const mask = Buffer.alloc(cw * ch, 0);
  for (let y = b.y; y < b.y + b.h; y++) {
    for (let x = b.x; x < b.x + b.w; x++) {
      let a = 255;
      if (f > 0) {
        const d = Math.min(x - b.x, b.x + b.w - 1 - x, y - b.y, b.y + b.h - 1 - y);
        a = d >= f ? 255 : Math.round(255 * smoothstep(Math.max(0, d) / f));
      }
      mask[y * cw + x] = a;
    }
  }
  return mask;
}

function boxFromTargetSpace(box, meta) {
  const [targetW, targetH] = meta.targetSize || [1024, 1024];
  const [, , cw, ch] = meta.cropBox;
  return {
    x: Math.round((box.x / targetW) * cw),
    y: Math.round((box.y / targetH) * ch),
    w: Math.round((box.w / targetW) * cw),
    h: Math.round((box.h / targetH) * ch),
  };
}

function boxFromOriginalSpace(box, meta) {
  const [cx, cy] = meta.cropBox;
  return { x: box.x - cx, y: box.y - cy, w: box.w, h: box.h };
}

function expandKeepBox(box, meta, opts) {
  if (!box) return null;
  const value = opts["keep-expand"] ?? opts["keep-box-expand"];
  if (value == null || value === "") return box;
  let expand;
  const raw = String(value).trim();
  if (raw.endsWith("%")) {
    const pct = parseFloat(raw.slice(0, -1));
    if (!Number.isFinite(pct)) throw new Error("keep-expand percentage must be a number");
    expand = Math.round(Math.max(box.w, box.h) * pct / 100);
  } else {
    expand = Math.round(parseFloat(raw));
    if (!Number.isFinite(expand)) throw new Error("keep-expand must be pixels or percentage, e.g. 16 or 4%");
  }
  if (expand <= 0) return box;
  const [, , cw, ch] = meta.cropBox;
  return clampBox({ x: box.x - expand, y: box.y - expand, w: box.w + expand * 2, h: box.h + expand * 2 }, cw, ch);
}

function resolveKeepBox(opts, meta) {
  let box;
  if (opts["keep-box-target"]) box = boxFromTargetSpace(parseBoxValue(opts["keep-box-target"], "keep-box-target"), meta);
  else if (opts["keep-box-original"]) box = boxFromOriginalSpace(parseBoxValue(opts["keep-box-original"], "keep-box-original"), meta);
  else box = parseBoxValue(opts["keep-box"], "keep-box");
  return expandKeepBox(box, meta, opts);
}

async function expandMaskBuffer(maskBuf, width, height, radius) {
  const r = Math.max(0, Math.round(radius || 0));
  if (!r) return maskBuf;
  return sharp(maskBuf, { raw: { width, height, channels: 1 } })
    .blur(r)
    .threshold(1)
    .raw()
    .toBuffer();
}

async function doStitch(opts) {
  const originalPath = opts.input;
  const editedPath = opts.edit;
  const metaPath = opts.meta;
  const blend = parseInt(opts.blend || "32", 10);
  const keepMaskExpand = parseInt(opts["keep-mask-expand"] || opts["mask-expand"] || "0", 10);
  const outPath = opts.output || "./final.png";

  const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
  const [cx, cy, cw, ch] = meta.cropBox;

  // Load original
  const original = sharp(originalPath);

  // Load edited and resize back to crop size
  const editedBuf = await sharp(editedPath)
    .resize(cw, ch, { fit: "fill", kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let maskBuf;
  const keepBox = resolveKeepBox(opts, meta);
  if (opts["keep-mask"]) {
    // Use an explicit keep mask for final paste-back. White = keep edited crop, black = keep original.
    maskBuf = await sharp(opts["keep-mask"])
      .resize(cw, ch, { fit: "fill", kernel: sharp.kernel.nearest })
      .grayscale()
      .raw()
      .toBuffer();
    // Expand before feathering so the edited crop covers old antialiasing, shadows, and residual edges.
    maskBuf = await expandMaskBuffer(maskBuf, cw, ch, keepMaskExpand);
    if (blend > 0) {
      maskBuf = await sharp(maskBuf, { raw: { width: cw, height: ch, channels: 1 } })
        .blur(blend)
        .raw()
        .toBuffer();
    }
  } else if (keepBox) {
    // Keep only a final paste-back rectangle, independent from the original generation mask.
    // Coordinates are in crop-space after resizing the edited crop back to meta.cropBox size.
    maskBuf = createRectFeatherMask(cw, ch, keepBox, blend);
  } else if (opts["full-crop"] === "true" || opts["full-crop"] === true) {
    if (!(opts["reviewed-full-crop"] === "true" || opts["reviewed-full-crop"] === true || opts["full-crop-reviewed"] === "true" || opts["full-crop-reviewed"] === true)) {
      throw new Error("full-crop stitch requires --reviewed-full-crop true after explicit review; prefer keep-mask or keep-box for targeted edits");
    }
    // Paste the entire generated crop back, feathering only the outer crop edge.
    maskBuf = createRectFeatherMask(cw, ch, { x: 0, y: 0, w: cw, h: ch }, blend);
  } else {
    throw new Error("stitch requires explicit --keep-mask, --keep-box/--keep-box-original/--keep-box-target, or reviewed --full-crop; implicit original-mask paste-back is not allowed");
  }

  // Build RGBA from edited + mask alpha
  const editedData = editedBuf.data;
  const channels = editedBuf.info.channels;
  const rgba = Buffer.alloc(cw * ch * 4);
  for (let i = 0; i < cw * ch; i++) {
    rgba[i * 4 + 0] = editedData[i * channels + 0];
    rgba[i * 4 + 1] = editedData[i * channels + 1];
    rgba[i * 4 + 2] = editedData[i * channels + 2];
    rgba[i * 4 + 3] = maskBuf[i];
  }

  const overlay = sharp(rgba, { raw: { width: cw, height: ch, channels: 4 } });

  // Composite onto original
  await original
    .composite([{ input: await overlay.png().toBuffer(), left: cx, top: cy }])
    .toFile(outPath);

  const outMeta = await sharp(outPath).metadata();
  const [origW, origH] = meta.originalSize || [];
  if (outMeta.width !== origW || outMeta.height !== origH) {
    throw new Error(`stitched output size mismatch: output=${outMeta.width}x${outMeta.height}, original=${origW}x${origH}`);
  }
  const maskMode = keepBox ? "keep-box" : opts["keep-mask"] ? "keep-mask" : opts["full-crop"] ? "full-crop-reviewed" : "unknown";
  console.log("STITCH_OK");
  console.log(JSON.stringify({ outPath, maskMode, size: [outMeta.width, outMeta.height] }, null, 2));
}

async function doAnnotate(opts) {
  const inputPath = opts.input;
  const metaPath = opts.meta;
  const outPath = opts.output || "./annotated.png";
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
  const [imgW, imgH] = meta.originalSize;
  const [cx, cy, cw, ch] = meta.cropBox;
  const blend = parseInt(opts.blend || "24", 10);
  const cropStroke = opts["crop-color"] || "#2D7DFF";
  const keepStroke = opts["keep-color"] || "#FF3B30";
  const featherStroke = opts["feather-color"] || "#FFD400";

  if (opts["keep-mask"] && (opts["true-mask"] === "true" || opts["true-mask"] === true)) {
    return doAnnotateMask(opts);
  }

  const keepBox = resolveKeepBox(opts, meta);

  let keep = keepBox
    ? { x: cx + keepBox.x, y: cy + keepBox.y, w: keepBox.w, h: keepBox.h }
    : { x: meta.maskBox[0], y: meta.maskBox[1], w: meta.maskBox[2], h: meta.maskBox[3] };
  keep = clampBox(keep, imgW, imgH);
  const feather = clampBox({ x: keep.x - blend, y: keep.y - blend, w: keep.w + blend * 2, h: keep.h + blend * 2 }, imgW, imgH);

  const svg = `<svg width=\"${imgW}\" height=\"${imgH}\" xmlns=\"http://www.w3.org/2000/svg\">
    <rect x=\"${cx}\" y=\"${cy}\" width=\"${cw}\" height=\"${ch}\" fill=\"none\" stroke=\"${cropStroke}\" stroke-width=\"5\" stroke-dasharray=\"18 12\"/>
    <rect x=\"${feather.x}\" y=\"${feather.y}\" width=\"${feather.w}\" height=\"${feather.h}\" fill=\"rgba(255,212,0,0.18)\" stroke=\"${featherStroke}\" stroke-width=\"5\" stroke-dasharray=\"14 10\"/>
    <rect x=\"${keep.x}\" y=\"${keep.y}\" width=\"${keep.w}\" height=\"${keep.h}\" fill=\"none\" stroke=\"${keepStroke}\" stroke-width=\"5\"/>
  </svg>`;

  await sharp(inputPath)
    .composite([{ input: Buffer.from(svg), left: 0, top: 0 }])
    .toFile(outPath);
  console.log("ANNOTATE_OK");
  console.log(JSON.stringify({ outPath, cropBox: meta.cropBox, keepBox: [keep.x, keep.y, keep.w, keep.h], featherBox: [feather.x, feather.y, feather.w, feather.h] }, null, 2));
}

async function doAnnotateMask(opts) {
  const inputPath = opts.input;
  const metaPath = opts.meta;
  const outPath = opts.output || "./annotated-mask.png";
  const maskPath = opts["keep-mask"];
  if (!maskPath) throw new Error("annotate mask requires --keep-mask");
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
  const [imgW, imgH] = meta.originalSize;
  const [cx, cy, cw, ch] = meta.cropBox;
  const blend = parseInt(opts.blend || "24", 10);
  const cropStroke = opts["crop-color"] || "#2D7DFF";

  const hard = await sharp(maskPath)
    .resize(cw, ch, { fit: "fill", kernel: sharp.kernel.nearest })
    .grayscale()
    .raw()
    .toBuffer();
  let blurred = hard;
  if (blend > 0) {
    blurred = await sharp(hard, { raw: { width: cw, height: ch, channels: 1 } })
      .blur(blend)
      .raw()
      .toBuffer();
  }

  const overlay = Buffer.alloc(imgW * imgH * 4, 0);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const mi = y * cw + x;
      const hardAlpha = hard[mi];
      const featherAlpha = blurred[mi];
      const ox = cx + x;
      const oy = cy + y;
      if (ox < 0 || ox >= imgW || oy < 0 || oy >= imgH) continue;
      const oi = (oy * imgW + ox) * 4;
      if (hardAlpha > 220 && featherAlpha > 245) {
        overlay[oi + 0] = 255;
        overlay[oi + 1] = 48;
        overlay[oi + 2] = 48;
        overlay[oi + 3] = 54;
      } else if (featherAlpha > 18 && featherAlpha < 245) {
        overlay[oi + 0] = 255;
        overlay[oi + 1] = 214;
        overlay[oi + 2] = 0;
        overlay[oi + 3] = 168;
      }
    }
  }

  const svg = `<svg width="${imgW}" height="${imgH}" xmlns="http://www.w3.org/2000/svg">
    <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" fill="none" stroke="${cropStroke}" stroke-width="5" stroke-dasharray="18 12"/>
  </svg>`;
  const overlayPng = await sharp(overlay, { raw: { width: imgW, height: imgH, channels: 4 } }).png().toBuffer();
  await sharp(inputPath)
    .composite([{ input: overlayPng, left: 0, top: 0 }, { input: Buffer.from(svg), left: 0, top: 0 }])
    .toFile(outPath);
  console.log("ANNOTATE_MASK_OK");
  console.log(JSON.stringify({ outPath, cropBox: meta.cropBox, maskMode: "keep-mask", blend }, null, 2));
}

async function main() {
  const { cmd, opts } = parseArgs();
  if (cmd === "crop") {
    await doCrop(opts);
  } else if (cmd === "stitch") {
    await doStitch(opts);
  } else if (cmd === "annotate") {
    await doAnnotate(opts);
  } else {
    console.error("Usage: crop_and_stitch.js crop|stitch|annotate [options]");
    process.exit(1);
  }
}

main().catch((e) => {
  console.error("ERROR:", e.message);
  process.exit(1);
});
