// pharos-narrator / scripts/lib/archetype.js
// Detect the wallet's archetype from its tagged event log.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

export function loadArchetypes() {
  const path = join(__dirname, "..", "..", "assets", "archetypes.json");
  return JSON.parse(readFileSync(path, "utf8"));
}

/**
 * Build top-N counterparties for a wallet: which address did it interact
 * with most, in each direction.
 */
export function topCounterparties(log, wallet, n = 10) {
  const w = wallet.toLowerCase();
  const counter = {}; // address -> { in, out, total }
  for (const e of log.events) {
    const other = e.from.toLowerCase() === w ? e.to : e.from;
    if (other === w) continue;
    if (!counter[other]) counter[other] = { in: 0, out: 0, total: 0 };
    if (e.direction === "in") counter[other].in++;
    else if (e.direction === "out") counter[other].out++;
    counter[other].total++;
  }
  return Object.entries(counter)
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, n)
    .map(([address, stats]) => ({ address, ...stats }));
}

/**
 * Count how many of the wallet's inbound transfers come from a single
 * top funder. Returns [funder, ratio] for the top one.
 */
export function topFunderConcentration(log) {
  const w = log.meta.wallet?.toLowerCase();
  if (!w) return [null, 0];
  const funders = {}; // funder -> count
  let total = 0;
  for (const e of log.events) {
    if (e.direction !== "in") continue;
    const f = e.from.toLowerCase();
    if (f === w) continue;
    funders[f] = (funders[f] || 0) + 1;
    total++;
  }
  if (!total) return [null, 0];
  let top = null, topCount = 0;
  for (const [f, c] of Object.entries(funders)) {
    if (c > topCount) { top = f; topCount = c; }
  }
  return [top, topCount / total];
}

/**
 * Score one archetype against the event log. Returns:
 *   { id, name, icon, confidence, summary, matched }
 * where confidence is in [0, 1] and matched is true if all hard conditions satisfied.
 */
