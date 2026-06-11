// pharos-narrator / scripts/lib/summary.js
// Generate a 1-paragraph prose summary from the event log + archetype.
// Two modes:
//   - template (default): deterministic template substitution
//   - llm: optionally calls an OpenAI/Anthropic-compatible API

import { topCounterparties, topFunderConcentration } from "./archetype.js";

/**
 * Render a template string by replacing {key} placeholders.
 */
function renderTemplate(tpl, vars) {
  return tpl.replace(/\{(\w+)\}/g, (m, key) => {
    if (vars[key] == null) return m;
    return String(vars[key]);
  });
}

/**
 * Build the variables for archetype summary templates from a log.
 */
export function buildSummaryVars(log, wallet) {
  const stats = log.meta.stats;
  const events = log.events;
  const cps = topCounterparties(log, wallet, 10);
  const [topFunder, topFunderRatio] = topFunderConcentration(log);

  const inEvents = events.filter((e) => e.direction === "in");
  const outEvents = events.filter((e) => e.direction === "out");
  const totalIn = inEvents.length;
  const totalOut = outEvents.length;
  const uniqueOut = cps.filter((c) => c.out > 0).length;

  // top dex / lending / nft-marketplace / bridge (by category counterparty)
  const catByCounterparty = {};
  for (const e of events) {
    const other = e.from.toLowerCase() === wallet.toLowerCase() ? e.to : e.from;
    if (!catByCounterparty[e.category]) catByCounterparty[e.category] = {};
    catByCounterparty[e.category][other] = (catByCounterparty[e.category][other] || 0) + 1;
  }
  function topByCategory(cat) {
    const m = catByCounterparty[cat];
    if (!m) return "—";
    const sorted = Object.entries(m).sort((a, b) => b[1] - a[1]);
    if (!sorted.length) return "—";
    const [addr, count] = sorted[0];
    return `${addr.slice(0, 6)}…${addr.slice(-4)} (${count} tx)`;
  }

  const categories = Object.entries(stats.categoryCounts || {})
    .sort((a, b) => b[1] - a[1])
    .map(([c, n]) => `${c}(${n})`)
    .join(", ") || "—";

  return {
    wallet: wallet.slice(0, 6) + "…" + wallet.slice(-4),
    txCount: events.length,
    days: Math.max(1, Math.round((stats.blockSpan || 0) / 7200)),
    firstSeen: stats.firstBlock,
    lastSeen: stats.lastBlock,
    categories,
    topDex: topByCategory("dex"),
    topLending: topByCategory("lending"),
    topNftMp: topByCategory("nft-marketplace"),
    marketplaces: topByCategory("nft-marketplace"),
    bridgeEvents: stats.categoryCounts?.bridge || 0,
    nftEvents: stats.categoryCounts?.["nft-marketplace"] || 0,
    pctInbound: Math.round(topFunderRatio * 100),
    funder: topFunder ? topFunder.slice(0, 6) + "…" + topFunder.slice(-4) : "—",
    uniqueOutbound: uniqueOut,
    totalOut,
  };
}

/**
 * Generate a summary using the archetype template.
 */
export function templateSummary(log, wallet, archetype) {
  const vars = buildSummaryVars(log, wallet);
  return renderTemplate(archetype.summaryTemplate, vars);
}

/**
 * Optional: LLM-backed summary. Falls back to template if no key.
 */
export async function llmSummary(log, wallet, archetype, opts = {}) {
  const { apiKey = process.env.OPENAI_API_KEY, baseUrl = "https://api.openai.com/v1", model = "gpt-4o-mini" } = opts;
  if (!apiKey) {
    return {
      text: templateSummary(log, wallet, archetype),
      mode: "template",
      note: "Set OPENAI_API_KEY to enable LLM-generated summaries.",
    };
  }

  const vars = buildSummaryVars(log, wallet);
  const systemPrompt = `You are a concise on-chain analyst. Given a structured wallet profile, write a 1-paragraph (3-4 sentence) summary explaining what kind of wallet this is and what its activity suggests. Be specific, use the data, and avoid generic phrases.`;
  const userPrompt = `Wallet: ${wallet}

Profile:
${JSON.stringify({ archetype, vars, stats: log.meta.stats }, null, 2)}

Write the summary.`;

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 300,
        temperature: 0.5,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const text = json.choices?.[0]?.message?.content?.trim() || templateSummary(log, wallet, archetype);
    return { text, mode: "llm", model };
  } catch (e) {
    return {
      text: templateSummary(log, wallet, archetype),
      mode: "template",
      note: `LLM call failed: ${e.message}. Falling back to template.`,
    };
  }
}
