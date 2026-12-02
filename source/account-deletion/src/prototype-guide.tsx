import { createContext, lazy, Suspense, useContext, useLayoutEffect, useState, type PropsWithChildren } from "react";
import requirementsDownloadUrl from "../docs/领榜设置入口与账号注销需求.md?url";
import "./prototype-guide.css";

const PrototypeRequirementsDocument = lazy(() => import("./prototype-requirements-document"));

const requirements = {
  "S-01": {
    title: "点击头像进入设置",
    rule: "在已登录的个人中心点击头像进入「设置」。点击左上角返回，回到个人中心。",
    check: "从个人中心点击头像，检查页面标题为「设置」，再返回检查个人中心。",
  },
  "S-02": {
    title: "从设置进入注销",
    rule: "「注销账号」在「退出账号」下方，使用白底红字。点击后进入注销页面，先查看账号信息和注销条件。",
    check: "进入设置，点击「注销账号」。检查进入「注销账号」页面，且从注销页返回时回到设置。",
  },
  "D-01": {
    title: "查看注销范围和剩余权益",
    rule: "按手机号注销整个领榜账号及其全部身份。页面展示脱敏手机号、会员状态和未使用抵用券数量，并说明注销后的影响。",
    check: "演示账号显示 138****8000、无有效会员、8 张未使用抵用券。打开「有剩余会员权益」后，会员状态显示有效期。",
  },
  "D-02": {
    title: "检查订单和资金",
    rule: "未完成的订单或课程、处理中退款、可提现余额、待结算收益、处理中提现，任一项存在时均暂停注销。页面按项列出内容和说明，并在列表下方提供客服二维码。",
    check: "选择「订单与资金待处理」，检查显示 5 项待处理。例如「可提现余额 ¥20.00」。点击列表不会打开处理页，勾选确认后「继续注销」仍不可用。",
  },
  "D-03": {
    title: "确认注销影响",
    rule: "确认框默认未勾选。注销检查通过且用户勾选后，点击「继续注销」直接进入最终确认。",
    check: "选择「符合注销条件」，检查默认按钮不可用。勾选后点击「继续注销」，应直接看到「确认注销领榜账号？」。",
  },
  "D-04": {
    title: "提交或取消注销",
    rule: "最终确认弹窗再次说明注销范围和权益影响。点击「暂不注销」回到注销页，点击「确认注销」提交。提交期间显示处理状态。",
    check: "先点「暂不注销」并检查仍在注销页。再次打开弹窗并确认，检查显示「正在处理，请稍候」后进入注销结果页。",
  },
  "D-05": {
    title: "处理提交失败或条件变化",
    rule: "提交失败时可重试。提交时发现新增未完成订单，则返回注销页、更新待办并清除勾选，继续按钮恢复为不可用。",
    check: "分别演示「注销提交失败」和「提交时新增订单」。前者显示「重试注销」，后者显示「新增了待完成订单，请处理后重新确认」。",
  },
  "D-06": {
    title: "查询尚未确认的结果",
    rule: "尚未确认结果时，用户可点击「查询注销结果」。演示查询会返回成功结果。",
    check: "选择「注销结果待确认」并完成最终确认，检查显示「注销结果尚未确认」，点击查询后进入结果页。",
  },
  "D-07": {
    title: "注销成功与同号重新注册",
    rule: "成功后显示「账号已注销」，返回个人中心时为未登录状态。可用原手机号重新注册，原账号资料和权益不会恢复，新人邀请奖励不会重复发放。",
    check: "注销后点击「返回个人中心」并模拟重新注册。检查新账号显示「新用户」，推广累计数据归零。",
  },
} as const;

type RequirementId = keyof typeof requirements;

