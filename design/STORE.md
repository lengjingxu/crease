# 门店运营模板目录

[工作台入口](../examples/store.html) · [模板导出](../examples/store/templates.ts) · [六场景数据](../examples/store/sample.json) · [交付验收](ACCEPTANCE.md#门店模板联动)

## 选择入口

组件库导航和「查找设计资产」按中文名称或路由名查找，搜索「门店运营」可列出十项。工作台桌面左栏或移动顶栏切换。下表的片段也适用于 /examples/library.html。无片段的 store.html 打开区域矩阵，ledger.html 仍打开项目台账。

|入口|模板|主任务|状态归属|
|---|---|---|---|
|[#area-shifts](../examples/store.html#area-shifts)|[AreaShifts](../examples/store/regional.tsx)|矩阵找缺口或队列核对班次，预览两店后手动确认|排班版本、候选与借入记录|
|[#clock-review](../examples/store.html#clock-review)|[ClockReview](../examples/store/reviews.tsx)|逐人比对计划、原卡与依据，修正或退回|按人员保留输入与原始记录|
|[#visit-review](../examples/store.html#visit-review)|[VisitReview](../examples/store/reviews.tsx)|放大、切换同一问题前后照，通过或退回|按问题编号配对证据|
|[#sales-followup](../examples/store.html#sales-followup)|[SalesFollowup](../examples/store/tracking.tsx)|按差额下钻门店与商品，创建跟进|按月、项目、店、商品保留草稿与任务|
|[#usage-review](../examples/store.html#usage-review)|[UsageReview](../examples/store/tracking.tsx)|按项目功能查覆盖与重叠，核验凭证|月、BU、人员、项目与功能|
|[#store-guide](../examples/store.html#store-guide)|[StoreGuide](../examples/store/regional.tsx)|查询明早缺人门店，点明细交接调班预览|查询时的覆盖快照和版本|
|[#roster](../examples/store.html#roster)|[Roster](../examples/store/roster.tsx)|单店周表、改班、补班和交换|周次、14 名本店员工和区域借入人数|
|[#purchase](../examples/store.html#purchase)|[Purchase](../examples/store/purchase.tsx)|按编码录入并校验提交|当前单据和主动暂存|
|[#bills](../examples/store.html#bills)|[Bills](../examples/store/bills.tsx)|对比费用差额与未匹配项|标记、凭据、匹配与撤销|
|[#ledger](../examples/store.html#ledger)|[Ledger](../examples/ledger/main.tsx)|筛查异常与连续复核|列表查询、页码、草稿与返回位置|

## 最小接入

保留 [工程接入](../design.md#新项目接入) 的主题、别名、字体和 shadcn/ui 依赖，连同 examples/store、examples/ledger 与 src 相关模块一起引入。样例照片在 [photos](../examples/store/photos) 内，按原始问题编号配对。组件库源码选择器可查找 store 单个模块。直接挂载 Workbench 获得导航、主题、焦点、状态、防连点和六个新模板的本地动作回调。

```tsx
import { Workbench, demoData, type StoreAdapter } from "./examples/store/templates"

const adapter: StoreAdapter = {
  data: structuredClone(demoData),
  onAction(event) {
    console.log(event.scene, event.action, event.key)
  }
}

export function App() {
  return <Workbench start="area-shifts" adapter={adapter} />
}
```

URL 片段优先于 start。单独组合时在 StoreContext.Provider 下调用一次 useSchedule()，同一个 schedule 传给 AreaShifts、Roster、StoreGuide。ClockReview、VisitReview、SalesFollowup 读取同一上下文。原采购和对账继续使用 [本地数据](../examples/store/data.ts)，台账沿用原 ShellProps。单独渲染页面时沿用 [Workbench](../examples/store/workbench.tsx) 的工作区结构、样式和监听器。

onAction 是本地结果观察接口。参数含 scene、action、key 与可选 value。事件为 transfer、correct、request-note、approve、return、create、confirm-evidence 及 undo。查询与预览不发写入事件。跨场景使用 Activity 保留输入，刷新重置新场景。不要把回调直接作为持久化接口。接入方需提供权限、幂等、审计、版本冲突处理、凭证真实性、照片访问控制、撤销有效性和失败重试。服务端完成事务后才能显示成功。

## 联动规则

- 在门店与时段内部计算 max(需求 − 已排, 0)，再累加。余量不可跨店抵扣。矩阵用于横向扫查，队列优先展示缺口，两种模式共用日期、门店、班次、人选与预览。手机点缺口进入同一人选列表，返回或 Esc 退出。每个次操作使用无框文字，已选行和不可用原因同时可读。
- 调班确认时复核版本、日期、本人其他排班、目标仍有缺口、调出后仍满足需求。调出和调入共同生效、共同撤销。借入计入覆盖，保留原人员名册。时间按左闭右开区间比较。助手只提供带版本的预览入口，部分查询失败只显示进度和重试，禁止旧结果提交。
- 考勤事实与处理进度独立。缺卡不能按零工时结算。退回保留原卡，不减待核。巡店需同一检查项的独立证据，缺照拦截通过，退回须说明补证内容。放大退出后返回原图焦点。
- 销售按实销减目标排序。达成率用总实销除以总目标，零目标标未设，切换单店不变更全区数。目标、实销、达成率、差额右对齐，不重复金额列和筛选。已创建任务回显原内容，禁止重复创建。
- 用量先限定应覆盖人员，再按稳定人员 ID 取集合并集。存在有效确认凭证、仅匹配、未覆盖三类互斥。跨项目重叠可追溯到人，项目明细筛选不改变 BU 总数。仅查看匹配或完成调班不会形成用量凭证。

## 数据边界

示例采用固定上海时间 2030-06-20 18:00，区域仅演示次日两班，周表第 0 周周五映射云桥店。仅店员21满足调班条件，演示一次借调及撤销。数据适配器按样例的固定门店、人员编码、项目和证据键设计。更换日期、人员规模、规则和来源时需一起替换映射、展示文案和计算逻辑。示例工时按当日差值，销售金额为整数元。每个项目只示范一项功能。E-22 是虚构核验输入。督导助手仅识别本地明早缺人问题，按门店模拟分段读取，支持模拟失败、取消和复查。没有远程 AI、业务写入、登录凭据或通知服务。
