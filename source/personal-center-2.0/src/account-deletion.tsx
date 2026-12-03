import { useEffect, useRef, useState } from "react";
import { CheckCircledIcon, ChevronRightIcon, Cross2Icon, ExclamationTriangleIcon, PersonIcon } from "@radix-ui/react-icons";
import { BottomSheet, MobileScroll, useKeyboard } from "./mobile";
import { useMembership, dateLabel } from "./membership";
import { useInvitation } from "./invitation-context";
import { useAccountSession } from "./account-session";
import { useGuideScene } from "./prototype-guide-context";
import { canSubmitDeletion, clearDeletionConditions, deletionBlockers, type DeletionConditions } from "./account-deletion-rules";
import "./account-deletion.css";

const maskedPhone = "138****8000"; // Explicit demo identity, never a submitted phone number.
export function AboutLingbang({ isCurrent, onDelete }: { isCurrent: boolean; onDelete: () => void }) {
  const { phase } = useAccountSession();
  useGuideScene("about", isCurrent, { 账号状态: phase === "deleted" ? "未登录" : "已登录", 注销入口: "关于领榜内" });
  return <MobileScroll><main className="account-page about-page" aria-hidden={!isCurrent} inert={!isCurrent}>
    <div className="about-brand"><h2>领榜</h2><p>版本 2.0</p></div>
    <section className="account-card"><h2 className="account-group-label">账号管理</h2><button className="account-menu-row" disabled={phase === "deleted"} onClick={onDelete}><span>注销账号</span><ChevronRightIcon /></button></section>
    <p className="account-subtle about-caption">{phase === "deleted" ? "登录后可管理你的账号" : "注销前可查看账号权益及待处理事项"}</p>
  </main></MobileScroll>;
}

