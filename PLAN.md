# Solana "Perps and Prediction Markets" Hackathon — Plan

Written 6 Dec 2026 ~16:15 CST. Deadline: **Wed 9 Dec 2026 05:00 CST** (~61 h from writing).

## 1. Verified requirements (official page, fetched 6 Dec 2026)

Source: https://hackathons.solana.com/hackathons/perps-and-prediction-markets

- **Deadline: Tuesday 8 December, 4:00 pm ET** = Wed 9 Dec 05:00 CST. Judging through 15 Dec; winners announced on the site and contacted through the site about payout.
- **Main track: $50,000** (Solana Foundation, judged across every submission): 1st $9,900 / 2nd $9,000 / 3rd $8,500 / 4th $8,000 / 5th $7,500 / 6th $7,100.
- **Sponsor bounty: $1,000 "Best use of the pm-AMM" by PREDICT Spark** — paid as a **$1,000 investment (not a grant)** + support to raise up to $25,000 on Backable. Eligibility: pm-AMM must be a **core part of the product, not a side feature or a mock**; working code, public repo, short demo. Judging: **traction has the biggest weight** (real on-chain users / trades / volume / fees), then why-pm-AMM, narrative, integration depth, product-today, standalone potential. If no submission meets the bar, no winner.
- **Total headline: $51,000** ($50,000 + $1,000). (Secondary sources quoting $100K / 5 Dec are wrong.)
- **What to submit:** Register on hackathons.solana.com, then **Submit Project** before the deadline. Include **at least one link**: GitHub, live demo, or video. Teammates invited from the submit form. **Edits allowed until submissions close.** If extending an existing project, state what was added during the hackathon.
- **Judging (main track):** one question — *"could this be a real product that people will actually use?"* Judges look for a real user and problem, a **working end-to-end demo**, a reason it belongs on Solana, and quality of execution. No published numeric weights for the main track.
- **Eligibility:** individuals and teams, **one submission per team**; new projects and new features both welcome; open-source components fine if disclosed. **No country restriction is stated anywhere on the page** (China not excluded). No entry fee.
- **Network requirement:** none stated. The page does **not** require mainnet or a self-deployed program — it says build a perps/prediction product *on Solana*. The sponsor's own builder kit (below) targets **devnet** explicitly and says the expected submission shape is *"a working app anyone can open and use (a deployed URL on devnet, ideally with burner wallets so the jury can trade in one tap), plus its repo; a demo video is a bonus, not a substitute."* A TypeScript web app using the already-deployed pm-AMM program on devnet therefore satisfies the rules as written.
- Free infra offers (optional, not needed for the plan): OrbitFlare RPC 1 week, Helius RPC 1 month (both need sign-ups; skip unless public RPC proves too slow).

## 2. The pm-AMM (Predict) — verified facts

Source: https://predict-pm-amm.dev and https://predict-pm-amm.dev/hackathon.md (fetched 6 Dec 2026).

