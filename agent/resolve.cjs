// BotBook — resolve expired markets from public price sources.
//
//   node resolve.cjs           resolve every expired, unresolved market in state.json
//   node resolve.cjs --dry-run print the observed prices + outcomes only (writes nothing)
//
// pm-AMM has no oracle: the market creator (our builder key) is the
// resolution authority. For every market the evidence — source, observed
// values, timestamps — is written to resolutions.json BEFORE the resolve
// transaction is sent, so anyone can audit the call afterwards.
//
// Resolution rules (fixed per market in markets.json / state.json):
//   pair-return    Yahoo Finance daily closes: price return of symbols[0]
//                  vs symbols[1], baseDate close -> endDate close.
//                  YES if symbols[0] strictly outperforms.
//   fred-threshold FRED series observation dated endDate (or the latest
//                  observation on/before endDate). YES if value > threshold.
//   spot-compare   CoinGecko spot at/after expiry vs the open price captured
//                  in state.json at creation. YES if spot > open.

const fs = require("fs");
const path = require("path");
const { PublicKey } = require("@solana/web3.js");
const { makeClient } = require("./lib.cjs");

const DRY = process.argv.includes("--dry-run");
const STATE_FILE = path.join(__dirname, "state.json");
const RESOLUTIONS_FILE = path.join(__dirname, "resolutions.json");

const CG_IDS = { BTC: "bitcoin", SOL: "solana", ETH: "ethereum" };

async function spotUsd(asset) {
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${CG_IDS[asset]}&vs_currencies=usd`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  const body = await res.json();
  return body[CG_IDS[asset]].usd;
}

/** Daily closes from Yahoo Finance as a { "YYYY-MM-DD": close } map (UTC dates). */
async function yahooCloses(symbol, fromIso, toIso) {
  const p1 = Math.floor(Date.parse(fromIso) / 1000) - 3 * 86_400;
  const p2 = Math.floor(Date.parse(toIso) / 1000) + 3 * 86_400;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?period1=${p1}&period2=${p2}&interval=1d`;
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`Yahoo ${symbol} ${res.status}`);
  const body = await res.json();
  const r = body?.chart?.result?.[0];
  if (!r) throw new Error(`Yahoo ${symbol}: no result`);
  const out = {};
  (r.timestamp ?? []).forEach((t, i) => {
    const close = r.indicators.quote[0].close[i];
    if (close != null) out[new Date(t * 1000).toISOString().slice(0, 10)] = close;
  });
  return out;
}

/** FRED series as a { "YYYY-MM-DD": value } map. */
async function fredSeries(seriesId) {
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${seriesId}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`FRED ${seriesId} ${res.status}`);
  const text = await res.text();
  const out = {};
  for (const line of text.trim().split("\n").slice(1)) {
    const [date, value] = line.split(",");
    const v = Number(value);
    if (date && Number.isFinite(v)) out[date.trim()] = v;
  }
  return out;
}

async function decideOutcome(m) {
  switch (m.kind) {
    case "pair-return": {
      const [a, b] = m.symbols;
      const [closesA, closesB] = await Promise.all([
        yahooCloses(a, m.baseDate, m.endDate),
        yahooCloses(b, m.baseDate, m.endDate),
      ]);
      const aBase = closesA[m.baseDate], aEnd = closesA[m.endDate];
      const bBase = closesB[m.baseDate], bEnd = closesB[m.endDate];
      if ([aBase, aEnd, bBase, bEnd].some(v => v == null)) {
        throw new Error(`missing close(s): ${a} ${aBase}->${aEnd}, ${b} ${bBase}->${bEnd}`);
      }
      const retA = aEnd / aBase - 1, retB = bEnd / bBase - 1;
      return {
        outcome: retA > retB ? "yes" : "no",
        evidence: {
          source: "Yahoo Finance daily closes",
          symbols: m.symbols, baseDate: m.baseDate, endDate: m.endDate,
          closes: { [a]: { base: aBase, end: aEnd }, [b]: { base: bBase, end: bEnd } },
          returns: { [a]: retA, [b]: retB },
        },
      };
    }
    case "fred-threshold": {
      const series = await fredSeries(m.fredSeries);
      let date = m.endDate, value = series[date];
      if (value == null) { // fall back to the latest observation on/before endDate
        const candidates = Object.keys(series).filter(d => d <= m.endDate).sort();
        date = candidates[candidates.length - 1];
        value = date ? series[date] : null;
      }
      if (value == null) throw new Error(`FRED ${m.fredSeries}: no observation on/before ${m.endDate}`);
      return {
        outcome: value > m.threshold ? "yes" : "no",
        evidence: {
          source: `FRED ${m.fredSeries} (fred.stlouisfed.org/graph/fredgraph.csv?id=${m.fredSeries})`,
          observationDate: date, value, threshold: m.threshold,
        },
      };
    }
    case "spot-compare": {
      if (m.openPrice == null) throw new Error("spot-compare market has no openPrice in state.json");
      const spot = await spotUsd(m.asset);
      return {
        outcome: spot > m.openPrice ? "yes" : "no",
        evidence: {
          source: "CoinGecko spot (api.coingecko.com/api/v3/simple/price)",
          asset: m.asset, openPrice: m.openPrice, expirySpot: spot,
        },
      };
    }
    default:
      throw new Error(`unknown market kind: ${m.kind}`);
  }
}

async function main() {
  const { client } = makeClient();
  const state = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
  const resolutions = fs.existsSync(RESOLUTIONS_FILE) ? JSON.parse(fs.readFileSync(RESOLUTIONS_FILE, "utf8")) : {};
  const now = Math.floor(Date.now() / 1000);

  for (const [id, m] of Object.entries(state.markets)) {
    if (resolutions[id]) { console.log(`skip ${id} (already in resolutions.json)`); continue; }
    const pda = new PublicKey(m.pda);
    const acc = await client.fetchMarket(pda);
    if (!acc) { console.log(`skip ${id}: market account not found`); continue; }
    if (acc.resolved) {
      const winner = acc.winningSide === 1 ? "yes" : acc.winningSide === 2 ? "no" : null;
      console.log(`${id}: already resolved on-chain -> ${winner}`);
      if (!DRY) {
        resolutions[id] = { pda: m.pda, outcome: winner, evidence: { source: "on-chain market account (resolved outside this script)" }, decidedAt: new Date().toISOString(), resolveTx: null };
        fs.writeFileSync(RESOLUTIONS_FILE, JSON.stringify(resolutions, null, 2));
      }
      continue;
    }
    const endTs = acc.endTs.toNumber();
    if (now < endTs) { console.log(`skip ${id}: not expired (${endTs - now}s left)`); continue; }

    const { outcome, evidence } = await decideOutcome(m);
    console.log(`${id}: outcome=${outcome.toUpperCase()} · ${JSON.stringify(evidence)}`);
    if (DRY) continue;

    // Evidence first, then the on-chain call — the audit trail must exist
    // even if the transaction fails.
    resolutions[id] = { pda: m.pda, outcome, evidence, decidedAt: new Date().toISOString(), resolveTx: null };
    fs.writeFileSync(RESOLUTIONS_FILE, JSON.stringify(resolutions, null, 2));
    const sig = await client.send.resolveMarket(pda, outcome);
    resolutions[id].resolveTx = sig;
    fs.writeFileSync(RESOLUTIONS_FILE, JSON.stringify(resolutions, null, 2));
    console.log(`  resolved on-chain: ${sig}`);
  }
  console.log("resolve pass complete.");
}

main().catch(e => { console.error(e); process.exit(1); });
