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

function truthy(v) {
  return v === true || v === "true" || v === "yes" || v === "1";
}

function fail(code, message, details = {}) {
  const result = { status: "fail", code, message, details };
  console.error("GATE_FAIL");
  console.error(JSON.stringify(result, null, 2));
  process.exit(2);
}

function pass(code, message, details = {}) {
  const result = { status: "pass", code, message, details };
  console.log("GATE_PASS");
  console.log(JSON.stringify(result, null, 2));
}

function readJson(p) {
  if (!p || !fs.existsSync(p)) fail("missing_meta", `meta file not found: ${p || "(empty)"}`);
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

function areaRatio(box, imgW, imgH) {
  return (box[2] * box[3]) / (imgW * imgH);
}

function maxSideRatio(box, imgW, imgH) {
  return Math.max(box[2] / imgW, box[3] / imgH);
}

async function imageInfo(p, label) {
  if (!p || !fs.existsSync(p)) fail(`missing_${label}`, `${label} image not found: ${p || "(empty)"}`);
  const meta = await sharp(p).metadata();
  return { width: meta.width, height: meta.height, format: meta.format };
}

async function maskStats(maskPath, refW, refH, hipass = 10) {
  const { data, info } = await sharp(maskPath)
    .resize(refW, refH, { fit: "fill", kernel: sharp.kernel.nearest })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let minX = refW, minY = refH, maxX = -1, maxY = -1, count = 0;
  for (let y = 0; y < refH; y++) {
    for (let x = 0; x < refW; x++) {
      const v = data[y * refW + x];
      if (v > hipass) {
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!count) return { width: info.width, height: info.height, area: 0, bbox: null, bboxFillRatio: 0, imageAreaRatio: 0 };
  const bbox = [minX, minY, maxX - minX + 1, maxY - minY + 1];
  const bboxArea = bbox[2] * bbox[3];
  return {
    width: info.width,
    height: info.height,
    area: count,
    bbox,
    bboxFillRatio: count / bboxArea,
    imageAreaRatio: count / (refW * refH),
  };
}

async function checkCrop(opts) {
  const meta = readJson(opts.meta);
  const [imgW, imgH] = meta.originalSize || [];
  const cropBox = meta.cropBox;
  if (!imgW || !imgH || !Array.isArray(cropBox)) fail("bad_meta", "meta is missing originalSize or cropBox", { metaPath: opts.meta });
  await imageInfo(meta.paths && meta.paths.original, "original");
  await imageInfo(meta.paths && meta.paths.resized, "crop_resized");
  await imageInfo(meta.paths && meta.paths.maskResized, "mask_resized");

  const locator = String(opts.locator || opts["bbox-source"] || meta.locator || "").toLowerCase();
  const dinoAttempted = truthy(opts["dino-attempted"]) || truthy(meta.dinoAttempted);
  const manualFallbackReason = opts["manual-fallback-reason"] || meta.manualFallbackReason;
  if (!["dino", "groundingdino", "grounding-dino"].includes(locator)) {
    if (!(dinoAttempted && manualFallbackReason)) {
      fail("locator_not_dino", "strict local edit crop must come from DINO/GroundingDINO, or record a DINO attempt plus explicit manual fallback reason before generation", { locator: locator || null, dinoAttempted, manualFallbackReason: manualFallbackReason || null });
    }
  }

  const cropArea = areaRatio(cropBox, imgW, imgH);
  const cropSide = maxSideRatio(cropBox, imgW, imgH);
  const maxArea = parseFloat(opts["max-area-ratio"] || meta.maxAreaRatio || "0.45");
  const maxSide = parseFloat(opts["max-side-ratio"] || meta.maxSideRatio || "0.82");
  if (cropArea > maxArea || cropSide > maxSide) {
    fail("crop_too_large", "context crop is too large; tighten bbox/mask or ask for explicit large-crop approval", { cropBox, cropArea, cropSide, maxArea, maxSide });
  }

  const reviewed = truthy(opts["reviewed-crop"]) || truthy(meta.cropReviewed);
  if (!reviewed) {
    fail("crop_not_reviewed", "crop-resized.png must be inspected before image generation", { cropBox, cropArea, cropSide, resized: meta.paths && meta.paths.resized });
  }

  const userConfirmed = truthy(opts["user-confirmed-crop"]) || truthy(meta.userConfirmedCrop);
  if (!userConfirmed) {
    fail("crop_not_user_confirmed", "crop preview must be sent to the user and explicitly confirmed before image generation; internal review is not enough", { cropBox, cropArea, cropSide, resized: meta.paths && meta.paths.resized });
  }

  pass("crop_ok", "crop gate passed", { cropBox, cropArea, cropSide, resized: meta.paths && meta.paths.resized, locator: locator || meta.locator || null, userConfirmed: true });
}

async function checkMask(opts) {
  const maskPath = opts.mask;
  const meta = opts.meta ? readJson(opts.meta) : null;
  let refW = parseInt(opts.width || "0", 10);
  let refH = parseInt(opts.height || "0", 10);
  if (meta && meta.cropBox) {
    refW = meta.cropBox[2];
    refH = meta.cropBox[3];
  }
  if (!refW || !refH) {
    const info = await imageInfo(maskPath, "mask");
    refW = info.width;
    refH = info.height;
  }
  await imageInfo(maskPath, "mask");
  const stats = await maskStats(maskPath, refW, refH, parseInt(opts.hipass || "10", 10));
  if (!stats.bbox) fail("empty_mask", "keep-mask has no white area", { maskPath });
  const maxMaskArea = parseFloat(opts["max-mask-area-ratio"] || "0.35");
  if (stats.imageAreaRatio > maxMaskArea && !truthy(opts["allow-large-mask"])) {
    fail("mask_too_large", "keep-mask covers too much of the crop; use tighter target contour or explicit allow-large-mask", { stats, maxMaskArea });
  }
  if (stats.bboxFillRatio > 0.92 && !truthy(opts["allow-simple-mask"])) {
    fail("mask_too_rectangular", "keep-mask looks like a filled rectangle/block; use contour mask or explicit allow-simple-mask for rectangular text/card edits", { stats });
  }
  pass("mask_ok", "mask gate passed", { stats });
}

async function checkFinal(opts) {
  const meta = readJson(opts.meta);
  const finalPath = opts.final || opts.output;
  const info = await imageInfo(finalPath, "final");
  const [imgW, imgH] = meta.originalSize || [];
  if (info.width !== imgW || info.height !== imgH) {
    fail("final_size_mismatch", "final output is not the same size as original; likely crop was delivered or stitch failed", { final: finalPath, finalSize: [info.width, info.height], originalSize: meta.originalSize });
  }
  const stitchMode = opts["stitch-mode"] || opts.mode || "unknown";
  if (!["keep-mask", "keep-box", "full-crop-reviewed"].includes(stitchMode)) {
    fail("stitch_mode_not_explicit", "final gate requires explicit stitch mode: keep-mask, keep-box, or full-crop-reviewed", { stitchMode });
  }
  pass("final_ok", "final gate passed", { final: finalPath, finalSize: [info.width, info.height], stitchMode });
}

async function main() {
  const { cmd, opts } = parseArgs();
  if (cmd === "check-crop") return checkCrop(opts);
  if (cmd === "check-mask") return checkMask(opts);
  if (cmd === "check-final") return checkFinal(opts);
  console.error("Usage: partial_edit_gate.js check-crop|check-mask|check-final [options]");
  process.exit(1);
}

main().catch((err) => fail("exception", err.message));
