import { createContext, useContext, useState, type PropsWithChildren } from "react";
export type DeletionScenario = "ready" | "blocked" | "submit-error" | "unknown" | "changed";
type Phase = "original" | "deleted" | "new";
type Session = { phase: Phase; epoch: number; showResult: boolean; scenario: DeletionScenario; setScenario: (value: DeletionScenario) => void; completeDeletion: () => void; dismissResult: () => void; registerAgain: () => void; resetDemo: () => void };
const storageKey = "lingbang-account-deletion-demo-v1";
const Context = createContext<Session | null>(null);
function readPhase(): Phase {
  try { const value = sessionStorage.getItem(storageKey); return value === "deleted" || value === "new" ? value : "original"; } catch { return "original"; }
}
export function AccountSessionProvider({ children }: PropsWithChildren) {
  const [phase, setPhase] = useState<Phase>(readPhase);
  const [epoch, setEpoch] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [scenario, setScenario] = useState<DeletionScenario>("ready");
  const change = (next: Phase, result = false) => {
    try { if (next === "original") sessionStorage.removeItem(storageKey); else sessionStorage.setItem(storageKey, next); } catch { /* Current session still changes if storage is unavailable. */ }
    setPhase(next); setShowResult(result); setEpoch(value => value + 1);
  };
  return <Context.Provider value={{ phase, epoch, showResult, scenario, setScenario, completeDeletion: () => change("deleted", true), dismissResult: () => change("deleted"), registerAgain: () => change("new"), resetDemo: () => { setScenario("ready"); change("original"); } }}>{children}</Context.Provider>;
}
export function useAccountSession() { const value = useContext(Context); if (!value) throw new Error("AccountSessionProvider is required"); return value; }
