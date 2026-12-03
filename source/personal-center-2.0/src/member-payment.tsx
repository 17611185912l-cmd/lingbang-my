import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, CheckIcon } from "@radix-ui/react-icons";
import { MobileScroll } from "./mobile";
import { useInvitation } from "./invitation-context";
import { getVoucherStatus, voucherDateLabel } from "./promotion-data";
import { membershipVoucherProblem, moneyFen, paymentMoney, quoteMembershipPayment } from "./voucher-payment-rules";
import { useGuideScene } from "./prototype-guide-context";

export type MemberPaymentScenario = "success" | "failed" | "cancelled";
export type PaymentReceipt = { originalFen: number; discountFen: number; payableFen: number; voucherIds: string[] };
type Props = {
  price: string;
  title: string;
  unit: string;
  active: boolean;
  selecting: boolean;
  scenario: MemberPaymentScenario;
  onSelecting: (selecting: boolean) => void;
  onSuccess: (receipt: PaymentReceipt, paidAt: number) => void;
  onCancel: () => void;
};

export function MemberPayment({ price, title, unit, active, selecting, scenario, onSelecting, onSuccess, onCancel }: Props) {
  const { vouchers, now, redeemForMembership } = useInvitation();
  const [selected, setSelected] = useState<string[]>([]);
  const [draft, setDraft] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "paying" | "failed" | "cancelled">("idle");
  const [error, setError] = useState("");
  const busy = useRef(false);
  const simulatedIssueShown = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef({ vouchers, redeemForMembership, onSuccess });
  latest.current = { vouchers, redeemForMembership, onSuccess };
  const originalFen = moneyFen(price);
  const quote = quoteMembershipPayment(vouchers, selected, originalFen, now);
  const draftQuote = quoteMembershipPayment(vouchers, draft, originalFen, now);
  const eligible = vouchers.filter(voucher => !membershipVoucherProblem(voucher, originalFen, now))
    .sort((a, b) => a.expiresAt - b.expiresAt || a.id.localeCompare(b.id));
  const unavailable = vouchers.filter(voucher => getVoucherStatus(voucher, now) === "unused" && membershipVoucherProblem(voucher, originalFen, now));
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useGuideScene(selecting ? "purchase-coupons" : status === "paying" ? "purchase-processing" : status === "failed" || status === "cancelled" ? "purchase-feedback" : "purchase", true, {
    所选方案: title, 原价: `¥${paymentMoney(originalFen)}`, 可用优惠券: `${eligible.length}张`,
    已选: `${(selecting ? draft : selected).length}张`, 优惠金额: `¥${paymentMoney((selecting ? draftQuote : quote).discountFen)}`,
    实付: `¥${paymentMoney((selecting ? draftQuote : quote).payableFen)}`, 状态: status, 反馈: error || quote.error || "无", 支付方式: "仅本地模拟，无真实扣费",
  }, "overlay");
  const pick = (id: string) => {
    setError("");
    if (draft.includes(id)) { setDraft(current => current.filter(value => value !== id)); return; }
    const voucher = vouchers.find(item => item.id === id)!;
    const replacesSingle = voucher.usage?.maxPerOrder === 1 && draft.every(value => vouchers.find(item => item.id === value)?.templateId === voucher.templateId);
    const next = replacesSingle ? [id] : [...draft, id];
    const result = quoteMembershipPayment(vouchers, next, originalFen, Date.now());
    if (result.error) { setError(result.error); return; }
    setDraft(next);
  };
  const pay = () => {
    if (busy.current) return;
    const checked = quoteMembershipPayment(latest.current.vouchers, selected, originalFen, Date.now());
    if (checked.error) { setError(`${checked.error}，请重新选择`); return; }
    busy.current = true; setStatus("paying"); setError("");
    timer.current = window.setTimeout(() => {
      busy.current = false;
      if (scenario !== "success" && !simulatedIssueShown.current) { simulatedIssueShown.current = true; setStatus(scenario); setError(scenario === "failed" ? "支付未完成，请重试；优惠券未使用" : "已取消支付，优惠券未使用"); return; }
      const paidAt = Date.now();
      const result = latest.current.redeemForMembership(selected, originalFen, paidAt);
      if (result.error) { setStatus("idle"); setError(`${result.error}，请重新选择`); return; }
      latest.current.onSuccess({ originalFen, discountFen: result.discountFen, payableFen: result.payableFen, voucherIds: result.voucherIds }, paidAt);
    }, 500);
  };
  if (selecting) return <div className="checkout-coupon-picker">
    <button className="checkout-return" onClick={() => { setError(""); onSelecting(false); }}><ChevronLeftIcon />返回支付</button>
    <MobileScroll className="checkout-coupon-scroll">
      <div className="checkout-coupon-options">
        <button className={`checkout-coupon-none${draft.length === 0 ? " is-selected" : ""}`} aria-pressed={draft.length === 0} onClick={() => { setDraft([]); setError(""); }}><span>不使用优惠券</span><span className="checkout-choice-mark">{draft.length === 0 && <CheckIcon />}</span></button>
        {eligible.length === 0 && <p className="checkout-coupon-empty">暂无适用于本次会员支付的优惠券</p>}
        {eligible.map(voucher => <button key={voucher.id} className={`checkout-coupon-option${draft.includes(voucher.id) ? " is-selected" : ""}`} role="checkbox" aria-checked={draft.includes(voucher.id)} onClick={() => pick(voucher.id)}>
          <strong><small>¥</small>{voucher.amount}</strong><span className="checkout-coupon-info"><b>邀请好友优惠券</b><span>会员支付可用</span><small>有效期 {voucher.issuedAt} - {voucherDateLabel(voucher.expiresAt)}</small></span><span className="checkout-choice-mark">{draft.includes(voucher.id) && <CheckIcon />}</span>
        </button>)}
        {unavailable.length > 0 && <><h3 className="checkout-unavailable-title">本单不可用</h3>{unavailable.map(voucher => <div className="checkout-coupon-option is-unavailable" key={voucher.id}><strong><small>¥</small>{voucher.amount}</strong><span className="checkout-coupon-info"><b>邀请好友优惠券</b><span>{membershipVoucherProblem(voucher, originalFen, now)}</span><small>有效期 {voucher.issuedAt} - {voucherDateLabel(voucher.expiresAt)}</small></span></div>)}</>}
      </div>
    </MobileScroll>
    {(error || draftQuote.error) && <p className="checkout-error" role="alert">{error || draftQuote.error}</p>}
    <button className="member-primary checkout-coupon-confirm" disabled={Boolean(draftQuote.error)} onClick={() => { setSelected(draft); setError(""); setStatus("idle"); onSelecting(false); }}>{draft.length ? `确认使用 · 省¥${paymentMoney(draftQuote.discountFen)}` : "不使用优惠券"}</button>
  </div>;
  return <>
    <div className="checkout-plan"><span>{title}</span><strong>¥{price}<small> / {unit}</small></strong></div>
    <button className="checkout-voucher-entry" disabled={busy.current} onClick={() => { setDraft(selected); setError(""); onSelecting(true); }}><span>优惠券</span><span>{quote.error ? "请重新选择" : selected.length ? `已选${selected.length}张 · -¥${paymentMoney(quote.discountFen)}` : eligible.length ? `${eligible.length}张可用` : "暂无可用"}<ChevronRightIcon /></span></button>
    <dl className="checkout-amounts"><div><dt>原价</dt><dd>¥{paymentMoney(originalFen)}</dd></div><div><dt>优惠券抵扣</dt><dd className="checkout-discount">-¥{paymentMoney(quote.discountFen)}</dd></div><div className="checkout-total"><dt>实付金额</dt><dd>¥{paymentMoney(quote.payableFen)}</dd></div></dl>
    <p className="checkout-renewal">{active ? "当前会员有效期将顺延。" : "开通后立即生效。"}</p>
    {(error || quote.error) && <p className="checkout-error" role="alert">{error || quote.error}</p>}
    <p className="prototype-notice">原型演示：模拟支付不会真实扣费，会员和用券状态仅本次预览生效。</p>
    <button className="member-primary checkout-pay" disabled={status === "paying" || Boolean(quote.error)} onClick={pay}>{status === "paying" ? "模拟支付中…" : `${status === "failed" || status === "cancelled" ? "重试模拟支付" : quote.payableFen === 0 ? "确认模拟开通" : "模拟支付"} · ¥${paymentMoney(quote.payableFen)}`}</button>
    <button className="member-text-button" disabled={status === "paying"} onClick={onCancel}>暂不开通</button>
  </>;
}
