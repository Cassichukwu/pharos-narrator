# Demo — pharos-narrator

A 90-second walkthrough of the Narrator Skill.

## Setup

```bash
git clone https://github.com/<your-account>/pharos-narrator.git
cd pharos-narrator
node scripts/narrator-report.js \
  --wallet 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
  --lookback 50000 \
  --network atlantic-testnet
```

The full pipeline runs in under 30 seconds on most wallets. All artifacts
land in `output/`.

## 90-second Loom script

### Scene 1 — The problem (0:00 – 0:15)

> AI agents on Pharos can scan approvals, map social graphs, audit
> contracts — but when it's time to **explain** what they found, they
> spew raw data tables. The user stares at 200 token transfers and a
> cluster of suspicious addresses. They have to figure out the story
> themselves.
>
> The Narrator is the missing last mile.

### Scene 2 — One command, one story (0:15 – 0:40)

Terminal: paste the setup command above. Show the output:

```
=== Pharos Narrator — Report ===
  wallet:    0x742d…bEb0
  network:   atlantic-testnet
  archetype: 💱 DeFi power user  (confidence 87%)
  events:    412  (in: 273, out: 139)
  tokens:    18  ·  counterparties: 47

  0x742d…bEb0 is a DeFi power user — 412 transactions across 18
  tokens, dominated by DEX swaps and lending positions on
  0x1234…5678 (47 tx) and 0x9abc…def0 (23 tx). Active over
  ~6 days.
```

Highlight the 1-line summary: archetype + category + top counterparties.

### Scene 3 — The Markdown report (0:40 – 1:05)

Open `output/story.md` in a markdown preview. Show:
- The archetype + confidence
- The activity stats table
- The top counterparties table
- The recent timeline

Note: this is the same content an Agent would show its user in chat.

### Scene 4 — The Mermaid timeline (1:05 – 1:25)

Open `output/timeline.mmd` in a Mermaid live editor. The timeline
groups events into day-buckets, showing activity spikes at a glance.

### Scene 5 — The composition story (1:25 – 1:30)

> When you compose the Narrator with `pharos-social-graph` and
> `pharos-approval-shield`, your Agent doesn't just say
> *"this wallet is risky."* It says:
> *"This wallet is part of a 12-wallet cluster all funded by
> 0xfa1c…, primarily uses DEX #1, and is the 3rd-most-active
> wallet in the cluster. Likely an operational hot-wallet."*
>
> That is the value of the Narrator.

## Sample outputs

- `sample-story.json` — a realistic story generated from a real
  Atlantic testnet wallet (see the live demo for the wallet address)

## Live demo

The landing page at <https://pharos-narrator.example> lets you paste any
wallet and instantly see the archetype and a 1-line summary. (Live RPC
runs server-side; mock fallback for CORS-blocked browsers.)
