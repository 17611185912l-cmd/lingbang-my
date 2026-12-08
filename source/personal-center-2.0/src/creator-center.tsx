import { createContext, useContext, useEffect, useId, useRef, useState, type PropsWithChildren } from "react";
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, ChevronRightIcon, Cross2Icon, PersonIcon, PlusIcon, ReaderIcon } from "@radix-ui/react-icons";
import { BottomSheet, KeyboardInput, KeyboardTextarea, MobileScroll, useKeyboard } from "./mobile";
import { useInvitation } from "./invitation-context";
import { InvitationCallToAction, InvitationProgress, PromotionRewardsContent } from "./invitations";
import { useGuideScene } from "./prototype-guide-context";
import { cashKindLabels, cashLabel, createCreatorMembers, creatorCashRecords, creatorCashSnapshot, creatorTime, creatorWithdrawals, maskedName, maskedPhone, memberKindLabels, transferRecipients, type CashRecord, type CreatorMember, type ReceivingBank, type Withdrawal } from "./creator-data";
import { canFollowMember, canTransferMember, quoteWithdrawal, validateReceivingBank } from "./creator-rules";
import "./creator-center.css";

export type CreatorTarget = { tab?: "team" | "income" | "rewards"; scope?: "team" | "received"; reward?: "membership" | "vouchers" };
type CreatorIncomeView = "income" | "withdrawals";
type CreatorIncomeStatus = "all" | CashRecord["status"];
type CreatorState = { memberUpdates: Record<string, Pick<CreatorMember, "records" | "transferredTo">>; availableFen: number; bank: ReceivingBank | null; withdrawals: Withdrawal[]; applications: Withdrawal[] };
type CreatorSession = CreatorState & {
  members: CreatorMember[];
  addRevisit: (id: string, content: string) => string;
  transfer: (id: string, recipientId: string) => string;
  saveBank: (bank: ReceivingBank) => string;
  withdraw: (value: string) => string;
};
const CreatorContext = createContext<CreatorSession | null>(null);
export function CreatorProvider({ children }: PropsWithChildren) {
  const { invitedUsers } = useInvitation();
  const [state, setState] = useState<CreatorState>(() => ({ memberUpdates: {}, availableFen: creatorCashSnapshot.availableFen, bank: null, withdrawals: creatorWithdrawals, applications: [] }));
  const current = useRef(state);
  const membersFor = (snapshot: CreatorState) => createCreatorMembers(invitedUsers).map(member => ({ ...member, ...snapshot.memberUpdates?.[member.id] }));
  const members = membersFor(state);
  const commit = (next: CreatorState) => { current.current = next; setState(next); };
  const addRevisit = (id: string, value: string) => {
    const member = membersFor(current.current).find(item => item.id === id);
    const content = value.trim();
    if (!member || !canFollowMember(member)) return "该成员已转出，不能继续添加回访";
    if (!content) return "请输入回访内容";
    if (content.length > 500) return "回访内容不能超过500字";
    const record = { id: `revisit-${crypto.randomUUID()}`, content, time: creatorTime(), author: "我" };
    commit({ ...current.current, memberUpdates: { ...current.current.memberUpdates, [id]: { records: [record, ...member.records], transferredTo: member.transferredTo } } });
    return "";
  };
  const transfer = (id: string, recipientId: string) => {
    const member = membersFor(current.current).find(item => item.id === id);
    const recipient = transferRecipients.find(item => item.id === recipientId);
    if (!member || !canTransferMember(member)) return "该成员当前不可转移跟进";
    if (!recipient) return "请先搜索并选择接收人";
    commit({ ...current.current, memberUpdates: { ...current.current.memberUpdates, [id]: { records: member.records, transferredTo: recipient.name } } });
    return "";
  };
  const saveBank = (bank: ReceivingBank) => {
    const error = validateReceivingBank(bank);
    if (error) return error;
    commit({ ...current.current, bank: { bank: bank.bank.trim(), holder: bank.holder.trim(), card: bank.card.replace(/\s/g, "") } });
    return "";
  };
  const withdraw = (value: string) => {
    if (!current.current.bank) return "请先保存收款银行卡";
    const date = creatorTime();
    const { amountFen, error } = quoteWithdrawal(value, current.current.availableFen, current.current.applications, date);
    if (error) return error;
    const record: Withdrawal = { id: `withdraw-${crypto.randomUUID()}`, date, amountFen, bank: current.current.bank.bank, tail: current.current.bank.card.slice(-4), status: "审核中" };
    commit({ ...current.current, availableFen: current.current.availableFen - amountFen, withdrawals: [record, ...current.current.withdrawals], applications: [record, ...current.current.applications] });
    return "";
  };
  return <CreatorContext.Provider value={{ ...state, members, addRevisit, transfer, saveBank, withdraw }}>{children}</CreatorContext.Provider>;
}
function useCreator() {
  const context = useContext(CreatorContext);
  if (!context) throw new Error("CreatorProvider is required");
  return context;
}

