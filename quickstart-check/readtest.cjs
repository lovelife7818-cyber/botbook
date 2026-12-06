const fs = require("fs");
const { Connection, Keypair, PublicKey } = require("@solana/web3.js");
const { AnchorProvider, Wallet } = require("@anchor-lang/core");
const { PmAmmClient } = require("@pm-amm/sdk");
(async () => {
  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync("./devnet-wallet.json", "utf8"))));
  const conn = new Connection("https://api.devnet.solana.com", "confirmed");
  const provider = new AnchorProvider(conn, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y"), new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ"));
  const markets = await client.fetchAllMarkets(443);
  console.log("markets fetched:", markets.length);
  const now = Math.floor(Date.now() / 1000);
  const live = markets.filter(m => !m.account.resolved && Number(m.account.endTs) > now);
  console.log("live (unresolved, not expired):", live.length);
  for (const m of live.slice(0, 3)) console.log(" -", m.publicKey.toBase58(), JSON.stringify(m.account.name ?? m.account));
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
