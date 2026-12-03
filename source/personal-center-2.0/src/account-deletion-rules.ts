export type DeletionConditions = {
  activeOrders: number;
  pendingRefunds: number;
  disputes: number;
  cashFen: number;
  unsettledFen: number;
  withdrawals: number;
  handover: boolean;
};
export const clearDeletionConditions: DeletionConditions = {
  activeOrders: 0, pendingRefunds: 0, disputes: 0, cashFen: 0,
  unsettledFen: 0, withdrawals: 0, handover: false,
};
export function deletionBlockers(data: DeletionConditions) {
  const blockers: { id: keyof DeletionConditions; title: string; detail: string; destination: string }[] = [];
  if (data.activeOrders > 0) blockers.push({ id: "activeOrders", title: `有 ${data.activeOrders} 笔未完成的订单或课程`, detail: "请先完成服务，或与对方协商取消。", destination: "我的订单" });
  if (data.pendingRefunds > 0) blockers.push({ id: "pendingRefunds", title: `有 ${data.pendingRefunds} 笔退款处理中`, detail: "请等待退款处理完成后再试。", destination: "退款记录" });
  if (data.disputes > 0) blockers.push({ id: "disputes", title: `有 ${data.disputes} 项争议待处理`, detail: "请先完成争议处理。", destination: "售后服务" });
  if (data.cashFen > 0) blockers.push({ id: "cashFen", title: `可提现余额 ¥${(data.cashFen / 100).toFixed(2)}`, detail: "请先完成提现并确认到账。", destination: "创客中心 · 提现" });
  if (data.unsettledFen > 0) blockers.push({ id: "unsettledFen", title: `有 ¥${(data.unsettledFen / 100).toFixed(2)} 收益待结算`, detail: "请先完成结算及资金处理。", destination: "创客中心 · 收益" });
  if (data.withdrawals > 0) blockers.push({ id: "withdrawals", title: `有 ${data.withdrawals} 笔提现处理中`, detail: "请等待提现完成后再试。", destination: "提现记录" });
  if (data.handover) blockers.push({ id: "handover", title: "有创客业务待交接", detail: "请先完成管理和结算责任的交接，不影响其他成员账号。", destination: "创客中心 · 业务交接" });
  return blockers;
}
export function canSubmitDeletion(accepted: boolean, data: DeletionConditions) {
  return accepted && deletionBlockers(data).length === 0;
}
