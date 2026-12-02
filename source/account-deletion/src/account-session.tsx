import { createContext, useContext, useState, type PropsWithChildren } from "react";
export type DeletionScenario = "ready" | "blocked" | "submit-error" | "unknown" | "changed";
type Phase = "original" | "deleted" | "new";
type Session = { phase: Phase; epoch: number; showResult: boolean; signedOut: boolean; nickname: string; avatar: string | null; setAvatar: (value: string) => void; signOut: () => void; signIn: () => void; scenario: DeletionScenario; setScenario: (value: DeletionScenario) => void; completeDeletion: () => void; dismissResult: () => void; registerAgain: () => void; resetDemo: () => void };
const storageKey = "lingbang-account-deletion-standalone-v1";
const Context = createContext<Session | null>(null);
function readPhase(): Phase {
  try { const value = sessionStorage.getItem(storageKey); return value === "deleted" || value === "new" ? value : "original"; } catch { return "original"; }
}
export function AccountSessionProvider({ children }: PropsWithChildren) {
  const [phase, setPhase] = useState<Phase>(readPhase);
  const [epoch, setEpoch] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [nickname, setNickname] = useState(() => readPhase() === "new" ? "新用户" : "唐小小");
  const [avatar, setAvatar] = useState<string | null>(() => readPhase() === "original" ? "/assets/settings/avatar.png" : null);
  const [scenario, setScenario] = useState<DeletionScenario>("ready");
  const change = (next: Phase, result = false) => {
    try { if (next === "original") sessionStorage.removeItem(storageKey); else sessionStorage.setItem(storageKey, next); } catch { /* Current session still changes if storage is unavailable. */ }
    setPhase(next); setShowResult(result); setEpoch(value => value + 1);
  };
  return <Context.Provider value={{
    phase, epoch, showResult, signedOut, nickname, avatar, setAvatar, scenario, setScenario,
    signOut: () => { setSignedOut(true); setShowResult(false); },
    signIn: () => setSignedOut(false),
    completeDeletion: () => { setNickname(""); setAvatar(null); change("deleted", true); },
    dismissResult: () => change("deleted"),
    registerAgain: () => { setNickname("新用户"); setAvatar(null); setSignedOut(false); change("new"); },
    resetDemo: () => { setScenario("ready"); setNickname("唐小小"); setAvatar("/assets/settings/avatar.png"); setSignedOut(false); change("original"); },
  }}>{children}</Context.Provider>;
}
export function useAccountSession() { const value = useContext(Context); if (!value) throw new Error("AccountSessionProvider is required"); return value; }
