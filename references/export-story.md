# export-story

Export the full story as JSON / Markdown / Mermaid timeline.

## When to use

After the full pipeline. The user wants a **shareable** artifact they
can drop into a Notion page, GitHub README, or PR comment.

## Three formats

### Markdown (most common)
A clean, structured report ready to paste into any markdown surface.

```bash
node scripts/narrator-export.js \
  --in output/story.json \
  --format md \
  --out output/story.md
```

Produces:
```markdown
# Wallet story — `0x742d…0bEb0`

**Archetype:** 💱 DeFi power user  (confidence: 83%)

## Summary
This wallet is a DeFi power user. Across 412 transactions...

## Activity stats
- Total events: 412 (in: 187, out: 225)
- Unique tokens: 5
...

## Top counterparties
| Rank | Address | In | Out | Total |
|---|---|---|---|---|
| 1 | `0xabcd…` | 47 | 12 | 59 |
...

## Recent timeline (last 20 events)
- `#23894900` → lending — 500000000000000000 of `0xbeef…`
...
```

### Mermaid timeline
A `timeline` block for visualizing activity over time.

```bash
node scripts/narrator-export.js \
  --in output/story.json \
  --format mermaid \
  --out output/timeline.mmd
```

### JSON (raw)
The full story as JSON for downstream Skills or programmatic use.

```bash
node scripts/narrator-export.js \
  --in output/story.json \
  --format json \
  --out output/story-full.json
```

## Reference command

The one-shot `narrator-report.js` already produces all three:
- `output/story.json`
- `output/story.md`
- `output/timeline.mmd`

So you usually don't need to call `narrator-export.js` separately —
use it only when you want to re-export after editing the report.

## Edge cases

- **No events** — Markdown still renders, just with empty sections.
- **Very long timeline** — Markdown limits the last-20-events
  section. Increase by editing `references/build-timeline.md`.

## Future work

- SVG / HTML output with sparkline-style charts
- Side-by-side comparison of two wallets
- Per-counterparty drill-down
