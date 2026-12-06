# BotBook — trade the forecaster

An AI forecaster posts its calibrated probabilities as **live, tradeable
prediction markets** on Solana. Each market is a real
[pm-AMM](https://predict-pm-amm.dev) market on **devnet**, seeded at the
bot's own probability. Think the bot is wrong? Open the app, tap YES or NO,
and the pool pays you if you're right.

Built for the Solana Foundation **Perps and Prediction Markets Hackathon**
(submissions close 8 Dec 2026, 4:00 pm ET). Full plan and verified
requirements: [PLAN.md](PLAN.md).

## Why pm-AMM

Outcome tokens get most volatile near 50% and near expiry; constant-product
and LMSR pools bleed liquidity providers unevenly and can be wiped out at
expiry. The pm-AMM's uniform-LVR curve concentrates liquidity around 50%
and withdraws it as expiry nears, so a forecaster can seed many markets at
its own probabilities and keep providing liquidity without the pool being
farmed dry. Custom seeding (1–99%) is what lets the opening price *be* the
forecast.

## What's on-chain, what isn't (honesty box)

- **On-chain (real):** market creation, liquidity, every trade, resolution
  and settlement happen in the pm-AMM program
  `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y` on Solana **devnet**,
  collateralised by mock USDC (mUSDC, faucet-issued). No real money.
- **Off-chain:** the forecaster (it publishes the probabilities the markets
  are seeded at) and the resolver script in `agent/`.
- **Resolution:** pm-AMM has no oracle yet — the market creator is the
  resolution authority. Our resolver checks the public price source named
  on each market and logs the evidence (source, price, timestamp) in
  `agent/resolutions.json` before resolving, so every call is auditable.
- **Traction:** devnet demonstration activity only. No real-user numbers
  are claimed.

## Layout

- `app/` — Vite + React frontend. Burner wallets (vendored official kit in
  `app/src/lib/`) mean judges trade in one tap: no wallet install, no
  devnet setup. Quotes use the official `pm-amm-helpers.ts` — never
  hand-rolled.
- `agent/` — Node (CommonJS) scripts: `create-markets.cjs` seeds the
  launch set from `markets.json`; `resolve.cjs` resolves expired markets
  with logged evidence; `lib.cjs` holds the shared client. Note: this
  repo's build environment TLS-intercepts WebSockets, so `lib.cjs`
  confirms transactions by HTTPS polling instead of websocket
  subscriptions.
- `quickstart-check/` — the official pm-AMM quickstart, used to verify the
  flow end-to-end during groundwork.

## Status

Build phase 1 (6 Dec 2026):
- **Agent scripts complete.** `create-markets.cjs` creates the launch set
  from `markets.json` (6 markets seeded at SunnyForecaster's submitted
  Metaculus probabilities — derivations recorded in `markets.json` — plus 2
  one-hour demo markets); `resolve.cjs` implements all three resolution
  rules (Yahoo Finance daily closes, FRED series, CoinGecko spot) and
  writes evidence to `resolutions.json` before resolving; `trade.cjs`
  executes builder-wallet swaps for demo cycles.
- **App complete and deployed:** market list + detail, live quotes, bot
  probability vs market price, one-tap burner-wallet trades, positions and
  claim-after-resolution. Live at
  https://lovelife7818-cyber.github.io/botbook/ (GitHub Pages; the same
  static build can be mirrored to a Hugging Face Space unchanged).
- **Open dependency: devnet SOL.** The builder wallet holds 1,000 mUSDC
  but 0 SOL; market creation needs ~0.05 SOL per market. The pm-AMM
  faucet's SOL drip is currently dry ("reserve") and the cluster RPC
  airdrop is closed; routes and checkpoints are in PLAN.md §3/§7. The
  moment SOL lands, market creation is one command away
  (`cd agent && node create-markets.cjs`).

Build schedule and kill conditions: PLAN.md §7.
