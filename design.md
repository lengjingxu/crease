# CREASE 产品设计与实现标准

桌面业务列表默认采用 [《CREASE B 端高密度数据工作台规范》](design/DENSE-WORKBENCH.md)。按台账任务选择紧凑表格、侧看详情和批量操作，概览与触屏分别按下文的场景规则布局。

## 前端开工与交付

每次新建或调整前端，包括单个组件、局部交互和移动端适配，开工前主动读取并使用 `impeccable` 主技能和 `emil-design-eng` 补充技能。先梳理任务路径、点击与滚动、成功反馈、失败纠错、撤销及焦点，再定手机、平板、桌面方案和可复测指标。缺少技能时明确告知缺项及影响，不标记为已使用。技能用于设计与检查，不加入产品运行依赖。每次交付附同视口前后图、操作与焦点记录、实测差异及未测项。新项目将[接入模板](design/PROJECT.md)中的规则片段写入自己的开发入口。

工作页默认采用[工作页交互基线](design/INTERACTION.md#工作页交互基线)。先核对数据与下一步，再做装饰。按压即响应，连续处理保留结果、下一条和撤销位置。按[分端验收](design/DENSE-WORKBENCH.md#分端操作验收)和[验收清单](design/ACCEPTANCE.md#工作页交互复测)核对。

## 接手顺序与当前基线

1. 本仓库先读 [AGENTS.md](AGENTS.md)。新项目先按 [产品页面与任务流程](#产品页面与任务流程) 填 [接入模板](design/PROJECT.md)，查 [资产边界](design/ASSETS.md#能力边界)，再按 [新项目接入](#新项目接入) 实现，依 [验收清单](design/ACCEPTANCE.md) 记录结果。
2. /examples/library.html 提供组件与场景示例。通过「门店运营」进入[高密度工作台](design/ASSETS.md#门店运营工作台)。/examples/theme.html 验证最小主题接入。根入口用于比较参考稿构图与细节。
3. 在修改前后用同页面、同视口、同明暗模式、同交互状态作对照；比较动画时暂停到可复现相位。保留本次相关截图与实际行为结果。
4. 参数与实现不一致时，先检查下表对应源码，说明差异并同步修正文档；不要把旧文案当成已实现功能。用户新反馈优先于历史研究档案。

| 本次工作 | 必须核对的实现 | 设计要求所在章节 |
| --- | --- | --- |
| 配色、玻璃、中文排版 | src/theme/crease.css、受影响的组件 | 语义颜色、材质、字体与阅读 |
| 刻字、按钮、表单与弹窗 | crease.css、src/components/ui/ | 控件细节与层次、亚克力刻字 |
| 流光与视差 | kit/workspace-shell.tsx、kit/use-scroll-depth.ts、crease.css | 背景流光；ASSETS.md 的滚动视差 |
| 动效、反馈与交互状态 | crease.css 的动效令牌与交互层、kit/use-reveal.ts、kit/toast.tsx、src/templates/interaction-lab.tsx | design/INTERACTION.md（22 条原则与落点） |
| 动态形象 | kit/companion.tsx、kit/companion.css | ASSETS.md 的折光规范 |
| 新业务场景 | src/templates/ 中最接近的模板 | 布局与信息密度；ASSETS.md 的场景构图 |

上表 kit/ 路径均位于 src/components/。目标是保持参考稿级别的构图与细节，沿用 CREASE 配色；不能把“更多页面”或“主题文件已接入”当作质量证据。

## 交付物与适用范围

| 文件 | 用途 |
| --- | --- |
| src/theme/crease.css | 唯一可迁移主题入口：Tailwind v4、shadcn 完整语义变量、浅/深色、字体栈、圆角、玻璃与环境光工具类 |
| examples/theme.tsx | 不依赖参考页 CSS、图片或业务数据的 React + shadcn 示例；可复制到新项目修改 |
| examples/theme.html | 独立入口，运行后访问 /examples/theme.html |
| design.md | 本仓库与新项目的设计规则、实现流程和验收标准 |
| AGENTS.md | 本仓库 Agent 的读取顺序、完成标准与提交流程 |
| design/ASSETS.md | 模板、组件 API、复制依赖与动态形象规范 |
| design/INTERACTION.md | 交互原则：动效令牌、22 条交互规则与代码落点（提炼自 vibedesign.tips 全站研究） |
| design/DENSE-WORKBENCH.md | 桌面业务列表的密度、字段预算、连续处理与验收目标 |
| design/PROJECT.md | 目标项目的接入记录与 Agent 指令片段 |
| design/ACCEPTANCE.md | 产品任务的操作、期望结果与证据 |
| design/DIRECTION.md | 本次三张参考稿的分析、来源与取舍，属于研究档案 |

可迁移栈：React、TypeScript、Tailwind CSS **v4**、shadcn/ui。crease.css 含 Tailwind 指令，必须经过 Tailwind 构建，不可作为普通 CSS 用 link 直接加载。不要混用 v3 的 @tailwind 指令或 HSL 三元组变量写法。

src/styles.css、src/theme/references.css、src/theme/studio.css 是本仓库的历史页面与展示布局，**不是新项目必须复制的文件**。不要把几千行参考页 CSS 当作通用组件库。

## 产品页面与任务流程

先用一句话写清「谁在这里做什么，看到什么才算完成」。例如，查找项目的完成点是打开正确记录，浏览概览的完成点是读出变化与下一步。以首屏不滚动时能否开始这件事决定模块顺序。

| 页面与设备 | 首屏和布局 | 材质与用色层级 |
| --- | --- | --- |
| 展示页 · 桌面 | 主视觉与标题构成主区，摘要和一个行动入口紧邻。后续用不同宽度的章节解释细节 | 白底留出空间，深黑亚克力承载焦点，玻璃透出冰蓝光。信号红指向行动或关键读数 |
| 展示页 · 手机 | 标题、主视觉的核心部分和行动同屏。裁切装饰边缘，次要图组顺序下移 | 保留一处深色焦点和清晰红色入口，文字落在稳定底色上，避免多层玻璃压图 |
| 工作页 · 桌面 | 持续可见的导航与主区分开。标题、查询条件、主操作及首批结果或首组字段同屏，辅助统计放侧栏或下方 | 玻璃划分工具区，数据面保持安静。黑色聚焦摘要，红色突出主操作，当前导航另有形状与文字标识 |
| 工作页 · 手机 | 顶栏保留当前位置和菜单或返回。单列先放搜索、已用筛选和首条结果，录入页先放首组字段和提交路径。指标折叠或下移 | 浅底连续阅读，黑色摘要紧凑，红色留给当前步骤的主要动作。次要动作收进菜单，错误附文字 |

同一路由若兼有展示和办理，按当前任务选一行执行。深色模式延续信息权重，采用下文语义色。验收时遮住装饰和插图，仍应看得出当前位置、可操作对象和下一步。

逐项查看交付的工作页示例见 `/examples/library.html#admin`。桌面左选右看，手机把三项摘要压成一条，在搜索和状态筛选下直接列出项目。复用步骤见 [项目管理工作页](design/ASSETS.md#项目管理工作页)。

### 导航与返回

桌面与手机使用相同的目的地名称和层级。可直达的页面用链接，局部操作用按钮，当前页标记 `aria-current="page"`。切换页面更新文档标题，首次进入定位主标题。离开内容区进入全局导航前，记住内容区最后的焦点。手机菜单选中后关闭，取消则归还菜单按钮焦点。详情独立打开时提供明确的上级列表入口。

| 时机 | 业务页应读写的状态 |
| --- | --- |
| 搜索、筛选或排序 | 区分全局导航搜索和列表查询。保存已提交的关键词、筛选、排序、每页条数和页码。可分享条件写入 URL，敏感条件留在会话内。输入过程不逐字新增历史，条件或每页条数变化回第 1 页 |
| 翻页 | 保持查询与排序，更新页码、总数与记录范围，显示结果区起点。仅最新查询可更新结果。批量选择按稳定 ID 记录，指明全选范围与跨页数量 |
| 切换栏目、进入详情或对比 | 离开前按页面与历史条目保存查询、滚动容器、可见记录 ID、相对偏移和触发控件。栏目另记最近一次列表状态。对比对象、顺序与对比页码独立于来源列表 |
| 浏览器前进或后退、页内返回、重访栏目 | 历史导航读取对应条目，重访栏目读取该栏目最近状态。先恢复条件和页码，等待数据及目标行就绪，再还原容器位置和触发焦点，聚焦时避免二次滚动。返回不重复压入详情历史 |
| 结果发生变化 | 页码越界时显示新的末页并更新范围。原记录已删除时说明变化，聚焦结果标题并播报数量。无结果保留查询。换账号或权限范围时清除旧快照与选择 |

**手机列表与对比。** 每行先给名称、状态、关键值与可直接点击的详情入口，次要字段进详情。普通查找无需横滑。确需逐列比较时，只让对比区横滚，保留对象名、字段名与单位，提供可点击的切换方式。显示「第几页 / 共几页」及上一页、下一页，边界禁用。软键盘、底部操作栏和安全区不得遮住焦点、最后一行或分页。

### 表单和结果反馈

- 字段提供可见中文标签和必要的格式提示。提交失败保留输入，字段旁写明改法，以 `aria-invalid` 和 `aria-describedby` 关联，聚焦首个错误。服务错误留在受影响区域并提供重试。
- 提交立即防重并标记忙碌。按 [交互原则 017](design/INTERACTION.md) 等待满 300ms 才显示一种加载提示，出现后至少保留 500ms。长任务显示进度与可用的取消动作。取消或过期响应不得改写新结果。
- 首次为空给创建入口，无匹配保留条件并可清除，全部完成显示结果，无权限说明申请路径。请求失败单独显示，保留可用内容。
- 写入成功后更新列表与计数，工作页在原位单次播报，独立短消息可用 Toast。可逆操作直接执行，撤销入口保留 8.5 秒，悬停、焦点进入、页面隐藏时暂停计时，撤销成功恢复原记录与位置，失败说明实际状态和重试方式。不可逆操作先用确认框点明对象、数量和后果。

### 输入与动效分级

触控热区至少 44 × 44 CSS px，含图标、复选框标签、关闭和翻页按钮，相邻热区不重叠。图标有中文可访问名称。用 Tab / Shift+Tab 顺序访问，按控件语义用 Enter、空格或方向键操作。焦点轮廓始终可见。模态框内圈定焦点，Escape 关闭当前层并归还焦点。拖动、滑动、悬停均提供可点、可键盘操作的等价入口。结果数和成功反馈用状态区礼貌播报，阻断错误及时播报。

| 层级 | 使用场景 | 减少动态时 |
| --- | --- | --- |
| 控件反馈 | 按下、选中、焦点用 `--dur-1` / `--dur-2`，立即响应 | 直接显示轮廓、文字与选中态 |
| 任务切换 | 浮层、详情展开用 `--dur-3` / `--dur-4`，退出更短。翻页与返回不重播整页入场 | 直接切换，保留位置、焦点与状态播报 |
| 展示与环境 | 图表首次描画可用 `--dur-5`。流光、视差、形象按场景选用，持续播放提供暂停 | 停止循环、视差与错峰，清除偏移，图表显示终值，形象保留静态状态 |

系统切换 `prefers-reduced-motion` 后即时生效。动画可中断，保存、导航与焦点恢复均不等待动画结束。

## 视觉方向

白色是场域，玻璃提供空间层次，深黑形成重量，红色标记行动。冰蓝只作为底层环境照明。沿用 Mirror’s Edge 的冷白建筑感、清晰路径与强对比，而不是游戏贴图、霓虹 HUD 或赛博界面。

- 页面以白色留白为主，黑色集中在有意义的重点模块。
- 红色必须可见：主行动、当前选项、关键进度/数据。不能退回只剩发丝线与小点。
- 冰蓝光放在画布下层，透过透明玻璃；不能把正文、按钮和每张卡都染成蓝色。
- 内容先于装饰。照片、图表、不同密度的模块构成节奏，不要把所有页面做成等宽等高的卡片墙。
- 用真实中文文案与信息密度设计；禁止用超小字号把内容强塞进原稿比例。

## 语义颜色

使用 bg-background、text-foreground、text-muted-foreground、bg-primary 等语义工具类，禁止在业务组件里重新定义一套近似颜色。

| 语义 | 浅色值 | 用法 |
| --- | --- | --- |
| background / foreground | #ffffff / #0a0a0c | 页面与正文 |
| muted-foreground | #555b63 | 标签、说明、时间，不通过降低父元素 opacity 模拟 |
| primary / primary-foreground | #d31218 / #ffffff | 主要行动，shadcn 默认 Button 自动采用 |
| accent / accent-foreground | #fceced / #a00d12 | 低权重选中区域与悬停 |
| destructive | #b60f16 | 错误与破坏性动作；必须同时有文字/图标，不能仅凭红色区分 |
| input / border | #89919b / #dce1e6 | 可交互输入边界 / 非交互分隔线 |
| ring | #d31218 | 键盘焦点 |
| chart-1…5 | 红、近黑及中性阶调 | 类别配合标签、线型或纹理，不能只靠颜色 |

深色错误文字使用更亮的 #ff777d，与 destructive-foreground 的近黑色配对。链接文字使用 text-accent-foreground，品牌 text-primary 不用于深色背景上的小字。

主题包含标准 shadcn card、popover、secondary、muted、sidebar 与 chart 变量及 Tailwind 映射。--signal 是品牌红，不是错误状态的唯一表达。

### 深色模式与黑色材质是两件事

全局深色模式把 dark class 放在 **html** 上，使 Dialog 等 portal 内的内容也继承主题。不要只把 dark 放在页面局部包裹层。

白色页面中的黑卡使用 crease-ink，不需要切换全局模式。它把内部正文与次级文字分别设为白色和 #c5cad2，并提供可读的浅红链接与悬停色，但不会重写所有嵌套组件语义；深色卡上的表单建议使用语义完整的 dark 区域，或把表单放在 Dialog 中。

## 材质：先有下层，再有玻璃

结构：crease-canvas 画布 → 半透明 crease-glass → 正文与控件。

| 工具类 | 物理含义 | 规则 |
| --- | --- | --- |
| crease-canvas | 白场、右上冰蓝光、局部红反射 | 放在页面/主要工作区底层，每个视口只需一个主光场 |
| crease-glass | 白色约 40%–74% 透明度、22px 背景模糊、边缘高光、接触阴影 | 配合 rounded-2xl p-6，不再加不透明 bg-gray-* 或重阴影 |
| crease-ink | 近黑亚克力、24px 模糊、微弱边缘反光 | 中心保持深黑，不能用大面积亮灰渐变模拟反光 |

材料工具类不包含宽高、圆角和 padding，让布局按场景决定。高频滚动列表只在外层使用一次玻璃，避免每行都创建 backdrop blur。模糊不能抹到内容层：禁止对卡片本身使用 filter: blur()。

静态 crease-canvas 的光场由 --crease-ambient / --crease-reflection 控制；WorkspaceShell 的流光由 crease-depth-far / crease-depth-near 的背景及动画控制，不能只改静态变量就声称工作区流光已更新。材质改 --crease-glass、--crease-ink、--crease-glass-shadow 等主题变量，所有改动集中在 crease.css；浅/深模式分别核对。工作区会局部调整白玻璃配方，不能把基础工具类的透明度范围当成所有场景的固定值。

## 背景流光

WorkspaceShell 的冰蓝远光与近层反射单程分别为 22 秒、30 秒，完整往返为 44 秒、60 秒，近层错开 8 秒起始相位。渐变画好后只动画 transform 与 opacity，不逐帧修改模糊半径或触发 React 渲染。光位于正文和玻璃下方，容器裁切溢出且不接收指针事件。

流光 transform 与滚动视差 translate 独立叠加：页面不滚动时也有缓慢光变，滚动仍保留远近层速差。手机延长周期至 28 / 36 秒。工具栏可暂停/恢复流光，暂停保持当前相位；切换模板保留暂停状态。页面隐藏时暂停，回到前台按用户的播放状态恢复。系统启用减少动态效果时显示静态光场，并隐藏流光开关。

复制 CSS 不会创建背景 DOM、工具栏控制或滚动监听。接入工作区流光与视差应复制 WorkspaceShell、use-scroll-depth.ts、use-reveal.ts 及其导入的基础组件；自建布局需显式实现同等结构与行为并验证。仅使用 crease-canvas 是静态主题接入。流光开关、MaterialStudy 的局部光影开关和 Companion 的动画开关各自独立。

视差倍率、位移边界与监听清理要求见 [ASSETS.md 的滚动视差](design/ASSETS.md#滚动视差)。

## 字体与阅读

- 拉丁正文/数字：Outfit 400/500。拉丁品牌标题：Syne 600。中文统一使用自托管 Noto Sans SC Variable（思源黑体字形），由主题 CSS 导入；支持 100–900 连续字重，避免不同设备依赖不同中文字体。Outfit 与 Syne 不提供中文字形。
- 正文段落：16px / 1.85（crease-body）；长文使用 crease-prose，行高 1.9、段间距 1.25em、行宽不超过 38em。密集界面的普通文案、控件、表格：14px / 至少 1.5（text-sm leading-6）。
- 次级说明与图表刻度：**不得低于 12px**（crease-caption / text-xs），重要操作不能用 12px。
- 产品页面主标题采用 crease-title 的 28–36px，章节 20–24px，卡片标题 16–20px；参考研究页的大型展示标题按构图单独验收。手机不压缩正文。
- 普通正文至少 4.5:1，大字和有意义的图形边界至少 3:1；玻璃按实际合成背景检查，不能只检查纯白底色值。
- 深黑卡上的正文保持白色，说明用浅灰。不要给整个已完成行加低 opacity 让文字消失；用复选框、删除线与标签表达状态。
- 输入框在手机上采用 16px 字号，避免浏览器自动缩放；触控目标至少 44px。

### 中文排版角色（直接复用）

| 工具类 | 字号 / 字重 / 行高 | 用途 |
| --- | --- | --- |
| crease-title | 28–36px / 550 / 1.4 | 页面标题，中文自然字宽，0.015em 微字距 |
| crease-heading | 20px / 550 / 1.5 | 区域、文章卡片标题 |
| crease-body | 16px / 400 / 1.85 | 说明与正文 |
| crease-prose | 16px / 400 / 1.9 | 多段中文阅读，自动段间距与合理行宽 |
| crease-label | 14px / 500 / 1.6 | 操作、字段标签 |
| crease-caption | 12px / 400 / 1.75 | 时间、辅助说明 |
| crease-eyebrow | 12px / 500 / 1.75 | 短章节引导，0.1em 字距 |

中文标题禁止套用 tracking-tight/tighter 与 leading-none；不要用细字重或降低透明度制造精致感。普通控件 500、标题 550、正文 400；已选中控件及主按钮的 600 字重按「亚克力刻字」规则使用；字重用真实可变字形，主题关闭合成粗体。段落采用严格中文禁则与自然换行，不手工插空格撑开汉字。数值继续使用 tabular-nums，紧字距仅用于纯数字/拉丁展示。中英文之间按语义留正常空格。

字体随构建自托管，不请求 Google Fonts；常规页面按 unicode-range 加载需要的分片。单文件导出会内嵌完整字体（约增加 6 MB），保证离线预览中文字形一致。组件实验室内有浅色/黑色材质中文样张，可用于后续项目验收。

## 布局与信息密度

使用 4px 间距基准。精细指针桌面台账按 [紧凑模式尺寸](design/DENSE-WORKBENCH.md#紧凑模式尺寸) 分配空间。以下为常规页面的布局基线。

页面内边距桌面 32–40px、手机 16px；主要模块 gap 20–24px；卡片 padding 24–32px，紧凑行内 12–16px。正文最大行宽约 60–70 个拉丁字符，不把说明铺满超宽画布。

每页先确定一个主任务，再分配主/次信息区。例如：财务以余额与趋势为主；旅行以目的地与行程为主；团队以进度与任务为主。保持三个层级：页面标题 → 区域标题 → 数据与说明。

桌面用 12 栏或主次区约 1.6:1。不是所有屏幕都维持同样列数：内容开始挤压时折叠为单列。320px 不能有页面级横向滚动；多列对比可在明确的局部容器横向滚动，常用详情入口保持可见。不要依靠 overflow:hidden 掩盖文字溢出。

圆角由 --radius 推导：控件约 8–12px，内容卡 20–28px，主画布 40px。不要所有元素都用同一个超大圆角。金额使用等宽数字，单位与说明必须可读。

## shadcn 组件约定

| 组件 | 使用方式 |
| --- | --- |
| Button | 默认 variant 为红底白字主行动；次要操作用 outline，轻操作用 ghost。一组操作只突出一个主按钮。触控热区宽高均至少 44px。 |
| Input | 使用可见 label；placeholder 不能替代 label；错误在字段下方，配合 aria-invalid、aria-describedby。 |
| Card / section | 普通容器用 card 语义；玻璃额外加 crease-glass rounded-2xl p-6。仅替换 shadcn 颜色变量不会自动生成玻璃。 |
| Dialog | 保留 Radix 的焦点圈定、Escape 和焦点返回；背景使用不透明 popover/background 保证阅读，禁止透明叠透明。 |
| Tabs / Navigation | 选中状态有明确文字对比、底色或底边，不仅靠几乎不可见的红点；支持键盘。 |
| 图表 | 只突出关键系列/当前数据；标明单位、时间范围、空状态。浅蓝环境光不能作为数据语义。 |

交互反馈按 [输入与动效分级](#输入与动效分级) 选择令牌，优先 opacity/transform，尊重 reduced-motion。需要 loading、empty、error、disabled 时必须设计真实状态，不能写死永远成功的界面。图标按钮必须有中文 accessible name。

## 控件细节与层次

- 分为三层：玻璃内容面板、轻微内凹的输入框、带边缘反光的操作按钮。输入底色与内阴影由 --crease-control / --crease-control-shadow 控制；深色模式单独定义，不能复用白色高光。
- 输入框、Textarea、Select 共用一个 2px 红色焦点轮廓，不叠加粗光晕。错误保留 destructive 边框，禁用与悬停不能覆盖错误语义。字段标签与输入保持真实 8px 间距。
- Tabs 选中项使用清晰文字、微高光、短红标记；键盘焦点另行保留。未选中文字使用 muted-foreground，禁止把文字 opacity 降到难以阅读。
- 数据表格外层使用 crease-data-table：轻表头、细行分隔，选中行带浅红底与左侧红边。金额列声明 align: "right"，同时作用于列标题、排序按钮及单元格。分页说明当前记录范围。
- Dialog 内容保持不透明以便阅读，边缘与投影负责层级；背景遮罩做 5px 模糊。关闭按钮至少 44px；弹窗高度不超过视口减 32px，内容超出时内部滚动。关闭后焦点返回打开弹窗的控件；自定义 onCloseAutoFocus 可覆盖这一行为。
- 控件反馈限于颜色、阴影、transform，采用短反馈令牌，弹窗退出 120ms。仅精细指针开启悬停位移；减少动态效果时取消位移和过渡。Tooltip 首次悬停等待 350ms，避免移动鼠标时不断闪现。

## 交互原则

动效与反馈的完整规范在 [design/INTERACTION.md](design/INTERACTION.md)，与本文件同级生效。工作页状态反馈优先遵循[工作页交互基线](design/INTERACTION.md#工作页交互基线)，以下为展示动效与通用组件示范。要则：只动 transform 与 opacity；退出恒短于进入；延迟成对出现（加载态 300ms 后显示、至少留 500ms；菜单打开约 220ms、关闭宽限 360ms）；错峰按 45ms 阶梯且最多 8 档；效果有配额（一屏一张全息卡、一页一种滚动特效、同时最多 3 个删除特效）；减少动态时遵守 [输入与动效分级](#输入与动效分级) 的静态呈现规则。时长与缓动只用 crease.css 的令牌：`--dur-1`（120ms）至 `--dur-5`（640ms）与六条角色缓动（`--ease-enter` / `--ease-settle` / `--ease-exit` / `--ease-move` / `--ease-continuity` / `--ease-overshoot`），禁止裸用默认 `ease`，linear 只给旋转与进度。按钮按下走下沉 1px + 投影塌陷（001）；嵌套圆角遵守 `内圆角 = 外圆角 − padding`（004）；能撤销就不确认（009）；反馈分 Toast 与通知卡双通道（016，kit/toast.tsx）；加载与空状态按 017 / 022 的成对规则。vibedesign.tips 全站 22 个交互已逐项在组件库「交互实验室」页用 CREASE 方案实现，新增交互先查该页与 INTERACTION.md 的对应编号，不另起一套。

## 亚克力刻字

标题与选中状态使用浅刻字：上缘暗切线、下缘反射光，保留不透明字形和原有语义文字色。它是 CSS text-shadow 的视觉模拟，不是真实三维凹槽。

- crease-title 自动带标题刻字；局部标题可添加 crease-engraved-title，短标签可添加 crease-engraved。工具类只改变文字光影，不修改背景、布局或正文颜色。
- Tabs 选中项、aria-pressed="true" 的 Button 自动添加刻字，字重 600。主按钮与当前导航采用适合红色亚克力的暗红切边；普通标题保持 550。
- 白玻璃、全局 dark、局部 crease-ink 分别继承 --crease-etch / --crease-etch-title。刻字类放在材质容器内部，避免在业务页写死白色高光。
- 控件的光影偏移约 1px，标题最多约 2px；不使用模糊发光、透明文字、粗描边、重复文字图层。正文、说明、未选中控件不叠加刻字。
- 高对比与强制颜色模式关闭文字阴影，保留原有文字与状态标记。组件实验室的「文字与材质」提供浅色玻璃、黑色亚克力的对照样张。


## 新项目接入

先填写 [接入模板](design/PROJECT.md)，用 [资产说明](design/ASSETS.md#能力边界) 核对所选组件的依赖与需补齐的行为。以下第 1–3 步验证主题，第 4 步在目标项目完成产品流程。

### 1. 准备工程

建立 React + TypeScript 工程，接入 Tailwind v4。Vite 使用 @tailwindcss/vite 插件；其他框架按 Tailwind v4 官方方式配置。安装：

~~~sh
npm install tailwindcss tw-animate-css @fontsource-variable/noto-sans-sc @fontsource/outfit @fontsource/syne
npm install -D @tailwindcss/vite
npx shadcn@latest init
npx shadcn@latest add button input dialog
~~~

先初始化 shadcn，再复制主题，避免初始化覆盖主题。按目标框架选择 shadcn 配置与 @/ 别名。本仓库使用 radix-ui，新生成的 shadcn 组件以其实际依赖为准，不要为了复制示例改掉已有组件实现。

若生成的 Button default/icon 尺寸不足 44px，分别改为 min-h-11 min-w-11 / size-11；紧凑 sm/xs 只用于非触控的辅助场景，移动端仍应扩大触控区域。

若生成的 Button destructive variant 写死了 text-white，改为 text-destructive-foreground，并移除 dark:bg-destructive/60；link variant 使用 text-accent-foreground。本仓库的 Button 已完成这两项适配，确保深色错误状态与链接对比度。

### 2. 复制并导入唯一入口

从本仓库复制 src/theme/crease.css 到目标工程相同目录。入口 CSS 只需：

~~~css
@import "./theme/crease.css";
/* 项目自身的布局样式写在这里。 */
~~~

主题已导入 Tailwind 与 tw-animate-css，不要再次重复导入，也不要保留 shadcn init 生成的第二套 :root / .dark / @theme inline 颜色定义。把 components.json 的 tailwind.css 指向入口 CSS（如果直接导入 crease.css，则指向 crease.css）。

应用入口导入字体及 CSS：

~~~tsx
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-500.css";
import "@fontsource/syne/latin-600.css";
import "./styles.css";
~~~

Tailwind 默认扫描项目源码。把组件放在工程源码目录内；若从外部包加载组件，在入口 CSS 用 @source 显式登记该包源码目录。

### 3. 先跑最小材质组合

~~~tsx
import { Button } from "@/components/ui/button";

export function Overview() {
  return (
    <main className="crease-canvas min-h-dvh p-4 sm:p-10">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="crease-glass rounded-2xl p-6 sm:p-8">
          <h1 className="crease-title">项目概览</h1>
          <p className="crease-body mt-4 text-muted-foreground">让目标、进度与下一步清楚可见。</p>
          <Button className="mt-6 min-h-11">创建项目</Button>
        </section>
        <aside className="crease-ink rounded-2xl p-6 sm:p-8">
          <h2 className="crease-heading crease-engraved-title">本周目标</h2>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">深色材料中的说明保持清楚可读。</p>
        </aside>
      </div>
    </main>
  );
}
~~~

这段只展示材质。完整弹窗、错误状态、项目新增和深浅切换见 examples/theme.tsx。本仓库运行 npm run dev 后打开 /examples/theme.html；生产构建也包含该入口。

### 4. 在业务页跑通任务

按 [接入模板](design/PROJECT.md) 记录的路径实现导航、数据读写和状态恢复。先完成一条从入口到结果再返回的路径，用真实长度的中文、长列表与失败响应检查两端布局，再扩展同类页面。删去重复装饰后复查材质层次与操作反馈。

## 交付验收

高密度业务列表加测 [台账验收清单](design/DENSE-WORKBENCH.md#台账验收清单)。产品接入用 [验收清单](design/ACCEPTANCE.md) 记录操作、期望结果、实测和证据，以下为视觉与实现检查要点。新增页面或全局主题调整需覆盖 1440、900、390、320px；单一组件细化检查其桌面与最窄可用视口。只有纯文档改动时，检查链接、路径、参数与源码一致性即可。出现故障、跨模块影响或架构调整再扩大测试，不机械重复全套检查。

以下适用项不满足时，不能以“主题已加载”替代完成：

- [ ] 在本次要求的视口下无页面横向溢出，中文不重叠、不被裁切。
- [ ] 常规文字至少 14px，注释至少 12px，段落 16px；浅/深材质上的文字都能读清。
- [ ] 白玻璃透出底层环境光，高光与阴影克制，没有大面积死灰填充。
- [ ] 黑亚克力中心足够深，文字清楚；冰蓝只作照明，红色形成明确行动节奏。
- [ ] 有主次信息结构，不是模板式等尺寸卡片堆叠；内容密度与业务相符。
- [ ] 输入标签、错误说明、焦点、键盘、44px 触控目标、空/加载/错误状态按需完整。
- [ ] 支持深色的项目，在 html.dark 下实际检查背景、图表、表单、Dialog portal，不能只切页面底色。
- [ ] 动效改动须实际播放验证，不能只看截图：流光暂停/恢复稳定，暂停不影响滚动视差；切模板保持暂停选择；后台暂停、回前台恢复遵循用户选择。
- [ ] 刻字改动检查白玻璃、黑亚克力与红色控件；正文和未选中项保持无阴影，高对比模式关闭刻字。
- [ ] 视差不影响原生滚动、点击和 sticky；正常与 reduced-motion 模式均可用，后者为静态光场且清除视差。
- [ ] 形象改动检查相应状态、暂停和 reduced-motion；保留抽象柔性轮廓与两枚极简眼点。
- [ ] 构建通过；验证本次修改影响的最小行为范围，并保存桌面/手机截图比较。

## 资产与边界

可迁移主题不依赖 Dribbble 原图、人物照片、风车裁图或品牌。这些保留在研究档案，不随新产品复制发布。生产项目使用自己拥有权利的图像与内容。独立示例只有代码、字体依赖、图标与演示数据。

本文件是工作标准，不是“加载后必然达到同等设计质量”的承诺。相同质量来自统一的主题约束、合适的业务版式、真实内容、截图比较和逐项验收。

## 扩展资产与页面模板

读取 [design/ASSETS.md](design/ASSETS.md) 获取十一个模板、组合组件 API、复制依赖、AI 适配契约和原创动态形象规范；动效与反馈读取 [design/INTERACTION.md](design/INTERACTION.md)。运行 /examples/library.html 查看管理后台、内容中心、AI 对话、设置、组件状态、交互实验室和折光实验室；顶部可查看并复制源码。npm run export:library 导出自包含 HTML 预览。按主任务选取局部结构，单独验证目标项目的跨页行为。


### 精细度不可随复用退化

白色玻璃必须能看见下层光与内容的柔化；黑色亚克力用局部反射表达表面，不能整体抬亮为灰色。复用同时保留边缘高光、接触阴影、刻度、图表端点和行动反馈，不能把不同场景统一成卡片墙。以组件库的材质光影实验、数据分析和任务协作作为补充验收样本；详情见 ASSETS.md 的精细度与场景构图章节。
