# 🦓 Investec Web3 Card

Fiat-to-on-chain bridges using **Investec Programmable Cards**.

Three production-ready patterns in one repo:

| Pattern | What it does |
|---------|--------------|
| **Crypto-Collateralized Spending** | `beforeTransaction` queries health factor / liquid stablecoin balance and only approves the swipe if collateral covers the ZAR amount |
| **Round-Up Micro-DCA** | Every swipe calculates spare change or a fixed % and fires a webhook so a server can buy ETH / BTC / stables |
| **Zero-Exposure Infra Cards** | Dedicated virtual card locked to specific MCCs (Alchemy, AWS, Infura…) + hard monthly fiat cap |

> Fully works in **mock mode** — no Investec account or real RPC required.

---

## Quick Start

```bash
cd investec-web3-card
npm install
cp .env.example .env

# Run the three demos
npm run collateral   # or: node src/index.js collateral
npm run dca
npm run restricted
```

### Optional: local settlement server

```bash
node server/index.js
```

Listens on `http://localhost:3847` and receives DCA / settlement webhooks.

---

## Project Structure

```
investec-web3-card/
├── src/
│   ├── index.js            # Demo runner (collateral | dca | restricted)
│   ├── card-simulator.js   # Local before/afterTransaction harness
│   ├── mock-chain.js       # In-memory collateral + monthly spend
│   └── config.js
├── card-code/
│   ├── 01-crypto-collateral.js   # Ready for Investec Card IDE
│   ├── 02-micro-dca.js
│   └── 03-infra-restricted.js
├── server/
│   └── index.js            # Minimal Express webhook receiver
├── .env.example
└── README.md
```

---

## 1. Crypto-Collateralized Fiat Spending

**Idea:** Only let the card spend if your on-chain position can cover it.

```
beforeTransaction
  → call your settlement service / RPC
  → check health factor ≥ threshold
  → check liquid stablecoin balance ≥ required USD
  → return true / false

afterTransaction
  → notify settlement service
  → optionally reserve / unwind collateral
```

```bash
node src/index.js collateral
```

---

## 2. Round-Up Micro-DCA Engine

**Idea:** Every real-world purchase automatically buys a little crypto.

```
afterTransaction
  → calculate round-up + percentage
  → POST to webhook with { saveCents, asset, merchant }
  → server executes CEX / DEX buy
```

```bash
node src/index.js dca
```

---

## 3. Zero-Exposure Virtual Cards for Nodes & RPCs

**Idea:** A dedicated card that can **only** pay infrastructure providers and has a hard monthly ceiling.

```
beforeTransaction
  → MCC must be in allow-list (5734, 5045, 7372…)
  → monthly spend + this tx ≤ MONTHLY_CAP_ZAR
  → otherwise decline

afterTransaction
  → increment monthly counter
```

```bash
node src/index.js restricted
```

---

## Card Code (Production)

The files in `card-code/` are ready to paste into the **Investec Online Card IDE**:

1. Log into Investec Online → Manage → Bank integrations → Programmable Card
2. Open the IDE for the desired card
3. Paste one of the three examples
4. Set environment variables (`DCA_PERCENT`, `ALLOWED_MCCS`, webhook URLs, etc.)
5. Test with the built-in simulator
6. Deploy

**Important:** `beforeTransaction` has a tight latency budget. Keep the collateral check on a fast edge/cache endpoint.

---

## Configuration

| Variable | Default | Purpose |
|----------|---------|---------|
| `USE_MOCK` | `true` | Local simulation |
| `DCA_PERCENT` | `5` | % of each swipe to DCA |
| `DCA_ASSET` | `ETH` | Asset to buy |
| `ALLOWED_MCCS` | `5734,5045,7372` | Infra MCC allow-list |
| `MONTHLY_CAP_ZAR` | `2500` | Hard monthly limit for restricted card |
| `DCA_WEBHOOK_URL` | `http://localhost:3847/dca` | Where DCA instructions are sent |

---

## Next Steps / Production Hardening

- Replace `mock-chain.js` with real Aave / Morpho / vault calls (viem / ethers)
- Add signature verification on the webhook endpoints
- Persist monthly spend counters in Redis / DB instead of in-card memory
- Use Investec virtual cards (one per infra provider) for true isolation
- Add Telegram / Slack alerts on declines and large DCA buys

---

## Licence

MIT
