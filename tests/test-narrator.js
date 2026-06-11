#!/usr/bin/env node
// pharos-narrator / tests/test-narrator.js
// Lightweight invariant tests. Run with: npm test
// Or: node tests/test-narrator.js

import { strict as assert } from "node:assert";
import { createEventLog, decodeTransferLog, sortByTime, tagDirection, eventLogStats } from "../scripts/lib/narrative.js";
import { categorizeAll, categoryStats } from "../scripts/lib/categorize.js";
import { detectArchetype, topCounterparties, topFunderConcentration, scoreArchetype } from "../scripts/lib/archetype.js";
import { templateSummary, buildSummaryVars } from "../scripts/lib/summary.js";
import { toMarkdown, toMermaid } from "../scripts/lib/export.js";

let pass = 0;
let fail = 0;

function test(name, fn) {
  try {
    fn();
    pass++;
    console.log(`  ok  ${name}`);
  } catch (e) {
    fail++;
    console.error(`  FAIL ${name}`);
    console.error(`       ${e.message}`);
  }
}

const w = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const b = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
const c = "0xcccccccccccccccccccccccccccccccccccccccc";
const zero = "0x0000000000000000000000000000000000000000";
const dead = "0x000000000000000000000000000000000000dEaD";

console.log("narrative.js");

test("createEventLog returns empty log", () => {
  const log = createEventLog();
  assert.equal(log.events.length, 0);
  assert.deepEqual(log.meta, {});
});

test("decodeTransferLog extracts from/to/value", () => {
  const raw = {
    address: "0xtoken",
    topics: [
      "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
      "0x" + "0".repeat(24) + "aabbccddaabbccddaabbccddaabbccddaabbccdd",
      "0x" + "0".repeat(24) + "1122334411223344112233441122334411223344",
    ],
    data: "0x" + "0".repeat(63) + "1",
    blockNumber: "0x10",
    transactionHash: "0x" + "0".repeat(63) + "1",
    logIndex: "0x0",
  };
  const ev = decodeTransferLog(raw);
  assert.equal(ev.from.toLowerCase(), "0xaabbccddaabbccddaabbccddaabbccddaabbccdd");
  assert.equal(ev.to.toLowerCase(), "0x1122334411223344112233441122334411223344");
  assert.equal(ev.value, "1");
  assert.equal(ev.blockNumber, 16);
});

test("sortByTime orders by block then logIndex", () => {
  const log = createEventLog();
  log.events.push({ blockNumber: 10, logIndex: 1, value: "1" });
  log.events.push({ blockNumber: 5, logIndex: 0, value: "1" });
  log.events.push({ blockNumber: 10, logIndex: 0, value: "1" });
  sortByTime(log);
  assert.equal(log.events[0].blockNumber, 5);
  assert.equal(log.events[1].logIndex, 0);
  assert.equal(log.events[2].logIndex, 1);
});

test("tagDirection keeps only in/out events touching the wallet", () => {
  const log = createEventLog();
  log.events.push({ from: w, to: b, value: "1" });
  log.events.push({ from: b, to: w, value: "1" });
  log.events.push({ from: c, to: dead, value: "1" });
  tagDirection(log, w);
  assert.equal(log.events.length, 2);
  assert.equal(log.events[0].direction, "out");
  assert.equal(log.events[1].direction, "in");
});

