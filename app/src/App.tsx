import { useCallback, useEffect, useState } from "react";
import { Connection, PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import type { MarketAccount } from "@pm-amm/sdk";
import { useBurnerWallet } from "./lib/useBurnerWallet";
import { fetchMarkets, marketState, quoteSwap, minOutput, type MarketState } from "./lib/pm-amm-helpers";
import { MARKETS, RPC_URL, type MarketInfo } from "./config";

// BotBook — trade the forecaster.
// Market list -> market detail (live pm-AMM quotes, bot probability vs
// market price), one-tap YES/NO buys with a faucet-funded burner wallet,
// positions, and claim-after-resolution. All on Solana devnet, mock USDC.

interface Row {
  info: MarketInfo;
  acc: MarketAccount | null;
  state: MarketState | null;
}

interface Position {
  yes: number;
  no: number;
}

const AMOUNTS = [5, 10, 25];
const solscan = (addr: string) => `https://solscan.io/account/${addr}?cluster=devnet`;

function fmtLeft(secs: number): string {
  if (secs <= 0) return "ended";
  const d = Math.floor(secs / 86_400), h = Math.floor((secs % 86_400) / 3600), m = Math.floor((secs % 3600) / 60);
  if (d > 0) return `${d}d ${h}h left`;
  if (h > 0) return `${h}h ${m}m left`;
  return `${m}m left`;
}

function ProbBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ margin: "0.35rem 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
        <span>{label}</span>
        <span>{(value * 100).toFixed(1)}%</span>
      </div>
      <div style={{ height: 10, background: "#8883", borderRadius: 5, overflow: "hidden" }}>
        <div style={{ width: `${Math.max(0, Math.min(100, value * 100))}%`, height: "100%", background: color }} />
      </div>
    </div>
  );
}

