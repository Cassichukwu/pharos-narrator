// pharos-narrator / scripts/lib/narrative.js
// Event log data structure: ordered, tagged, time-stamped events.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

export function loadKnownContracts() {
  const path = join(__dirname, "..", "..", "assets", "known-contracts.json");
  return JSON.parse(readFileSync(path, "utf8"));
}

export function createEventLog() {
  return {
    events: [],
    meta: {},
  };
}

/**
 * Decode a raw log into a narrative event.
 */
export function decodeTransferLog(log) {
  if (!log.topics || log.topics.length < 3) return null;
  const from = "0x" + log.topics[1].slice(-40);
  const to = "0x" + log.topics[2].slice(-40);
  let value = "0";
  try {
    value = BigInt(log.data || "0x0").toString();
  } catch {
    value = "0";
  }
  return {
    type: "Transfer",
    token: log.address,
    from,
    to,
    value,
    blockNumber: parseInt(log.blockNumber, 16),
    timestamp: parseInt(log.blockNumber, 16), // use block as time proxy
    txHash: log.transactionHash,
    logIndex: parseInt(log.logIndex, 16),
    direction: "unknown", // set later when wallet context is known
  };
}

export function addEvent(log, ev) {
  log.events.push(ev);
}

export function sortByTime(log) {
  log.events.sort((a, b) => {
    if (a.blockNumber !== b.blockNumber) return a.blockNumber - b.blockNumber;
    return (a.logIndex || 0) - (b.logIndex || 0);
  });
}

export function tagDirection(log, wallet) {
  const w = wallet.toLowerCase();
  for (const e of log.events) {
    if (e.from.toLowerCase() === w) e.direction = "out";
    else if (e.to.toLowerCase() === w) e.direction = "in";
    else e.direction = "skip"; // not actually involving the wallet
  }
  // remove non-involving events
  log.events = log.events.filter((e) => e.direction !== "skip");
}

export function eventLogStats(log) {
  const events = log.events;
  const blocks = events.map((e) => e.blockNumber);
  const firstBlock = blocks.length ? Math.min(...blocks) : null;
  const lastBlock = blocks.length ? Math.max(...blocks) : null;
  const inCount = events.filter((e) => e.direction === "in").length;
  const outCount = events.filter((e) => e.direction === "out").length;
  const uniqueTokens = new Set(events.map((e) => e.token.toLowerCase())).size;
  const uniqueCounterparties = new Set([
    ...events.map((e) => e.from.toLowerCase()),
    ...events.map((e) => e.to.toLowerCase()),
  ]).size;
  return {
    eventCount: events.length,
    inboundCount: inCount,
    outboundCount: outCount,
    uniqueTokens,
    uniqueCounterparties,
    firstBlock,
    lastBlock,
    firstSeen: firstBlock,
    lastSeen: lastBlock,
    blockSpan: firstBlock != null && lastBlock != null ? lastBlock - firstBlock : 0,
  };
}
