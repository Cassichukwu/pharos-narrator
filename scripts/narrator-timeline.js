#!/usr/bin/env node
// pharos-narrator / scripts/narrator-timeline.js
// Build a chronological timeline view of the events.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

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
    console.error("usage: narrator-timeline.js --in tagged.json [--format json|md] [--out timeline.json]");
    process.exit(1);
  }
  const log = JSON.parse(readFileSync(args.in, "utf8"));
  const events = log.events;
  const format = args.format || "json";
  const out = args.out;

  if (format === "md") {
    const lines = [`# Timeline — ${log.meta.wallet}`, ""];
    for (const e of events) {
      const arrow = e.direction === "in" ? "←" : "→";
      lines.push(`- \`#${e.blockNumber}\` ${arrow} **${e.category}** — ${e.value} raw of \`${e.token.slice(0, 8)}…\``);
    }
    if (out) {
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, lines.join("\n") + "\n");
      console.log(`[ok] timeline written to ${out} (${events.length} events)`);
    } else {
      console.log(lines.join("\n"));
    }
  } else {
    if (out) {
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, JSON.stringify(events, null, 2));
      console.log(`[ok] timeline (json) written to ${out} (${events.length} events)`);
    } else {
      console.log(JSON.stringify(events, null, 2));
    }
  }
}

main().catch((e) => {
  console.error("fatal:", e.message);
  process.exit(2);
});
