# TerraMind MVP 数据模型

## 目标

国家卡片记录三次学习和复习队列；每道测验另外记录对应知识点的答题表现。

## 静态国家资料

`Country` 是随应用发布的只读资料，包含 `id`、代码、中文名、正式名称、国旗、首都、官方语言、地区、人口量级和位置描述。目前收录 195 个国家；初始 20 条保留原 ID 和学习顺序。资料来源与限制见 `docs/data-sources.md`。

## IndexedDB 数据库

数据库名为 `terramind`，版本为 2，由 Dexie 管理。

| 表 | 主键 / 索引 | 用途 |
| --- | --- | --- |
| `knowledgeProgress` | `id`（`countryId:knowledgeKey`）、`countryId`、`nextReviewDate`、`status` | 一条国家知识点的间隔重复状态 |
| `cardProgress` | `countryId`、`nextReviewDate`、`status` | 国家卡片三次学习及复习队列 |
| `settings` | `key` | 每日新学数量等用户偏好 |

`KnowledgeProgress` 字段：`id`、`countryId`、`knowledgeKey`（`flag` / `capital` / `language` / `population` / `region`）、`status`（`new` / `learning` / `review`）、`reviewLevel`、`correctCount`、`incorrectCount`、`firstStudiedAt`、`lastReviewedAt`、`nextReviewDate`。

## 调度规则

学习阶段每个国家需完成三次刷卡，第三次完成时计入当天已学习，并安排次日复习。“熟”直接完成学习并安排在 14 天后复习。复习时每道题独立更新知识点级别和答题次数。答对提升一级，间隔依级别为 1、3、7、14、30、60 天。答错回到第 0 级，次日再练。

国家复习队列由 `cardProgress` 驱动，进入复习时会打乱国家并交错排列可用的到期题。点击前进时保存当题知识点和国家进度。同一国家仍有到期题时保持在当天队列，答完后下次日期取所有知识点中最早的日期。人口量级取卡片已有的近似值，缺少可靠人口数据时跳过该题。

## 迁移与降级

首次打开时，应用会读取旧版 `terramind-progress-v1` localStorage 记录，迁移国家卡片及知识点记录；数据库写入成功后删除旧键。若 IndexedDB 无法使用，界面会显示保存失败提示。
