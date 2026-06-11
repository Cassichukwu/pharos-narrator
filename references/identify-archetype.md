# identify-archetype

Detect the wallet's archetype from a tagged event log.

## When to use

After `categorize-activity`. The archetype is the **first sentence** of
the wallet's story — it tells the user (and the Agent) what kind of
wallet this is at a glance.

## 7 archetypes

| ID | Name | What it means |
|---|---|---|
| `defi-power-user` | DeFi power user | Heavy DEX + lending activity, regular rebalancing |
| `airdrop-farmer` | Airdrop farmer | Most inbound value from a single distributor |
| `dao-treasury` | DAO treasury | Many regular inflows from a multisig, many unique outflows |
| `nft-collector` | NFT collector | Heavy NFT marketplace activity |
| `casual-user` | Casual user | Few transactions, no clear pattern |
| `bridge-heavy` | Cross-chain bridge user | Frequent bridge activity |
| `unknown` | Unclassified | No rule matched |

## How it works

Each archetype has a `rule` (set of conditions). For each archetype,
the Skill checks each condition and computes a `confidence` score =
`passed / total`. The archetype with the highest confidence is the
primary; the next 3 are runners.

Some rules are **hard** (e.g. "minAirdropDistributorEvents: 5") — all
must pass for `matched: true`. Others are **soft** (most are) — they
contribute to confidence but don't need all-pass.

The rules are intentionally **simple, explainable heuristics** — not
machine-learned. Every check shows up in the output, so the user can
see *why* the Skill classified a wallet the way it did.

## Reference command

```bash
node scripts/narrator-archetype.js \
  --in output/tagged.json \
  --out output/archetype.json
```

## Output

```json
{
  "primary": {
    "id": "defi-power-user",
    "name": "DeFi power user",
    "icon": "💱",
    "description": "Heavy DEX + lending activity, regular rebalancing, long history.",
    "confidence": 0.83,
    "matched": false,
    "checks": [
      { "name": "minEvents", "ok": true },
      { "name": "minCat:dex", "ok": true },
      { "name": "minCat:lending", "ok": false, "need": 1, "got": 0 },
      ...
    ]
  },
  "runners": [...],
  "all": [...],
  "counterparties": [...]
}
```

## How to render in chat

```
Primary: 💱 DeFi power user (confidence 83%)

Checks:
  ✓ minEvents
  ✓ minCat:dex
  ✗ minCat:lending  (need=1, got=0)
  ✓ minDaysActive
  ✓ maxCounterpartyConcentration

Looks like an active trader — interacts heavily with 0xabcd… DEX
but doesn't use lending protocols.
```

## Edge cases

- **Single transaction** — the only matching archetype is `unknown`.
  The Skill will say so.
- **Equally high confidence across archetypes** — Skill picks
  arbitrarily but deterministically (alphabetical order).
- **Wallet is a contract** — the rules assume an EOA. Contract
  behavior can match `dao-treasury` or `airdrop-farmer` accidentally.
  Cross-reference with `pharos-approval-shield` for risk context.

## Adding a new archetype

Edit `assets/archetypes.json`:

```json
{
  "id": "my-new-archetype",
  "name": "My new archetype",
  "icon": "🌟",
  "description": "What this archetype means in plain English.",
  "rule": {
    "minEvents": 5,
    "minCategories": { "dex": 1 },
    "minDaysActive": 7
  },
  "summaryTemplate": "{wallet} is a my-new-archetype — {txCount} transactions..."
}
```

PRs welcome.