const scenes = {
  personal: { title: "个人中心 · 设置入口", requirements: ["S-01"] },
  settings: { title: "设置 · 注销入口", requirements: ["S-01", "S-02"] },
  ready: { title: "注销账号 · 符合条件", requirements: ["D-01", "D-03"] },
  blocked: { title: "注销账号 · 有事项待处理", requirements: ["D-02"] },
  changed: { title: "注销账号 · 提交时条件变化", requirements: ["D-05", "D-02"] },
  confirm: { title: "确认注销弹窗", requirements: ["D-04"] },
  submitting: { title: "注销处理中", requirements: ["D-04"] },
  failed: { title: "注销提交失败", requirements: ["D-05"] },
  unknown: { title: "注销结果待确认", requirements: ["D-06"] },
  "deletion-result": { title: "注销结果 · 注销成功", requirements: ["D-07"] },
  deleted: { title: "注销后 · 返回与重新注册", requirements: ["D-07"] },
  scope: { title: "本次需求范围", requirements: ["S-01", "S-02"] },
} satisfies Record<string, { title: string; requirements: readonly RequirementId[] }>;

export type GuideScene = keyof typeof scenes;

type GuideView = "notes" | "requirements";
type GuidePanelState = {
  scene: GuideScene;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  view: GuideView;
  setView: (view: GuideView) => void;
};

const GuidePanelContext = createContext<GuidePanelState | null>(null);
const ReportGuideSceneContext = createContext<(scene: GuideScene) => void>(() => {});

export function PrototypeGuideProvider({ children }: PropsWithChildren) {
  const [scene, setScene] = useState<GuideScene>("personal");
  const [expanded, setExpanded] = useState(false);
  const [view, setView] = useState<GuideView>("notes");
  return (
    <ReportGuideSceneContext.Provider value={setScene}>
      <GuidePanelContext.Provider value={{ scene, expanded, setExpanded, view, setView }}>
        {children}
      </GuidePanelContext.Provider>
    </ReportGuideSceneContext.Provider>
  );
}

export function useGuideScene(scene: GuideScene | null) {
  const report = useContext(ReportGuideSceneContext);
  useLayoutEffect(() => {
    if (scene) report(scene);
  }, [report, scene]);
}

export function PrototypeGuide() {
  const panel = useContext(GuidePanelContext);
  const [showDocument, setShowDocument] = useState(false);
  if (!panel) return null;
  const { expanded, setExpanded, view, setView } = panel;
  const scene = scenes[panel.scene];
  const entries = view === "notes" ? scene.requirements : Object.keys(requirements) as RequirementId[];
  const readingDocument = view === "notes" && showDocument;

  return (
    <details className="account-guide" data-exclude-from-product="true" open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>原型说明</summary>
      <div className={readingDocument ? "account-guide-panel account-guide-panel-document" : "account-guide-panel"}>
        <div className="account-guide-switch" role="group" aria-label="原型说明内容">
          <button type="button" aria-pressed={view === "notes"} onClick={() => setView("notes")}>说明</button>
          <button type="button" aria-pressed={view === "requirements"} onClick={() => setView("requirements")}>需求列表</button>
        </div>
        {view === "notes" && (
          <div className="account-guide-document-actions">
            <button type="button" aria-controls="account-guide-document" aria-expanded={readingDocument} onClick={() => setShowDocument(value => !value)}>
              {readingDocument ? "返回当前说明" : "查看完整需求"}
            </button>
            <a href={requirementsDownloadUrl} download="领榜设置入口与账号注销需求.md">下载 Markdown</a>
          </div>
        )}
        <div id="account-guide-document" className="account-guide-content" hidden={!readingDocument}>
          {readingDocument && (
            <Suspense fallback={<p role="status">正在加载需求文档…</p>}>
              <PrototypeRequirementsDocument />
            </Suspense>
          )}
        </div>
        {!readingDocument && (
          <div className="account-guide-content" key={view === "notes" ? scene.title : view}>
            <h2>{view === "notes" ? scene.title : "设置入口与账号注销"}</h2>
            <p className="account-guide-scope">本次范围为个人中心点击头像进入设置，以及从设置进入注销、检查、确认和查看结果。注销流程和客服二维码仅用于演示。</p>
            <ul>
              {entries.map(id => {
                const requirement = requirements[id];
                return (
                  <li key={id}>
                    <h3><span>{id}</span> {requirement.title}</h3>
                    <p>{requirement.rule}</p>
                    <p><strong>验收</strong> {requirement.check}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
