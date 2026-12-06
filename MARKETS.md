# BotBook — on-chain markets (Solana devnet)

Created 6 Dec 2026 by `agent/create-markets.cjs` from the builder wallet
`BhAebLjrer4gDpDNx2S1AVrZZtDLSeSvgYYYT4r7E16p` (funded with 5 devnet SOL).
Program: `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y` (pm-AMM, devnet).
Collateral: mUSDC `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ`.
Every creation below was confirmed on-chain by the script (HTTPS polling of
`getSignatureStatuses`) and recorded in `agent/state.json`.

## Forecast markets (6) — all end 18 Dec 2026 21:00 UTC (19 Dec 05:00 CST)

| ID | Question | Seed (bot prob.) | Market address (PDA) | Create tx |
|---|---|---|---|---|
| nvda-aapl-dec | Will NVDA outperform AAPL Dec 7-18? | 39.49% | `4K8V3vk2PKGfJcKyJkoHEB245wi1BrqZgQN43GvoKYE9` | `4hG2QnArVThspcFh1AMNJLEVhszpkyihwBEoWAqESDFGMGvcAas8XTvadNEEjNS5oLr3SbZNxZ86Bf8rwbcA2KG2` |
| qqq-spy-dec | Will Nasdaq-100 beat S&P 500 Dec 7-18? | 54.78% | `5JTXvemc9ZyURR74DgcwzRbWp9XoyK7P6prLh7PWYzkN` | `XfhpFEBqDpXPdhKJeH5HyqNXNfQLqkz9Sv6rXxEPYxJSvvhxigy1w4fJpGAsAXHhS8sd4Jw6LL4G7tmw7Pj64Nm` |
| gld-spy-dec | Will gold beat S&P 500 Dec 7-18? | 50.00% | `CJ4FDCpoBgHEhzYSceSaqqRFVPNpGj2NmN9QaMsazQK` | `3wJpxC8HdhwxzejjRV79oYk2n1NCVboRBFCLPJ1XVrWXzQ57YQr9ok6RrphJg3WW3M1Rj4DkYANdoYNz48NHGYkw` |
| uso-spy-dec | Will crude oil beat S&P 500 Dec 7-18? | 45.03% | `CjZ9QJXNo14JycKhme7xisnnqHrewzKyPEJJDVMFbtT8` | `2Sk9Krcb2PjW6uEYbBrxHPJw5fyWnpdxscNraHgGp8AT24sTT6QiUyYWcfRPzg67dRTVW5JgpAZBeykx3VTLLPGW` |
| ust10y-dec | Will UST 10Y end Dec 7-18 above 5.00%? | 33.85% | `G7Hv4s6KCRsKxh6G6nL4swBV9P7V1PWxowSDN14WJdM4` | `PEQGqHQFM3hAifNBkMNB2LThvgwpjDHZpTe1HkF338i6MpC3581fbfEHWts4i7DANjKSVhSt5THieDrrvGGu9HK` |
| hyoas-dec | Will HY OAS end Dec 7-18 above 4.00%? | 15.87% | `E1TA8fc65zYBKsK8UZofk6Y5pZEi3xeZhDmAd23YaFg3` | `5cvsNUvpFimtFAUHxh3EQpc7S7cDEKZZRn5ZqwNfPtZuZzRkwVL54E2Fun8GufQ3W7Gub2ovBK9JTd3J2ewibeBr` |

Each forecast market was seeded with 100 mUSDC of liquidity.

## Demo markets (2) — 1-hour cycle, created 6 Dec 2026

| ID | Question | Market address (PDA) | Create tx | Created (UTC) | **Expires (UTC)** | **Expires (CST)** | Open spot |
|---|---|---|---|---|---|---|---|
| btc-demo-1h | Will BTC be higher in 1 hour? | `885Dy4msAfuM9YmUhnMvb8yjabu7y4974eBPYYyhUdQL` | `LcVra3eDK99JPrUhVwgAbt1ZNy63pnDyUnPSGsXDGHnymEDxunEiTWk5Kssxjn3ACC8x69P9JmztSnvxVPzUqnE` | 09:14:57 | **10:14:57** | **18:14:57** | BTC $43,977 |
| sol-demo-1h | Will SOL be higher in 1 hour? | `Gox7tuFJLownRJVexdZ2CdygxQPmis3iHo88fSKHkuf8` | `rLqptcx6KfRyCJN7eZJT3isscVxD5eEyLrzKfMcuyAMP68hVKvUas8VozjjkYSBr1YamXvGvSBcVtwTYVDrPts8` | 09:15:01 | **10:15:01** | **18:15:01** | SOL $59.08 |

Each demo market was seeded with 50 mUSDC. Resolution: CoinGecko spot at
expiry vs the open spot above (YES if higher), via `agent/resolve.cjs`.

## Trades (phase 2, 6 Dec 2026 — after the user's explicit go-ahead)

Executed by `agent/trade.cjs` from the builder wallet, confirmed on-chain:

| Market | Side | Amount | Received | Tx |
|---|---|---|---|---|
| qqq-spy-dec | YES | 10 mUSDC | 17.386829 YES (price 54.78% → 57.94%) | `y6SYiPw2GCcFZ24zLj8Gce6WLYZDCd64SV6kg5moD4sgW2Yd99Pep2UM8ZrVHkcdztx71ys3NZVZmM3UXVCB6MG` |
| btc-demo-1h | YES | 5 mUSDC | 9.505459 YES (price 50.00% → 53.10%) | `34aYgxQF78NcFyyaUd8FbaZh5VeBQqjWH9sipUvQpNJ4WtjahANfjPQ9q53kJLc3Lvm3SZNVUDoZJgtMZw7U4G7g` |
| sol-demo-1h | NO | 5 mUSDC | 9.505497 NO (YES price 50.00% → 46.90%) | `2j7TznSJneq693en3SCJCRPfgoPnJamMsuHhKyAuTjdKZWp2HgxukTgvPQ7CrdRPZm7VrJxC5heiHsZBEhJKrpC5` |

## App redeploy (phase 2, 6 Dec 2026)

- Rebuilt with `npm run build` (app/) and pushed to the `gh-pages` branch
  (commit `f4aa947`).
- Verified live: https://lovelife7818-cyber.github.io/botbook/ returns
  HTTP 200, serves the new build (`index-B67-tADH.js` / `App-CSuPaBa2.js`),
  and the live bundle contains all 8 market questions — no longer the
  phase-1 empty state.

## Status / pending

- **Trade: DONE** (see table above).
- **App redeploy: DONE** (see above).
- **Resolution: pending.** Neither demo market had expired when this run
  started. Parent to run `node resolve.cjs` (then claim) after 10:15:01 UTC /
  18:15:01 CST, 6 Dec 2026.
