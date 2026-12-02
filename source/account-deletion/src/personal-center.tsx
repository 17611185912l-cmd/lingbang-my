import { ChevronRightIcon, FileTextIcon, PersonIcon } from "@radix-ui/react-icons";
import { MobileScroll } from "./mobile";
import { useAccountSession } from "./account-session";
import "./personal-center.css";

const asset = (name: string) => `/assets/invitation/${name}.svg`;

export function PersonalBottomNavigation() {
  return <nav className="bottom-navigation" aria-label="首页，订单，消息，我的；我的已选中">
    <img src={asset("bottom-tabs")} alt="" aria-hidden="true" draggable={false} />
    <div className="bottom-order-item" aria-hidden="true"><FileTextIcon className="bottom-order-icon" /><span>订单</span></div>
  </nav>;
}

export function PersonalHome({ isCurrent, onSettings }: { isCurrent: boolean; onSettings: () => void }) {
  const { phase, nickname, avatar } = useAccountSession();
  const original = phase === "original";
  // Restore the source's parent view with membership and creator access unopened.
  // Re-registration still clears the old identity and demo totals.
  const stats = [["邀请人数", original ? 12 : 0, "人"], ["累计会员奖励", original ? 1 : 0, "个月"], ["累计抵用券", original ? 24 : 0, "元"]] as const;
  return <MobileScroll className="personal-scroll"><main className="personal-content" aria-hidden={!isCurrent} inert={!isCurrent}>
    <section className="source-section source-profile" aria-label={`${nickname}，家长`}>
      <img src={asset("profile-actions")} alt="邀请码，切换" draggable={false} />
      <button className="profile-avatar-entry" onClick={onSettings} aria-label="头像，进入设置">{avatar ? <img src={avatar} alt={`${nickname}的头像`} draggable={false} /> : <PersonIcon />}</button>
      <div className="profile-identity"><strong>{nickname}</strong><span>家长</span></div>
      <div className="profile-membership-status"><span>未开通会员</span><span className="profile-member-action">立即开通<ChevronRightIcon /></span></div>
    </section>
    <section className="promotion-entry-section" aria-label="推广中心"><div className="promotion-entry-card">
      <div className="promotion-entry-title"><div className="promotion-entry-heading"><strong className="personal-card-title">推广中心</strong><ChevronRightIcon className="promotion-entry-chevron" aria-hidden="true" /></div></div>
      <dl className="promotion-entry-stats">{stats.map(([label, value, unit]) => <div key={label}><dt>{label}</dt><dd>{value}<small>{unit}</small></dd></div>)}</dl>
    </div></section>
    <section className="personal-invitation-entries" aria-label="邀请好友">{[
      { label: "邀请老师", icon: "/assets/personal-invitations/teacher.png" },
      { label: "邀请家长", icon: "/assets/personal-invitations/parent.png" },
      { label: "邀请合伙人", icon: "/assets/personal-centers/partner.png" },
    ].map(item => <div className="personal-invitation-item" key={item.label}><img src={item.icon} alt="" draggable={false} /><span>{item.label}</span></div>)}</section>
    <section className="source-section source-services" aria-label="我的服务：我的需求，我的订单，我的收藏"><h2 className="personal-card-title source-card-title">我的服务</h2><img src={asset("services")} alt="我的需求，我的订单，我的收藏" draggable={false} /></section>
    <section className="source-section source-creator" aria-label="创客中心，加入团队，解锁更多收益；申请加盟"><h2 className="personal-card-title source-card-title">创客中心</h2><img src={asset("creator")} alt="加入团队，解锁更多收益；申请加盟" draggable={false} /></section>
    <section className="source-section source-settings" aria-label="修改资料，帮助中心，联系客服，清除缓存，关于领榜"><img src={asset("settings")} alt="修改资料，帮助中心，联系客服，清除缓存，关于领榜" draggable={false} /></section>
  </main></MobileScroll>;
}
