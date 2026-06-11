# full-story

One-shot: extract → categorize → archetype → counterparties → summary → export.

## When to use

User wants "the whole story" — just give me everything about this
wallet. This is the most user-friendly entry point.

## Reference command

```bash
node scripts/narrator-report.js \
  --wallet 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
  --lookback 50000 \
  --network atlantic-testnet \
  --out output/story.json \
  --md-out output/story.md \
  --mermaid-out output/timeline.mmd
```

### Flags
- `--use-llm` — call OpenAI for the summary (needs `OPENAI_API_KEY`)
- `--lookback N` — how many blocks back to scan (default 50,000)
- `--network mainnet` — read from mainnet (with confirmation banner)

## Outputs

```
output/
├── events.json         # raw event log
├── tagged.json         # categorized events
├── archetype.json      # archetype detection result
├── story.json          # full structured report
├── story.md            # ready-to-paste Markdown
└── timeline.mmd        # Mermaid timeline
```

## What the agent should say

After the pipeline finishes, summarize:

```
=== Pharos Narrator — Report ===
  wallet:    0x742d…
  network:   Atlantic testnet
  archetype: 💱 DeFi power user  (confidence 83%)
  events:    412  (in: 187, out: 225)
  tokens:    5  ·  counterparties: 87

  This wallet is a DeFi power user. Across 412 transactions over
  31 days, it interacted with 5 unique tokens and 87 unique
  counterparties. The largest activity is concentrated on the
  0xabcd… DEX (187 transactions) and 0xbeef… lending protocol
  (89 transactions). The wallet rebalances approximately weekly,
  with a consistent in/out pattern. This looks like an active
  trader or yield farmer.
```

Then offer to drill into specific parts (timeline, counterparties,
LLM re-summary).

## Composition with other Skills

- After running, call `pharos-social-graph` to identify which cluster
  this wallet belongs to.
- After running, call `pharos-approval-shield` to surface any risky
  approvals.
- After running, host as a long-lived Agent on Anvita Flow that runs
  this pipeline on every new wallet the user interacts with.
