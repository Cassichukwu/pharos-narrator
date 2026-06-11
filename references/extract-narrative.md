# extract-narrative

Pull all `Transfer` events for a Pharos wallet, sequence them in time.

## When to use

User asks: "what does this wallet do?", "show me the history of X",
"list this wallet's activity", or any time the agent needs a time-ordered
event log for a wallet.

## How it works

A 2-direction scan of the Atlantic testnet (or mainnet):

1. Pull `Transfer` events where the wallet is `from` (topic1)
2. Pull `Transfer` events where the wallet is `to` (topic2)
3. Dedupe by `(txHash, logIndex)` (an event where the wallet is both
   `from` and `to` would be captured twice)
4. Sort by `(blockNumber, logIndex)`
5. Tag each event with `direction`: `in` (wallet is recipient) or `out`
   (wallet is sender)
6. Compute aggregate stats

The output is the **canonical event log** that all downstream
capabilities consume.

## Reference command

```bash
node scripts/narrator-extract.js \
  --wallet 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
  --lookback 50000 \
  --network atlantic-testnet \
  --out output/events.json
```

## Output schema

```json
{
  "meta": {
    "wallet": "0x742d...",
    "network": "atlantic-testnet",
    "blockRange": { "from": 23850000, "to": 23895008 },
    "builtAt": "2026-06-11T...",
    "stats": {
      "eventCount": 412,
      "inboundCount": 187,
      "outboundCount": 225,
      "uniqueTokens": 5,
      "uniqueCounterparties": 87,
      "firstBlock": 23850100,
      "lastBlock": 23894900,
      "blockSpan": 44800
    }
  },
  "events": [
    {
      "type": "Transfer",
      "token": "0xabcd...",
      "from": "0x742d...",
      "to": "0xbeef...",
      "value": "1000000000000000000",
      "blockNumber": 23850100,
      "timestamp": 23850100,
      "txHash": "0x...",
      "logIndex": 0,
      "direction": "out"
    }
  ]
}
```

## Edge cases

- **No events in window** — the wallet has no activity. Returns an
  empty event log. Not an error.
- **Wallet is a contract** — works fine; you'll get the contract's
  outflows/inflows. (The `pharos-social-graph` Skill also does this.)
- **Self-transfers** — appear as `direction: skip` and are removed
  from the output.
- **Same block, multiple logs** — secondary sort by `logIndex`
  preserves the original transaction order.
- **Out-of-memory on huge wallets** — reduce `--lookback` or run
  per-token with `assets/known-contracts.json`.

## What the agent should say

After running:
```
[*] event log written to output/events.json
    stats: {"eventCount":412,"inboundCount":187,"outboundCount":225,"uniqueTokens":5,"uniqueCounterparties":87,"firstBlock":23850100,"lastBlock":23894900,"blockSpan":44800}
```

Then offer to run the next step: categorize, archetype, summary.
