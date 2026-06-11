#!/usr/bin/env node
// pharos-narrator / scripts/narrator-export.js
// Export the full story as JSON / Markdown / Mermaid.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { toMarkdown, toMermaid } from "./lib/export.js";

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
  if (!args.in || !args.format) {
    console.error("usage: narrator-export.js --in story.json --format md|mermaid|json [--out file]");
    process.exit(1);
  }
  const report = JSON.parse(readFileSync(args.in, "utf8"));
  let out = "";
  if (args.format === "md") out = toMarkdown(report);
  else if (args.format === "mermaid") out = toMermaid(report);
  else if (args.format === "json") out = JSON.stringify(report, null, 2);
  else {
    console.error("error: --format must be md, mermaid, or json");
    process.exit(1);
  }
  if (args.out) {
    mkdirSync(dirname(args.out), { recursive: true });
    writeFileSync(args.out, out);
    console.log(`[ok] exported ${args.format} (${out.length} bytes) to ${args.out}`);
  } else {
    console.log(out);
  }
}

main().catch((e) => {
  console.error("fatal:", e.message);
  process.exit(2);
});