export function CreatorEntry({ onOpen }: { onOpen: (target?: CreatorTarget) => void }) {
  const { members } = useCreator();
  const { rewardMonths, voucherAmount } = useInvitation();
  const teamCount = members.filter(member => member.relation === "team").length;
  return <section className="unified-creator-section" aria-label="创客中心">
    <div className="unified-creator-card">
      <button type="button" className="unified-creator-heading" onClick={() => onOpen()}>
        <span className="personal-card-title">创客中心</span>
        <ChevronRightIcon aria-hidden="true" />
      </button>
      <button type="button" className="unified-creator-income" aria-label="查看累计收益" onClick={() => onOpen({ tab: "income" })}>
        <span>累计收益(元)</span>
        <strong>¥{cashLabel(creatorCashSnapshot.cumulativeFen)}</strong>
      </button>
      <div className="unified-creator-stats">
        <button type="button" aria-label="查看团队成员" onClick={() => onOpen({ tab: "team" })}>
          <span>团队成员</span>
          <strong>{teamCount}<small>人</small></strong>
        </button>
        <button type="button" aria-label="查看会员奖励" onClick={() => onOpen({ tab: "rewards", reward: "membership" })}>
          <span>会员奖励</span>
          <strong>{rewardMonths}<small>个月</small></strong>
        </button>
        <button type="button" aria-label="查看优惠券" onClick={() => onOpen({ tab: "rewards", reward: "vouchers" })}>
          <span>优惠券</span>
          <strong>¥{cashLabel(Math.round(voucherAmount * 100))}</strong>
        </button>
      </div>
    </div>
  </section>;
}

function Empty({ text }: { text: string }) {
  return <div className="creator-empty"><ReaderIcon aria-hidden="true" /><p>{text}</p></div>;
}
function FilterOptions<T extends string>({ value, labels, onChange, label }: { value: T; labels: Record<T, string>; onChange: (value: T) => void; label: string }) {
  return <div className="creator-filter-options" role="group" aria-label={label}>
    {(Object.keys(labels) as T[]).map(option => (
      <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)}>
        {labels[option]}{value === option && <CheckIcon aria-hidden="true" />}
      </button>
    ))}
  </div>;
}
const scopeLabels = { team: "团队成员", received: "转跟进成员" };
const teamIdentityLabels = { all: "全部身份", ...memberKindLabels };

