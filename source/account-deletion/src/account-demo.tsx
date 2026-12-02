import { createContext, useContext, useState, type PropsWithChildren } from "react";
import { useAccountSession } from "./account-session";

type AccountDemo = {
  creatorOpened: boolean;
  expiresAt: number | null;
  unusedVouchers: number;
  setCreatorOpened: (opened: boolean) => void;
  setMemberActive: (active: boolean) => void;
};
const Context = createContext<AccountDemo | null>(null);

export function AccountDemoProvider({ children }: PropsWithChildren) {
  const { phase } = useAccountSession();
  const [creatorOpened, setCreatorOpened] = useState(() => new URLSearchParams(location.search).get("creator") === "open");
  const [expiresAt, setExpiresAt] = useState<number | null>(() => new URLSearchParams(location.search).get("member") === "active" ? Date.now() + 30 * 86400000 : null);
  const original = phase === "original";
  return <Context.Provider value={{
    creatorOpened: original && creatorOpened,
    expiresAt: original ? expiresAt : null,
    unusedVouchers: original ? 8 : 0,
    setCreatorOpened,
    setMemberActive: active => setExpiresAt(active ? Date.now() + 30 * 86400000 : null),
  }}>{children}</Context.Provider>;
}

export function useAccountDemo() {
  const value = useContext(Context);
  if (!value) throw new Error("AccountDemoProvider is required");
  return value;
}

export function accountDateLabel(value: number | null) {
  return value ? new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" }).format(value).replaceAll("/", ".") : "";
}
