#!/usr/bin/env node
// pharos-narrator / scripts/narrator-report.js
// One-shot: extract + categorize + archetype + counterparties + summary + export.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import { categorizeAll, categoryStats } from "./lib/categorize.js";
import { detectArchetype, topCounterparties } from "./lib/archetype.js";
import { templateSummary, llmSummary } from "./lib/summary.js";
import { toMarkdown, toMermaid } from "./lib/export.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(__dirname, "..");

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

function isAddr(s) {
  return typeof s === "string" && /^0x[a-fA-F0-9]{40}$/.test(s);
}

async function main() {
  const args = parseArgs();
  if (!args.wallet || !isAddr(args.wallet)) {
    console.error("usage: narrator-report.js --wallet 0x... [--lookback 50000] [--network atlantic-testnet] [--use-llm] [--out output/story.json] [--md-out output/story.md] [--mermaid-out output/timeline.mmd]");
    process.exit(1);
  }
  const lookback = parseInt(args.lookback || "50000", 10);
  const network = args.network || "atlantic-testnet";
  const outPath = args.out || "output/story.json";
  const mdPath = args["md-out"] || "output/story.md";
  const mmdPath = args["mermaid-out"] || "output/timeline.mmd";
  const eventsPath = args["events-out"] || "output/events.json";
  const taggedPath = args["tagged-out"] || "output/tagged.json";
  const archPath = args["archetype-out"] || "output/archetype.json";

  // Step 1: extract
  console.log(`[1/6] extracting events (wallet=${args.wallet}, lookback=${lookback})...`);
  execSync(
    `node "${join(SKILL_ROOT, "scripts", "narrator-extract.js")}" --wallet ${args.wallet} --lookback ${lookback} --network ${network} --out ${eventsPath}`,
    { stdio: "inherit", cwd: SKILL_ROOT }
  );
  let log = JSON.parse(readFileSync(eventsPath, "utf8"));

  // Step 2: categorize
  console.log(`\n[2/6] categorizing...`);
  const counts = categorizeAll(log);
  const catStats = categoryStats(log);
  log.meta.stats.categoryCounts = catStats.counts;
  mkdirSync(dirname(taggedPath), { recursive: true });
  writeFileSync(taggedPath, JSON.stringify(log, null, 2));
  console.log(`[*] category counts:`, counts);

  // Step 3: archetype
  console.log(`\n[3/6] detecting archetype...`);
  const archResult = detectArchetype(log, args.wallet);
  archResult.counterparties = topCounterparties(log, args.wallet, 20);
  mkdirSync(dirname(archPath), { recursive: true });
  writeFileSync(archPath, JSON.stringify(archResult, null, 2));
  console.log(`[*] primary: ${archResult.primary.icon} ${archResult.primary.name} (confidence ${(archResult.primary.confidence * 100).toFixed(0)}%)`);

  // Step 4: summary
  console.log(`\n[4/6] generating summary${args["use-llm"] ? " (LLM)" : " (template)"}...`);
  let sumResult;
  if (args["use-llm"]) {
    sumResult = await llmSummary(log, args.wallet, archResult.primary);
  } else {
    sumResult = { text: templateSummary(log, args.wallet, archResult.primary), mode: "template" };
  }
  console.log(`[*] mode: ${sumResult.mode}`);

  // Step 5: assemble story
  console.log(`\n[5/6] assembling story...`);
  const story = {
    wallet: args.wallet,
    network,
    builtAt: new Date().toISOString(),
    archetype: {
      primary: archResult.primary,
      runners: archResult.runners,
    },
    stats: log.meta.stats,
    summary: sumResult.text,
    summaryMode: sumResult.mode,
    counterparties: archResult.counterparties,
    timeline: log.events.slice(-50), // last 50 for the diagram
  };
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(story, null, 2));
  console.log(`[ok] story written to ${outPath}`);

  // Step 6: export
  console.log(`\n[6/6] exporting markdown + mermaid...`);
  writeFileSync(mdPath, toMarkdown(story));
  writeFileSync(mmdPath, toMermaid(story));
  console.log(`[ok] markdown: ${mdPath}`);
  console.log(`[ok] mermaid:  ${mmdPath}`);

  // Pretty summary
  console.log(`\n=== Pharos Narrator — Report ===`);
  console.log(`  wallet:    ${args.wallet}`);
  console.log(`  network:   ${network}`);
  console.log(`  archetype: ${archResult.primary.icon} ${archResult.primary.name}  (confidence ${(archResult.primary.confidence * 100).toFixed(0)}%)`);
  console.log(`  events:    ${log.meta.stats.eventCount}  (in: ${log.meta.stats.inboundCount}, out: ${log.meta.stats.outboundCount})`);
  console.log(`  tokens:    ${log.meta.stats.uniqueTokens}  ·  counterparties: ${log.meta.stats.uniqueCounterparties}`);
  console.log(`\n  ${sumResult.text}`);
}

main().catch((e) => {
  console.error("fatal:", e.message);
  process.exit(2);
});