function CreatorTeam({ initialScope, onMember, isCurrent }: { initialScope: CreatorTarget["scope"]; onMember: (id: string) => void; isCurrent: boolean }) {
  const { members } = useCreator();
  const [scope, setScope] = useState<NonNullable<CreatorTarget["scope"]>>(initialScope ?? "team");
  const [kind, setKind] = useState<keyof typeof teamIdentityLabels>("all");
  const [identityPickerOpen, setIdentityPickerOpen] = useState(false);
  const [limit, setLimit] = useState(12);
  const identityTrigger = useRef<HTMLButtonElement>(null);
  const rows = members.filter(member => member.relation === scope && (kind === "all" || member.kind === kind));
  const keyboard = useKeyboard();
  const changeScope = (next: typeof scope) => {
    if (scope === next) return;
    keyboard.hide();
    setScope(next);
    setLimit(12);
  };
  const closeIdentityPicker = () => {
    setIdentityPickerOpen(false);
    requestAnimationFrame(() => identityTrigger.current?.focus({ preventScroll: true }));
  };
  const changeKind = (next: typeof kind) => {
    if (kind !== next) {
      setKind(next);
      setLimit(12);
    }
    closeIdentityPicker();
  };
  useGuideScene("creator-team", isCurrent, {
    查看范围: scopeLabels[scope],
    身份筛选: teamIdentityLabels[kind],
    当前结果: rows.length,
    团队总人数: members.filter(member => member.relation === "team").length,
    ...(identityPickerOpen ? { 身份选项: "已展开" } : {}),
  });
  return <div className="creator-team-panel">
    <div className="creator-team-tools">
      <div className="creator-team-scope" role="group" aria-label="成员查看范围">
        {Object.entries(scopeLabels).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={scope === value} onClick={() => changeScope(value as typeof scope)}>{label}</button>
        ))}
      </div>
      <span className="creator-team-count" role="status" aria-label="筛选结果">{rows.length} 人</span>
      <button
        ref={identityTrigger}
        type="button"
        className={kind === "all" ? "creator-filter-trigger" : "creator-filter-trigger is-filtered"}
        aria-label={`筛选成员身份，当前${teamIdentityLabels[kind]}`}
        aria-haspopup="dialog"
        aria-expanded={identityPickerOpen}
        onClick={() => setIdentityPickerOpen(true)}
      >
        {teamIdentityLabels[kind]}<ChevronDownIcon aria-hidden="true" />
      </button>
    </div>
    <div className="creator-panel-scroll"><MobileScroll key={`${scope}-${kind}`} className="creator-scroll"><div className="creator-list-content">
        {rows.slice(0, limit).map(member => <button type="button" className="creator-member-card" key={member.id} onClick={() => onMember(member.id)}>
          <div className="creator-member-heading"><strong>{maskedName(member.name)}</strong><span className={`creator-badge kind-${member.kind}`}>{memberKindLabels[member.kind]}</span><ChevronRightIcon aria-hidden="true" /></div>
          <p className="creator-member-contact">{maskedPhone(member.phone)}<span>{member.region}</span></p>
          {member.kind !== "registered" && <p className="creator-member-subjects">{member.kind === "parent" ? `${member.grade} · ` : "辅导科目 · "}{member.subjects}</p>}
          <div className="creator-member-latest"><span>最近回访</span><p>{member.records[0]?.content ?? "暂无回访记录"}</p></div>
          <div className="creator-member-footer">{member.transferredTo ? <span className="creator-transfer-notice">已转交{member.transferredTo}跟进</span> : <span>{member.relation === "received" ? "他人转入 · 由我跟进" : `注册于 ${member.registeredAt.slice(0, 10)}`}</span>}{member.kind !== "registered" && <span>累计推广收益 <b>¥{cashLabel(member.incomeFen)}</b></span>}</div>
        </button>)}
        {!rows.length && <Empty text="暂无符合条件的成员" />}
        {rows.length > limit && <button type="button" className="creator-load-more" onClick={() => setLimit(value => value + 12)}>加载更多（{Math.min(limit, rows.length)} / {rows.length}）</button>}
    </div></MobileScroll></div>
    <BottomSheet
      open={isCurrent && identityPickerOpen}
      onOpenChange={open => { if (!open) closeIdentityPicker(); }}
      title="成员身份"
      description="选择后立即筛选当前列表"
      snap={0.34}
    >
      <div className="creator-sheet-heading">
        <button type="button" aria-label="关闭身份筛选" onClick={closeIdentityPicker}><Cross2Icon aria-hidden="true" /></button>
      </div>
      <FilterOptions value={kind} labels={teamIdentityLabels} onChange={changeKind} label="身份选项" />
    </BottomSheet>
  </div>;
}

export function CreatorCenter({ target = {}, isCurrent, onMember, onVoucherHistory }: { target?: CreatorTarget; isCurrent: boolean; onMember: (id: string) => void; onVoucherHistory: () => void }) {
  const [tab, setTab] = useState<NonNullable<CreatorTarget["tab"]>>(target.tab ?? "team");
  const [incomeView, setIncomeView] = useState<CreatorIncomeView>("income");
  const [incomeStatus, setIncomeStatus] = useState<CreatorIncomeStatus>("all");
  const [withdrawing, setWithdrawing] = useState(false);
  const keyboard = useKeyboard();
  const tabId = useId();
  const labels = { team: "我的团队", income: "现金收益", rewards: "推广奖励" };
  const keys = Object.keys(labels) as (keyof typeof labels)[];
  const changeTab = (next: typeof tab) => { keyboard.hide(); setTab(next); };
  return <main className="creator-workspace" aria-label="创客中心内容" aria-hidden={!isCurrent} inert={!isCurrent}>
    <div className="creator-cash-summary"><CreatorCashOverview onPending={() => { setIncomeView("income"); setIncomeStatus("pending"); changeTab("income"); }} onWithdraw={() => { keyboard.hide(); setWithdrawing(true); }} /></div>
    <div className="creator-invite-action"><InvitationCallToAction /></div>
    <nav className="creator-main-tabs" role="tablist" aria-label="创客中心栏目">{keys.map((key, index) => <button key={key} type="button" id={`${tabId}-${key}`} role="tab" aria-selected={tab === key} aria-controls={`${tabId}-${key}-panel`} tabIndex={tab === key ? 0 : -1} onClick={() => changeTab(key)} onKeyDown={event => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? 2 : (index + (event.key === "ArrowRight" ? 1 : 2)) % 3;
      changeTab(keys[next]); document.getElementById(`${tabId}-${keys[next]}`)?.focus();
    }}>{labels[key]}</button>)}</nav>
    <section className="creator-workspace-panel" id={`${tabId}-team-panel`} role="tabpanel" aria-labelledby={`${tabId}-team`} hidden={tab !== "team"}><CreatorTeam initialScope={target.scope} onMember={onMember} isCurrent={isCurrent && tab === "team"} /></section>
    <section className="creator-workspace-panel" id={`${tabId}-income-panel`} role="tabpanel" aria-labelledby={`${tabId}-income`} hidden={tab !== "income"}><CreatorIncome isCurrent={isCurrent && tab === "income"} view={incomeView} setView={setIncomeView} status={incomeStatus} setStatus={setIncomeStatus} /></section>
    <section className="creator-workspace-panel" id={`${tabId}-rewards-panel`} role="tabpanel" aria-labelledby={`${tabId}-rewards`} hidden={tab !== "rewards"}><CreatorRewards focus={target.reward} isCurrent={isCurrent && tab === "rewards"} onVoucherHistory={onVoucherHistory} /></section>
    <CreatorWithdrawal open={withdrawing} onClose={() => setWithdrawing(false)} isCurrent={isCurrent} onSubmitted={() => { setIncomeView("withdrawals"); changeTab("income"); }} />
  </main>;
}