export function AccountDeletion({ isCurrent, creatorOpened }: { isCurrent: boolean; creatorOpened: boolean }) {
  const { membership } = useMembership();
  const { voucherSummary } = useInvitation();
  const { phase, scenario, completeDeletion } = useAccountSession();
  const keyboard = useKeyboard();
  const [accepted, setAccepted] = useState(false);
  const [sheet, setSheet] = useState<"confirm" | "blocker" | null>(null);
  const [conditions, setConditions] = useState<DeletionConditions>(clearDeletionConditions);
  const [selectedBlocker, setSelectedBlocker] = useState<ReturnType<typeof deletionBlockers>[number] | null>(null);
  const [now, setNow] = useState(Date.now);
  const [submitting, setSubmitting] = useState(false);
  const [unknown, setUnknown] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const active = useRef(isCurrent);
  active.current = isCurrent;
  const timer = useRef<number | undefined>(undefined);
  const blockers = deletionBlockers(conditions);
  const roles = ["家长", ...(creatorOpened ? ["创客"] : [])];
  const membershipValid = membership.status === "active" && membership.expiresAt !== null && membership.expiresAt > now;
  useEffect(() => {
    window.clearTimeout(timer.current); busy.current = false;
    setSubmitting(false);
    setConditions(scenario === "blocked" ? { activeOrders: 1, pendingRefunds: 1, disputes: 1, cashFen: 2000, unsettledFen: 1200, withdrawals: 1, handover: creatorOpened } : clearDeletionConditions);
    setAccepted(false); setSheet(null); setError(""); setUnknown(false);
  }, [scenario, creatorOpened]);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const tick = window.setInterval(refresh, 1000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(tick); window.clearTimeout(timer.current); window.removeEventListener("focus", refresh); };
  }, []);
  useEffect(() => {
    if (isCurrent) return;
    window.clearTimeout(timer.current); busy.current = false;
    setSubmitting(false); setUnknown(false); setSheet(null); setAccepted(false); setError("");
  }, [isCurrent]);
  const scene = unknown ? "deletion-unknown" : submitting ? "deletion-processing" : sheet === "confirm" ? "deletion-confirm" : sheet === "blocker" || blockers.length ? "deletion-blocked" : "deletion-notice";
  useGuideScene(scene, isCurrent, { 注销范围: "整个领榜账号及全部身份", 绑定手机号: maskedPhone, 身份: roles.join("、"), 待处理事项: blockers.length, 会员: membershipValid ? `有效期至${dateLabel(membership.expiresAt)}` : "无有效会员", 可用抵用券: `${voucherSummary.unused}张`, 已确认影响: accepted ? "是" : "否", 反馈: error || "无" }, sheet ? "overlay" : "page");
  const openConfirmation = () => {
    if (!canSubmitDeletion(accepted, conditions)) { setError("账号状态已变化，请重新确认注销条件"); return; }
    keyboard.hide(); setError(""); setSheet("confirm");
  };
  const submit = (retry = false) => {
    if (busy.current) return;
    if (!unknown && !canSubmitDeletion(accepted, conditions)) { setSheet(null); setAccepted(false); setError("账号状态已变化，请重新确认注销条件"); return; }
    busy.current = true; setSubmitting(true); setUnknown(false); setError("");
    timer.current = window.setTimeout(() => {
      busy.current = false; setSubmitting(false);
      if (!active.current) return;
      if (scenario === "changed") { setConditions({ ...clearDeletionConditions, activeOrders: 1 }); setSheet(null); setAccepted(false); setError("新增了待完成订单，请处理后重新确认"); return; }
      if (scenario === "submit-error" && !retry) { setError("注销提交失败，账号和权益未变更，请重试"); return; }
      if (scenario === "unknown" && !retry) { setUnknown(true); return; }
      completeDeletion();
    }, 650);
  };
  const openBlocker = (blocker: ReturnType<typeof deletionBlockers>[number]) => { setSelectedBlocker(blocker); setSheet("blocker"); };
  return <>
    <MobileScroll><main className="account-page deletion-page" aria-hidden={!isCurrent} inert={!isCurrent}>
        <div className="account-intro"><span className="account-eyebrow">账号与隐私</span><h2>注销领榜账号</h2><p>请确认注销范围、剩余权益及待处理事项</p></div>
        <section className="account-card deletion-identity"><div><PersonIcon /><strong>{phase === "new" ? "新用户" : "唐小小"}</strong><span>{maskedPhone}</span></div><p>本次将注销该手机号对应的全部领榜身份</p><div className="account-role-tags">{roles.map(role => <span key={role}>{role}</span>)}</div></section>
        <section className="account-card"><div className="account-card-heading"><h3>注销前检查</h3><span className={blockers.length ? "has-issues" : "checks-clear"}>{blockers.length ? `${blockers.length}项待处理` : "符合注销条件"}</span></div>
          {blockers.length ? <ul className="deletion-blockers">{blockers.map(blocker => <li key={blocker.id}><div><strong>{blocker.title}</strong><p>{blocker.detail}</p></div><button onClick={() => openBlocker(blocker)}>去处理<ChevronRightIcon /></button></li>)}</ul> : <div className="deletion-checks"><p><CheckCircledIcon />无未完成的订单、课程或售后</p><p><CheckCircledIcon />无待结清资金或处理中提现</p><p><CheckCircledIcon />无待交接的业务责任</p></div>}
        </section>
        <section className="account-card"><h3>剩余权益</h3><dl className="deletion-entitlements"><div><dt>会员权益</dt><dd>{membershipValid ? `有效期至 ${dateLabel(membership.expiresAt)}` : "无有效会员"}</dd></div><div><dt>未使用抵用券</dt><dd>{voucherSummary.unused} 张</dd></div></dl><p className="account-subtle">注销完成后，剩余会员权益终止，未使用抵用券失效。</p></section>
        <section className="account-card deletion-consequences"><h3>注销后你将无法</h3><ul><li>使用原账号的家长、老师及创客等身份</li><li>恢复原账号的资料、收藏和剩余权益</li></ul><p>尚未成交的需求将关闭；依法需保留的交易及安全记录，会在必要期限内保存，期满后删除或匿名化。</p><p>同一手机号可重新注册，原账号资料和权益不恢复，也不重复获得新人邀请奖励。</p></section>
        <label className="deletion-consent"><input type="checkbox" checked={accepted} onChange={event => { setAccepted(event.currentTarget.checked); setError(""); }} /><span>我已了解注销影响，并确认处理剩余会员及抵用券权益</span></label>
        {error && <p className="account-error" role="alert">{error}</p>}
        <button className="account-primary" disabled={!accepted || blockers.length > 0} onClick={openConfirmation}>继续注销</button>
        <p className="account-prototype-note">原型演示，不会注销真实账号</p>
    </main></MobileScroll>
    <BottomSheet open={sheet !== null && isCurrent} onOpenChange={open => { if (!open && !submitting && !unknown) { keyboard.hide(); setSheet(null); setError(""); } }} title={sheet === "blocker" ? "处理注销前事项" : unknown ? "正在确认注销结果" : submitting ? "正在注销账号" : "确认注销领榜账号？"} description="注销整个领榜账号及全部身份" snap={0.56}>
      <div className="deletion-sheet">
        {!submitting && !unknown && <button className="deletion-sheet-close" aria-label="关闭注销弹窗" onClick={() => { setSheet(null); setError(""); }}><Cross2Icon /></button>}
        {sheet === "blocker" && selectedBlocker ? <><h3>{selectedBlocker.title}</h3><p>{selectedBlocker.detail}</p><p className="account-subtle">处理入口：{selectedBlocker.destination}</p><p className="account-prototype-note">当前仅演示处理完成后的校验变化，不执行真实订单或资金操作。</p><button className="account-primary" onClick={() => { setConditions(current => ({ ...current, [selectedBlocker.id]: selectedBlocker.id === "handover" ? false : 0 })); setAccepted(false); setSheet(null); }}>模拟处理完成</button><button className="account-text-button" onClick={() => setSheet(null)}>暂不处理</button></> : submitting ? <div className="deletion-processing" role="status"><span className="account-spinner" /><h3>正在处理，请稍候</h3><p>完成后会显示注销结果，请勿重复提交。</p></div> : unknown ? <div role="status"><ExclamationTriangleIcon className="deletion-warning-icon" /><h3>注销结果尚未确认</h3><p>当前无法确认处理结果，请查询后再继续。</p><button className="account-primary" onClick={() => submit(true)}>查询注销结果</button><p className="account-prototype-note">演示查询会返回注销成功，不会再次发送注销请求。</p></div> : <><ExclamationTriangleIcon className="deletion-warning-icon" /><p>将注销手机号 <strong>{maskedPhone}</strong> 对应的全部领榜身份。</p><div className="deletion-final-impact"><p>账号资料及剩余权益无法恢复</p><p>{membershipValid ? "有效会员权益将终止；" : ""}{voucherSummary.unused} 张未使用抵用券将失效</p></div>{error && <p className="account-error" role="alert">{error}</p>}<div className="deletion-final-actions"><button className="account-secondary" onClick={() => { setSheet(null); setError(""); }}>暂不注销</button><button className="account-danger" onClick={() => submit(Boolean(error))}>{error ? "重试注销" : "确认注销"}</button></div><p className="account-prototype-note">仅演示本地状态变化，不会注销真实账号</p></>}
      </div>
    </BottomSheet>
  </>;
}
export function DeletionResult() {
  const { dismissResult } = useAccountSession();
  useGuideScene("deletion-result", true, { 注销结果: "演示注销完成", 身份: "全部关闭", 登录状态: "未登录" });
  return <MobileScroll><main className="account-page deletion-result"><CheckCircledIcon /><h2>账号已注销</h2><p>原账号全部身份及剩余权益已关闭</p><p className="account-subtle">你可重新注册，原账号资料和权益不会恢复。</p><button className="account-primary" onClick={dismissResult}>返回个人中心</button><p className="account-prototype-note">原型演示，未对真实账号进行注销</p></main></MobileScroll>;
}
export function GuestPersonal({ onAbout, isCurrent }: { onAbout: () => void; isCurrent: boolean }) {
  const { registerAgain } = useAccountSession();
  const [open, setOpen] = useState(false);
  useGuideScene(open ? "guest-registration" : "personal-guest", isCurrent, { 登录状态: "未登录", 原账号: "已注销", 数据: "不展示旧账号资料或资产" }, open ? "overlay" : "page");
  return <><MobileScroll><main className="account-page guest-personal"><div className="guest-profile"><PersonIcon /><h2>未登录</h2><p>登录后查看你的订单和会员权益</p><button className="account-primary" onClick={() => setOpen(true)}>登录 / 注册</button></div><section className="account-card"><button className="account-menu-row" onClick={onAbout}>关于领榜<ChevronRightIcon /></button></section></main></MobileScroll><BottomSheet open={open} onOpenChange={setOpen} title="重新注册领榜" snap={0.44}><div className="deletion-sheet"><p>使用原手机号 {maskedPhone} 重新注册</p><p className="account-subtle">原账号资料和会员、抵用券等权益不恢复，也不会再次触发新人邀请奖励。</p><p className="account-prototype-note">本次仅演示重新注册，不发送注册请求</p><button className="account-primary" onClick={registerAgain}>模拟重新注册</button><button className="account-text-button" onClick={() => setOpen(false)}>暂不注册</button></div></BottomSheet></>;
}
