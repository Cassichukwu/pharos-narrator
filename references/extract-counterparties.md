# extract-counterparties

List the wallets that interact most with the target wallet.

## When to use

After `categorize-activity`. When the user asks: "who do you talk to
most?", "what are the top counterparties of this wallet?", or
"explain why this wallet looks suspicious".

## How it works

For each event, identify the *other* party (not the wallet itself).
Aggregate by counterparty address:
- `in` = count of events where the counterparty sent to the wallet
- `out` = count of events where the wallet sent to the counterparty
- `total` = sum

Return the top N (default 20) sorted by total desc.

## Reference command

```bash
node scripts/narrator-counterparties.js \
  --in output/tagged.json \
  --top 20 \
  --out output/cps.json
```

## Output

```json
[
  { "address": "0xabcd…", "in": 47, "out": 12, "total": 59 },
  { "address": "0xbeef…", "in": 3,  "out": 28, "total": 31 }
]
```

## How to render in chat

```
Top 10 counterparties for 0x742d…:
  1. 0xabcd…  in=47  out=12  total=59
  2. 0xbeef…  in=3   out=28  total=31
  3. 0x1234…  in=15  out=8   total=23
  ...
```

## Edge cases

- **Self-transfers** — excluded.
- **Many small counterparties** — limit to `--top 20`. A wallet with
  10,000+ unique counterparties is probably a CEX or mixer.
- **Labeling** — the Skill does not label counterparties. Cross-
  reference with `pharos-social-graph` to identify which clusters
  they belong to.

## Future work

- Auto-label counterparties from `known-contracts.json`
- Highlight counterparties that match Sybil heuristics
- Time-bounded counterparties (e.g. "in the last 30 days")
