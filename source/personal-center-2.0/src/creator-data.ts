import type { InvitedUser } from "./promotion-data";

// Local fixtures for the merged prototype. No real team, commission or banking data.
export type CreatorMember = {
  id: string; phoneIdentity: string; name: string; phone: string;
  kind: "registered" | "parent" | "teacher";
  relation: "team" | "received";
  region: string; registeredAt: string; subjects: string; grade: string;
  incomeFen: number; transferredTo?: string;
  records: { id: string; content: string; time: string; author: string }[];
};
export type CashRecord = {
  id: string; kind: "parent" | "teacher" | "cooperation";
  name: string; phone: string; date: string; amountFen: number;
  status: "pending" | "settled"; orderId: string; parent: string; teacher: string;
};
export type Withdrawal = {
  id: string; date: string; amountFen: number; bank: string; tail: string;
  status: "审核中" | "已打款" | "已驳回"; reason?: string;
};
export type ReceivingBank = { bank: string; holder: string; card: string };
export const cashKindLabels = { parent: "注册家长", teacher: "入驻老师", cooperation: "签约" };
export const memberKindLabels = { registered: "注册用户", parent: "家长", teacher: "老师" };
export const creatorCashSnapshot = { cumulativeFen: 81238650, availableFen: 25538650 };
export const transferRecipients = [
  { id: "demo-operator-1", name: "陈顾问", phone: "12000000901" },
  { id: "demo-operator-2", name: "李顾问", phone: "12000000902" },
];
export const creatorTime = (at = Date.now()) => new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
}).format(at).replaceAll("/", ".");
export const cashLabel = (fen: number) => (fen / 100).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const maskedPhone = (phone: string) => `${phone.slice(0, 3)}****${phone.slice(-4)}`;
export const maskedName = (name: string) => name.length <= 2 ? `${name[0]}*` : `${name[0]}*${name.at(-1)}`;
// Team identity, name, phone and registration date come from the invitation ledger.
// Profile, income and follow-up fields below only demonstrate the creator UI.
const demoTeamProfiles = Object.fromEntries(Array.from({ length: 12 }, (_, index) => [`demo-phone-${index + 1}`, {
  kind: (index % 4 === 3 ? "registered" : index % 3 === 2 ? "teacher" : "parent") as CreatorMember["kind"],
  region: ["陕西·西安·雁塔区", "陕西·西安·碑林区", "陕西·咸阳·秦都区"][index % 3],
  subjects: ["数学、英语", "语文、数学", "数学、物理"][index % 3], grade: ["初二", "五年级", "高一"][index % 3],
}]));
export function createCreatorMembers(invitedUsers: InvitedUser[]): CreatorMember[] {
  const byPhone = new Map<string, InvitedUser>();
  for (const user of [...invitedUsers].sort((a, b) => a.registeredAt.localeCompare(b.registeredAt) || a.id.localeCompare(b.id))) {
    if (user.phoneIdentity && !byPhone.has(user.phoneIdentity)) byPhone.set(user.phoneIdentity, user);
  }
  const own = [...byPhone.values()].sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)).map((user): CreatorMember => ({
    id: `creator-member-${user.phoneIdentity}`, phoneIdentity: user.phoneIdentity,
    name: user.name, phone: user.phone, registeredAt: user.registeredAt,
    relation: "team",
    ...(demoTeamProfiles[user.phoneIdentity] ?? { kind: "registered", region: "未填写", subjects: "未填写", grade: "未填写" }),
    incomeFen: 0, records: [],
  }));
  const received = ["陆亦然", "方明悦", "许知远"].map((name, index): CreatorMember => ({
    id: `creator-received-${index + 1}`, phoneIdentity: `demo-received-phone-${index + 1}`,
    name, phone: `1200000009${index}`, kind: index === 2 ? "teacher" : "parent", relation: "received",
    region: ["陕西·西安·雁塔区", "陕西·西安·碑林区", "陕西·咸阳·秦都区"][index],
    registeredAt: "2026.11.16 09:20", subjects: "数学、英语", grade: "初二", incomeFen: 0,
    records: [{ id: `seed-received-${index}`, content: "已了解辅导意向，约定进一步沟通安排。", time: "2026.11.16 09:20", author: "原跟进人" }],
  }));
  return [...own, ...received];
}
const cashSeeds: [CashRecord["kind"], string, number, CashRecord["status"]][] = [
  ["parent", "陈小满", 3000, "settled"], ["parent", "赵一诺", 4500, "pending"],
  ["parent", "郑雨桐", 3000, "settled"], ["parent", "周可欣", 3500, "settled"],
  ["teacher", "王教员", 6000, "settled"], ["teacher", "黄教员", 6000, "settled"],
  ["teacher", "何教员", 6000, "pending"], ["cooperation", "陈小满", 12000, "settled"],
  ["cooperation", "郑雨桐", 12000, "settled"], ["cooperation", "王晓琳", 12000, "settled"],
  ["cooperation", "孙可欣", 12000, "settled"],
];
export const creatorCashRecords: CashRecord[] = cashSeeds.map(([kind, name, amountFen, status], index) => ({
  id: `demo-cash-${index + 1}`, kind, name, amountFen, status,
  phone: `120${String(index + 501).padStart(8, "0")}`,
  date: `2026.11.${String(28 - index).padStart(2, "0")} 10:32`,
  orderId: index === 0 || index === 4 || index === 7 ? "XQ202611280032" : `XQ202611${String(28 - index).padStart(2, "0")}00${String(index + 1).padStart(2, "0")}`,
  parent: ["陈小满", "赵一诺", "郑雨桐", "周可欣"][index % 4],
  teacher: ["王教员", "黄教员", "何教员"][index % 3],
}));
export const creatorWithdrawals: Withdrawal[] = [
  { id: "demo-withdraw-1", bank: "中国建设银行", tail: "3188", date: "2026.10.12 17:44", amountFen: 101854, status: "审核中" },
  { id: "demo-withdraw-2", bank: "招商银行", tail: "6821", date: "2026.10.11 18:11", amountFen: 90671, status: "已打款" },
  { id: "demo-withdraw-3", bank: "中国工商银行", tail: "3906", date: "2026.10.10 09:32", amountFen: 50000, status: "已驳回", reason: "开户人姓名与银行卡账户信息不一致，请核对后重新申请。" },
];