function CreatorCashOverview({ onPending, onWithdraw }: { onPending: () => void; onWithdraw: () => void }) {
  const { availableFen } = useCreator();
  const pendingFen = creatorCashRecords.filter(record => record.status === "pending").reduce((sum, record) => sum + record.amountFen, 0);
  return <section className="creator-cash-overview" aria-label="现金收益概览"><span>累计现金收益（元）</span><strong>{cashLabel(creatorCashSnapshot.cumulativeFen)}</strong><div><button type="button" onClick={onPending}><span>待结算</span><b>¥{cashLabel(pendingFen)}</b></button><span><span>可提现</span><b>¥{cashLabel(availableFen)}</b></span><button type="button" className="creator-withdraw-button" onClick={onWithdraw}>提现<ArrowRightIcon /></button></div></section>;
}
function CreatorRewards({ focus, isCurrent, onVoucherHistory }: { focus: CreatorTarget["reward"]; isCurrent: boolean; onVoucherHistory: () => void }) {
  const { eligibleCount, rewardMonths, voucherAmount, voucherSummary } = useInvitation();
  const content = useRef<HTMLDivElement>(null);
  const positioned = useRef(false);
  useEffect(() => {
    if (!isCurrent || positioned.current) return;
    positioned.current = true;
    const section = focus ? content.current?.querySelector(`[data-reward-section="${focus}"]`) : null;
    const scroll = content.current?.closest<HTMLElement>(".mobile-scroll");
    if (section && scroll) scroll.scrollTo({ top: section.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop });
  }, [isCurrent, focus]);
  useGuideScene("creator-rewards", isCurrent, { 团队人数: eligibleCount, 累计会员奖励: `${rewardMonths}个月`, 累计抵用券: `${voucherAmount}元`, 可用抵用券: `${voucherSummary.unused}张`, 定位入口: focus === "vouchers" ? "抵用券" : focus === "membership" ? "会员奖励" : "推广奖励" });
  return <MobileScroll className="creator-scroll"><div ref={content} className="creator-rewards-content">
    <section className="creator-reward-overview"><div><span>累计会员奖励</span><strong>{rewardMonths}<small>个月</small></strong></div><div><span>累计抵用券</span><strong>{voucherAmount}<small>元</small></strong></div><InvitationProgress /></section>
    <PromotionRewardsContent onVoucherHistory={onVoucherHistory} />
  </div></MobileScroll>;
}

