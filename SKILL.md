---
name: pharos-narrator
description: >
  REQUIRED whenever a Pharos Agent needs to explain a wallet's on-chain
  history to a human. Invoked for tasks like "what does this wallet do?",
  "tell me about address X", "summarize this wallet's history", "what
  kind of user is this?", "explain this wallet's last 30 days", "build
  a timeline of activity". Pulls ERC-20 Transfer and other events, sequences
  them in time, categorizes them (swap, airdrop, NFT, governance, etc.),
  identifies the wallet's archetype, and produces a human-readable narrative
  report. Pure Node.js, zero npm dependencies. Composes with
  pharos-social-graph (explain the clusters) and pharos-approval-shield
  (explain the safety findings).
version: 0.1.0
requires:
  runtime: "node >= 18"
  anyBins:
    - node
---

# Pharos Narrator

A Node.js Skill for AI Agents on Pharos that turns raw on-chain events
into **human-readable stories**. Whereas `pharos-approval-shield` answers
*"is this wallet safe?"* and `pharos-social-graph` answers *"who is this
wallet connected to?"*, the Narrator answers *"what story does this
wallet tell?"*

Designed to be the **last mile** of any Anvita Flow agent — the layer
that takes structured findings and explains them in plain English.

## What This Skill Is For

When an AI Agent investigates a wallet — to decide whether to transact
with it, whether to flag it, whether to alert the user — it eventually
needs to **communicate** what it found. The Narrator is the Skill that
turns findings into prose:

- "This wallet is a DeFi power user: it interacts with 4 lending protocols,
  rebalances weekly, and has been active for 11 months."
- "This wallet is likely an airdrop farmer: 90% of its inbound transfers
  are from a single distributor contract, and it churns through new
  addresses monthly."
- "This wallet looks like a DAO treasury: it receives large monthly
  inflows from a multisig and distributes funds to ~30 grantees."

Each archetype is detected by simple, explainable rules — not magic.

## Capabilities (Index)

| User Need | Capability | Detailed Instructions |
|-----------|-----------|----------------------|
| Pull all events for a wallet, sequenced in time | `extract-narrative` | → `references/extract-narrative.md` |
| Tag each event with a category (swap, airdrop, NFT, etc.) | `categorize-activity` | → `references/categorize-activity.md` |
| Render a chronological timeline (Mermaid + JSON) | `build-timeline` | → `references/build-timeline.md` |
| Identify the wallet's archetype (DeFi / airdrop / treasury / etc.) | `identify-archetype` | → `references/identify-archetype.md` |
| List the most frequent counterparties with labels | `extract-counterparties` | → `references/extract-counterparties.md` |
| Produce a 1-paragraph prose summary | `generate-summary` | → `references/generate-summary.md` |
| Export as JSON / Markdown / Mermaid timeline | `export-story` | → `references/export-story.md` |
| One-shot: do everything for a wallet | `full-story` | → `references/full-story.md` |

## Prerequisites

1. **Node.js 18 or newer** (uses native `fetch`).
2. **An RPC endpoint** for the target Pharos network (defaults to the
   Atlantic testnet public RPC).
3. **Read-only operations only** — this Skill never signs transactions.
4. **Optional**: An OpenAI or Anthropic API key for the high-quality
   prose summary (`--use-llm`). Falls back to deterministic template
   prose when no key is set.

## Network Configuration

Reads from `assets/networks.json` (relative to this Skill). Default is
`atlantic-testnet`. The schema matches `pharos-skill-engine` and
`pharos-social-graph`.

## Quick Start

```bash
# 1. Get the code
git clone https://github.com/<your-account>/pharos-narrator.git
cd pharos-narrator

# 2. Run a one-shot story (Node 18+ — no npm install needed)
node scripts/narrator-report.js \
  --wallet 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
  --lookback 50000 \
  --network atlantic-testnet \
  --out output/story.json

# 3. Run individual capabilities
node scripts/narrator-extract.js --wallet 0x... --out output/events.json
node scripts/narrator-categorize.js --in output/events.json --out output/tagged.json
node scripts/narrator-archetype.js --in output/tagged.json --out output/archetype.json
node scripts/narrator-summary.js --in output/archetype.json --out output/summary.md
```

## How an Agent Should Use This Skill

**Step A — Detect intent.** When the user says "what does this wallet
do?", "tell me about this address", "is this a real user?", "explain
this wallet's behavior", or when the agent has produced structured
findings from another Skill and wants to **explain them** to the
user — **invoke this Skill**.

