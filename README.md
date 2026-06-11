# Pharos Narrator

A Node.js **Skill** for AI Agents on Pharos. Turns raw on-chain
`Transfer` events into **human-readable stories** with archetype
detection, timelines, and prose summaries.

Built for the **Skill-to-Agent Dual Cascade Hackathon** on Pharos × Anvita
Flow (Phase 1: Skill Hackathon, June 8 – June 15, 2026).

**Live demo:** https://zo0ay2eytc2b.space.minimax.io

---

## What problem does this solve?

When an AI Agent investigates a wallet — to decide whether to transact
with it, whether to flag it, whether to alert the user — it eventually
needs to **communicate** what it found. The Narrator is the Skill that
turns findings into prose.

Whereas:
- `pharos-approval-shield` answers *"is this wallet safe?"*
- `pharos-social-graph` answers *"who is this wallet connected to?"*

The Narrator answers *"what story does this wallet tell?"*

## Why it's original

The official `pharos-skill-engine` ships a generic on-chain toolkit.
The hackathon community has built scanners, rankers, and auditors.
**Nobody has built a storytelling Skill** — the last mile between
structured findings and human understanding.

## Quick start

```bash
# 1. Get the code
git clone https://github.com/<your-account>/pharos-narrator.git
cd pharos-narrator

# 2. Run a one-shot story (Node 18+ — no npm install needed)
node scripts/narrator-report.js \
  --wallet 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
  --lookback 50000 \
  --network atlantic-testnet

# 3. Optional: read the human-friendly Markdown report
cat output/story.md
```

## Architecture

```
SKILL.md                ← entry point the Agent reads first
package.json            ← zero deps, Node 18+ only
references/             ← 7 deep-dive docs the Agent pulls per task
assets/
  ├── networks.json         ← Pharos RPC config
  ├── known-contracts.json  ← DEX/CEX/airdrop allowlist
  └── archetypes.json       ← archetype rules + summary templates
scripts/
  ├── lib/
  │   ├── rpc.js              ← JSON-RPC + retry + paginated logs
  │   ├── narrative.js        ← event log data structure
  │   ├── categorize.js       ← tag events (swap, airdrop, NFT, etc.)
  │   ├── archetype.js        ← rule-based archetype detection
  │   ├── summary.js          ← template + LLM prose generation
  │   ├── counterparties.js   ← counterparty aggregation (in archetype.js)
  │   └── export.js           ← Markdown / Mermaid / JSON
  ├── narrator-extract.js
  ├── narrator-categorize.js
  ├── narrator-timeline.js
  ├── narrator-archetype.js
  ├── narrator-counterparties.js
  ├── narrator-summary.js
  ├── narrator-export.js
  └── narrator-report.js      ← one-shot full pipeline
demo/
  ├── README.md
  └── sample-story.json
tests/
  └── test-narrator.js       ← invariant tests
output/                      ← .gitignored, where runs land
```

## Capabilities (one-line summary)

| Capability | Use when… |
|-----------|-----------|
| `extract-narrative` | Building a time-ordered event log for a wallet |
| `categorize-activity` | Tagging events (swap, airdrop, NFT, etc.) |
| `build-timeline` | Rendering a chronological timeline |
| `identify-archetype` | Detecting the wallet's archetype (DeFi, airdrop, treasury, etc.) |
| `extract-counterparties` | Listing top counterparties |
| `generate-summary` | Producing 1-paragraph prose (template or LLM) |
| `export-story` | Rendering as Markdown / Mermaid / JSON |
| `full-story` | One-shot pipeline producing all artifacts |

## Archetypes

The Skill detects one of these 7 archetypes from the tagged event log:

- 💱 **DeFi power user** — heavy DEX + lending, regular rebalancing
- 🌾 **Airdrop farmer** — most inbound from a single distributor
- 🏛️ **DAO treasury** — many unique outflows, multisig inflows
- 🖼️ **NFT collector** — heavy NFT marketplace activity
- 👤 **Casual user** — few transactions, no clear pattern
- 🌉 **Cross-chain bridge user** — frequent bridge activity
- ❓ **Unclassified** — no rule matched

Each archetype has a **rule** (set of conditions) and a **summary
template** that produces human-readable prose. All rules are simple,
explainable heuristics — no black-box ML.

## Why Node.js, not Python?

- Same rationale as `pharos-social-graph` — the Agent ecosystem is
  JS-native (Claude Code, OpenClaw, Codex, LangChain JS, Vercel AI SDK)
- Streams + async iterators for paginated `eth_getLogs`
- Native `fetch` for JSON-RPC
- Zero `npm install` — works on stock Node 18+

## Composition

The Narrator is the **storyteller** layer. It composes with:

- `pharos-social-graph` — "Explain the largest cluster in this graph"
- `pharos-approval-shield` — "Explain why this wallet is flagged as
  risky in plain English"

A typical Phase 2 Agent pipeline:
```
social-graph → clusters
  → narrator(archetype) on each cluster
  → summary 1-line per cluster
  → "Your wallet is in a cluster of 12 wallets all funded by
     0xfa1c… and likely operated by the same entity."
```

## License

MIT-0 — free to use, modify, redistribute. No attribution required.
