# CREASE 产品设计规范与组件库

白色场域、透光玻璃、深黑亚克力、冰蓝环境光与信号红构成 CREASE 的视觉语言。中文排版与 shadcn/ui 组件贯穿展示页和工作页。产品接入以用户能完成一项任务、离开后能接着做为验收标准。

## 新项目接入

1. 在本仓库工作先读 [AGENTS.md](AGENTS.md)。按 [产品规范](design.md#产品页面与任务流程) 区分展示页与工作页，用 [接入模板](design/PROJECT.md) 写下桌面和手机首屏、主任务、返回路径及状态归属。
2. 对照 [资产边界](design/ASSETS.md#能力边界) 选组件，按 [工程接入步骤](design.md#新项目接入) 接入主题、字体和 shadcn。按 [交互原则](design/INTERACTION.md) 实现目标项目的导航、数据与反馈。
3. 在目标项目跑通主任务、返回与失败重试，填写 [验收清单](design/ACCEPTANCE.md)，保留可复查的截图与行为记录。提交、合并和发布遵循目标项目自己的授权。

## 选择对照样本

| 本地入口 | 适合核对 |
| --- | --- |
| /examples/theme.html | [最小示例](examples/theme.tsx) 的材质、字体、明暗切换和表单。设计语言页的“复制完整主题”只复制 [主题 CSS](src/theme/crease.css) |
| /examples/store.html | [门店运营](examples/store/workbench.tsx) 的[十个门店模板](design/STORE.md)，默认打开区域调班矩阵 |
| /examples/ledger.html | [高密度项目台账](examples/ledger/main.tsx) 的异常比对、连续复核、批量分派和键盘操作 |
| /examples/library.html | [组件库](examples/library.tsx) 的壳、控件和局部交互。管理后台演示列表与详情的跨页恢复，其他场景按需接入 |
| / | 三组参考研究与原主题的比例、构图和光影。工作页按任务安排信息顺序 |

## 门店运营工作台

界面开发先看[前端开工与交付](design.md#前端开工与交付)和[工作页交互基线](design/INTERACTION.md#工作页交互基线)。

组件库搜索「门店运营」或按场景名直接进入，或直接打开 `/examples/store.html`。运行 `npm run export:store` 后双击 `output/store/examples/store.html`，无需启动服务。桌面左栏、手机顶栏可切换[十个场景](design/STORE.md)。旧入口可用 `#purchase`、`#bills`、`#roster`、`#ledger` 直达。旧台账和管理后台的入口不变。

- 在采购单定位第 15 行，数量改为 1，合计变为 1,305.00 元。用 A01 至 A15 编码加行，Tab 切格，Enter 连续录入。暂存后可重新打开同一文件选择「恢复暂存」。模拟提交会清空这份暂存并锁定当前单据。
- 在对账页按上下键选行，核对仓储费差额后标记原因。标记后自动定位当前范围内下一处异常，默认到未匹配的包装费，选择补录账单 S06 再确认。可撤销标记或取消匹配。
- 在排班页用方向键移到目标格，选择早班、晚班或休息，或与同日其他店员交换班次。点人员格展开改班和换班。周五选店员09补早班，缺口变为 0。撤销仅影响当前周。
- 使用本地虚构数据。十个场景间切换保留编辑进度，刷新或退出工作台后仅保留主动暂存的采购单和台账个人视图。详见[工作台边界](design/ASSETS.md#门店运营工作台)。

用 `node --test tests/*.test.mjs` 检查数据规则，导出后运行 `node tests/verify-ledger.mjs output/store/examples/store.html` 检查入口、字体与离线资源。

## 高密度项目台账

开发时打开 `/examples/ledger.html`。运行 `npm run export:ledger`，双击 `output/ledger/examples/ledger.html` 即可离线使用。运行 `node --test tests/*.test.mjs` 和 `node tests/verify-ledger.mjs` 检查样本、连续处理与单文件依赖。

默认列出 63 条待复核异常。单击「纸桥地图」查看超支金额，填写原因后选择「处理并下一条」。按 Esc 回到列表。勾选表头只选本页，再点「选择全部筛选结果」才跨页。数据为虚构样本，刷新重置业务变更，主动保存的视图留在本机浏览器。详见[台账规范与示例边界](design/DENSE-WORKBENCH.md#组件与实现边界)。

## 项目管理工作页

运行开发服务后访问 `/examples/library.html#admin`，或在组件库搜索「项目管理」。在桌面选择左侧项目，右侧查看交付进度、下一节点和日期。手机点整行进入详情，返回后接着看原来的记录。排序、批量选择和导出位于列表下方。

试试搜索「城市」、筛选「进行中」、按预算降序，到第 2 页打开「城市导视设计」，再经菜单切换栏目并返回。点击顶部「查看可复制源码」可选「摘要、列表详情与返回」「项目查询与导出」「项目样本」。依赖、接口与保留范围见 [工作页接入](design/ASSETS.md#项目管理工作页)。

## 运行

Node.js 22+。

~~~sh
npm ci
npm run dev
~~~

打开终端输出的本机地址。生产检查：

~~~sh
npm run build
npm run preview
~~~

## 参考页

- /#finance — Financial Dashboard：银行卡与费用嵌套、收支模块、点阵、增长环、年度套叠圆、三张活动卡、股票折线与评价。
- /#travel — TripAI：风车场景、磨砂导航、助手、天气/预算/繁忙度卡、地点示意图。源稿仅有倾斜静帧；被裁切的区域不声称精确还原。
- /#people — HR：胶囊导航、占比分段、四栏卡片、人物、细柱图、刻度计时器、折叠设备、日历与跨行叠层任务卡。
- /#system — 主题变量、材质、字体与基础组件。
- /#original — 完整保留原主题的总览、日常、亮点、模板与规范。

所有业务数据为演示。周期/年份切换、搜索、评价、验证状态、计时、任务复选框、邀请表单、折叠项、月份、旅行分类/收藏/地图缩放均在本地运行；刷新或切换参考页后恢复初值。助手是明确的本地示例回复，不调用 AI 或其他外部服务。没有真实支付、邮件或预订。

## 实现

React 19 + TypeScript + Vite + Tailwind CSS v4。Button、Input、Dialog 使用 shadcn/ui（Radix）。Outfit / Syne 与 Noto Sans SC Variable 中文字体自托管。

- [src/theme/crease.css](src/theme/crease.css)：可独立迁移的 Tailwind v4 / shadcn 主题；包含完整语义色、玻璃、冰蓝光、深黑亚克力与深浅模式。
- src/theme/references.css：三个参考页的结构、材质和响应式布局。
- src/theme/studio.css：主题规范与参考页导航。
- src/components/studio/references.tsx：三个独立页面及交互。
- src/components/ui/：shadcn 基础组件。
- [design/DIRECTION.md](design/DIRECTION.md)：原图出处、逐图分析、结构对应、取舍及素材限制。

## 来源与素材

原图保存在 design/references/，来自用户指定的公开 Dribbble 稿件，仅作设计研究。HR 人像与 TripAI 风车/缩略图从这些图中裁切提取，保存在 src/assets/reference-details/，由组件直接导入，托管在子路径下也能正确解析；原稿、照片与品牌的权利归各自权利人，不将其声明为原创或可自由商用素材。新页面中的示意地图、图表与 CSS 材质由代码绘制。

原主题的视觉方法来自 Mirror’s Edge，而非游戏素材：白色环境、必要体块、红色引导。原主题标志和 public/sources/red-line.svg 保留；没有引入游戏截图、角色或官方宣传图。

原主题来源：https://bloom-gem-crane-flame.grok.me

## 扩展组件库

访问 **/examples/library.html**：管理后台、数据分析、任务协作、文件管理、通知中心、内容中心、AI 对话、偏好设置、组件与状态、交互实验室、原创动态形象「折光」。交互原则见 [design/INTERACTION.md](design/INTERACTION.md)：vibedesign.tips 全站 22 个交互已逐项在交互实验室以 CREASE 方案实现，动效令牌与交互层位于 crease.css。包含实际 shadcn 基础组件和可复制组合组件，参见 [设计资产说明](design/ASSETS.md)。全部中文，支持深浅模式和手机布局。

~~~sh
npm run export:library
~~~

生成自包含预览 output/portable/examples/library.html，可单文件转发。源码在 src/components/kit/ 与 src/templates/，依赖见 [资产说明](design/ASSETS.md#资产依赖)。

## 发布到报匣（快应用）

~~~sh
npm run build:readroom
~~~

生成 dist-readroom/：首页、examples/library.html 与 examples/theme.html 各为一个自包含 HTML（脚本、样式、字体、图片全部内联，打开后不再加载分包），把目录内容打成 zip 即可发布为快应用。

组件实验室新增可调冰蓝光的材质演示；玻璃透光、黑色反射、刻度图表和按下/悬停反馈均来自同一主题文件。新模板支持本地文件导入、任务迁移和通知已读等真实页面内操作。