**Step B — Run `extract-narrative`.** Pulls all `Transfer` events for
the wallet, sequences them, returns a time-ordered event log.

**Step C — Run `categorize-activity`.** Tags each event with a
category (swap, airdrop, NFT, governance, etc.) using simple heuristics
+ the `known-contracts.json` allowlist.

**Step D — Run `identify-archetype`.** Aggregates the tagged events
into a wallet-level profile. Returns the top archetype + a confidence
score + the rule that matched.

**Step E — Run `generate-summary`.** Produces a 1-paragraph prose
summary. If `--use-llm` is set and an API key is available, calls the
LLM. Otherwise uses deterministic templates (still very readable).

**Step F — Render.** Output as Markdown for chat, Mermaid for
diagrams, JSON for downstream Skills.

## Composition

This Skill is the **storyteller** layer. It composes naturally with:

- `pharos-social-graph` — "Explain the largest cluster in this graph"
- `pharos-approval-shield` — "Explain why this wallet is flagged as
  risky in plain English"
- `pharos-skill-engine` — Cross-reference the named contracts in
  any report

A typical Phase 2 Agent pipeline:

```
social-graph → clusters
  → narrator(archetype) on each cluster
  → summary 1-line per cluster
  → "Your wallet is in a cluster of 12 wallets all funded by 0xfa1c…
     and likely operated by the same entity."
```

## Security Reminders

- **Read-only by default.** This Skill never signs transactions.
- **No private keys needed.** Only reads public chain state.
- **Mainnet confirmation.** On `--network mainnet`, every script
  prints a `⚠️ MAINNET` banner before reading. Agents must re-confirm
  with the user before any mainnet run.
- **Privacy.** A wallet's full event history is **public** on-chain,
  but the Narrator's report can still be sensitive. Don't share a
  report publicly without the user's permission.

## General Error Handling

| Error Scenario | CLI Error Signature | Handling |
|----------------|---------------------|----------|
| RPC unreachable | `ECONNREFUSED` / fetch failed | Retry once with `--rpc-fallback`; if still failing, ask user for alternate RPC |
| Invalid wallet | `invalid address` | Prompt the user to re-check |
| No events found | empty log | Report "no on-chain history in window" — not an error |
| LLM API key missing | `--use-llm` set but no key | Falls back to template prose with a notice |
| `--network mainnet` w/o confirmation | script refuses | Require user re-confirm |
| Result too large | `JavaScript heap out of memory` | Reduce `--lookback` |

## Files In This Skill

```
pharos-narrator/
├── SKILL.md                          # this file
├── package.json                      # zero deps, but for npm ergonomics
├── references/
│   ├── extract-narrative.md
│   ├── categorize-activity.md
│   ├── build-timeline.md
│   ├── identify-archetype.md
│   ├── extract-counterparties.md
│   ├── generate-summary.md
│   ├── export-story.md
│   └── full-story.md
├── assets/
│   ├── networks.json                 # Pharos networks
│   ├── known-contracts.json          # DEX/CEX/airdrop contract allowlist
│   └── archetypes.json               # archetype rules + templates
├── scripts/
│   ├── lib/
│   │   ├── rpc.js                    # JSON-RPC + paginated logs
│   │   ├── narrative.js              # event log data structure
│   │   ├── categorize.js             # categorization heuristics
│   │   ├── archetype.js              # archetype detection
│   │   ├── summary.js                # prose generation (template + LLM)
│   │   ├── counterparties.js         # counterparty aggregation
│   │   └── export.js                 # JSON / Markdown / Mermaid
│   ├── narrator-extract.js
│   ├── narrator-categorize.js
│   ├── narrator-timeline.js
│   ├── narrator-archetype.js
│   ├── narrator-counterparties.js
│   ├── narrator-summary.js
│   ├── narrator-export.js
│   └── narrator-report.js            # one-shot full pipeline
├── demo/
│   ├── README.md
│   └── sample-story.json
├── tests/
│   └── test-narrator.js
├── output/                           # .gitignored
├── README.md
└── LICENSE
```

## Why JavaScript / Node.js?

- Same rationale as `pharos-social-graph` — the Agent ecosystem is
  JS-native (Claude Code, OpenClaw, Codex, LangChain JS, Vercel AI SDK)
- Streams + async iterators for paginated `eth_getLogs`
- Native `fetch` for JSON-RPC, no SDK dependency
- Zero `npm install` — works on stock Node 18+

## License

MIT-0 — free to use, modify, redistribute. No attribution required.
