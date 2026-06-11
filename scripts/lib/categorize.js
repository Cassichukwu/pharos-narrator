// pharos-narrator / scripts/lib/categorize.js
// Categorize each event by looking at the token + counterparty against
// the known-contracts allowlist + simple heuristics.

import { loadKnownContracts } from "./narrative.js";

const SPECIAL_ADDRESSES = {
  "0x0000000000000000000000000000000000000000": { name: "Zero", category: "mint" },
  "0x000000000000000000000000000000000000dEaD": { name: "Dead", category: "burn" },
};

/**
 * Build a lookup map: lowercased address -> { name, category, note }.
 */
function buildContractMap(knownContracts) {
  const m = {};
  for (const c of knownContracts.contracts) {
    m[c.address.toLowerCase()] = c;
  }
  return m;
}

/**
 * Categorize a single event. Returns the category string.
 * Heuristics:
 *   - zero/dead address => mint/burn
 *   - known contract => its category
 *   - event value < some small amount + many such events => "dust" (often airdrop)
 *   - default => "transfer"
 */
export function categorizeEvent(ev, contractMap) {
  const from = ev.from.toLowerCase();
  const to = ev.to.toLowerCase();

  // Special addresses
  if (from === "0x0000000000000000000000000000000000000000") {
    return "mint";
  }
  if (to === "0x000000000000000000000000000000000000dEaD") {
    return "burn";
  }

  // Known contracts
  if (contractMap[from]) return contractMap[from].category;
  if (contractMap[to]) return contractMap[to].category;

  return "transfer";
}

export function categorizeAll(log) {
  const known = loadKnownContracts();
  const contractMap = buildContractMap(known);

  const counts = {};
  for (const e of log.events) {
    const cat = categorizeEvent(e, contractMap);
    e.category = cat;
    counts[cat] = (counts[cat] || 0) + 1;
  }
  return counts;
}

export function categoryStats(log) {
  const counts = {};
  let total = 0;
  for (const e of log.events) {
    counts[e.category] = (counts[e.category] || 0) + 1;
    total++;
  }
  return { counts, total };
}
