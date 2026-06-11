#!/usr/bin/env node
// pharos-narrator / scripts/narrator-summary.js
// Generate a 1-paragraph prose summary.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { templateSummary, llmSummary } from "./lib/summary.js";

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
    console.error("usage: narrator-summary.js --in tagged.json --archetype archetype.json [--use-llm] [--out summary.md]");
    process.exit(1);
  }
  const log = JSON.parse(readFileSync(args.in, "utf8"));
  const arch = JSON.parse(readFileSync(args.archetype, "utf8"));
  const wallet = log.meta.wallet;

  let result;
  if (args["use-llm"]) {
    result = await llmSummary(log, wallet, arch.primary);
  } else {
    result = { text: templateSummary(log, wallet, arch.primary), mode: "template" };
  }

  if (args.out) {
    mkdirSync(dirname(args.out), { recursive: true });
    writeFileSync(args.out, result.text + "\n");
    console.log(`[ok] summary written to ${args.out} (mode=${result.mode})`);
  } else {
    console.log(result.text);
  }
  if (result.note) console.log(`\n[note] ${result.note}`);
}

main().catch((e) => {
  console.error("fatal:", e.message);
  process.exit(2);
});