export function scoreArchetype(archetype, log, wallet) {
  const stats = log.meta.stats;
  const cats = stats.categoryCounts || {};
  const events = log.events;

  const rule = archetype.rule || {};
  const checks = [];
  let passed = 0;
  let total = 0;

  // minEvents / maxEvents
  if (typeof rule.minEvents === "number") {
    total++;
    if (events.length >= rule.minEvents) { passed++; checks.push({ name: "minEvents", ok: true }); }
    else checks.push({ name: "minEvents", ok: false, need: rule.minEvents, got: events.length });
  }
  if (typeof rule.maxEvents === "number") {
    total++;
    if (events.length <= rule.maxEvents) { passed++; checks.push({ name: "maxEvents", ok: true }); }
    else checks.push({ name: "maxEvents", ok: false, need: rule.maxEvents, got: events.length });
  }
  // minCategories: each cat >= n
  if (rule.minCategories) {
    for (const [cat, need] of Object.entries(rule.minCategories)) {
      total++;
      const got = cats[cat] || 0;
      if (got >= need) { passed++; checks.push({ name: `minCat:${cat}`, ok: true }); }
      else checks.push({ name: `minCat:${cat}`, ok: false, need, got });
    }
  }
  // maxCategories: distinct category count <= n
  if (typeof rule.maxCategories === "number") {
    total++;
    const distinct = Object.keys(cats).length;
    if (distinct <= rule.maxCategories) { passed++; checks.push({ name: "maxCategories", ok: true }); }
    else checks.push({ name: "maxCategories", ok: false, need: rule.maxCategories, got: distinct });
  }
  // minDaysActive
  if (typeof rule.minDaysActive === "number") {
    total++;
    // Approx 1 day = 7200 blocks (Pharos has 0.5s block time → ~172800 blocks/day)
    // Use a conservative 7200 blocks/day for portability.
    const days = (stats.blockSpan || 0) / 7200;
    if (days >= rule.minDaysActive) { passed++; checks.push({ name: "minDaysActive", ok: true }); }
    else checks.push({ name: "minDaysActive", ok: false, need: rule.minDaysActive, got: days.toFixed(1) });
  }
  // minAirdropDistributorEvents
  if (typeof rule.minAirdropDistributorEvents === "number") {
    total++;
    const got = cats["airdrop-distributor"] || 0;
    if (got >= rule.minAirdropDistributorEvents) { passed++; checks.push({ name: "minAirdrop", ok: true }); }
    else checks.push({ name: "minAirdrop", ok: false, need: rule.minAirdropDistributorEvents, got });
  }
  // minFunderConcentration
  if (typeof rule.minFunderConcentration === "number") {
    total++;
    const [, ratio] = topFunderConcentration(log);
    if (ratio >= rule.minFunderConcentration) { passed++; checks.push({ name: "funderConc", ok: true }); }
    else checks.push({ name: "funderConc", ok: false, need: rule.minFunderConcentration, got: ratio.toFixed(2) });
  }
  // minMultisigInflows
  if (typeof rule.minMultisigInflows === "number") {
    total++;
    const got = cats["multisig"] || 0;
    if (got >= rule.minMultisigInflows) { passed++; checks.push({ name: "minMultisig", ok: true }); }
    else checks.push({ name: "minMultisig", ok: false, need: rule.minMultisigInflows, got });
  }
  // minUniqueOutbound
  if (typeof rule.minUniqueOutbound === "number") {
    total++;
    const cps = topCounterparties(log, wallet, 9999);
    const uniqueOut = cps.filter((c) => c.out > 0).length;
    if (uniqueOut >= rule.minUniqueOutbound) { passed++; checks.push({ name: "minUniqueOut", ok: true }); }
    else checks.push({ name: "minUniqueOut", ok: false, need: rule.minUniqueOutbound, got: uniqueOut });
  }
  // maxOutboundConcentration: top out counterparty / total out
  if (typeof rule.maxOutboundConcentration === "number") {
    total++;
    const cps = topCounterparties(log, wallet, 9999);
    const totalOut = cps.reduce((s, c) => s + c.out, 0);
    const topOut = cps[0]?.out || 0;
    const conc = totalOut > 0 ? topOut / totalOut : 0;
    if (conc <= rule.maxOutboundConcentration) { passed++; checks.push({ name: "maxOutConc", ok: true }); }
    else checks.push({ name: "maxOutConc", ok: false, need: rule.maxOutboundConcentration, got: conc.toFixed(2) });
  }
  // minBridgeEvents + minBridgeRatio
  if (typeof rule.minBridgeEvents === "number") {
    total++;
    const got = cats["bridge"] || 0;
    if (got >= rule.minBridgeEvents) { passed++; checks.push({ name: "minBridge", ok: true }); }
    else checks.push({ name: "minBridge", ok: false, need: rule.minBridgeEvents, got });
  }
  // minNftMarketplaceEvents
  if (typeof rule.minNftMarketplaceEvents === "number") {
    total++;
    const got = cats["nft-marketplace"] || 0;
    if (got >= rule.minNftMarketplaceEvents) { passed++; checks.push({ name: "minNftMp", ok: true }); }
    else checks.push({ name: "minNftMp", ok: false, need: rule.minNftMarketplaceEvents, got });
  }

  const confidence = total > 0 ? passed / total : 0;
  return {
    id: archetype.id,
    name: archetype.name,
    icon: archetype.icon,
    description: archetype.description,
    summaryTemplate: archetype.summaryTemplate,
    confidence,
    matched: passed === total && total > 0,
    checks,
  };
}

/**
 * Score all archetypes and return the best match.
 */
export function detectArchetype(log, wallet) {
  const archetypes = loadArchetypes().archetypes;
  const scored = archetypes.map((a) => scoreArchetype(a, log, wallet));

  // Sort: matched first, then by confidence desc
  scored.sort((a, b) => {
    if (a.matched && !b.matched) return -1;
    if (!a.matched && b.matched) return 1;
    return b.confidence - a.confidence;
  });

  return {
    primary: scored[0],
    runners: scored.slice(1, 4),
    all: scored,
  };
}
