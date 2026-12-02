import { useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronLeftIcon } from "@radix-ui/react-icons";
import { FlowStack, useFlow, useKeyboard, type FlowScreen } from "./mobile";
import { AboutLingbang, AccountDeletion, DeletionResult, GuestPersonal } from "./account-deletion";
import { PersonalBottomNavigation, PersonalHome } from "./personal-center";
import { SettingsPage } from "./settings";
import { AccountSessionProvider, useAccountSession, type DeletionScenario } from "./account-session";
import { AccountDemoProvider, useAccountDemo } from "./account-demo";
import { PrototypeGuide, PrototypeGuideProvider, useGuideScene, type GuideScene } from "./prototype-guide";
import "./account-deletion.css";

const guideByScreen: Record<string, GuideScene | undefined> = {
  personal: "personal",
  settings: "settings",
  "deletion-result": "deletion-result",
};

function Navigation({ title, onBack }: { title?: string; onBack?: () => void }) {
  const { current } = useFlow();
  const { phase } = useAccountSession();
  const guideScene = current.id === "personal-guest" && phase === "deleted"
    ? "deleted" : guideByScreen[current.id] ?? "scope";
  useGuideScene(current.id === "account-deletion" ? null : guideScene);

  return <div className="account-navigation" aria-label={title ?? "个人中心"}>
    {onBack && <button className="account-navigation-back" onClick={onBack} aria-label="返回上一页"><ChevronLeftIcon /></button>}
    {title ? <h1>{title}</h1> : <img className="personal-page-title" src="/assets/invitation/page-title.svg" alt="个人中心" draggable={false} />}
    <img src="/assets/invitation/miniprogram-capsule.svg" alt="微信小程序胶囊" draggable={false} />
  </div>;
}
const homeScreen: FlowScreen = {
  id: "personal", headerHeight: 44, footerHeight: 96,
  header: () => <Navigation />,
  footer: () => <PersonalBottomNavigation />,
  render: flow => <PersonalHome isCurrent={flow.current.id === "personal"} onSettings={() => flow.push(settingsScreen)} />,
};
const settingsScreen: FlowScreen = {
  id: "settings", headerHeight: 44,
  header: flow => <Navigation title="设置" onBack={flow.pop} />,
  render: flow => <SettingsPage isCurrent={flow.current.id === "settings"} onDelete={() => flow.push(deletionScreen)} />,
};
const aboutScreen: FlowScreen = {
  id: "about", headerHeight: 44,
  header: flow => <Navigation title="关于领榜" onBack={flow.canGoBack ? flow.pop : () => flow.replace(homeScreen)} />,
  render: flow => <AboutLingbang isCurrent={flow.current.id === "about"} />,
};
const deletionScreen: FlowScreen = {
  id: "account-deletion", headerHeight: 44,
  header: flow => <Navigation title="注销账号" onBack={() => flow.canGoBack ? flow.pop() : flow.replace(settingsScreen)} />,
  render: flow => <AccountDeletion isCurrent={flow.current.id === "account-deletion"} />,
};
const resultScreen: FlowScreen = {
  id: "deletion-result", headerHeight: 44,
  header: () => <Navigation title="注销结果" />,
  render: () => <DeletionResult />,
};
const guestScreen: FlowScreen = {
  id: "personal-guest", headerHeight: 44, footerHeight: 96,
  header: () => <Navigation />,
  footer: () => <PersonalBottomNavigation />,
  render: flow => <GuestPersonal isCurrent={flow.current.id === "personal-guest"} onAbout={() => flow.push(aboutScreen)} />,
};

function DemoControls() {
  const session = useAccountSession();
  const { creatorOpened, expiresAt, setCreatorOpened, setMemberActive } = useAccountDemo();
  const keyboard = useKeyboard();
  useLayoutEffect(() => {
    const phone = document.querySelector<HTMLElement>(".phone-scale-box");
    if (!phone) return;
    const root = document.documentElement;
    const position = () => {
      const bounds = phone.getBoundingClientRect();
      root.style.setProperty("--account-tools-left", `${bounds.right + 16}px`);
      root.style.setProperty("--account-tools-top", `${Math.max(12, bounds.top)}px`);
    };
    const observer = new ResizeObserver(position);
    observer.observe(phone);
    window.addEventListener("resize", position);
    position();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
      root.style.removeProperty("--account-tools-left");
      root.style.removeProperty("--account-tools-top");
    };
  }, []);
  return createPortal(<aside className="account-demo-controls" aria-label="原型工具">
    <details className="account-demo-menu"><summary>注销演示</summary><div>
      <label>演示场景<select aria-label="注销演示场景" value={session.scenario} onChange={event => { keyboard.hide(); session.setScenario(event.currentTarget.value as DeletionScenario); }}>
        {Object.entries({ ready: "符合注销条件", blocked: "订单与资金待处理", "submit-error": "注销提交失败", unknown: "注销结果待确认", changed: "提交时新增订单" }).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label className="account-demo-option"><input type="checkbox" checked={creatorOpened} disabled={session.phase !== "original"} onChange={event => setCreatorOpened(event.currentTarget.checked)} />含创客身份</label>
      <label className="account-demo-option"><input type="checkbox" checked={expiresAt !== null && expiresAt > Date.now()} disabled={session.phase !== "original"} onChange={event => setMemberActive(event.currentTarget.checked)} />有剩余会员权益</label>
      <p>仅模拟账号注销，不影响真实账号</p>
      <button onClick={() => { keyboard.hide(); session.resetDemo(); }}>重置注销演示</button>
    </div></details>
    <PrototypeGuide />
  </aside>, document.body);
}
function DeletionPrototype() {
  const { epoch, phase, showResult, signedOut } = useAccountSession();
  return <AccountDemoProvider key={epoch}>
    <DemoControls />
    <div className="account-screen" aria-label="领榜个人中心与账号注销原型"><FlowStack key={signedOut ? "signed-out" : "signed-in"} initial={showResult ? resultScreen : phase === "deleted" || signedOut ? guestScreen : homeScreen} /></div>
  </AccountDemoProvider>;
}
export default function Prototype() {
  return <AccountSessionProvider><PrototypeGuideProvider><DeletionPrototype /></PrototypeGuideProvider></AccountSessionProvider>;
}
