# build-timeline

Render the tagged event log as a chronological timeline.

## When to use

After `categorize-activity`. Use when the user wants to *see* the
sequence — "show me what happened to this wallet in order".

## Two output formats

### JSON timeline
Just the events array (last N events), suitable for programmatic
consumption or as input to other Skills.

### Markdown timeline
A bullet list, one line per event:
```
- `#23850100` ← **dex** — 1000000000000000000 raw of `0xabcd…`
- `#23850100` → **lending** — 500000000000000000 raw of `0xbeef…`
- `#23850200` ← **airdrop-distributor** — 100000000000000000 raw of `0xface…`
```

## Reference command

```bash
# JSON
node scripts/narrator-timeline.js \
  --in output/tagged.json \
  --format json \
  --out output/timeline.json

# Markdown
node scripts/narrator-timeline.js \
  --in output/tagged.json \
  --format md \
  --out output/timeline.md
```

## How to render in chat

```
Wallet 0x742d… timeline (last 20 events):

  #23850100  ← dex          1.0 ETH  0xabcd…
  #23850100  → lending      0.5 ETH  0xbeef…
  #23850200  ← airdrop      0.1 ETH  0xface…
  #23860000  → nft-market   0.05 ETH 0xc01d…
  #23894900  ← staking      2.0 ETH  0xstak…
```

## Edge cases

- **Empty event log** — no events to render. Print "no on-chain
  history in window" and stop.
- **Many events** — limit output to `--max-events 50` for readability.
- **Mixed-direction events in same block** — order by `logIndex`.

## Future work

- Mermaid `gantt` chart for time-blocked activity
- SVG / interactive HTML for large timelines
- "Week-over-week" summaries (compare this week's activity to last)
