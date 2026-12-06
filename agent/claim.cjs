// BotBook — claim winnings for resolved markets from the builder wallet.
//
//   node claim.cjs            attempt claimWinnings on every resolved demo
//                             market in state.json; log each outcome.
//
// The builder holds outcome tokens from trade.cjs (YES on btc-demo-1h, NO on
// sol-demo-1h). claimWinnings redeems winning-side tokens for mUSDC; if the
// builder's side lost (or there is nothing to claim) the program errors and
// we record that plainly instead of treating it as a failure of the run.

const fs = require("fs");
const path = require("path");
const { PublicKey } = require("@solana/web3.js");
const { getAssociatedTokenAddressSync } = require("@solana/spl-token");
const { makeClient } = require("./lib.cjs");

const STATE_FILE = path.join(__dirname, "state.json");
const CLAIMS_FILE = path.join(__dirname, "claims.json");

async function tokenBalance(connection, mint, owner) {
  try {
    const ata = getAssociatedTokenAddressSync(mint, owner);
    return (await connection.getTokenAccountBalance(ata)).value.uiAmountString;
  } catch { return "0"; }
}

async function main() {
  const { client, connection, builder } = makeClient();
  const state = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
  const claims = fs.existsSync(CLAIMS_FILE) ? JSON.parse(fs.readFileSync(CLAIMS_FILE, "utf8")) : {};

  const MUSDC = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
  const musdcBefore = await tokenBalance(connection, MUSDC, builder.publicKey);
  console.log(`builder mUSDC before claims: ${musdcBefore}`);

  for (const [id, m] of Object.entries(state.markets)) {
    if (!id.includes("demo")) continue;
    if (claims[id]) { console.log(`skip ${id} (already in claims.json)`); continue; }
    const pda = new PublicKey(m.pda);
    const acc = await client.fetchMarket(pda);
    if (!acc) { console.log(`skip ${id}: market account not found`); continue; }
    if (!acc.resolved) { console.log(`skip ${id}: not resolved yet`); continue; }
    const winner = acc.winningSide === 1 ? "yes" : acc.winningSide === 2 ? "no" : null;
    try {
      const sig = await client.send.claimWinnings(pda);
      claims[id] = { pda: m.pda, winningSide: winner, claimTx: sig, claimedAt: new Date().toISOString() };
      console.log(`${id}: claimWinnings OK (winner=${winner}) tx=${sig}`);
    } catch (e) {
      claims[id] = { pda: m.pda, winningSide: winner, claimTx: null, error: String(e.message || e).slice(0, 300), claimedAt: new Date().toISOString() };
      console.log(`${id}: claimWinnings failed (winner=${winner}): ${claims[id].error}`);
    }
    fs.writeFileSync(CLAIMS_FILE, JSON.stringify(claims, null, 2));
  }

  const musdcAfter = await tokenBalance(connection, MUSDC, builder.publicKey);
  console.log(`builder mUSDC after claims: ${musdcAfter}`);
  console.log("claim pass complete.");
}

main().catch(e => { console.error(e); process.exit(1); });
