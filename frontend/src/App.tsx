import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC, formatDistanceToNow, shortAddr } from "./utils";
import { parseEther, keccak256, toBytes } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "lock", type: "function", stateMutability: "payable", inputs: [{ name: "riddle", type: "string" }, { name: "hint", type: "string" }, { name: "answerHash", type: "bytes32" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "solve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "answer", type: "string" }], outputs: [] },
  { name: "getVault", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "address" }, { name: "", type: "string" }, { name: "", type: "string" }, { name: "", type: "uint256" }, { name: "", type: "address" }, { name: "", type: "bool" }, { name: "", type: "uint256" }, { name: "", type: "uint256" }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "ids", type: "uint256[]" }] },
  { name: "totalVaults", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#a78bfa";

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"solve" | "lock">("solve");
  const [vaultId, setVaultId] = useState("");
  const [answer, setAnswer] = useState("");
  const [riddle, setRiddle] = useState("");
  const [hint, setHint] = useState("");
  const [secretAnswer, setSecretAnswer] = useState("");
  const [reward, setReward] = useState("0.01");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [msg, setMsg] = useState<string | null>(null);

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalVaults" });
  const { data: recentIds } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(10)] });
  const { data: vault } = useReadContract({ address: ADDR, abi: ABI, functionName: "getVault", args: vaultId ? [BigInt(vaultId)] : undefined, query: { enabled: !!vaultId } });

  useEffect(() => { if (isSuccess) { refetch(); setRiddle(""); setHint(""); setSecretAnswer(""); setTxHash(undefined); setMsg("✅ Riddle vault created!"); } }, [isSuccess]);

  const ids = (recentIds as bigint[]) ?? [];
  const v = vault as any;

  const doLock = () => {
    const hash = keccak256(toBytes(secretAnswer)) as `0x${string}`;
    writeContract({ address: ADDR, abi: ABI, functionName: "lock", args: [riddle, hint, hash], value: parseEther(reward) }, { onSuccess: h => setTxHash(h) });
  };

  const doSolve = () => {
    if (!vaultId) return;
    writeContract({ address: ADDR, abi: ABI, functionName: "solve", args: [BigInt(vaultId), answer] }, {
      onSuccess: h => setTxHash(h),
      onError: () => setMsg("❌ Wrong answer! Try again.")
    });
  };

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔐 RiddleVault</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} riddles locked</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["solve", "lock"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "solve" ? "🧩 Solve Riddles" : "🔒 Lock New Riddle"}
            </button>
          ))}
        </div>

        {tab === "solve" && (
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
              {ids.map(id => (
                <button key={id.toString()} onClick={() => { setVaultId(id.toString()); setMsg(null); setAnswer(""); }} style={{ padding: "4px 10px", background: vaultId === id.toString() ? ACCENT : "#1e293b", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12 }}>#{id.toString()}</button>
              ))}
            </div>
            <input value={vaultId} onChange={e => { setVaultId(e.target.value); setMsg(null); }} placeholder="Enter vault ID..." type="number" style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 12 }} />
            {v && (
              <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                  <span style={{ fontSize: 12, color: v[5] ? "#4ade80" : ACCENT, fontWeight: 700 }}>{v[5] ? "✅ Solved" : "🔐 Open"}</span>
                  <span style={{ fontSize: 12, color: ACCENT, fontWeight: 700 }}>{formatUSDC(v[3])} USDC Reward</span>
                </div>
                <div style={{ fontSize: 16, color: "#e2e8f0", marginBottom: 10, lineHeight: 1.6, fontStyle: "italic" }}>"{v[1]}"</div>
                {v[2] && <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 8 }}>💡 Hint: {v[2]}</div>}
                <div style={{ fontSize: 11, color: "#475569", marginBottom: 12 }}>By {shortAddr(v[0])} • {v[6].toString()} attempts • {formatDistanceToNow(Number(v[7]))}</div>
                {v[5] ? (
                  <div style={{ color: "#4ade80", fontSize: 13 }}>Solved by {shortAddr(v[4])}</div>
                ) : address && v[0].toLowerCase() !== address.toLowerCase() ? (
                  <div style={{ display: "flex", gap: 8 }}>
                    <input value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Your answer..." onKeyDown={e => e.key === "Enter" && doSolve()} style={{ flex: 1, background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13 }} />
                    <button onClick={doSolve} disabled={!answer || isPending} style={{ padding: "9px 18px", background: ACCENT, color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 13 }}>Solve!</button>
                  </div>
                ) : !address ? <div style={{ color: "#64748b" }}>Connect wallet to solve</div> : <div style={{ color: "#64748b" }}>This is your riddle</div>}
                {msg && <div style={{ marginTop: 10, fontSize: 13, color: msg.includes("✅") ? "#4ade80" : "#ef4444" }}>{msg}</div>}
              </div>
            )}
          </div>
        )}

        {tab === "lock" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <textarea value={riddle} onChange={e => setRiddle(e.target.value)} placeholder="Write your riddle question..." rows={3} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 10 }} />
                <input value={hint} onChange={e => setHint(e.target.value)} placeholder="Optional hint..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <input value={secretAnswer} onChange={e => setSecretAnswer(e.target.value)} placeholder="Secret answer (hashed, case-sensitive)" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Reward (USDC)</div>
                  <input value={reward} onChange={e => setReward(e.target.value)} type="number" step="0.001" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                {msg && <div style={{ marginBottom: 10, color: "#4ade80", fontSize: 13 }}>{msg}</div>}
                <button onClick={doLock} disabled={!riddle || !secretAnswer || isPending} style={{ width: "100%", padding: 12, background: riddle && secretAnswer ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: riddle && secretAnswer ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Locking..." : `🔒 Lock ${reward} USDC`}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
