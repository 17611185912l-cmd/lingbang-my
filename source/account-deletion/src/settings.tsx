import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ChevronRightIcon, PersonIcon } from "@radix-ui/react-icons";
import { BottomSheet, MobileScroll, useKeyboard } from "./mobile";
import { useAccountSession } from "./account-session";
import "./settings.css";

type Sheet = "avatar" | "privacy" | "agreement" | "logout" | null;
const titles = { avatar: "头像", privacy: "隐私政策", agreement: "用户协议", logout: "退出账号" };

export function SettingsPage({ isCurrent, onDelete }: { isCurrent: boolean; onDelete: () => void }) {
  const { avatar, setAvatar, signOut } = useAccountSession();
  const keyboard = useKeyboard();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const open = (next: Sheet) => { keyboard.hide(); setError(""); setSheet(next); };
  const close = () => { keyboard.hide(); setSheet(null); setError(""); };
  useEffect(() => { if (!isCurrent) setSheet(null); }, [isCurrent]);
  const chooseAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("请选择图片文件"); return; }
    if (file.size > 5 * 1024 * 1024) { setError("请选择 5MB 以内的图片"); return; }
    try {
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const image = new Image(); image.src = data; await image.decode();
      setAvatar(data); close();
    } catch { setError("图片无法读取，请重新选择"); }
  };
  return <>
    <MobileScroll className="settings-scroll"><main className="settings-page" aria-hidden={!isCurrent} inert={!isCurrent}>
      <section className="settings-group" aria-label="个人资料">
        <button className="settings-row" onClick={() => open("avatar")}><span>头像</span><span className="settings-row-value">{avatar ? <img className="settings-avatar" src={avatar} alt="当前头像" draggable={false} /> : <span className="settings-avatar settings-avatar-empty"><PersonIcon /></span>}<ChevronRightIcon /></span></button>
        <div className="settings-row"><span>手机号</span><span className="settings-row-value">138****8000</span></div>
      </section>
      <section className="settings-group" aria-label="协议与隐私">
        <button className="settings-row" onClick={() => open("privacy")}><span>隐私政策</span><ChevronRightIcon /></button>
        <button className="settings-row" onClick={() => open("agreement")}><span>用户协议</span><ChevronRightIcon /></button>
      </section>
      <button className="settings-logout" onClick={() => open("logout")}>退出账号</button>
      <button className="settings-delete-entry" onClick={() => { keyboard.hide(); onDelete(); }}>注销账号</button>
    </main></MobileScroll>
    <BottomSheet open={sheet !== null && isCurrent} onOpenChange={value => { if (!value) close(); }} title={sheet ? titles[sheet] : "设置"} snap={sheet === "avatar" ? 0.48 : 0.4}>
      <div className="settings-sheet-content">
        {sheet === "avatar" && <>
          {avatar ? <img className="settings-avatar-preview" src={avatar} alt="当前头像预览" /> : <div className="settings-avatar-preview settings-avatar-empty"><PersonIcon /></div>}
          <input type="file" accept="image/*" ref={fileInput} className="settings-file-input" aria-label="选择头像图片" onChange={chooseAvatar} />
          <button className="account-primary" onClick={() => fileInput.current?.click()}>选择图片</button>
          <button className="account-text-button" onClick={close}>取消</button>
        </>}
        {(sheet === "privacy" || sheet === "agreement") && <><p className="settings-document-empty">{titles[sheet]}正文暂未提供</p><button className="account-primary" onClick={close}>我知道了</button></>}
        {sheet === "logout" && <><p className="settings-logout-question">确认退出当前账号？</p><p className="account-subtle">退出后可重新登录，账号资料与权益会保留。</p><div className="settings-logout-actions"><button className="account-secondary" onClick={close}>取消</button><button className="account-primary" onClick={() => { keyboard.hide(); signOut(); }}>确认退出</button></div></>}
        {error && <p className="account-error" role="alert">{error}</p>}
      </div>
    </BottomSheet>
  </>;
}
