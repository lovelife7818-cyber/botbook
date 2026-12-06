// BotBook — execute a trade from the builder wallet (evidence / demo cycles).
//
//   node trade.cjs <market-id|pda> <yes|no> <amountUsdc>
//
// Quotes with the SDK math the same way the official quickstart does
// (estimateSwapOutput is fee-unaware, so quote on 98% of the input and
// accept 1% slippage on top), swaps via the polling-confirm client, and
// prints the tx signature plus the resulting position.

const fs = require("fs");
const path = require("path");
const { PublicKey } = require("@solana/web3.js");
const { getAssociatedTokenAddressSync } = require("@solana/spl-token");
const { i80f48ToNumber, priceFromReserves, estimateSwapOutput } = require("@pm-amm/sdk/math");
const { makeClient } = require("./lib.cjs");

const STATE_FILE = path.join(__dirname, "state.json");

function marketState(m) {
  const now = Math.floor(Date.now() / 1000);
  const endTs = m.endTs.toNumber();
  const lZero = i80f48ToNumber(m.lZero);
  const lEff = lZero * Math.sqrt(Math.max(endTs - now, 1));
  const lLast = lZero * Math.sqrt(Math.max(endTs - m.lastAccrualTs.toNumber(), 1));
  const x = i80f48ToNumber(m.reserveYes) * (lEff / lLast);
  const y = i80f48ToNumber(m.reserveNo) * (lEff / lLast);
  return { x, y, lEff, price: priceFromReserves(x, y, lEff) };
}

async function tokenBalance(connection, mint, owner) {
  try {
    const ata = getAssociatedTokenAddressSync(mint, owner);
    return (await connection.getTokenAccountBalance(ata)).value.uiAmountString;
  } catch { return "0"; }
}

async function main() {
  const [target, side, amountStr] = process.argv.slice(2);
  if (!target || !["yes", "no"].includes(side) || !amountStr) {
    console.error("usage: node trade.cjs <market-id|pda> <yes|no> <amountUsdc>");
    process.exit(2);
  }
  const state = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
  const entry = state.markets[target];
  const pda = new PublicKey(entry ? entry.pda : target);
  const amountUsdc = Number(amountStr);

  const { client, connection, builder } = makeClient();
  let m = await client.fetchMarket(pda);
  if (!m) throw new Error("market account not found");
  const before = marketState(m);
  console.log(`market ${pda.toBase58()} · YES price before ${(before.price * 100).toFixed(2)}%`);

  const amountIn = Math.round(amountUsdc * 1_000_000);
  const { output } = estimateSwapOutput(before.x, before.y, before.lEff, amountIn * 0.98, side);
  const minOut = Math.floor(output * 0.99);
  const dir = side === "yes" ? "usdcToYes" : "usdcToNo";
  const sig = await client.send.swap(pda, dir, amountIn, minOut);
  console.log(`swap tx: ${sig}`);

  m = await client.fetchMarket(pda);
  const after = marketState(m);
  const mint = side === "yes" ? client.yesMint(pda) : client.noMint(pda);
  const bal = await tokenBalance(connection, mint, builder.publicKey);
  console.log(`bought ${side.toUpperCase()} with ${amountUsdc} mUSDC · position now ${bal} ${side.toUpperCase()} · YES price after ${(after.price * 100).toFixed(2)}%`);
}

main().catch(e => { console.error(e); process.exit(1); });
