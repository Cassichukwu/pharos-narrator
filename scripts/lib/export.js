// pharos-narrator / scripts/lib/export.js
// Export a story to JSON / Markdown / Mermaid timeline.

/**
 * Render as Markdown — a clean, chat-friendly report.
 */
export function toMarkdown(report) {
  const { wallet, archetype, stats, summary, counterparties, timeline } = report;
  const lines = [];
  lines.push(`# Wallet story — \`${wallet}\``);
  lines.push("");
  lines.push(`**Archetype:** ${archetype.primary.icon} ${archetype.primary.name}  (confidence: ${(archetype.primary.confidence * 100).toFixed(0)}%)`);
  lines.push("");
  lines.push(`## Summary`);
  lines.push(summary);
  lines.push("");
  lines.push(`## Activity stats`);
  lines.push(`- Total events: ${stats.eventCount} (in: ${stats.inboundCount}, out: ${stats.outboundCount})`);
  lines.push(`- Unique tokens: ${stats.uniqueTokens}`);
  lines.push(`- Unique counterparties: ${stats.uniqueCounterparties}`);
  lines.push(`- First seen: block ${stats.firstBlock}  ·  Last seen: block ${stats.lastBlock}  ·  Span: ${stats.blockSpan} blocks`);
  lines.push("");
  if (Object.keys(stats.categoryCounts || {}).length) {
    lines.push(`## By category`);
    for (const [cat, n] of Object.entries(stats.categoryCounts).sort((a, b) => b[1] - a[1])) {
      lines.push(`- **${cat}**: ${n}`);
    }
    lines.push("");
  }
  if (counterparties && counterparties.length) {
    lines.push(`## Top counterparties`);
    lines.push(`| Rank | Address | In | Out | Total |`);
    lines.push(`|---|---|---|---|---|`);
    counterparties.slice(0, 10).forEach((c, i) => {
      lines.push(`| ${i + 1} | \`${c.address.slice(0, 8)}…${c.address.slice(-4)}\` | ${c.in} | ${c.out} | ${c.total} |`);
    });
    lines.push("");
  }
  if (timeline && timeline.length) {
    lines.push(`## Recent timeline (last ${timeline.length} events)`);
    for (const t of timeline.slice(0, 20)) {
      lines.push(`- \`#${t.blockNumber}\` ${t.direction === "in" ? "←" : "→"} ${t.category} — ${t.value} of \`${t.token.slice(0, 8)}…\``);
    }
    lines.push("");
  }
  return lines.join("\n");
}

/**
 * Render a Mermaid timeline.
 */
export function toMermaid(report) {
  const { wallet, timeline = [] } = report;
  const lines = [`timeline`];
  lines.push(`    title Activity timeline for ${wallet.slice(0, 6)}…${wallet.slice(-4)}`);

  // Group by ~rough day-bucket
  const byBlockBucket = new Map();
  for (const e of timeline) {
    // 7200 blocks ~ 1 day; bucket every ~50 events for readability
    const bucket = Math.floor(e.blockNumber / 7200);
    if (!byBlockBucket.has(bucket)) byBlockBucket.set(bucket, []);
    byBlockBucket.get(bucket).push(e);
  }

  const buckets = [...byBlockBucket.entries()].sort((a, b) => a[0] - b[0]).slice(-10);
  for (const [bucket, evs] of buckets) {
    const day = `~day ${bucket}`;
    lines.push(`    ${day} : ${evs.length} events`);
  }
  return lines.join("\n");
}
