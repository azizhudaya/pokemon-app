#!/usr/bin/env node
// Emits an nginx `add_header Content-Security-Policy …` line for the static
// export in <outDir>. Next's static export inlines a few bootstrap scripts per
// page, and nonces need a server, so every inline script is allowed by its
// SHA-256 hash instead of 'unsafe-inline'.
//
// Usage: node scripts/csp-header.mjs out > csp.conf

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const outDir = process.argv[2];
if (!outDir) {
  console.error("usage: csp-header.mjs <outDir>");
  process.exit(1);
}

function* htmlFiles(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* htmlFiles(path);
    else if (name.endsWith(".html")) yield path;
  }
}

const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
const hashes = new Set();
for (const file of htmlFiles(outDir)) {
  for (const [, body] of readFileSync(file, "utf8").matchAll(INLINE_SCRIPT)) {
    if (body.length === 0) continue;
    hashes.add(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
  }
}

const policy = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].sort().join(" ")}`,
  // Inline style attributes (type colors, chart sizing) are used throughout.
  "style-src 'self' 'unsafe-inline'",
  // Champions sprites come from Pokémon Showdown; items and the Megas it lacks
  // from the PokeAPI sprite repository.
  "img-src 'self' data: https://play.pokemonshowdown.com https://raw.githubusercontent.com",
  // PokeAPI data (Scarlet & Violet only); 'self' covers the same-origin
  // shortlink /api.
  "connect-src 'self' https://pokeapi.co",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

process.stdout.write(`add_header Content-Security-Policy "${policy}" always;\n`);
console.error(`csp-header: ${hashes.size} inline script hashes`);
