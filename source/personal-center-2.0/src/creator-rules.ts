import type { CreatorMember, ReceivingBank, Withdrawal } from "./creator-data";

export const canFollowMember = (member: CreatorMember) => !member.transferredTo;
export const canTransferMember = (member: CreatorMember) => member.relation === "team" && !member.transferredTo;
export function validateReceivingBank(bank: ReceivingBank) {
  if (!bank.bank.trim()) return "请输入开户银行";
  if (!bank.holder.trim()) return "请输入开户人姓名";
  if (!/^\d{16,19}$/.test(bank.card.replace(/\s/g, ""))) return "请输入16–19位银行卡号";
  return "";
}
// Migrated demo parameters, not approved production limits or tax policy.
export const previewWithdrawalLimits = { minFen: 1000, maxFen: 200000, dailyFen: 300000, dailyCount: 3 };
export function quoteWithdrawal(value: string, availableFen: number, newApplications: Withdrawal[], date: string) {
  const text = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return { amountFen: 0, error: "请输入有效金额，最多保留两位小数" };
  const [whole, decimal = ""] = text.split(".");
  const amountFen = Number(whole) * 100 + Number(decimal.padEnd(2, "0"));
  if (!Number.isSafeInteger(amountFen)) return { amountFen: 0, error: "请输入有效金额" };
  const today = newApplications.filter(record => record.date.startsWith(date.slice(0, 10)));
  let error = "";
  if (amountFen < previewWithdrawalLimits.minFen) error = "单笔提现金额不得低于10元";
  else if (amountFen > previewWithdrawalLimits.maxFen) error = "单笔提现金额不得超过2,000元";
  else if (amountFen > availableFen) error = "提现金额超过可提现余额";
  else if (today.length >= previewWithdrawalLimits.dailyCount) error = "今日提现申请已达3次上限";
  else if (today.reduce((sum, record) => sum + record.amountFen, 0) + amountFen > previewWithdrawalLimits.dailyFen) error = "今日累计提现申请不得超过3,000元";
  return { amountFen, error };
}
