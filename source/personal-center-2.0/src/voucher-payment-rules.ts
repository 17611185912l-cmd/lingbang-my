import { getVoucherStatus, promotionTimestamp, type PromotionReward, type VoucherReward } from "./promotion-data.ts";

export const moneyFen = (amount: number | string) => Math.round(Number(amount) * 100);
export const paymentMoney = (fen: number) => (fen / 100).toFixed(2);

export function membershipVoucherProblem(voucher: VoucherReward, originalFen: number, now: number, hasPromotion = false) {
  if (!Number.isSafeInteger(originalFen) || originalFen <= 0) return "本单无需使用优惠券";
  if (getVoucherStatus(voucher, now) === "used") return "优惠券已使用";
  if (!Number.isFinite(voucher.expiresAt) || voucher.expiresAt <= now) return "优惠券已过期";
  const issuedAt = promotionTimestamp(voucher.issuedAt);
  if (!Number.isFinite(issuedAt) || issuedAt > now) return "优惠券尚未生效";
  if (voucher.voucherType !== "amount") return "该券不适用于会员支付";
  const usage = voucher.usage;
  if (!voucher.templateId || !usage || !Array.isArray(usage.orderScope) ||
    !Number.isFinite(usage.minSpend) || usage.minSpend < 0 ||
    !Number.isSafeInteger(usage.maxPerOrder) || usage.maxPerOrder < 1 || usage.maxPerOrder > 20 ||
    typeof usage.withPromotion !== "boolean" || !Number.isFinite(voucher.amount) || !Number.isSafeInteger(moneyFen(voucher.amount)) || moneyFen(voucher.amount) <= 0) return "优惠券使用规则暂不可用";
  if (!usage.orderScope.includes("会员支付")) return "该券不适用于会员支付";
  if (originalFen < moneyFen(usage.minSpend)) return "当前会员方案不符合使用条件";
  if (hasPromotion && !usage.withPromotion) return "该券不能与其他优惠同享";
  return null;
}

export function quoteMembershipPayment(vouchers: VoucherReward[], ids: string[], originalFen: number, now: number, otherDiscountFen = 0) {
  const fail = (error: string) => ({ error, originalFen, discountFen: 0, payableFen: Math.max(0, originalFen - otherDiscountFen), voucherIds: [] as string[] });
  if (!Number.isSafeInteger(originalFen) || originalFen < 0 || !Number.isSafeInteger(otherDiscountFen) || otherDiscountFen < 0 || otherDiscountFen > originalFen) return fail("订单金额无效，请重新确认");
  if (ids.length !== new Set(ids).size) return fail("不能重复选择同一张优惠券");
  if (!ids.length) return { error: null, originalFen, discountFen: 0, payableFen: originalFen - otherDiscountFen, voucherIds: [] as string[] };
  if (originalFen === otherDiscountFen) return fail("本单无需使用优惠券");
  const chosen: VoucherReward[] = [];
  for (const id of ids) {
    const voucher = vouchers.find(item => item.id === id);
    if (!voucher) return fail("优惠券状态已变化，请重新选择");
    const error = membershipVoucherProblem(voucher, originalFen, now, otherDiscountFen > 0);
    if (error) return fail(error);
    chosen.push(voucher);
  }
  const templateIds = new Set(chosen.map(voucher => voucher.templateId));
  if (templateIds.size > 1 && chosen.some(voucher => !voucher.usage!.withPromotion)) return fail("所选优惠券不能叠加使用");
  for (const templateId of templateIds) {
    const group = chosen.filter(voucher => voucher.templateId === templateId);
    if (group.length > Math.min(...group.map(voucher => voucher.usage!.maxPerOrder))) return fail("所选张数超过本券每单上限");
    if (originalFen < group.reduce((sum, voucher) => sum + moneyFen(voucher.usage!.minSpend), 0)) return fail("当前会员方案不符合所选优惠券的使用条件");
  }
  const payableBeforeVouchers = originalFen - otherDiscountFen;
  const discountFen = Math.min(payableBeforeVouchers, chosen.reduce((sum, voucher) => sum + moneyFen(voucher.amount), 0));
  return { error: null, originalFen, discountFen, payableFen: payableBeforeVouchers - discountFen, voucherIds: [...ids] };
}

export function redeemMembershipVouchers(rewards: PromotionReward[], ids: string[], originalFen: number, now: number) {
  const quote = quoteMembershipPayment(rewards.filter((reward): reward is VoucherReward => reward.type === "voucher"), ids, originalFen, now);
  if (quote.error) return { ...quote, rewards };
  const used = new Set(quote.voucherIds);
  return { ...quote, rewards: rewards.map(reward => reward.type === "voucher" && used.has(reward.id) ? { ...reward, usedAt: now, usedFor: "membership" as const } : reward) };
}