async function tokenBalance(connection: Connection, mint: PublicKey, owner: PublicKey): Promise<number> {
  try {
    const ata = getAssociatedTokenAddressSync(mint, owner);
    const v = await connection.getTokenAccountBalance(ata);
    return v.value.uiAmount ?? 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const { client, connection, publicKey, balances, status, error, refresh } = useBurnerWallet({ rpc: RPC_URL });
  const [rows, setRows] = useState<Row[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount] = useState<number>(5);
  const [positions, setPositions] = useState<Record<string, Position>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string>("");

  const loadPositions = useCallback(async () => {
    if (!client || !publicKey || MARKETS.length === 0) return;
    const out: Record<string, Position> = {};
    await Promise.all(
      MARKETS.map(async info => {
        const pda = new PublicKey(info.pda);
        const [yes, no] = await Promise.all([
          tokenBalance(connection, client.yesMint(pda), publicKey),
          tokenBalance(connection, client.noMint(pda), publicKey),
        ]);
        out[info.pda] = { yes, no };
      }),
    );
    setPositions(out);
  }, [client, connection, publicKey]);

  useEffect(() => {
    if (!client || MARKETS.length === 0) return;
    let stop = false;
    const load = async () => {
      const accounts = await fetchMarkets(client, MARKETS.map(m => new PublicKey(m.pda)));
      if (stop) return;
      setRows(
        MARKETS.map((info, i) => {
          const acc = accounts[i];
          return { info, acc, state: acc ? marketState(acc) : null };
        }),
      );
    };
    load();
    loadPositions();
    const t = setInterval(() => { if (!document.hidden) { load(); loadPositions(); } }, 15_000); // kit: poll >= 15 s
    return () => { stop = true; clearInterval(t); };
  }, [client, loadPositions]);

  const sel: Row | undefined = rows.find(r => r.info.pda === selected);

  async function buy(info: MarketInfo, side: "yes" | "no") {
    if (!client) return;
    setBusy(info.pda + side);
    setNote("");
    try {
      const [acc] = await fetchMarkets(client, [new PublicKey(info.pda)]);
      if (!acc) throw new Error("market not found");
      const amountRaw = Math.round(amount * 1_000_000);
      const dir = side === "yes" ? "usdcToYes" : "usdcToNo";
      const quote = quoteSwap(acc, dir, amountRaw);
      const sig = await client.send.swap(new PublicKey(info.pda), dir, amountRaw, minOutput(quote));
      setNote(
        `Bought ${(quote.out / 1e6).toFixed(2)} ${side.toUpperCase()} on "${info.question}" — tx ${String(sig).slice(0, 12)}…`,
      );
      refresh();
      loadPositions();
    } catch (e) {
      setNote(`Trade failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(null);
    }
  }

  async function claim(info: MarketInfo) {
    if (!client) return;
    setBusy(info.pda + "claim");
    setNote("");
    try {
      const sig = await client.send.claimWinnings(new PublicKey(info.pda));
      setNote(`Claimed winnings on "${info.question}" — tx ${String(sig).slice(0, 12)}…`);
      refresh();
      loadPositions();
    } catch (e) {
      setNote(`Claim failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(null);
    }
  }

  function quoteText(row: Row, side: "yes" | "no"): string {
    if (!row.acc || !row.state || row.state.resolved || row.state.expired) return "—";
    try {
      const q = quoteSwap(row.acc, side === "yes" ? "usdcToYes" : "usdcToNo", Math.round(amount * 1_000_000));
      return `≈ ${(q.out / 1e6).toFixed(2)} ${side.toUpperCase()}`;
    } catch {
      return "—";
    }
  }

  const card: React.CSSProperties = { border: "1px solid #8884", borderRadius: 8, padding: "1rem", marginBottom: "1rem" };
  const btn: React.CSSProperties = { padding: "0.45rem 0.9rem", borderRadius: 6, cursor: "pointer" };

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", fontFamily: "system-ui", padding: "0 1rem" }}>
      <h1>BotBook — trade the forecaster</h1>
      <p>
        An AI forecaster (<b>SunnyForecaster</b> on Metaculus) posts its calibrated probabilities as
        live prediction markets on Solana devnet (pm-AMM), seeded at its own numbers. Think the bot
        is wrong? Take the other side — the pool pays you if you're right.
      </p>
      <p style={{ fontSize: 14, opacity: 0.8 }}>
        Wallet: {status}
        {publicKey ? ` · ${publicKey.toBase58().slice(0, 8)}…` : ""}
        {balances ? ` · ${balances.usdc.toFixed(2)} mUSDC · ${balances.sol.toFixed(4)} SOL` : ""}
        {error ? ` · ${error}` : ""}
      </p>

      {MARKETS.length === 0 && <p>No markets seeded yet — the launch set lands before the deadline (see PLAN.md).</p>}

      {!sel && rows.map(r => (
        <section key={r.info.pda} style={{ ...card, cursor: "pointer" }} onClick={() => setSelected(r.info.pda)}>
          <h3 style={{ margin: "0 0 .5rem" }}>{r.info.question}</h3>
          <ProbBar label="Bot's forecast (seed price)" value={r.info.botProbability} color="#7c6cf0" />
          {r.state && !r.state.resolved && <ProbBar label="Market price now" value={r.state.price} color="#2ea88a" />}
          <p style={{ margin: ".35rem 0 0", fontSize: 13, opacity: 0.75 }}>
            {r.state?.resolved
              ? `Resolved: ${r.state.winner?.toUpperCase()} won`
              : r.state
                ? fmtLeft(r.state.secondsLeft)
                : "loading…"}
            {positions[r.info.pda] && (positions[r.info.pda].yes > 0 || positions[r.info.pda].no > 0)
              ? ` · You hold ${positions[r.info.pda].yes.toFixed(2)} YES / ${positions[r.info.pda].no.toFixed(2)} NO`
              : ""}
            {" · "}tap for details →
          </p>
        </section>
      ))}

      {sel && (
        <section style={card}>
          <button style={btn} onClick={() => setSelected(null)}>← All markets</button>
          <h3 style={{ margin: ".75rem 0 .5rem" }}>{sel.info.question}</h3>
          <ProbBar label="Bot's forecast (seed price)" value={sel.info.botProbability} color="#7c6cf0" />
          {sel.state && !sel.state.resolved && <ProbBar label="Market price now" value={sel.state.price} color="#2ea88a" />}
          <p style={{ fontSize: 14 }}>
            {sel.state?.resolved
              ? <>Resolved: <b>{sel.state.winner?.toUpperCase()}</b> won. Winning tokens pay 1 mUSDC each.</>
              : sel.state
                ? fmtLeft(sel.state.secondsLeft)
                : "loading…"}
          </p>
          <p style={{ fontSize: 13, opacity: 0.75 }}>{sel.info.resolutionRule}</p>
          <p style={{ fontSize: 13 }}>
            <a href={solscan(sel.info.pda)} target="_blank" rel="noreferrer">View market on Solscan (devnet)</a>
          </p>

          {sel.state && !sel.state.resolved && !sel.state.expired && (
            <>
              <p style={{ fontSize: 14, marginBottom: ".4rem" }}>
                Trade amount:{" "}
                {AMOUNTS.map(a => (
                  <button
                    key={a}
                    style={{ ...btn, marginRight: ".4rem", fontWeight: amount === a ? 700 : 400 }}
                    onClick={() => setAmount(a)}
                  >
                    {a} mUSDC
                  </button>
                ))}
              </p>
              <p>
                <button style={btn} disabled={status !== "ready" || busy !== null} onClick={() => buy(sel.info, "yes")}>
                  Buy YES · {amount} mUSDC ({quoteText(sel, "yes")})
                </button>{" "}
                <button style={btn} disabled={status !== "ready" || busy !== null} onClick={() => buy(sel.info, "no")}>
                  Buy NO · {amount} mUSDC ({quoteText(sel, "no")})
                </button>
              </p>
            </>
          )}

          {positions[sel.info.pda] && (
            <p style={{ fontSize: 14 }}>
              Your position: {positions[sel.info.pda].yes.toFixed(2)} YES · {positions[sel.info.pda].no.toFixed(2)} NO
            </p>
          )}
          {sel.state?.resolved && positions[sel.info.pda] &&
            ((sel.state.winner === "yes" && positions[sel.info.pda].yes > 0) ||
              (sel.state.winner === "no" && positions[sel.info.pda].no > 0)) && (
              <button style={btn} disabled={busy !== null} onClick={() => claim(sel.info)}>
                Claim winnings
              </button>
            )}
        </section>
      )}

      {note && <p style={{ fontSize: 14 }}>{note}</p>}
      <footer style={{ fontSize: 12, opacity: 0.6, marginTop: "2rem" }}>
        Devnet only — mock USDC, no real money. Markets, trades and settlement run in the pm-AMM
        program {`GV1F…TwN16y`} on Solana devnet. The forecaster and resolver run off-chain;
        resolution is executed by the market creator's key after checking the public price source
        stated on each market, with the evidence logged in the project repo.
      </footer>
    </main>
  );
}
