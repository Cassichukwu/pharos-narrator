#!/usr/bin/env node
// pharos-narrator / scripts/narrator-extract.js
// Pull Transfer events for a wallet, sequenced in time.

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { resolveRpcUrl, getBlockNumber, getLogsPaged } from "./lib/rpc.js";
import { createEventLog, decodeTransferLog, sortByTime, tagDirection, eventLogStats } from "./lib/narrative.js";

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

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
  const wallet = args.wallet;
  if (!isAddr(wallet)) {
    console.error("error: --wallet must be a 0x-prefixed 40-hex address");
    process.exit(1);
  }
  const network = args.network || "atlantic-testnet";
  const rpcUrl = args["rpc-url"] || resolveRpcUrl(network);
  const lookback = parseInt(args.lookback || "50000", 10);
  const outPath = args.out || "output/events.json";

  if (network === "mainnet") {
    console.log("⚠️  MAINNET read — proceeding.");
  }

  const latest = await getBlockNumber(rpcUrl);
  const fromBlock = Math.max(0, latest - lookback);
  console.log(`[*] wallet=${wallet}  network=${network}  blocks=[${fromBlock}, ${latest}]`);

  const log = createEventLog();
  log.meta = {
    wallet: wallet.toLowerCase(),
    network,
    blockRange: { from: fromBlock, to: latest },
    builtAt: new Date().toISOString(),
  };

  const walletPadded = "0x" + wallet.slice(2).toLowerCase().padStart(64, "0");

  for (const position of ["from", "to"]) {
    const filter = {
      fromBlock: "0x" + fromBlock.toString(16),
      toBlock: "0x" + latest.toString(16),
      topics: position === "from" ? [TRANSFER_TOPIC, walletPadded, null] : [TRANSFER_TOPIC, null, walletPadded],
    };
    console.log(`[*] fetching ${position} events...`);
    let count = 0;
    try {
      for await (const logs of getLogsPaged(rpcUrl, filter, { pageSize: 5_000, sleepMs: 20 })) {
        for (const raw of logs) {
          const ev = decodeTransferLog(raw);
          if (ev) {
            log.events.push(ev);
            count++;
          }
        }
      }
    } catch (e) {
      console.warn(`[warn] ${position} scan failed: ${e.message}`);
    }
    console.log(`[*] ${position}: +${count} events`);
  }

  // Dedupe (an event where wallet is both from and to in same block could be captured twice)
  const seen = new Set();
  log.events = log.events.filter((e) => {
    const k = `${e.txHash}:${e.logIndex}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  sortByTime(log);
  tagDirection(log, wallet);
  log.meta.stats = eventLogStats(log);

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(log, replacer, 2));
  console.log(`[ok] event log written to ${outPath}`);
  console.log(`     stats: ${JSON.stringify(log.meta.stats)}`);
}

function replacer(_k, v) {
  if (typeof v === "bigint") return v.toString();
  return v;
}

main().catch((e) => {
  console.error("fatal:", e.message);
  process.exit(2);
});
