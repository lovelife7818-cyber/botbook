// BotBook agent — shared library (CommonJS: @anchor-lang/core is CJS).
//
// IMPORTANT environment note (verified 6 Dec 2026): this VM's egress
// TLS-intercepts WebSocket connections, so web3.js websocket-based
// confirmTransaction() always times out here. patchConfirmViaPolling()
// replaces it with HTTPS polling of getSignatureStatuses, which makes the
// SDK's client.send.* work end-to-end from this box. Judges' browsers are
// unaffected and use the stock flow.

const fs = require("fs");
const path = require("path");
const { Connection, Keypair, PublicKey } = require("@solana/web3.js");
const { AnchorProvider, Wallet } = require("@anchor-lang/core");
const { PmAmmClient } = require("@pm-amm/sdk");

const RPC_URL = process.env.RPC_URL || "https://api.devnet.solana.com";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const MUSDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ"); // devnet mock USDC
const WALLET_FILE = process.env.BUILDER_WALLET || path.join(__dirname, "builder-wallet.json");
const FAUCET_URL = "https://pm-amm-devnet.vercel.app/api/faucet";

const sleep = ms => new Promise(r => setTimeout(r, ms));

function loadBuilderWallet() {
  const secret = JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"));
  return Keypair.fromSecretKey(Uint8Array.from(secret));
}

function patchConfirmViaPolling(connection, { timeoutMs = 90_000, pollMs = 2_000 } = {}) {
  connection.confirmTransaction = async strategy => {
    const signature = typeof strategy === "string" ? strategy : strategy.signature;
    const start = Date.now();
    for (;;) {
      const { value } = await connection.getSignatureStatuses([signature]);
      const st = value && value[0];
      if (st) {
        if (st.err) throw new Error(`tx ${signature} failed on-chain: ${JSON.stringify(st.err)}`);
        if (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized") {
          return { context: { slot: st.slot }, value: { err: null } };
        }
      }
      if (Date.now() - start > timeoutMs) {
        throw new Error(`tx ${signature} not confirmed within ${timeoutMs}ms (polling)`);
      }
      await sleep(pollMs);
    }
  };
  return connection;
}

function makeClient() {
  const kp = loadBuilderWallet();
  const connection = patchConfirmViaPolling(new Connection(RPC_URL, "confirmed"));
  const provider = new AnchorProvider(connection, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, MUSDC_MINT);
  return { client, connection, provider, builder: kp };
}

async function claimFaucet(pubkey) {
  const res = await fetch(FAUCET_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ wallet: pubkey.toBase58() }),
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body }; // 429 = hourly limit; body.sol may be 0 if SOL reserve is dry
}

module.exports = { RPC_URL, PROGRAM_ID, MUSDC_MINT, loadBuilderWallet, makeClient, claimFaucet, sleep };