test("eventLogStats counts inbound/outbound correctly", () => {
  const log = createEventLog();
  log.events.push({ from: w, to: b, value: "1", direction: "out", blockNumber: 1, token: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" });
  log.events.push({ from: b, to: w, value: "1", direction: "in", blockNumber: 5, token: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" });
  log.events.push({ from: c, to: w, value: "1", direction: "in", blockNumber: 9, token: "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb" });
  const stats = eventLogStats(log);
  assert.equal(stats.eventCount, 3);
  assert.equal(stats.inboundCount, 2);
  assert.equal(stats.outboundCount, 1);
  assert.equal(stats.uniqueTokens, 2);
  assert.equal(stats.firstBlock, 1);
  assert.equal(stats.lastBlock, 9);
  assert.equal(stats.blockSpan, 8);
});

console.log("\ncategorize.js");

test("categorizeAll tags mint and burn", () => {
  const log = createEventLog();
  log.events.push({ from: zero, to: "0xaabbccddaabbccddaabbccddaabbccddaabbccdd", value: "100" });
  log.events.push({ from: "0xaabbccddaabbccddaabbccddaabbccddaabbccdd", to: dead, value: "100" });
  categorizeAll(log);
  assert.equal(log.events[0].category, "mint");
  assert.equal(log.events[1].category, "burn");
});

test("categoryStats counts each category", () => {
  const log = createEventLog();
  log.events.push({ from: zero, to: w, value: "1", category: "mint" });
  log.events.push({ from: w, to: dead, value: "1", category: "burn" });
  const stats = categoryStats(log);
  assert.equal(stats.counts.mint, 1);
  assert.equal(stats.counts.burn, 1);
  assert.equal(stats.total, 2);
});

console.log("\narchetype.js");

test("topCounterparties ranks by total volume", () => {
  const log = createEventLog();
  log.meta.wallet = w;
  for (let i = 0; i < 5; i++) log.events.push({ from: b, to: w, value: "1", direction: "in" });
  for (let i = 0; i < 2; i++) log.events.push({ from: w, to: c, value: "1", direction: "out" });
  const cps = topCounterparties(log, w, 10);
  assert.equal(cps[0].address, b);
  assert.equal(cps[0].in, 5);
  assert.equal(cps[1].address, c);
  assert.equal(cps[1].out, 2);
});

test("topFunderConcentration returns ratio", () => {
  const log = createEventLog();
  log.meta.wallet = w;
  for (let i = 0; i < 7; i++) log.events.push({ from: b, to: w, value: "1", direction: "in" });
  for (let i = 0; i < 3; i++) log.events.push({ from: c, to: w, value: "1", direction: "in" });
  const [top, ratio] = topFunderConcentration(log);
  assert.equal(top, b);
  assert.equal(ratio, 0.7);
});

test("scoreArchetype applies all conditions", () => {
  const log = createEventLog();
  log.meta.stats = { blockSpan: 200000, categoryCounts: { dex: 1 } };
  log.events.push({ from: w, to: b, value: "1", category: "dex", direction: "out", blockNumber: 1 });
  const arch = {
    id: "test",
    name: "Test",
    icon: "?",
    description: "Test",
    summaryTemplate: "{wallet} test",
    rule: { minEvents: 1, minCategories: { dex: 1 }, minDaysActive: 1 },
  };
  const result = scoreArchetype(arch, log, w);
  assert.equal(result.confidence, 1);
  assert.equal(result.matched, true);
});

test("detectArchetype returns a primary", () => {
  const log = createEventLog();
  log.meta.wallet = w;
  log.events.push({ from: w, to: b, value: "1", category: "transfer", direction: "out", blockNumber: 1 });
  log.meta.stats = { blockSpan: 0, categoryCounts: { transfer: 1 } };
  const result = detectArchetype(log, w);
  assert.ok(result.primary);
  assert.ok(typeof result.primary.confidence === "number");
});

console.log("\nsummary.js");

test("templateSummary substitutes variables", () => {
  const log = createEventLog();
  log.meta.wallet = w;
  log.meta.stats = { blockSpan: 7200, categoryCounts: {} };
  log.events.push({ from: b, to: w, value: "1", direction: "in" });
  const arch = {
    id: "casual-user",
    name: "Casual user",
    icon: "?",
    summaryTemplate: "{wallet} did {txCount} tx over {days} days.",
  };
  const text = templateSummary(log, w, arch);
  // wallet is truncated to 0xaaaa…ccdd
  assert.ok(text.includes("0xaaaa"));
  assert.ok(text.includes("1 tx"));
  assert.ok(text.includes("days"));
});

test("buildSummaryVars returns expected keys", () => {
  const log = createEventLog();
  log.meta.wallet = w;
  log.meta.stats = { blockSpan: 7200, categoryCounts: {} };
  log.events.push({ from: b, to: w, value: "1", direction: "in" });
  const vars = buildSummaryVars(log, w);
  assert.equal(vars.txCount, 1);
  assert.equal(vars.wallet, "0xaaaa…aaaa");
  assert.equal(typeof vars.days, "number");
});

console.log("\nexport.js");

test("toMarkdown produces heading and archetype", () => {
  const report = {
    wallet: w,
    archetype: {
      primary: { id: "casual-user", name: "Casual user", icon: "?", confidence: 0.5 },
    },
    stats: { eventCount: 1, inboundCount: 1, outboundCount: 0, uniqueTokens: 1, uniqueCounterparties: 1, firstBlock: 1, lastBlock: 1, blockSpan: 0, categoryCounts: {} },
    summary: "Test wallet did 1 tx.",
    counterparties: [],
    timeline: [],
  };
  const md = toMarkdown(report);
  assert.ok(md.startsWith("# Wallet story"));
  assert.ok(md.includes("0xaaaa"));
  assert.ok(md.includes("Casual user"));
});

test("toMermaid produces valid timeline syntax", () => {
  const report = {
    wallet: w,
    timeline: [
      { blockNumber: 100, direction: "in", category: "transfer", value: "1", token: "0xtok" },
      { blockNumber: 200, direction: "out", category: "transfer", value: "1", token: "0xtok" },
    ],
  };
  const mm = toMermaid(report);
  assert.ok(mm.startsWith("timeline"));
  assert.ok(mm.includes("title"));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
