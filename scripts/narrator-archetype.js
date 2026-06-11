#!/usr/bin/env node
// pharos-narrator / scripts/narrator-archetype.js
// Detect the wallet's archetype from a tagged log.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { detectArchetype, topCounterparties } from "./lib/archetype.js";

function parseArgs() {
  const args = process.argv.slice(2);
  const out = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith("--")) {
      out[a.slice(2)] = args[i + 1] && !args[i + 1].startsWith("--") ? args[++i] : true;
    }
  }
  return out;
}

async function main() {
  const args = parseArgs();
  if (!args.in) {
    console.error("usage: narrator-archetype.js --in tagged.json [--out archetype.json]");
    process.exit(1);
  }
  const log = JSON.parse(readFileSync(args.in, "utf8"));
  const wallet = log.meta.wallet;
  const result = detectArchetype(log, wallet);
  result.counterparties = topCounterparties(log, wallet, 20);
  if (args.out) {
    mkdirSync(dirname(args.out), { recursive: true });
    writeFileSync(args.out, JSON.stringify(result, null, 2));
    console.log(`[ok] archetype result written to ${args.out}`);
  } else {
    console.log(JSON.stringify(result, null, 2));
  }
  console.log(`\nPrimary: ${result.primary.icon} ${result.primary.name} (confidence ${(result.primary.confidence * 100).toFixed(0)}%)`);
  if (result.primary.checks.length) {
    console.log("Checks:");
    for (const c of result.primary.checks) {
      const tail = c.ok ? "✓" : `✗ (need=${c.need}, got=${c.got})`;
      console.log(`  ${tail} ${c.name}`);
    }
  }
}

main().catch((e) => {
  console.error("fatal:", e.message);
  process.exit(2);
});
