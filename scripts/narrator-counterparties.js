#!/usr/bin/env node
// pharos-narrator / scripts/narrator-counterparties.js
// List the top counterparties of a tagged log.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { topCounterparties } from "./lib/archetype.js";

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
    console.error("usage: narrator-counterparties.js --in tagged.json [--top 20] [--out cps.json]");
    process.exit(1);
  }
  const log = JSON.parse(readFileSync(args.in, "utf8"));
  const wallet = log.meta.wallet;
  const top = parseInt(args.top || "20", 10);
  const cps = topCounterparties(log, wallet, top);
  if (args.out) {
    mkdirSync(dirname(args.out), { recursive: true });
    writeFileSync(args.out, JSON.stringify(cps, null, 2));
    console.log(`[ok] counterparties written to ${args.out}`);
  } else {
    console.log(JSON.stringify(cps, null, 2));
  }
  console.log(`\nTop ${top} counterparties for ${wallet}:`);
  for (let i = 0; i < cps.length; i++) {
    const c = cps[i];
    console.log(`  ${i + 1}. ${c.address}  in=${c.in}  out=${c.out}  total=${c.total}`);
  }
}

main().catch((e) => {
  console.error("fatal:", e.message);
  process.exit(2);
});
