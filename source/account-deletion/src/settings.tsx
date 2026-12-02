import { useEffect, useState } from "react";
import { ChevronRightIcon } from "@radix-ui/react-icons";
import { BottomSheet, MobileScroll, useKeyboard } from "./mobile";
import { useAccountSession } from "./account-session";
import "./settings.css";

type Sheet = "privacy" | "agreement" | "logout" | null;
const titles = { privacy: "隐私政策", agreement: "用户协议", logout: "退出账号" };

export function SettingsPage({ isCurrent, onDelete }: { isCurrent: boolean; onDelete: () => void }) {
  const { signOut } = useAccountSession();
  const keyboard = useKeyboard();
  const [sheet, setSheet] = useState<Sheet>(null);
  const open = (next: Sheet) => { keyboard.hide(); setSheet(next); };
  const close = () => { keyboard.hide(); setSheet(null); };
  useEffect(() => { if (!isCurrent) setSheet(null); }, [isCurrent]);
  return <>
    <MobileScroll className="settings-scroll"><main className="settings-page" aria-hidden={!isCurrent} inert={!isCurrent}>
      <section className="settings-group" aria-label="个人资料">
        <div className="settings-row"><span>手机号</span><span className="settings-row-value">138****8000</span></div>
      </section>
      <section className="settings-group" aria-label="协议与隐私">
        <button className="settings-row" onClick={() => open("privacy")}><span>隐私政策</span><ChevronRightIcon /></button>
        <button className="settings-row" onClick={() => open("agreement")}><span>用户协议</span><ChevronRightIcon /></button>
      </section>
      <button className="settings-logout" onClick={() => open("logout")}>退出账号</button>
      <button className="settings-delete-entry" onClick={() => { keyboard.hide(); onDelete(); }}>注销账号</button>
    </main></MobileScroll>
    <BottomSheet open={sheet !== null && isCurrent} onOpenChange={value => { if (!value) close(); }} title={sheet ? titles[sheet] : "设置"} snap={0.4}>
      <div className="settings-sheet-content">
        {(sheet === "privacy" || sheet === "agreement") && <><p className="settings-document-empty">{titles[sheet]}正文暂未提供</p><button className="account-primary" onClick={close}>我知道了</button></>}
        {sheet === "logout" && <><p className="settings-logout-question">确认退出当前账号？</p><p className="account-subtle">退出后可重新登录，账号资料与权益会保留。</p><div className="settings-logout-actions"><button className="account-secondary" onClick={close}>取消</button><button className="account-primary" onClick={() => { keyboard.hide(); signOut(); }}>确认退出</button></div></>}
      </div>
    </BottomSheet>
  </>;
}
