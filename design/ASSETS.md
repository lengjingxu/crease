# CREASE 可复用设计资产

先按 [产品规范](../design.md#产品页面与任务流程) 填 [接入模板](PROJECT.md)。对照下表选资产，按 [工程接入步骤](../design.md#新项目接入) 和 [交互原则](INTERACTION.md) 实现，再填 [验收清单](ACCEPTANCE.md)。

## 能力边界

| 层 | 仓库已有 | 目标项目负责 |
| --- | --- | --- |
| [crease.css](../src/theme/crease.css) | Tailwind v4、语义色、中文字体、玻璃、黑亚克力、冰蓝光与动效样式 | 构图、首屏信息顺序、响应式重排、触发时机和状态逻辑 |
| [WorkspaceShell](../src/components/kit/workspace-shell.tsx) | 桌面侧栏、手机菜单、当前项、导航回调、流光控制、视差和入场。内容按 active 重建 | 替换示例品牌与链接，连接路由、历史、页面标题、滚动及焦点恢复。切换栏目会丢失内容子树的局部状态 |
| [shadcn/ui](../src/components/ui/) 与 [Dialog](../src/components/ui/dialog.tsx) | [统一控件尺寸](../design.md#控件尺寸与对齐)与键盘语义。弹窗可在关闭时聚焦仍挂载的打开控件 | 可见标签、错误关联、跨路由触发项定位、全部触控热区实测 |
| [DataTable](../src/components/kit/data-table.tsx) | 本地表格每页五条，表内搜索、排序和跨页选择 | 远程数据契约与跨路由恢复 |
| [项目管理](../src/templates/admin.tsx) 与 [列表详情](../src/components/kit/list-detail.tsx) | 三项摘要、桌面分栏、手机详情、每页四条、跨页定位 | 业务字段、路由适配、查询隐私、账号隔离、远程读写与失败处理 |
| [反馈组件](../src/components/kit/feedback.tsx) 与 [通知](../src/components/kit/toast.tsx) | 加载、空、错误视图，同步确认回调，Toast 与带动作的通知 | 计时、防重、真实请求、取消、错误重试、撤销与数据一致性 |

独立的[高密度项目台账](DENSE-WORKBENCH.md#组件与实现边界)位于 `/examples/ledger.html`。运行 `npm run export:ledger` 生成 `output/ledger/examples/ledger.html`，不覆盖组件库单文件。

## 门店运营工作台

[工作台](../examples/store/workbench.tsx) 复用台账工作区和唯一主题。[门店模板目录与接入示例](STORE.md)列出十个入口、共享状态和动作接口。组件库从 `/examples/library.html#area-shifts` 进入矩阵，原 `#purchase` 仍直达采购，独立入口为 [store.html](../examples/store.html)。React Activity 保留场景组件状态，浏览器历史记录场景入口，已隐藏场景的副作用暂停。导出命令 `npm run export:store` 单独写入 `output/store/`。

| 示例 | 本地实现 | 接入业务时补齐 |
| --- | --- | --- |
| [采购录入](../examples/store/purchase.tsx) | 商品编码、整数数量、分单位金额、定位错误、单份本地暂存和模拟提交 | 商品与供应商目录、草稿隔离、服务端校验和幂等提交 |
| [费用对账](../examples/store/bills.tsx) | 固定门店、供应商和月份，按状态或关键词筛选。差额按供应商减内部金额计算，标记保留原金额，补录候选另计 | 账单导入、候选查询、审批和纠错留痕 |
| [周排班](../examples/store/roster.tsx) | 同人同日一个班次。分早晚班计算全店缺口，超排不抵另一班缺口。按周保留撤销栈 | 可用性、资格、工时和休息规则校验、并发和发布 |

[样本和计算](../examples/store/data.ts) 不请求外部服务。手机采购只展开当前行，按笔对照账单，排班按日操作。平板净宽足够时左右分栏，排班保留七天矩阵。参见[工作页交互基线](INTERACTION.md#工作页交互基线)和[反馈示例](../examples/store/feedback.tsx)。

## 项目管理工作页

打开 `/examples/library.html#admin`。预算和项目数统计所有记录，搜索、筛选及排序作用于列表，CSV 导出当前条件下的全部页。批量模式的全选只选当前页，已选数量跨页累计，退出批量模式清空选择。删除前确认名称和数量。

1. 按下文「资产依赖」接入主题、shadcn 组件和 ToastProvider。对照 [组件库入口](../examples/library.tsx)，工作页给 WorkspaceShell 传 `compact`，保留导航菜单、流光控制和工具栏，跳过整页入场。弹层导航在关闭后切换，避免关闭时抢回已恢复的焦点。
2. 从 [list-detail.tsx](../src/components/kit/list-detail.tsx) 引入 `SummaryStrip`、`ListDetail` 和 `useListHistory`。摘要传三项 `{label, value}`。列表和详情分别传给 `list` 与 `detail`。宽度达到 768px 时并排显示，窄屏由 `open` 选择当前层。为行按钮提供唯一、稳定的 DOM id，详情标题加 `data-detail-title` 和 `tabIndex={-1}`。
3. 参照 [管理模板](../src/templates/admin.tsx) 分离 [查询与导出](../src/templates/project-list.ts) 和 [样本](../src/templates/project-data.ts)。数据就绪后挂载列表。项目百分比文本与 Progress 的 value 取同一字段。合成记录的交付日期和节点由样本提供，新项目默认待安排。
4. 路由采用 `#栏目&字段=值`。在该栏目调用 `const {params, update} = useListHistory("admin")`。用 `params.get("q")` 等读取条件，`update({q, page:"", item:""})` 替换当前条目并清除页码与选中项。桌面选行调用 `update({item:id})`，手机调用 `update({item:id, detail:id}, true)`，先保存来源行再压入详情。站内详情用浏览器后退，直达示例 `#admin&detail=CR-011` 的返回按钮定位到第 3 页。
5. 对照 [验收清单](ACCEPTANCE.md) 检查跨栏目、前进后退、直达与删除。Node.js 22.6+ 可运行 `node --experimental-strip-types --test tests/admin.test.mjs` 核对本地筛选、页码、进度数据及 CSV。

**状态范围**　公开示例的关键词、状态、排序、页码与项目 ID 写在地址片段。焦点、行偏移、各栏目最近一次列表、勾选和项目增删只保存在当前文档的内存中。刷新后按地址重新查询初始样本。此 hook 面向窗口滚动和同步渲染的列表，依赖浏览器 History API 和可用的 crypto.randomUUID。接入其他路由、嵌套滚动区或虚拟列表时，由业务适配历史条目与渲染时机。敏感查询留在会话内，切换账号或权限时清理快照与选择。

## 十一个可运行页面

运行 npm run dev 后访问 /examples/library.html，通过左侧导航或手机菜单切换。

| 地址后缀 | 模板 | 已实现交互 |
| --- | --- | --- |
| #admin | 管理后台 | 指标、状态筛选、搜索、排序、分页、跨页选择、新建、详情、删除确认、CSV 导出 |
| #analytics | 数据分析 | 周期切换、对比柱图数值、刻度转化环、CSV 报表 |
| #tasks | 任务协作 | 分栏、搜索、新建、编辑、状态迁移、完成进度 |
| #files | 文件管理 | 本地导入、类型筛选、搜索、预览、下载、移除确认 |
| #notifications | 通知中心 | 全部/未读、详情、自动已读、全部已读 |
| #content | 内容中心 | 文章与图片卡片、搜索、文章阅读、图片放大 |
| #assistant | AI 对话 | 发送、等待、停止、失败重试、历史清空、模拟失败 |
| #settings | 偏好设置 | 表单校验、标签页、通知开关、保存反馈 |
| #components | 组件与状态 | 按钮、徽标、输入框、提示、弹窗、告警、进度、骨架、空白与错误 |
| #companion | 折光动态形象 | 七种状态、播放/暂停、动作重播、嵌入场景 |
| #interactions | 交互实验室 | vibedesign.tips 全站 22 个交互逐项以 CREASE 方案实现：按压、级联菜单、ASCII/抖动、同心圆角、拖拽让位、书本卡片、中英混排、Wiki 目录、浮层选择、液态玻璃、缓动曲线、消息气泡、冲击波光晕、删除四式、界面连续性、Toast/通知双通道、加载规则、全息卡片、滚动驱动、选择控件、环形卡片、空状态四级 |

管理后台在同一文档内跨栏目保留数据。其他业务模板的本地数据在离开或刷新时重置。导出为真实 CSV 下载，但项目增删不写入服务器。AI 模板明确使用本地规则演示，无真实模型请求，也不模拟逐字流式生成。

## 资产依赖

1. 按 [新项目接入](../design.md#新项目接入) 准备 React + TypeScript + Tailwind v4 和 shadcn，设置 @/ 指向 src/。
2. 复制 src/theme/crease.css，在应用入口导入一次；配置 @tailwindcss/vite 与 tw-animate-css。
3. 复制 src/lib/utils.ts、需要的 src/components/ui/ 文件及对应 kit 文件。安装 react、react-dom、radix-ui、lucide-react、class-variance-authority、clsx、tailwind-merge；版本以根 package.json 为准。
4. 静态页面根部使用 crease-canvas；需要当前模板的流光、视差和播放控制时，复制 WorkspaceShell、use-scroll-depth.ts、use-reveal.ts 及其 imports，仅复制 CSS 不足以启用这些行为。玻璃容器使用 crease-glass，重点黑色区域使用 crease-ink。全局深色模式将 .dark 放在 html 上，保证 portal 弹窗也继承。
5. 复制所选 src/templates/ 文件和它递归导入的依赖；内容模板还需 src/assets/ 三张原创 SVG。Companion 必须连同 companion.css 复制；交互实验室必须连同 interaction-lab.css 复制。动效令牌与交互层（按压、滚动入场、退出、骨架扫光、Toast 动画）都在 crease.css 内，随主题一并迁移。
6. Outfit / Syne 为可选本地拉丁字体；中文由主题自托管 Noto Sans SC Variable，需安装 @fontsource-variable/noto-sans-sc；排版角色见 design.md。如使用 examples/library.tsx 的完整入口，同时安装 @fontsource/outfit 和 @fontsource/syne。

顶部“查看可复制源码”提供模板、组合组件与主题源码。该视图不包含完整依赖树；迁移仍须按 imports 复制基础组件。Tooltip 的使用区域需包裹 TooltipProvider。调用 useToast 的页面需挂载 ToastProvider。

## 组合组件 API

| 文件 | 导出与主要参数 |
| --- | --- |
| kit/workspace-shell.tsx | WorkspaceShell：compact（可选紧凑模式）、nav、active、onNavigate、actions、children；桌面侧栏、移动导航、背景流光播放控制与滚动视差 |
| kit/metric-card.tsx | MetricCard：label、value、unit、change、detail、trend、emphasis；Sparkline 可独立使用 |
| kit/data-table.tsx | DataTable：rows（唯一 id）、columns、searchText、label、onDelete、state、onRetry；列用 render 定义内容，sortValue 启用排序；align: "right" 对齐数值列 |
| kit/content-card.tsx | ArticleCard / ImageCard：文章摘要与阅读动作、图片及打开动作；图片失败显示明确状态 |
| kit/feedback.tsx | Notice：info/success/warning/error；StatePanel：loading/empty/error；TaskProgress：进度与取消；ConfirmDialog：受控确认框 |
| kit/chat-panel.tsx | ChatPanel：必传 onReply，可选 demo；纯文本安全显示、AbortSignal 取消 |
| kit/companion.tsx | Companion：state、animated、className；默认不播放动画 |
| kit/use-reveal.ts | useReveal(containerRef, key)：为容器内 [data-reveal] 元素接入滚动入场（45ms 阶梯、最多 8 档，reduced-motion 直接显示）；WorkspaceShell 已默认接入 |
| kit/toast.tsx | ToastProvider + useToast：toast(message) 默认顶部居中，紧凑工作页在底部显示；notify({title, body, actionLabel, onAction}) 右上通知卡堆叠；参数见 INTERACTION.md 016 |

DataTable 当前为本地五条分页，选择在搜索和分页间保留；删除回调接收选中 ID，实际删除由调用者负责。远程分页应由业务页明确实现服务器契约，不能把本地分页当远程数据接口。ConfirmDialog 的 onConfirm 为同步动作；异步删除应由调用者增加提交中、错误和关闭策略。

ChatReply 签名为 (text, signal, history) => Promise<string>。history 包含本次用户消息；重试不会重复追加用户消息。真实适配器需将 signal 传给 fetch，检查响应状态并抛出可展示的中文错误。认证密钥只留在服务端。停止后即使旧请求继续返回，也不会写入新对话。当前组件不提供 token 流式协议。

## 基础组件

src/components/ui/ 包含 shadcn Button、Input、Dialog，以及 Card、Badge、Table、Alert、Skeleton、Progress、Tabs、Textarea、Checkbox、Select、Switch、Tooltip、AlertDialog。使用项目内版本以保留主题色与触控尺寸调整。不要重新安装覆盖定制 Button。

## 折光 · ZHÉ

原创 SVG 与 CSS，带两枚极简眼点的白色柔软凝胶体，冰蓝边缘与局部暗部表达体积，告警时身体泛红。无需 Canvas、WebGL 或图片请求。渐变 ID 及聊天输入 ID 支持同页多实例。

| state | 含义 | 动作 |
| --- | --- | --- |
| idle | 待命 | 轻微呼吸与体积交换 |
| listening | 倾听 | 收窄、向上拉伸与侧倾 |
| thinking | 思考 | 不对称轮廓持续流动 |
| speaking | 回应 | 身体边缘柔性波动 |
| success | 完成 | 压缩、弹起、落地回弹一次 |
| error | 需要协助 | 收紧、短暂轻颤一次，身体泛红 |
| sleeping | 休息 | 扁平低伏，静止 |

持续动画必须提供暂停入口；系统 prefers-reduced-motion 时停用动画。状态始终同时有文字，不能只靠动作表达进度。完成/错误重播需重新挂载（例如修改 key）。应用内默认 animated=false，实验页显式启用动画。

### 形象细节

抽象形象只使用两枚极简眼点，不使用嘴、面罩、天线或机械外壳。轮廓以同拓扑 SVG 曲线变形，完成和告警用压缩回弹表达；暂停冻结当前动作而非重置。CSS 路径形变仅用于单个小型 SVG，不应用于页面大面积滤镜。减少动态效果时保留每种状态的静态轮廓。眼点随身体运动，待命轻眨、思考微移、完成微弯、告警收紧、休息闭合；暂停与减少动态效果同样控制眼部动画。

动作组织参考 [iduu/grokbot-animation](https://github.com/iduu/grokbot-animation)。该项目无明确开放许可，因此这里只参考持续状态/一次性动作的组织方式，未复制角色轮廓、素材或实现。src/assets 的庭院、红桥和折面也是本项目代码绘制的原创 SVG；它们与 design/references 的第三方研究稿件分开。

## 单文件预览与验收

运行 npm run export:library，输出 output/portable/examples/library.html。脚本、样式、字体和 SVG 内联，可独立转发预览；源码与文档仍以仓库为准。页面内 GitHub 文档链接需要网络，复制按钮依赖浏览器剪贴板权限。

新增资产需同时检查：320px/390px 手机与桌面、深浅模式、键盘焦点与 Escape、加载/空白/错误、正文对比度、减少动态效果。不要通过把正文缩到 12px 以下或隐藏溢出解决拥挤。仅多列对比可在局部横滚，常用详情入口保持可见，整页不允许横向溢出。主题文件提供统一材质，具体页面仍需版式与交互验收。


## 精细度与场景构图 · 2026-10-22

扩展组件不能把原稿简化成等大的圆角卡片。新场景必须有独立构图与至少一个有信息价值的视觉细节：数据分析以对比柱图和转化仪表为中心；任务协作用进度黑板、日程刻度与分栏卡片；文件管理以建筑视觉与文件缩略图组织资源；通知中心使用时间分组、未读刻度和阅读状态。

新增 kit 组件：PageHeading（eyebrow/title/description/actions）、BarChart（data/label/unit）、ProgressRing（value/label/size）、MaterialStudy（独立的材质与光影实验）。BarChart 的数据必须为非负有限数，触控/键盘均可选中柱形读取精确数值；ProgressRing 将进度限制到 0–100。

MaterialStudy 使用真实 backdrop-filter，红色路径和冰蓝光位于玻璃下方。环境光强度可调，光影播放由用户主动开启并可暂停；不依赖 WebGL、远程图片或额外动画库。动画在减少动态效果设置下停止。它不是生成图片，可直接复用组件和主题样式。

crease.css 中的 crease-workspace 是产品画布：提供局部环境光、玻璃边缘和黑色反射。WorkspaceShell 已使用此类；独立项目若不用布局壳，应自行在页面根部添加 crease-canvas crease-workspace。主题包含 crease-instrument（仪表反射）、crease-optical（透光层）、crease-lift（轻悬浮）、crease-image-frame（图像边缘）、crease-ticks（刻度）及入场/图表动效。不要给所有容器都加装饰，重点模块与安静区域必须同时存在。

悬停反馈仅在精细指针设备启用。新增动效按 [输入与动效分级](../design.md#输入与动效分级) 选择令牌。高频操作不等待动画结束。减少动态效果时关闭位移动画。光源与卡片本身分层，禁止用整体降低文字 opacity 伪造玻璃。

文件模板仅接受 PNG/JPG/WebP/TXT/MD，每个文件不超过 10 MB；不上传，离开页面释放 Object URL。初始 SVG 是受信任的项目原创资源，不接受用户 SVG。文件删除只改变本地列表，下载为实际浏览器下载。通知和任务也仅使用内存状态，不能宣称已写入外部服务。

视觉验收不能仅检查功能和溢出：需查看真实桌面与手机截图，检查高光/接触阴影是否区分层级、重点黑色是否够黑、红色是否承担引导、中文字是否清晰、图表是否有单位与读数；再在正常/减少动态两种模式验证动作。新增页面不以数量作为完成标准。

## 流光与视差的接入边界

流光规则集中在 [design.md 的背景流光](../design.md#背景流光)。WorkspaceShell 默认播放背景光，可暂停并处理页面可见性；MaterialStudy 的局部光影与 Companion 的身体动画有各自独立开关。不要把三个开关合并成含义不明的“全部动画”，也不要仅加入 crease-workspace 类就声称流光控制与视差已接入。

## 滚动视差

WorkspaceShell 已接入 use-scroll-depth.ts。复制布局壳时需同时复制此 hook 与 crease.css。远景冰蓝光以正文 35% 的速度滚动，中景反射以 70% 的速度滚动，内容保持原生 100% 滚动。data-background-depth 的 0.65 / 0.3 是向下补偿的位移倍率，不是视觉滚动速率；实际速率为 1 减去该倍率。不劫持滚轮、不改变正文和按钮的位置。材质实验中的黑色板、透镜与玻璃板使用不同局部位移，最大 36px；独立 translate 属性与原有旋转、播放动画互不覆盖。

手机触控滚动同样启用。prefers-reduced-motion 改变时即时清除偏移并解绑滚动监听；路由切换和卸载会取消待执行帧。每次滚动最多安排一个 requestAnimationFrame，仅修改装饰层，不触发 React 重渲染。背景单独裁切，不在侧栏祖先上设置 overflow:hidden，以保留 sticky 导航。顶部“滚动视差”源码项可直接复制 hook。

### 控件精修

输入、标签页、按钮与弹窗的材质规则已包含在 crease.css 中，portal 弹窗也继承。DataTable 列可用 align: "right" 对齐金额，基础 Dialog 处理窄屏弹窗滚动，关闭时恢复仍在页面上的打开控件焦点。具体层次与动效参数见 design.md 的「控件细节与层次」。
