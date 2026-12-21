# TerraMind 代码导览与修改手册

给第一次打开项目、想亲手改一个地方的人。根据 `ca83d0a` 版本整理。下文的文件路径从项目根目录算起，蓝色文件名可以直接点击。在 VS Code 里按 **Ctrl + Shift + V** 预览本文。

**最快的读法**　先看第 1 节，动手改一个数字。以后遇到具体需求，直接查第 2 节。想知道点一次按钮发生了什么，再看第 3～5 节。

## 1. 第一次动手，给自己五分钟

先试着把首页 Learn 和 Review 从最大 20px 改到 22px。这个练习不会修改学习记录。

1. 在 VS Code 里选「文件 → 打开文件夹」，打开 `C:\Projects\Active\TerraMind`。看到 `package.json`、`src` 和 `docs` 就找对了。
2. 如果 [本地首页](http://127.0.0.1:4173/) 已经能打开，直接进入下一步。否则选「终端 → 新建终端」，执行 `npm run dev`，保持终端打开。全新下载的项目要先安装 Node.js 24 并执行一次 `npm ci`。
3. 按 **Ctrl + P**，输入 `src/index.css`。按 **Ctrl + F** 搜索 `.terra-entry-title`，找到含有 `clamp` 的那一行。
4. 只把第三个数 `1.25rem` 改成 `1.375rem`，按 **Ctrl + S** 保存。下面是改完的样子，直接修改原来的规则即可。

```css
.terra-entry-title { font-size: clamp(1.125rem, 5.2vw, 1.375rem); font-weight: 500; }
```

5. 在宽度约 496px 的窗口查看效果。想恢复原状，在编辑器按 **Ctrl + Z** 再保存。

**改了却没变化？** `clamp(下限, 随屏幕变化的值, 上限)` 会把字号限制在一个范围里。默认根字号为 16px 时，496px 宽的屏幕上，`5.2vw` 约为 25.8px，所以会用上限 22px。375px 宽时只算出 19.5px，改上限就看不出差别。低高度横屏还有另一条 `.terra-entry-title` 规则。按 F12 检查文字，在「样式」里可以看到当前生效的规则。

## 2. 想改哪里，先打开哪个文件

按 **Ctrl + Shift + F** 可以搜索整个项目。先搜界面上能看见的原话，再搜下面的英文关键词。如果结果里出现 `.test.tsx`，那通常是验证页面行为的测试。

| 想改的内容 | 先看这里 | 搜索关键词或注意事项 |
| --- | --- | --- |
| 首页两个按钮的文字、数字 | [App.tsx](../src/App.tsx) | `Learn`、`Review`、`studyCount`、`summary.dueCount`。复习数字按国家计数 |
| 首页按钮的大小、透明度、主题色 | [index.css](../src/index.css) | `.terra-entry`、`--home-surface`、`--color-forest`。改主题色会影响多个页面 |
| 首页随机国旗和国家名 | [HomeFlag.tsx](../src/components/HomeFlag.tsx) | 切换顺序看组件，淡入淡出看 CSS 的 `flag-fade` |
| 首页壁纸、背景图和模糊程度 | [wallpaper.ts](../src/wallpaper.ts)、[index.css](../src/index.css) | `landscapes`、`.session-screen::before` |
| 学习时的国旗题、自评和提示 | [StudyCard.tsx](../src/components/StudyCard.tsx)、[RecallHint.tsx](../src/components/RecallHint.tsx) | `choices`、`stage`、`recall`、`choose` |
| 答题后展示的知识页 | [CountryCard.tsx](../src/components/CountryCard.tsx) | `mode` 决定显示哪一版。学习页搜 `study`，复习详情搜 `details` |
| 顶部回看、返回上一题、星标、熟、纠错 | [CountryTools.tsx](../src/components/CountryTools.tsx)、[App.tsx](../src/App.tsx) | 前者画按钮，后者处理 `toggleLookback`、`familiarPrevious` 和 `familiarReview` |
| 复习题目、选项及反馈 | [QuizCard.tsx](../src/components/QuizCard.tsx)、[quiz.ts](../src/domain/quiz.ts)、[review-quiz.ts](../src/domain/review-quiz.ts) | 自评问法在组件，普通四选一在 `buildQuiz`，地图题在 `reviewQuiz` |
| 完成页短句、烟花和玻璃按钮 | [Completion.tsx](../src/components/Completion.tsx)、[completion.css](../src/components/completion.css) | `phrases`、`colors`、`completion-spark`、`.completion button` |
| 图鉴、筛选、国家详情 | [Atlas.tsx](../src/components/Atlas.tsx)、[atlas.css](../src/components/atlas.css) | `visible`、`Details`、`onlyFavorites`。图鉴详情与答题后的知识页分别实现 |
| 收藏如何保存 | [useFavorites.ts](../src/components/useFavorites.ts) | `terramind-favorites`，按国家 ID 保存 |
| 地图的样式和操作 | [WorldMap.tsx](../src/components/WorldMap.tsx)、[QuizMap.tsx](../src/components/QuizMap.tsx) | 前者是图鉴中可以选国家的大地图，后者用于题目和学习知识页 |
| 每日数量、预计完成日、日历 | [StudyPlan.tsx](../src/components/StudyPlan.tsx)、[LearningCalendar.tsx](../src/components/LearningCalendar.tsx)、[calendar.ts](../src/domain/calendar.ts) | 数量选择器搜 `selectGoal`，日期计算搜 `expectedFinish` |
| 本地日期测试和重置 | [DevTools.tsx](../src/components/DevTools.tsx)、[simulation.ts](../src/domain/simulation.ts) | 入口在 `App.tsx`，由 `import.meta.env.DEV` 控制 |

## 3. 整个项目是怎样连起来的

TerraMind 是一个在浏览器里运行的 React 单页应用。浏览器只打开一个网页，点击 Learn、Review 或图鉴时，React 改变正在显示的内容。GitHub Pages 提供网页文件，用户进度由浏览器自己保存。

```mermaid
flowchart TD
  H["index.html · 网页入口"] --> M["main.tsx · 加载样式和壁纸"]
  M --> A["App.tsx · 当前页面、日期、进度"]
  A --> V["components · 用户看见的页面"]
  V -->|"点击、答题、切换"| A
  A -->|"交给规则函数计算"| R["domain · 学习、复习、日历"]
  R -->|"返回新进度或题目队列"| A
  D["data · 国家资料、地图、题目素材"] --> A
  D --> V
  A <-->|"读取和保存"| B["浏览器 · IndexedDB 与本地存储"]
```

如果编辑器没有显示图，沿着 [index.html](../index.html) → [main.tsx](../src/main.tsx) → [App.tsx](../src/App.tsx) 依次点开，就能跟到首页。`App.tsx` 中的 `screen` 有五种取值。

| `screen` | 你看到的页面 | 主要组成 |
| --- | --- | --- |
| `home` | 首页 | `HomeFlag` 和直接写在 App 里的入口按钮 |
| `study` | 学习 | `StudyCard` 出题，`CountryCard` 展示知识 |
| `review` | 复习 | `QuizCard` 出题，`CountryCard` 展示知识 |
| `atlas` | 学习图鉴 | `Atlas` 自己管理列表、地图、详情的前后顺序 |
| `plan` | 学习计划 | `StudyPlan` 和 `LearningCalendar` |

学习与复习共用完成页 `Completion`。当前没有下一道题要展示时才显示它，所以找不到单独的 `screen = 'completion'`。

### 读懂常见写法

| 代码 | 可以怎样理解 |
| --- | --- |
| `.tsx` / `.ts` / `.css` / `.json` | 含界面的代码 / 逻辑或类型 / 外观 / 结构化资料 |
| `import ... from ...` | 从另一个文件拿来使用。`@/` 指向 `src/`，`../` 表示上一级目录 |
| `const [screen, setScreen] = useState(...)` | `screen` 是现在的页面，调用 `setScreen` 会让 React 按新值更新界面 |
| `onClick={() => setScreen('plan')}` | 用户点击时切换到学习计划。按 Ctrl 点函数名可以跳转到定义 |
| `<StudyCard country={current} onAnswer={recordStudy} />` | 简化示例。App 传入当前国家，子组件答题后调用 App 提供的处理函数 |
| `className="terra-entry-title"` | 去 CSS 搜 `.terra-entry-title`。如果看到 `text-sm`、`px-4` 这类短词，通常是 Tailwind 样式，直接在组件里改 |
| `条件 ? A : B` | 条件成立用 A，否则用 B。`条件 && <组件 />` 表示满足条件才显示 |

**目录怎么分工**　`src/components/` 管界面，`src/domain/` 管规则和存储，`src/data/` 管地理资料，`src/assets/` 存放由代码导入的图片，`public/` 存放直接使用的资源。`scripts/` 是开发时执行的脚本，`docs/` 是说明资料。`dist/` 由构建生成，`node_modules/` 由 npm 安装，直接修改这两个目录的内容容易在下次构建或安装时丢失。

## 4. 跟着法国走一遍，理解进度怎样保存

假设 1 月 1 日开始学法国。下面的日期只用于解释规则，可以在本地测试工具中模拟。

### 从第一次认识到次日复习

| 操作 | 代码做了什么 | 去哪里找 |
| --- | --- | --- |
| 点 Learn | `selectStudyCards` 从已有记录和每日计划中选出待学国家，App 取当前国家 | [progress.ts](../src/domain/progress.ts) |
| 看到法国国旗，点「认识」 | `StudyCard` 调用 `onAnswer(true)`，对应 App 里的 `recordStudy` | [StudyCard.tsx](../src/components/StudyCard.tsx) |
| 第一个圆点亮起 | `recordLearningResult` 把 `consecutiveSuccesses` 加一。App 更新画面，并通过 `persistStudy` 写入数据库 | [App.tsx](../src/App.tsx) |
| 点「下一个」 | `advanceStudy` 放开当前知识页，继续轮换。加分发生在答题时，点「下一个」不会再加一次 | [App.tsx](../src/App.tsx) |
| 第三次记对 | `status` 变成 `review`，`learningCompletedDate` 记为 1 月 1 日，`nextReviewDate` 设为 1 月 2 日 | [progress.ts](../src/domain/progress.ts) |
| 1 月 2 日点 Review | `prepareReview` 调用 `buildReviewQueue`。法国占三个题位，每轮一个 | [review-queue.ts](../src/domain/review-queue.ts) |

学习题型由 src/domain/study-quiz.ts 的 studyFormat 决定。0 点时自评、看旗选国、看国选旗分别占 50%、30%、20%。1 点时两种国旗选择题占 60%、40%。2 点时按 finalFormats 抽取地图和知识题。答错退一点，最低为零。studyFormats 按国家记录已答题型，优先出没做过的题型，用完后轮换。进度动效在 src/components/StudyDots.tsx 和 src/index.css 中。点「看答案」保留已有圆点。直接点「熟」走 `markCardFamiliar`，按当前设置 14 天后再复习，所以第二天看不到它是正常的。

### 复习时为什么有两份进度

假设法国的三题分别是国旗、语言、首都，只有语言答错。`saveReviewAnswer` 在一次数据库事务中保存两类结果。事务可以避免只写成功其中一份。

- **国家进度**由 `recordRound` 汇总。前两题先记下完成轮次和是否出错。第三题后，`recordReviewResult` 根据整组结果安排日期。这个例子中，法国会在 1 月 3 日再出现。
- **知识点进度**由 [knowledge.ts](../src/domain/knowledge.ts) 的 `recordKnowledgeResult` 更新。国旗、语言、首都等各有自己的记录。图鉴的金色高亮要看 `isCountryMastered`，要求每个可出题的知识点都有记录、等级至少为 3 且 `peeked` 为假。点一次「熟」不保证出现金色高亮。

三题全对会升一级，按 `[1, 3, 7, 14, 30, 60]` 天安排复习。从等级 0 开始，1 月 2 日全对会升到等级 1，下次是 1 月 5 日。没有错题但看过答案会保留等级，次日再练。

**容易混淆的三个数字**

| 数字 | 控制什么 | 修改时还要看哪里 |
| --- | --- | --- |
| 学习的 3 个点 | `progress.ts` 的 `consecutiveSuccesses < 3` | `markCardFamiliar`、`StudyCard` 和 `StudyDots` 的点数及进度标签 |
| 复习的 3 轮 | `review-queue.ts` 的 `ROUNDS` | 队列生成、轮次汇总、已有的当日未完成记录和相关测试 |
| 「熟」的等级 3 | `REVIEW_INTERVALS[3]` | 数组从 0 开始，第 4 项是 14 天。直接修改这一项也会改变普通等级 3 的间隔 |

### 回看为什么能回到原题

在 [App.tsx](../src/App.tsx) 搜 `lookingBack`。`previous` 保存上一题的国家信息，`Activity` 隐藏当前题并保留界面状态。回看时额外显示上一国的 `CountryCard`，底部「返回」和顶部反向箭头都调用 `toggleLookback`。回看本身不改记录。改「熟」时要分清当前国家 `current` 和回看的 `previous.country`，否则可能把另一个国家标成已完成。

## 5. 资料、记录和缓存分别放在哪里

### 例子一，核对法国的资料

打开 [countries.ts](../src/data/countries.ts)，这里将多份资料合并为页面使用的 `Country`。法国同时有 `france` 和 `FR` 两个标识，作用不同。

| 想检查什么 | 文件和搜索方法 |
| --- | --- |
| 国名、正式名称、语言、人口、地理位置、资料来源 | [country-source.json](../src/data/country-source.json) 搜 `"id": "france"`，核对 `language`、`population`、`region`、`sourceUrl` 等字段 |
| 首都 | [capital-names-zh.json](../src/data/capital-names-zh.json) 搜 `"FR": "巴黎"`。合并时首都取自这里 |
| 国旗 | [flags.ts](../src/data/flags.ts) 的 `localFlag` 把 `FR` 转成小写，加载 [public/flags/fr.png](../public/flags/fr.png) |
| 地图标记与轮廓 | [map-points.json](../src/data/map-points.json) 是标记点，[map-shapes.ts](../src/data/map-shapes.ts) 处理底图轮廓。修改 `region` 文字不会移动标记 |
| 易混国旗 | [flag-choices.ts](../src/domain/flag-choices.ts) 选干扰项，[flag-neighbors.json](../src/data/flag-neighbors.json) 存相似列表，[flag-cues.json](../src/data/flag-cues.json) 存辨析提示 |

改人口时保留统计时间和来源。JSON 的键和文字用英文双引号，最后一项后面不加逗号。保存后到「学习图鉴 → 搜索法国 → 国家详情」检查，不必等随机题抽到它。涉及资料时参考 [资料口径](data-sources.md)。

不要为了修改中文名称而改 `id` 或 `code`。`id` 关联历史进度和收藏，`code` 关联首都、国旗和地图标记。改错可能导致旧进度找不到，或出现图片加载失败。

### 浏览器里保存的内容

| 位置 | 内容 | 对应代码 |
| --- | --- | --- |
| React 当前状态 | 当前页面、当前题、回看对象、暂时显示的答案 | [App.tsx](../src/App.tsx) 和各组件 |
| IndexedDB → `terramind` | `cardProgress` 保存每国进度，`knowledgeProgress` 保存知识点记录 | [database.ts](../src/domain/database.ts) |
| localStorage | 每日目标、学习日期、未完成计划日期、收藏 | [storage.ts](../src/domain/storage.ts)、[calendar.ts](../src/domain/calendar.ts)、[useFavorites.ts](../src/components/useFavorites.ts) |
| sessionStorage | 当前标签页的壁纸选择和开发版模拟日期 | [wallpaper.ts](../src/wallpaper.ts)、[simulation.ts](../src/domain/simulation.ts) |
| PWA 缓存 | 已下载的网页、脚本、图片等离线资源 | [vite.config.ts](../vite.config.ts) 中的 `VitePWA` |

在 Chrome 或 Edge 按 F12 → Application（应用）→ IndexedDB → terramind → cardProgress，查看 `france` 的记录。需要时点表格里的刷新按钮。先只读查看，**别点 Clear site data**，这会一起清掉学习记录。

本地地址和线上地址分别保存进度。即使在同一台电脑，`localhost` 和 `127.0.0.1` 也会分开存储。做破坏性测试时可以用单独的浏览器配置文件。恢复真实日期只会切换日期，模拟期间写入的答题记录仍会保留。

## 6. 再试三处常见修改

### 给完成页多加一句话

在 [Completion.tsx](../src/components/Completion.tsx) 搜 `const phrases`，把这一行改为下方内容。只在数组末尾新增一句，保留原有选项。

```ts
const phrases = ['拿下！', 'easy~', '简简单单', '毫无难度', '我真棒', '好舒服啊', '又近了一步！']
```

当天没有到期国家时，点 Review 就能看到完成页。短句随机抽取，新句子不一定第一次就出现。想改按钮形状或透明度，打开 [completion.css](../src/components/completion.css) 搜 `.completion button`，只改这条规则即可。

### 加一张首页壁纸

把 `coast.webp` 放入 `src/assets/landscapes/`，打开 [wallpaper.ts](../src/wallpaper.ts)，在顶部添加导入，并替换原来的 `landscapes` 定义。保留原有四行图片导入。

```ts
import coast from './assets/landscapes/coast.webp'

const landscapes = { dunes, marsh, terraces, volcano, coast }
```

[main.tsx](../src/main.tsx) 启动时会把选中的图片赋给 `--home-wallpaper`。首页和学习、复习页共用它。刷新时仍看到旧图是因为当前标签页记住了选择。想指定查看新图，可以在本地页面的开发者工具 → Application → Session Storage 中，把 `terramind.wallpaper` 的值改为 `coast` 再刷新。测试后只删除这一项即可恢复随机选择。

### 把国旗四选一从 15% 调到 20%

打开 [review-queue.ts](../src/domain/review-queue.ts)，在 `formats` 中找到下面两种题型，**只替换对应两行**，其余题型保持原样。示例把地图定位的 5 个百分点分给国旗四选一。

```ts
{ topic: 'flag', weight: 20 },
{ topic: 'region', weight: 13, mapMode: 'locate' },
```

不要改带 `selfCheck: true` 的国旗自评行。这里的数字是相对权重，抽题前会排除资料不足的题型，再按剩余权重分配。单独做十道题不一定刚好出现两道国旗四选一。修改后检查 [复习队列测试](../src/domain/review-queue.test.ts) 和 README 的权重表。

## 7. 保存后，怎样确认自己改对了

| 改了什么 | 最快的检查方法 |
| --- | --- |
| 字号、按钮、颜色 | 本地按 F12，切换设备工具栏，用 320px、390px、496px 和横屏检查文字是否换行、按钮是否被遮住 |
| 学习规则 | 在单独的测试环境把每日目标设为 1，连续通过国旗初识、国旗辨认和地图或知识题，再用首页测试工具前进一天，看 Review 是否显示 1 |
| 复习、回看或收藏 | 用两个国家测试。回看 A 后返回 B，确认 B 的题目没变，刷新后检查 A 的收藏和已保存进度 |
| 地图 | 同时检查图鉴大地图和答题小地图，再运行 `node scripts/check-map.mjs`。该脚本用于数据一致性检查，不能证明国界资料已通过官方核验 |

准备提交前，在项目根目录另开一个终端，按顺序运行。报错时先看第一条错误的文件名和行号。

```powershell
npm run lint
npm test -- --run
npm run build
git status --short
git diff
```

`npm run build` 会先做 TypeScript 类型检查。`git status` 会列出新增和修改的文件，`git diff` 默认不展示未跟踪的新文件。只改一个地方时，优先检查对应文件，避免把临时测试内容一起提交。

### 为什么本地改完，手机上没变

1. 本地保存只更新 [开发版](http://127.0.0.1:4173/)。线上地址是 [GitHub Pages](https://1551156271-coder.github.io/TerraMind/)。
2. 推送到 `main` 才会触发 [发布工作流](../.github/workflows/pages.yml)。它依次检查代码、地图、测试和生产构建，确认不含测试工具标识后发布。无需手动修改 `gh-pages`。
3. 查看 [Actions 运行结果](https://github.com/1551156271-coder/TerraMind/actions/workflows/pages.yml)，再把 [线上版本号](https://1551156271-coder.github.io/TerraMind/version.txt) 和终端中 `git rev-parse HEAD` 的结果对照。
4. 若版本一致，手机仍显示旧界面，关闭所有 TerraMind 标签页和已安装的应用，再联网打开。只修改 README 时，变化会出现在仓库首页。

遇到不确定的代码时，先在 VS Code 中按 **Ctrl + Shift + F** 搜函数名。比如搜索 `markCardFamiliar`，可以同时看到它在哪里定义、谁在调用、测试期望什么结果。沿着这三处读，通常就能判断改动会影响哪些页面。

