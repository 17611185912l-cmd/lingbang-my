export type DeletionConditions = {
  activeOrders: number;
  pendingRefunds: number;
  cashFen: number;
  unsettledFen: number;
  withdrawals: number;
};
export const clearDeletionConditions: DeletionConditions = {
  activeOrders: 0, pendingRefunds: 0, cashFen: 0,
  unsettledFen: 0, withdrawals: 0,
};
export function deletionBlockers(data: DeletionConditions) {
  const blockers: { id: keyof DeletionConditions; title: string; detail: string }[] = [];
  if (data.activeOrders > 0) blockers.push({ id: "activeOrders", title: `有 ${data.activeOrders} 笔未完成的订单或课程`, detail: "请先完成服务，或与对方协商取消。" });
  if (data.pendingRefunds > 0) blockers.push({ id: "pendingRefunds", title: `有 ${data.pendingRefunds} 笔退款处理中`, detail: "请等待退款处理完成后再试。" });
  if (data.cashFen > 0) blockers.push({ id: "cashFen", title: `可提现余额 ¥${(data.cashFen / 100).toFixed(2)}`, detail: "请先完成提现并确认到账。" });
  if (data.unsettledFen > 0) blockers.push({ id: "unsettledFen", title: `有 ¥${(data.unsettledFen / 100).toFixed(2)} 收益待结算`, detail: "请先完成结算及资金处理。" });
  if (data.withdrawals > 0) blockers.push({ id: "withdrawals", title: `有 ${data.withdrawals} 笔提现处理中`, detail: "请等待提现完成后再试。" });
  return blockers;
}
export function canSubmitDeletion(accepted: boolean, data: DeletionConditions) {
  return accepted && deletionBlockers(data).length === 0;
}
