import { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FileTextIcon, ChevronLeftIcon } from "@radix-ui/react-icons";
import { FlowStack, MobileScroll, useKeyboard, type FlowControls, type FlowScreen } from "./mobile";
import { MemberCenter, MembershipProvider, ProfileMembershipEntry, ProfileMembershipStatus, useMembership, dateLabel } from "./membership";
import { InvitationProvider, PromotionCenter, PromotionEntry } from "./invitations";
import { VoucherHistory } from "./vouchers";
import { CreatorApplication, CreatorApplicationProvider } from "./creator-application";
import { PrototypeGuideProvider } from "./prototype-guide";
import { useGuideScene } from "./prototype-guide-context";
import { personalArtwork, type PersonalSectionImage } from "./personal-artwork";
import { CreatorCenter, CreatorEntry, CreatorMemberDetail, CreatorProvider, type CreatorTarget } from "./creator-center";

// Preview state only; applying for affiliation does not activate this state.
const CreatorPreviewContext = createContext(false);
const sections: { image: PersonalSectionImage; label: string; title?: string }[] = [
  { image: 'services', title: '我的服务', label: '我的服务：我的需求，我的订单，我的收藏' },
  { image: 'creator', title: '创客中心', label: '创客中心，加入团队，解锁更多收益；申请加盟' },
  { image: 'settings', label: '修改资料，帮助中心，联系客服，清除缓存，关于领榜' },
  { image: 'logout', label: '退出登录' },
];
function Navigation({ title, onBack }: { title?: string; onBack?: () => void }) {
  return <div className={`wechat-navigation${title ? " member-navigation" : ""}`} aria-label={title ?? "个人中心"}>
    {onBack && <button className="member-back" onClick={onBack} aria-label="返回上一页"><ChevronLeftIcon /></button>}
    {title ? <h1 className="page-title member-page-title">{title}</h1> : <img className="page-title" {...personalArtwork.pageTitle} alt="个人中心" draggable={false} />}
    <img className="wechat-capsule" {...personalArtwork.capsule} alt="微信小程序胶囊" draggable={false} />
  </div>;
}
function BottomNavigation() {
  return <nav className="bottom-navigation" aria-label="首页，订单，消息，我的；我的已选中">
    <img {...personalArtwork.bottomTabs} alt="" aria-hidden="true" draggable={false} />
    <div className="bottom-order-item" aria-hidden="true"><FileTextIcon className="bottom-order-icon" /><span>订单</span></div>
  </nav>;
}
const membershipScreen: FlowScreen = {
  id: "membership", headerHeight: 44,
  header: (flow) => <Navigation title="会员中心" onBack={() => flow.canGoBack ? flow.pop() : flow.replace(homeScreen)} />,
  render: flow => <MembershipPage flow={flow} />,
};
function MembershipPage({ flow }: { flow: FlowControls }) {
  const opened = useContext(CreatorPreviewContext);
  const { membership } = useMembership();
  const isCurrent = flow.current.id === "membership";
  const active = membership.status === "active";
  const { pop } = flow;
  useEffect(() => {
    if (active && isCurrent) pop();
  }, [active, isCurrent, pop]);
  if (active) return null;
  return <MemberCenter onRewards={() => flow.push(createCenterScreen({ tab: "rewards", reward: "membership" }, opened))} isCurrent={isCurrent} />;
}
function CenterPage({ flow, target, creatorMode }: { flow: FlowControls; target: CreatorTarget; creatorMode: boolean }) {
  const isCurrent = flow.current.id === "promotion";
  return creatorMode ? <CreatorCenter target={target} isCurrent={isCurrent} onMember={id => flow.push(createMemberScreen(id))} onVoucherHistory={() => flow.push(voucherHistoryScreen)} /> : <PromotionCenter initialTab={target.tab === "rewards" ? "rewards" : "users"} isCurrent={isCurrent} onVoucherHistory={() => flow.push(voucherHistoryScreen)} />;
}
function createMemberScreen(id: string): FlowScreen {
  return { id: `creator-member-${id}`, headerHeight: 44, header: flow => <Navigation title="成员详情" onBack={flow.pop} />, render: flow => <CreatorMemberDetail memberId={id} isCurrent={flow.current.id === `creator-member-${id}`} /> };
}
function createCenterScreen(target: CreatorTarget = {}, creatorMode = false): FlowScreen {
  return {
    id: "promotion", headerHeight: 44,
    header: flow => <Navigation title={creatorMode ? "创客中心" : "推广中心"} onBack={() => flow.canGoBack ? flow.pop() : flow.replace(homeScreen)} />,
    render: flow => <CenterPage flow={flow} target={target} creatorMode={creatorMode} />,
  };
}
const promotionScreen = createCenterScreen({ tab: "team" });
const rewardsScreen = createCenterScreen({ tab: "rewards", reward: "membership" });
const voucherHistoryScreen: FlowScreen = {
  id: "voucher-history", headerHeight: 44,
  header: (flow) => <Navigation title="历史抵用券" onBack={() => flow.canGoBack ? flow.pop() : flow.replace(rewardsScreen)} />,
  render: (flow) => <VoucherHistory isCurrent={flow.current.id === "voucher-history"} />,
};
const creatorApplicationScreen: FlowScreen = {
  id: "creator-application", headerHeight: 44,
  header: (flow) => <Navigation title="申请加盟" onBack={() => flow.pop()} />,
  render: (flow) => <CreatorApplication isCurrent={flow.current.id === "creator-application"} onBack={() => flow.pop()} />,
};
const homeScreen: FlowScreen = {
  id: "personal", headerHeight: 44, footerHeight: 96,
  header: () => <Navigation />,
  footer: () => <BottomNavigation />,
  render: (flow) => <PersonalHome flow={flow} />,
};
function PersonalHome({ flow }: { flow: FlowControls }) {
  const creatorOpened = useContext(CreatorPreviewContext);
  const { membership } = useMembership();
  useGuideScene(creatorOpened ? "personal-open" : "personal-closed", flow.current.id === "personal", { 会员状态: membership.status, 有效期: dateLabel(membership.expiresAt) || "未开通", 创客状态: creatorOpened ? "已开通（演示）" : "未开通", 底部导航: "我的已选中" });
  return <><MobileScroll className="personal-scroll">
    <main className="personal-content" aria-hidden={flow.current.id !== "personal"} inert={flow.current.id !== "personal"}>
      <section className="source-section source-profile" style={{ aspectRatio: "375 / 88" }} aria-label="唐小小，家长">
        <img {...personalArtwork.profile} alt="唐小小，家长；邀请码，切换" draggable={false} />
        <ProfileMembershipStatus />
      </section>
      <ProfileMembershipEntry onOpen={() => flow.push(membershipScreen)} />
      {creatorOpened ? <CreatorEntry onOpen={target => flow.push(createCenterScreen(target, true))} /> : <PromotionEntry onOpen={() => flow.push(promotionScreen)} onUsers={() => flow.push(promotionScreen)} onRewards={() => flow.push(rewardsScreen)} />}
      {sections.filter(section => !creatorOpened || section.image !== "creator").map(({ image, label, title }) => {
        const artwork = personalArtwork[image];
        return <section className={`source-section source-${image}`} style={{ aspectRatio: `${artwork.width} / ${artwork.height}` }} key={image} aria-label={label}>
          {title && <h2 className="personal-card-title source-card-title">{title}</h2>}
          <img {...artwork} alt={label} draggable={false} />
          {image === "creator" && <button className="creator-apply-entry" type="button" aria-label="申请加盟" onClick={() => flow.push(creatorApplicationScreen)} />}
        </section>;
      })}
    </main>
  </MobileScroll>
  </>;
}
function PreviewSwitch({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return <button type="button" className="creator-demo-switch" role="switch" aria-label={`演示${label}开通状态`} aria-checked={checked} onClick={onToggle}>
    <span>{label}</span><span className="creator-demo-state">{checked ? "已开通" : "未开通"}</span><span className="creator-demo-track" aria-hidden="true"><span /></span>
  </button>;
}

function PreviewControls({ creatorOpened, toggleCreator }: { creatorOpened: boolean; toggleCreator: () => void }) {
  const { membership, togglePreviewMembership } = useMembership();
  const keyboard = useKeyboard();
  return createPortal(<aside className="creator-demo-controls" aria-label="演示设置">
    <span className="creator-demo-label">演示</span>
    <div className="creator-demo-switches">
      <PreviewSwitch label="创客中心" checked={creatorOpened} onToggle={toggleCreator} />
      <PreviewSwitch label="会员" checked={membership.status === "active"} onToggle={() => { keyboard.hide(); togglePreviewMembership(); }} />
    </div>
  </aside>, document.body);
}

function PersonalPrototype() {
  const [creatorOpened, setCreatorOpened] = useState(() => new URLSearchParams(window.location.search).get("creator") === "open");
  const keyboard = useKeyboard();
  const toggleCreator = () => {
    keyboard.hide();
    const next = !creatorOpened;
    const url = new URL(window.location.href);
    url.searchParams.set("creator", next ? "open" : "closed");
    window.history.replaceState(window.history.state, "", url);
    setCreatorOpened(next);
  };
  return <CreatorPreviewContext.Provider value={creatorOpened}>
    <div className="invitation-screen" aria-label="领榜个人中心原型">
      <InvitationProvider>
        <MembershipProvider>
          <PreviewControls creatorOpened={creatorOpened} toggleCreator={toggleCreator} />
          <CreatorProvider><CreatorApplicationProvider><FlowStack initial={homeScreen} /></CreatorApplicationProvider></CreatorProvider>
        </MembershipProvider>
      </InvitationProvider>
    </div>
  </CreatorPreviewContext.Provider>;
}
export default function Prototype() {
  return <PrototypeGuideProvider><PersonalPrototype /></PrototypeGuideProvider>;
}
