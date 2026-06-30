#!/usr/bin/env node
"use strict";

function fail(lines) {
  console.error(Array.isArray(lines) ? lines.join("\n") : String(lines));
  process.exit(1);
}

let sharp;
try {
  sharp = require("sharp");
} catch (error) {
  fail([
    "Missing dependency: sharp.",
    "Strict crop-and-stitch partial editing requires this local dependency.",
    "Run these commands from the partial-image-edit skill directory:",
    "  npm install",
    "  npm run check",
    "",
    `Current directory: ${process.cwd()}`,
    `Original error: ${error.message}`,
  ]);
}

const versions = sharp.versions || {};
console.log(JSON.stringify({
  ok: true,
  dependency: "sharp",
  sharp: versions.sharp || "unknown",
  libvips: versions.vips || "unknown",
  cwd: process.cwd(),
}, null, 2));
