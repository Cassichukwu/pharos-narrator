# generate-summary

Produce a 1-paragraph prose summary explaining what this wallet does.

## When to use

After `identify-archetype`. This is the Skill's "voice" — the Agent
turns structured findings into something a human would want to read.

## Two modes

### Template (default, no API key needed)

Deterministic. Uses the archetype's `summaryTemplate` from
`assets/archetypes.json`, substituting variables like `{txCount}`,
`{days}`, `{topDex}`, `{pctInbound}`, etc.

```bash
node scripts/narrator-summary.js \
  --in output/tagged.json \
  --archetype output/archetype.json \
  --out output/summary.md
```

Produces:
> `0x742d…` is a DeFi power user — 412 transactions across dex(187), lending(89), transfer(98) over 31 days. Heavy interaction with 0xabcd… DEX and 0xbeef… lending. Looks like an active trader or yield farmer.

The template prose is **good** — readable, specific, no fluff. Use
this mode by default.

### LLM (optional, requires `OPENAI_API_KEY` env var)

Calls OpenAI's `gpt-4o-mini` to generate a free-form paragraph from
the same variables + archetype. Better prose, slower, costs ~$0.001
per summary.

```bash
export OPENAI_API_KEY=sk-...
node scripts/narrator-summary.js \
  --in output/tagged.json \
  --archetype output/archetype.json \
  --use-llm \
  --out output/summary.md
```

Falls back to template if the LLM call fails.

## Reference output

The output is plain text (or Markdown), ready to drop into chat:

> "This wallet is a DeFi power user. Across 412 transactions over
> 31 days, it interacted with 5 unique tokens and 87 unique
> counterparties. The largest activity is concentrated on the
> 0xabcd… DEX (187 transactions) and 0xbeef… lending protocol
> (89 transactions). The wallet rebalances approximately weekly,
> with a consistent in/out pattern. This looks like an active
> trader or yield farmer."

## How to render in chat

Just paste the summary text. It's already formatted for chat.

## Edge cases

- **Empty event log** — the template produces a short "no activity"
  message. Don't try to LLM-generate it.
- **Unmatched archetype** — uses the `unknown` template, which is
  intentionally humble ("could be a new wallet, a one-off
  interaction, or a pattern not yet captured by our rules").
- **LLM rate limit** — falls back to template with a `[note]`
  appended.

## Customizing templates

Edit `assets/archetypes.json`:

```json
{
  "summaryTemplate": "{wallet} is a {archetypeName} — {txCount} transactions across {categories} over {days} days."
}
```

Available variables:
- `{wallet}` — short address (0x742d…0bEb0)
- `{txCount}` — total events
- `{days}` — block span / 7200
- `{categories}` — comma-separated `name(count)`
- `{firstSeen}`, `{lastSeen}` — block numbers
- `{topDex}`, `{topLending}`, `{topNftMp}`, `{marketplaces}` — top counterparty by category
- `{pctInbound}` — % of inbound from top funder
- `{funder}` — short address of top funder
- `{uniqueOutbound}` — count of unique outbound counterparties
- `{totalOut}` — total outbound events
