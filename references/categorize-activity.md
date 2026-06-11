# categorize-activity

Tag every event in the log with a category (swap, airdrop, NFT, etc.).

## When to use

After `extract-narrative`, before `identify-archetype` or
`generate-summary`. Categorization is the **feature extraction** step
that archetype detection and prose generation both rely on.

## Categories

Loaded from `assets/known-contracts.json`:

| Category | Source |
|---|---|
| `mint` | from = zero address |
| `burn` | to = dead/zero address |
| `dex` | to or from is a known DEX router |
| `cex` | to or from is a known CEX hot wallet |
| `bridge` | to or from is a cross-chain bridge |
| `lending` | to or from is a lending protocol |
| `nft-marketplace` | to or from is an NFT marketplace |
| `airdrop-distributor` | to or from is an airdrop distributor |
| `faucet` | (testnet only) |
| `governance` | to or from is a governance contract |
| `staking` | to or from is a staking / LST contract |
| `multisig` | to or from is a multisig wallet |
| `treasury` | to or from is a known DAO treasury |
| `transfer` | (default) — none of the above matched |

## How it works

For each event, look at the `from` and `to` addresses:
- Special addresses (zero, dead) → mint/burn
- Else check the `known-contracts.json` allowlist
- Else default to `transfer`

The Skill is **intentionally simple** — it does not call `cast` to
inspect contract methods. If a contract isn't in the allowlist, it
won't be recognized.

## Reference command

```bash
node scripts/narrator-categorize.js \
  --in output/events.json \
  --out output/tagged.json
```

## Output

Same as `events.json` but each event gets a `category` field:

```json
{
  "type": "Transfer",
  "from": "0x742d...",
  "to": "0xabcd...",  // a known DEX router
  "value": "1000000000000000000",
  "category": "dex"
}
```

Plus `meta.stats.categoryCounts`:
```json
{
  "dex": 47,
  "lending": 12,
  "transfer": 8,
  "nft-marketplace": 3
}
```

## Edge cases

- **Contract not in allowlist** — labeled `transfer`. The user can
  add it to `known-contracts.json` to improve future categorization.
- **Transfer between two EOAs** — both `transfer` (default).
- **Mint detected** — category = `mint`, even if the receiving wallet
  is a contract.

## Extending the allowlist

Edit `assets/known-contracts.json`:

```json
{
  "address": "0xYourKnownContract",
  "name": "My DEX",
  "category": "dex",
  "note": "added 2026-06-11"
}
```

PRs welcome.

## Future work

- Auto-discover contract type by reading the contract's `name()` /
  `symbol()` (1 extra RPC call per token, but covers unknown dApps).
- Heuristics: a single huge inbound + many small outbounds = "faucet
  → many users" pattern = airdrop-distributor.
