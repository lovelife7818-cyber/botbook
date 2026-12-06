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

## Live markets (Solana devnet)

All 8 markets were created on-chain on 6 Dec 2026 by
`agent/create-markets.cjs`; full creation/trade/resolution record in
[MARKETS.md](MARKETS.md).

Forecast markets (seeded at the bot's Metaculus probabilities, 100 mUSDC
liquidity each, all end 18 Dec 2026 21:00 UTC):

| Market | Seed | Address |
|---|---|---|
| Will NVDA outperform AAPL Dec 7-18? | 39.49% | [`4K8V…KYE9`](https://solscan.io/account/4K8V3vk2PKGfJcKyJkoHEB245wi1BrqZgQN43GvoKYE9?cluster=devnet) |
| Will Nasdaq-100 beat S&P 500 Dec 7-18? | 54.78% | [`5JTX…YzkN`](https://solscan.io/account/5JTXvemc9ZyURR74DgcwzRbWp9XoyK7P6prLh7PWYzkN?cluster=devnet) |
| Will gold beat S&P 500 Dec 7-18? | 50.00% | [`CJ4F…azQK`](https://solscan.io/account/CJ4FDCpoBgHEhzYSceSaqqRFVPNpGj2NmN9QaMsazQK?cluster=devnet) |
| Will crude oil beat S&P 500 Dec 7-18? | 45.03% | [`CjZ9…btT8`](https://solscan.io/account/CjZ9QJXNo14JycKhme7xisnnqHrewzKyPEJJDVMFbtT8?cluster=devnet) |
| Will UST 10Y end Dec 7-18 above 5.00%? | 33.85% | [`G7Hv…JWdM`](https://solscan.io/account/G7Hv4s6KCRsKxh6G6nL4swBV9P7V1PWxowSDN14WJdM4?cluster=devnet) |
| Will HY OAS end Dec 7-18 above 4.00%? | 15.87% | [`E1TA…aFg3`](https://solscan.io/account/E1TA8fc65zYBKsK8UZofk6Y5pZEi3xeZhDmAd23YaFg3?cluster=devnet) |

One-hour demo markets (50 mUSDC each, created 6 Dec 2026, expired 18:15 CST
the same day; both resolved YES by `agent/resolve.cjs` with evidence in
`agent/resolutions.json`, winnings claimed — full record in
[MARKETS.md](MARKETS.md)):

| Market | Address |
|---|---|
| Will BTC be higher in 1 hour? | [`885D…UdQL`](https://solscan.io/account/885Dy4msAfuM9YmUhnMvb8yjabu7y4974eBPYYyhUdQL?cluster=devnet) |
| Will SOL be higher in 1 hour? | [`Gox7…KHuf8`](https://solscan.io/account/Gox7tuFJLownRJVexdZ2CdygxQPmis3iHo88fSKHkuf8?cluster=devnet) |

## Status

Build phase 2 (6 Dec 2026):
- **Markets live.** The devnet SOL dependency cleared (5 devnet SOL via the
  official faucet) and all 8 markets above were created and confirmed
  on-chain.
- **Trades executed.** The builder wallet traded in three markets
  (10 mUSDC YES on Nasdaq-100 vs S&P 500; 5 mUSDC YES on the BTC demo;
  5 mUSDC NO on the SOL demo) — tx signatures in [MARKETS.md](MARKETS.md).
- **App redeployed** with the live market list (GitHub Pages, verified
  6 Dec 2026): https://lovelife7818-cyber.github.io/botbook/
- **Demo cycle closed the same day:** both 1-hour demo markets resolved
  YES after their 18:15 CST expiry (BTC $43,977 → $44,717; SOL $59.08 →
  $59.51, CoinGecko spot, evidence in `agent/resolutions.json`) and the
  builder claimed +9.505459 mUSDC on the winning BTC position — the full
  create → trade → resolve → claim loop has run end-to-end on devnet.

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

Build schedule and kill conditions: PLAN.md §7.
