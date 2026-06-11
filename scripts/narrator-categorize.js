#!/usr/bin/env node
// pharos-narrator / scripts/narrator-categorize.js
// Tag every event in an event log with a category.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { categorizeAll, categoryStats } from "./lib/categorize.js";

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
    console.error("usage: narrator-categorize.js --in events.json [--out tagged.json]");
    process.exit(1);
  }
  const log = JSON.parse(readFileSync(args.in, "utf8"));
  const counts = categorizeAll(log);
  const stats = categoryStats(log);
  log.meta.stats.categoryCounts = stats.counts;
  if (args.out) {
    mkdirSync(dirname(args.out), { recursive: true });
    writeFileSync(args.out, JSON.stringify(log, null, 2));
    console.log(`[ok] tagged log written to ${args.out}`);
  } else {
    console.log(JSON.stringify(log, null, 2));
  }
  console.log(`[ok] category counts:`, counts);
}

main().catch((e) => {
  console.error("fatal:", e.message);
  process.exit(2);
});