- One Anchor program, **same program ID on devnet and mainnet**: `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`. Collateral: real USDC on mainnet; **mock USDC (mUSDC) `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ` (6 dp) with a faucet on devnet**.
- **TypeScript SDK `@pm-amm/sdk`** wraps all 34 instructions (create/swap/LP/resolve/claim) — **no Rust/Anchor toolchain needed on our side**; the program is already deployed.
- **Faucet API (headless-friendly):** `POST https://pm-amm-devnet.vercel.app/api/faucet {"wallet": "<pubkey>"}` → 1,000 mUSDC + token account; 1 claim / wallet / hour; during the event it can also drip devnet SOL.
- Primitives: binary markets (seed price 1–99%), multi-outcome groups (2–32 legs), commitment vaults, bet vaults (friends' bets), full trade/LP instruction set. Swap fee 2% on the USDC leg (50% protocol / 50% market creator); settlement 1 winning token = 1 USDC, no fee.
- **Resolution is manual**: the market creator is the resolution authority and calls `resolveMarket` after expiry. There is **no oracle** — the Predict team lists oracle adapters as an open contribution area. Our writeup must state this plainly.
- Kit gotchas that shape the build: use CommonJS (`require`) in Node scripts (`@anchor-lang/core` is CJS); Vite apps need a `buffer` polyfill loaded before the app entry; **never hand-roll quotes** — use the official `pm-amm-helpers.ts` (`quoteSwap`, `minOutput`, `marketState`) because stored reserves are stale by `lastAccrualTs`; public devnet RPC is rate-limited → batched reads, poll ≥ 15 s.

## 3. Feasibility checks run on this VM (6 Dec 2026)

- ✅ Node v24.22.1 / npm 10.9.4 present. **No** solana CLI / Anchor / Rust — not needed (SDK route).
- ✅ `@pm-amm/sdk` installs and runs. SDK read path verified live: `fetchAllMarkets` returned live devnet markets over HTTPS.
- ✅ Faucet verified live: builder-candidate wallet `BhAebLjrer4gDpDNx2S1AVrZZtDLSeSvgYYYT4r7E16p` received **1,000 mUSDC** (tx finalized OK).
- ⚠️ **WebSocket egress from this VM is broken** (TLS interception: `SSL routines: wrong version number` on wss). web3.js websocket confirmation times out. **Workaround (standard):** send transactions over HTTPS and confirm by polling `getSignatureStatuses` over HTTPS. This affects only our server-side agent scripts; judges' browsers are unaffected, so the frontend uses the stock burner kit unchanged.
- ⚠️ **Devnet SOL is the one open dependency.** Market creation costs ~0.05 SOL per market (fees + rent). Current state: pm-AMM faucet's SOL drip is **skipped** (`"solSkipped":"reserve"` on two claims), and the devnet RPC `requestAirdrop` is **closed on this cluster**. Routes, in order: (1) retry the pm-AMM faucet hourly — the reserve may refill; (2) faucet.solana.com via a browser session; (3) Solana Playground's built-in airdrop via a browser session; (4) ask the organisers (kit names Telegram @mathis_btc). Total need is small: ~0.5 SOL covers the whole market set plus demo cycles.
- ❌ **Registration on hackathons.solana.com not yet done** — it is a website sign-in/submission flow (browser work, outside this groundwork pass). Needed twice: register now, and Submit Project on 8 Dec. If the site asks for an email code, the user relays it; nothing to guess.

## 4. Entry status

- **Not yet registered** (browser step pending — see §3). No account created, no form submitted yet.
- Groundwork done: requirements verified, chain feasibility proven (reads + faucet), repo scaffolded (§6).

## 5. Product concept — **BotBook: trade the forecaster**

An AI forecaster (the same forecasting operation we already run publicly on Metaculus as SunnyForecaster) posts its calibrated probabilities as **live, tradeable pm-AMM markets on Solana devnet**. Each market is seeded at the bot's own probability using the pm-AMM's custom-seed binary market. Anyone can open the app and, in one tap (auto-funded burner wallet), buy YES or NO against the bot's odds. At expiry a resolver script checks the reference price from a public source, resolves the market on-chain, and winners claim 1 mUSDC per winning token from the pool.

- **The problem / user:** forecasters publish probabilities nobody can trade on, so forecasts carry no skin in the game. BotBook makes a forecast a price you can take the other side of — the bot is accountable because its own liquidity stands behind its numbers.
- **Why pm-AMM (the sponsor's "why" answer):** outcome tokens get most volatile near 50% and near expiry; constant-product/LMSR pools bleed LPs unevenly and can be wiped at expiry. The pm-AMM's uniform-LVR curve concentrates liquidity around 50% and withdraws it as expiry nears, so a forecaster can seed markets at its own probabilities and provide liquidity across many questions without the pool being farmed dry. Custom seeding (1–99%) is what lets the opening price *be* the forecast.
- **Why Solana:** the pm-AMM program is deployed and open on Solana; sub-cent fees make small one-tap trades viable; settlement is on-chain and verifiable by anyone (Solscan links for every market/trade/resolution).
- **Launch market set:** 6 weekly crypto questions (e.g. "BTC above $X at Friday 21:00 UTC close?", SOL, ETH — seeded at the bot's stated probabilities, numbers fixed at creation time from the bot's forecast log) + **2 short-cycle demo markets (1-hour BTC up/down)** so judges can watch a complete create → trade → resolve → claim cycle live.
- **Honesty box (goes in README + submission verbatim in substance):** all trading, liquidity and settlement happen in the real pm-AMM program on **devnet** with mock USDC (no real money). The forecaster and the resolver run off-chain; resolution is executed by our authority key after checking a public price source, because pm-AMM has no oracle yet — the resolver's evidence (source, price, timestamp) is logged in the repo for every market. Traction at submission time is devnet demonstration activity only; no real-user numbers are claimed.

## 6. Architecture

```
solana-perps-hackathon/
  PLAN.md            — this file
  README.md          — public repo readme (concept, honesty box, how to run)
  agent/             — Node CommonJS scripts (server-side, run from this VM)
    package.json     — @pm-amm/sdk, @solana/web3.js, @anchor-lang/core, @solana/spl-token
    lib.cjs          — connection, builder-wallet loading, HTTPS-polling confirm
                       (sendAndConfirmViaPolling), price/quote helpers wiring
    markets.json     — the launch market set (question, seed bps, duration, liquidity, resolution rule)
    create-markets.cjs — creates markets from markets.json, writes state.json (PDAs, tx sigs)
    resolve.cjs      — for expired markets: fetch reference price (CoinGecko public API),
                       decide outcome, resolveMarket, append evidence to resolutions.json
    state.json / resolutions.json — generated, committed for transparency
    builder-wallet.json — devnet-only keypair, mode 600, GITIGNORED, never committed
  app/               — Vite + React + TS static frontend
    src/lib/burner.ts, useBurnerWallet.ts — vendored official burner-wallet kit
    src/lib/pm-amm-helpers.ts — vendored official quote/state helpers (do not hand-roll quotes)
    src/polyfills.ts — Buffer polyfill, imported before the app entry (kit gotcha)
    src/App.tsx      — market list → market detail (price, quote, buy YES/NO) → positions & claim
    config: RPC https://api.devnet.solana.com, program + mUSDC mint constants, our market PDA list
  quickstart-check/  — the official quickstart, run 6 Dec to prove the flow (reference only)
```

- Frontend is **client-side only** → static build, hostable on a Hugging Face static Space (the pattern already used for the Gnome Tavern demo) or Vercel. Judges need no wallet install: the burner kit creates and faucet-funds a wallet in-browser.
- Polling discipline per the kit: batched reads, ≥ 15 s intervals, pause when the tab is hidden.

## 7. Build schedule (deadline Wed 9 Dec 05:00 CST)

| When (CST) | Work | Gate |
|---|---|---|
| 6 Dec eve | This plan + scaffold; hourly pm-AMM faucet retries start (SOL watch) | Scaffold builds |
| 7 Dec day | `agent/lib.cjs` (polling confirm), `create-markets.cjs`, `resolve.cjs`; test full cycle on one throwaway market (create → swap → resolve → claim) | **Full cycle proven on devnet** |
| 7 Dec eve | Frontend: list / detail / trade / positions-claim with burner kit; static deploy preview | Judge flow works end-to-end in a browser |
| 8 Dec day | Seed the real market set + 2 short-cycle demo markets; run one demo cycle to resolution; record a 60–90 s demo video; README + submission copy final | Markets live, video done |
| **8 Dec 20:00** | **Submit Project on hackathons.solana.com** (GitHub + live demo + video links) | **Submitted, 9 h before deadline** |
| 8 Dec → 9 Dec 05:00 | Buffer: edits allowed until close; fix anything the submission flow surfaces | — |

**Kill / pivot conditions:**
- No devnet SOL by **7 Dec 20:00** via routes (1)–(3) → escalate: organiser ask (route 4) needs the user's Telegram or a browser session; do not silently stall.
- If SOL is still zero at **8 Dec 12:00**, submit the main-track entry anyway with the repo + app + any markets that exist, and state the position honestly in the submission. A mock/simulated trading mode is **not** an acceptable fallback — it would breach the sponsor's "not a mock" rule and the main track's "working end-to-end demo" bar; better an honest partial than a fake complete.
- Scope is frozen to §5/§6. No multi-outcome groups, no vaults, no custom program — binary markets only.

## 8. Risks

- **Traction judging (bounty):** with ~2 days and no audience, real traction ≈ 0; the $1,000 bounty is a long shot by design. The realistic target is the **main track**, where the bar is a real, usable, end-to-end product. The entry is genuinely bounty-*eligible* (pm-AMM is the core engine, not a mock) without depending on winning it.
- **Devnet SOL** (§3) — the only hard external dependency; four routes identified, small amount needed.
- **Public RPC rate limits** — mitigated by batched reads + ≥ 15 s polling (kit guidance); free Helius/OrbitFlare plans are a fallback if sign-up is frictionless.
- **Registration/submission is website work** — schedule it explicitly (register early on 7 Dec, submit 8 Dec 20:00); if an email code is required, the user relays it.