export function CreatorMemberDetail({ memberId, isCurrent }: { memberId: string; isCurrent: boolean }) {
  const { members, addRevisit, transfer } = useCreator();
  const member = members.find(item => item.id === memberId);
  const [tab, setTab] = useState("回访记录");
  const [sheet, setSheet] = useState<"revisit" | "transfer" | null>(null);
  const [content, setContent] = useState("");
  const [phone, setPhone] = useState("");
  const [candidate, setCandidate] = useState("");
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const keyboard = useKeyboard();
  const tabs = member?.kind === "registered" ? ["回访记录", "行动轨迹"] : member?.kind === "parent" ? ["回访记录", "需求记录", "订单记录"] : ["回访记录", "订单记录"];
  const close = () => { keyboard.hide(); setSheet(null); setError(""); setContent(""); setPhone(""); setCandidate(""); setSelected(""); };
  useGuideScene("creator-member", isCurrent, { 成员: member ? maskedName(member.name) : "不存在", 身份: member ? memberKindLabels[member.kind] : "无", 当前记录: tab, 跟进权限: member && canFollowMember(member) ? "可添加回访" : "只读", 转移权限: member && canTransferMember(member) ? "可转移" : "不可转移" });
  useGuideScene(sheet === "transfer" ? "creator-transfer" : "creator-revisit", isCurrent && Boolean(sheet), { 成员: member ? maskedName(member.name) : "不存在", 输入字数: content.length, 校验反馈: error || "无", 接收人: selected ? transferRecipients.find(item => item.id === selected)?.name ?? "未选择" : "未选择" }, "overlay");
  if (!member) return <Empty text="未找到该成员" />;
  const recipient = transferRecipients.find(item => item.id === candidate);
  const save = () => {
    const message = sheet === "revisit" ? addRevisit(member.id, content) : transfer(member.id, selected);
    setError(message);
    if (!message) { setFeedback(sheet === "revisit" ? "回访已保存" : "已转移跟进，邀请归属和团队人数保持不变"); if (sheet === "revisit") setTab("回访记录"); close(); }
  };
  return <><MobileScroll className="creator-scroll"><main className="creator-detail-content" aria-hidden={!isCurrent} inert={!isCurrent}>
    <section className="creator-detail-profile"><div className="creator-detail-name"><span><PersonIcon /></span><h2>{maskedName(member.name)}</h2><em className="creator-badge">{memberKindLabels[member.kind]}</em></div>
      <dl className="creator-definition"><div><dt>手机号</dt><dd>{maskedPhone(member.phone)}</dd></div><div><dt>所在区域</dt><dd>{member.region}</dd></div><div><dt>注册时间</dt><dd>{member.registeredAt}</dd></div>
        {member.kind === "parent" && <><div><dt>学生年级</dt><dd>{member.grade}</dd></div><div><dt>意向科目</dt><dd>{member.subjects}</dd></div><div><dt>上课方式</dt><dd>教员上门</dd></div></>}
        {member.kind === "teacher" && <><div><dt>辅导科目</dt><dd>{member.subjects}</dd></div><div><dt>毕业院校</dt><dd>西安交通大学 · 本科</dd></div><div><dt>教龄</dt><dd>3年</dd></div></>}
        <div><dt>成员范围</dt><dd>{member.relation === "received" ? "他人转入跟进" : "我的团队"}</dd></div>{member.kind !== "registered" && <div><dt>累计推广收益</dt><dd className="creator-text-green">¥{cashLabel(member.incomeFen)}</dd></div>}
      </dl>
    </section>
    {member.transferredTo && <p className="creator-inline-notice">已转交{member.transferredTo}跟进，历史记录仍可查看。</p>}
    {canFollowMember(member) && <div className="creator-detail-actions">{canTransferMember(member) && <button type="button" className="creator-outline" onClick={() => { setFeedback(""); setSheet("transfer"); }}>转移跟进</button>}<button type="button" className="creator-primary" onClick={() => { setFeedback(""); setSheet("revisit"); }}><PlusIcon />添加回访</button></div>}
    {feedback && <p className="creator-success-feedback" role="status">{feedback}</p>}
    <section className="creator-record-panel"><div className="creator-record-tabs" role="group" aria-label="成员记录">{tabs.map(item => <button key={item} type="button" aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}</div>
      {tab === "回访记录" ? <div className="creator-timeline">{member.records.length ? member.records.map(record => <article key={record.id}><time>{record.time}</time><p>{record.content}</p><small>跟进人：{record.author}</small></article>) : <Empty text="暂无回访记录" />}</div> : tab === "行动轨迹" ? <div className="creator-timeline"><article><time>{member.registeredAt}</time><p>完成账号注册</p><small>尚未取得家长或老师身份</small></article></div> : tab === "需求记录" ? <article className="creator-business-record"><strong>{member.grade} · {member.subjects}</strong><p>每周六、周日，教员上门辅导</p><p>{member.region}</p><span className="creator-badge">进行中</span></article> : <article className="creator-business-record"><strong>{member.subjects} · 需求订单</strong><p>订单号 XQ202611280032</p><p>家长 {member.kind === "parent" ? maskedName(member.name) : "陈*满"} · 老师 {member.kind === "teacher" ? maskedName(member.name) : "王*员"}</p><span className="creator-badge">已完成</span></article>}
    </section>
  </main></MobileScroll>
    <BottomSheet open={Boolean(sheet)} onOpenChange={open => { if (!open) close(); }} title={sheet === "revisit" ? "添加回访" : "转移跟进"} snap={0.7}>
      <div className="creator-sheet"><div className="creator-sheet-heading"><button type="button" aria-label="关闭操作弹窗" onClick={close}><Cross2Icon /></button></div><p className="creator-sheet-person">{maskedName(member.name)} · {maskedPhone(member.phone)}</p>
        {sheet === "revisit" ? <label className="creator-field"><span>回访内容</span><KeyboardTextarea aria-label="回访内容" value={content} maxLength={500} placeholder="记录沟通情况和下一步跟进安排" onChange={event => { setContent(event.target.value); setError(""); }} /><small>{content.length} / 500</small></label> : <>
          <label className="creator-field"><span>接收人手机号</span><div className="creator-search-recipient"><KeyboardInput aria-label="接收人手机号" inputMode="numeric" maxLength={11} value={phone} placeholder="输入完整手机号搜索" onChange={event => { setPhone(event.target.value); setCandidate(""); setSelected(""); setError(""); }} /><button type="button" onClick={() => { keyboard.hide(); const found = transferRecipients.find(item => item.phone === phone.trim()); setCandidate(found?.id ?? ""); setSelected(""); setError(found ? "" : /^\d{11}$/.test(phone.trim()) ? "未找到可接收跟进的人员" : "请输入11位完整手机号"); }}>搜索</button></div></label>
          {recipient && <button type="button" className="creator-recipient" aria-pressed={selected === recipient.id} onClick={() => setSelected(recipient.id)}><span><strong>{recipient.name}</strong><small>{maskedPhone(recipient.phone)}</small></span><span>{selected === recipient.id ? "已选择" : "选择"}</span></button>}
          <p className="creator-sheet-help">转移后由接收人继续跟进；邀请归属、团队人数及已有收益保持不变。</p>
        </>}
        {error && <p className="creator-error" role="alert">{error}</p>}
        <div className="creator-sheet-actions"><button type="button" className="creator-outline" onClick={close}>取消</button><button type="button" className="creator-primary" onClick={save}>{sheet === "revisit" ? "保存回访" : "确认转移"}</button></div>
      </div>
    </BottomSheet>
  </>;
}

const incomeKindLabels = { all: "全部类型", ...cashKindLabels };
const incomeStatusLabels = { all: "全部状态", pending: "待结算", settled: "已结算" };
const incomeFilterTitles = { kind: "收益类型", status: "结算状态", date: "日期范围" };
const emptyIncomeDates = { from: "", until: "" };

function CreatorIncome({ isCurrent, view, setView, status, setStatus }: { isCurrent: boolean; view: CreatorIncomeView; setView: (view: CreatorIncomeView) => void; status: CreatorIncomeStatus; setStatus: (status: CreatorIncomeStatus) => void }) {
  const { availableFen, withdrawals } = useCreator();
  const [kind, setKind] = useState<keyof typeof incomeKindLabels>("all");
  const [dates, setDates] = useState(emptyIncomeDates);
  const [dateDraft, setDateDraft] = useState(emptyIncomeDates);
  const [filter, setFilter] = useState<keyof typeof incomeFilterTitles | null>(null);
  const [detail, setDetail] = useState<CashRecord | null>(null);
  const filterTrigger = useRef<HTMLButtonElement | null>(null);
  const keyboard = useKeyboard();
  const invalidDateDraft = Boolean(dateDraft.from && dateDraft.until && dateDraft.from > dateDraft.until);
  const hasDates = Boolean(dates.from || dates.until);
  const dateSummary = hasDates ? `${dates.from || "不限开始日期"} 至 ${dates.until || "不限结束日期"}` : "不限日期";
  const filterValues = { kind: incomeKindLabels[kind], status: incomeStatusLabels[status], date: hasDates ? "日期已选" : "日期范围" };
  const activeFilters = { kind: kind !== "all", status: status !== "all", date: hasDates };
  const rows = creatorCashRecords.filter(record => {
    const day = record.date.slice(0, 10).replaceAll(".", "-");
    return (kind === "all" || kind === record.kind) && (status === "all" || status === record.status)
      && (!dates.from || day >= dates.from) && (!dates.until || day <= dates.until);
  });
  const closeFilter = () => {
    keyboard.hide();
    setFilter(null);
    requestAnimationFrame(() => filterTrigger.current?.focus({ preventScroll: true }));
  };
  useGuideScene("creator-income", isCurrent, {
    当前列表: view === "income" ? "收益明细" : "提现记录",
    收益类型: incomeKindLabels[kind],
    结算状态: incomeStatusLabels[status],
    日期范围: dateSummary,
    可提现: `${cashLabel(availableFen)}元`,
    筛选结果: rows.length,
    ...(filter ? { 当前筛选弹层: incomeFilterTitles[filter] } : {}),
  });
  useGuideScene("creator-cash-detail", isCurrent && Boolean(detail), { 收益类型: detail ? cashKindLabels[detail.kind] : "无", 佣金: detail ? cashLabel(detail.amountFen) : "无", 订单号: detail?.orderId ?? "无" }, "overlay");
  return <><MobileScroll className="creator-scroll"><div className="creator-income-content">
    <div className="creator-record-tabs" role="group" aria-label="现金记录类型"><button type="button" aria-pressed={view === "income"} onClick={() => setView("income")}>收益明细</button><button type="button" aria-pressed={view === "withdrawals"} onClick={() => setView("withdrawals")}>提现记录</button></div>
    {view === "income" ? <>
      <div className="creator-income-tools" role="group" aria-label="收益明细筛选">
        {(Object.keys(incomeFilterTitles) as (keyof typeof incomeFilterTitles)[]).map(key => (
          <button
            key={key}
            type="button"
            className={activeFilters[key] ? "creator-filter-trigger is-filtered" : "creator-filter-trigger"}
            aria-label={`${incomeFilterTitles[key]}，当前${key === "date" ? dateSummary : filterValues[key]}`}
            aria-haspopup="dialog"
            aria-expanded={filter === key}
            onClick={event => {
              filterTrigger.current = event.currentTarget;
              if (key === "date") setDateDraft(dates);
              setFilter(key);
            }}
          >
            {filterValues[key]}<ChevronDownIcon aria-hidden="true" />
          </button>
        ))}
      </div>
      <p className="creator-result-count" role="status">近期收益明细<span>{rows.length} 笔</span></p>
      {rows.map(record => <button type="button" className="creator-cash-record" key={record.id} onClick={() => setDetail(record)}><div><strong>{cashKindLabels[record.kind]}</strong><b>+¥{cashLabel(record.amountFen)}</b></div><p>{maskedName(record.name)} · {maskedPhone(record.phone)}</p><div><time>{record.date}</time><span className={`creator-badge ${record.status === "pending" ? "is-pending" : ""}`}>{record.status === "pending" ? "待结算" : "已结算"}</span></div></button>)}
      {!rows.length && <Empty text="暂无符合条件的收益记录" />}
    </> : <div className="creator-withdrawal-records">{withdrawals.map(record => <article className="creator-withdrawal-record" key={record.id}><div><strong>¥{cashLabel(record.amountFen)}</strong><span className={`creator-badge ${record.status === "审核中" ? "is-pending" : record.status === "已驳回" ? "is-rejected" : ""}`}>{record.status}</span></div><p>{record.bank} · 尾号 {record.tail}</p><time>{record.date}</time>{record.reason && <p className="creator-rejection-reason">驳回原因：{record.reason}</p>}</article>)}</div>}
  </div></MobileScroll>
    <BottomSheet
      open={isCurrent && view === "income" && filter !== null}
      onOpenChange={open => { if (!open) closeFilter(); }}
      title={filter ? incomeFilterTitles[filter] : "收益明细筛选"}
      description={filter === "date" ? "可只选择开始日期或结束日期" : "选择后立即筛选当前列表"}
      snap={0.34}
    >
      <div className="creator-sheet-heading">
        <button type="button" aria-label="关闭收益筛选" onClick={closeFilter}><Cross2Icon aria-hidden="true" /></button>
      </div>
      {filter === "kind" && <FilterOptions value={kind} labels={incomeKindLabels} onChange={next => { setKind(next); closeFilter(); }} label="收益类型选项" />}
      {filter === "status" && <FilterOptions value={status} labels={incomeStatusLabels} onChange={next => { setStatus(next); closeFilter(); }} label="结算状态选项" />}
      {filter === "date" && <>
        <div className="creator-date-fields">
          <label>开始日期<KeyboardInput type="date" aria-label="收益开始日期" value={dateDraft.from} onChange={event => {
            const from = event.currentTarget.value;
            setDateDraft(previous => ({ ...previous, from }));
          }} /></label>
          <label>结束日期<KeyboardInput type="date" aria-label="收益结束日期" value={dateDraft.until} onChange={event => {
            const until = event.currentTarget.value;
            setDateDraft(previous => ({ ...previous, until }));
          }} /></label>
        </div>
        {invalidDateDraft && <p className="creator-error" role="alert">开始日期不能晚于结束日期</p>}
        <div className="creator-sheet-actions creator-date-actions">
          <button type="button" className="creator-outline" disabled={!dateDraft.from && !dateDraft.until} onClick={() => setDateDraft(emptyIncomeDates)}>清空</button>
          <button type="button" className="creator-primary" disabled={invalidDateDraft} onClick={() => { setDates(dateDraft); closeFilter(); }}>确定</button>
        </div>
      </>}
    </BottomSheet>
    <BottomSheet open={Boolean(detail)} onOpenChange={open => { if (!open) setDetail(null); }} title="现金收益详情" snap={0.6}><div className="creator-sheet"><div className="creator-sheet-heading"><button type="button" aria-label="关闭收益详情" onClick={() => setDetail(null)}><Cross2Icon /></button></div>{detail && <><p className="creator-cash-detail-amount">+¥{cashLabel(detail.amountFen)}</p><dl className="creator-definition"><div><dt>收益来源</dt><dd>{cashKindLabels[detail.kind]}</dd></div><div><dt>结算状态</dt><dd>{detail.status === "pending" ? "待结算" : "已结算"}</dd></div><div><dt>需求订单</dt><dd>{detail.orderId}</dd></div><div><dt>家长</dt><dd>{maskedName(detail.parent)}</dd></div><div><dt>老师</dt><dd>{maskedName(detail.teacher)}</dd></div><div><dt>产生时间</dt><dd>{detail.date}</dd></div></dl></>}</div></BottomSheet>
  </>;
}

function CreatorWithdrawal({ open, onClose, isCurrent, onSubmitted }: { open: boolean; onClose: () => void; isCurrent: boolean; onSubmitted: () => void }) {
  const { bank, availableFen, saveBank, withdraw } = useCreator();
  const [editingBank, setEditingBank] = useState(false);
  const [draft, setDraft] = useState<ReceivingBank>({ bank: "", holder: "", card: "" });
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const submitLock = useRef(false);
  const keyboard = useKeyboard();
  useEffect(() => {
    if (open) { setDraft(bank ?? { bank: "", holder: "", card: "" }); setEditingBank(!bank); setValue(""); setError(""); setSubmitted(false); submitLock.current = false; }
  }, [open]);
  useGuideScene("creator-withdraw", isCurrent && open, { 收款卡状态: bank ? "已保存银行卡" : "尚未绑定", 当前操作: submitted ? "申请已提交，审核中" : editingBank ? "填写银行卡" : "填写提现金额", 可提现: `${cashLabel(availableFen)}元`, 校验反馈: error || "无" }, "overlay");
  const close = () => { keyboard.hide(); onClose(); };
  const submit = () => {
    if (submitLock.current || submitted) return;
    submitLock.current = true;
    const message = withdraw(value);
    setError(message);
    if (message) { submitLock.current = false; return; }
    keyboard.hide(); setSubmitted(true); onSubmitted();
  };
  const changeDraft = (key: keyof ReceivingBank, text: string) => { setDraft(previous => ({ ...previous, [key]: text })); setError(""); };
  return <BottomSheet open={open} onOpenChange={next => { if (!next) close(); }} title={submitted ? "申请已提交" : "收益提现"} snap={0.82}><div className="creator-sheet creator-withdraw-sheet"><div className="creator-sheet-heading"><button type="button" aria-label="关闭提现弹窗" onClick={close}><Cross2Icon /></button></div>
    {submitted ? <div className="creator-withdraw-success"><span className="creator-badge is-pending">审核中</span><strong>¥{cashLabel(Math.round(Number(value) * 100))}</strong><p>申请已进入审核，到账结果请查看提现记录。</p><button type="button" className="creator-primary" onClick={close}>查看提现记录</button></div> : <>
      <div className="creator-withdraw-balance"><span>可提现佣金</span><strong>¥{cashLabel(availableFen)}</strong></div>
      {editingBank ? <form onSubmit={event => { event.preventDefault(); const message = saveBank(draft); setError(message); if (!message) { keyboard.hide(); setEditingBank(false); } }}>
        <label className="creator-field"><span>开户银行</span><KeyboardInput aria-label="开户银行" value={draft.bank} maxLength={30} placeholder="请输入开户银行" onChange={event => changeDraft("bank", event.target.value)} /></label>
        <label className="creator-field"><span>开户人姓名</span><KeyboardInput aria-label="开户人姓名" value={draft.holder} maxLength={20} placeholder="请输入开户人姓名" onChange={event => changeDraft("holder", event.target.value)} /></label>
        <label className="creator-field"><span>银行卡号</span><KeyboardInput aria-label="银行卡号" inputMode="numeric" value={draft.card} maxLength={23} placeholder="请输入16–19位银行卡号" onChange={event => changeDraft("card", event.target.value)} /></label>
        {error && <p className="creator-error" role="alert">{error}</p>}<div className="creator-sheet-actions">{bank && <button type="button" className="creator-outline" onClick={() => { keyboard.hide(); setDraft(bank); setEditingBank(false); setError(""); }}>取消修改</button>}<button type="submit" className="creator-primary">保存收款银行卡</button></div>
      </form> : <>
        <div className="creator-saved-bank"><span><strong>{bank?.bank}</strong><small>尾号 {bank?.card.slice(-4)} · {bank ? maskedName(bank.holder) : ""}</small></span><button type="button" onClick={() => { setDraft(bank!); setEditingBank(true); setError(""); }}>修改</button></div>
        <label className="creator-field"><span>提现金额（元）</span><KeyboardInput aria-label="提现金额" inputMode="decimal" value={value} placeholder="单笔10–2,000元" onChange={event => { setValue(event.target.value); setError(""); }} /></label>
        <p className="creator-sheet-help">每日最多申请3次，累计不超过3,000元。</p>
        {error && <p className="creator-error" role="alert">{error}</p>}<div className="creator-sheet-actions"><button type="button" className="creator-outline" onClick={close}>取消</button><button type="button" className="creator-primary" onClick={submit}>提交申请</button></div>
      </>}
    </>}
  </div></BottomSheet>;
}
