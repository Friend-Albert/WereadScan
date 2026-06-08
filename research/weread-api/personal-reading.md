# 个人阅读类接口

最后验证时间：`2026-06-07`

本页覆盖：

- `/shelf/sync`
- `/book/getprogress`
- `/readdata/detail`
- `/user/notebooks`
- `/book/bookmarklist`
- `/review/list/mine`

---

## `/shelf/sync`

用途：

- 拉取书架可见条目
- 返回电子书、专辑/有声书、文章收藏入口

是否需要登录：是

请求参数：无

实时回包顶层字段：

- `books`
- `archive`
- `albums`
- `mp`

`books[]` 已观测字段：

| 字段 | 说明 |
|---|---|
| `bookId` | 书籍 ID |
| `title` | 书名 |
| `author` | 作者 |
| `cover` | 封面 URL |
| `category` | 分类 |
| `updateTime` | 条目更新时间 |
| `readUpdateTime` | 最近阅读时间 |
| `finishReading` | 书架完成标记 |
| `secret` | 是否私密 |

开发要点：

- 书架总数要按 `books.length + albums.length + (mp ? 1 : 0)` 计算
- `readUpdateTime` 可以辅助判断最近活动，但不能代替开始阅读时间
- `finishReading` 可以作为“是否读完”的辅助信号，但不要单独替代 `progress`

---

## `/book/getprogress`

用途：

- 拉单本书的阅读进度、阅读时长、时间线关键字段

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `bookId` | 是 | 书籍 ID |

实时回包顶层字段：

- `bookId`
- `book`
- `timestamp`

`book` 已观测字段：

| 字段 | 说明 |
|---|---|
| `appId` | 应用标识 |
| `bookVersion` | 书籍版本 |
| `reviewId` | 关联 reviewId，非每本书都有业务意义 |
| `chapterUid` | 当前阅读章节 UID |
| `chapterOffset` | 当前章节偏移 |
| `updateTime` | 最近阅读时间 |
| `repairOffsetTime` | 内部修正字段 |
| `readingTime` | 累计阅读秒数 |
| `progress` | 阅读进度，整数 `0-100` |
| `isStartReading` | 是否开始阅读 |
| `ttsTime` | 听书相关时长 |
| `startReadingTime` | 开始阅读时间 |
| `installId` | 安装标识 |
| `recordReadingTime` | 另一份阅读时长记录 |
| `finishTime` | 结束时间样字段，但不能单独视为读完 |

关键结论：

- `startReadingTime` 真实存在，适合用作阅读时间线起点

---

## `/readdata/detail`

用途：

- 拉阅读统计摘要

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `mode` | 否 | `weekly / monthly / annually / overall` |
| `baseTime` | 否 | 基准时间，`0` 表示当前周期 |

四种模式都已实测。

### `weekly`

已观测顶层字段：

- `readTimes`
- `readDays`
- `rank`
- `registTime`
- `compare`
- `dayAverageReadTime`
- `baseTime`
- `totalReadTime`
- `readDistributionWord`
- `preferBooks`
- `readRecordsWord`

### `monthly`

已观测顶层字段：

- `readTimes`
- `readDays`
- `registTime`
- `compare`
- `dayAverageReadTime`
- `baseTime`
- `totalReadTime`
- `readDistributionWord`
- `preferBooks`
- `readRecordsWord`

### `annually`

已观测顶层字段：

- `readTimes`
- `readDays`
- `readRecordsWord`
- `readLongest`
- `preferCategory`
- `preferCategoryWord`
- `readStat`
- `registTime`
- `compare`
- `dayAverageReadTime`
- `baseTime`
- `totalReadTime`
- `readDistributionWord`
- `preferBooks`

### `overall`

已观测顶层字段：

- `readTimes`
- `readDays`
- `readLongest`
- `preferCategory`
- `preferCategoryWord`
- `preferTimeWord`
- `preferTime`
- `preferAuthor`
- `authorCount`
- `preferCp`
- `preferPublisher`
- `readStat`
- `medals`
- `registTime`
- `readRate`
- `wrReadTime`
- `wrListenTime`
- `readDistributionWord`
- `baseTime`
- `totalReadTime`
- `readRecordsWord`
- `preferBooks`

开发要点：

- 月/周模式字段更少，不要假设所有模式返回同一批字段
- `readTimes` 在实时回包中是对象，不是简单数组
- `preferBooks` 四种模式里都存在

---

## `/user/notebooks`

用途：

- 拉“有笔记的书”概览

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `count` | 否 | 每页数量 |
| `lastSort` | 否 | 上一页最后一条的 `sort` 值 |

实时回包顶层字段：

- `synckey`
- `totalBookCount`
- `noBookReviewCount`
- `hasMore`
- `totalNoteCount`
- `books`

`books[]` 已观测字段：

| 字段 | 说明 |
|---|---|
| `bookId` | 书籍 ID |
| `book` | 书籍对象，含 `title / author / cover` 等 |
| `reviewCount` | 想法/点评数 |
| `markedStatus` | 标记状态，语义不稳定 |
| `readingProgress` | 阅读进度 |
| `noteCount` | 划线数 |
| `bookmarkCount` | 书签数 |
| `sort` | 排序游标 |

关键结论：

- 分页必须走 `count + lastSort`
- `markedStatus` 当前账号至少出现 `2` 和 `4`
- `markedStatus = 4` 同时出现在 `progress = 67 / 99 / 100` 的书上，因此不能等同于“已完成”

推荐用法：

- 用它做“有笔记的书”清单
- 不要把它当阅读主时间线的唯一数据源

---

## `/book/bookmarklist`

用途：

- 拉单本书的个人划线内容

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `bookId` | 是 | 书籍 ID |

实时回包顶层字段：

- `synckey`
- `updated`
- `removed`
- `chapters`
- `book`

`updated[]` 已观测字段：

| 字段 | 说明 |
|---|---|
| `bookId` | 书籍 ID |
| `chapterIdx` | 章节序号 |
| `chapterUid` | 章节 UID |
| `markText` | 划线文本 |
| `range` | 文本位置范围 |
| `bookmarkId` | 划线 ID |
| `type` | 类型 |
| `createTime` | 创建时间 |

说明：

- 当前回包已经过滤掉纯书签内容，本接口主要是划线
- `createTime` 适合做“最早/最晚划线时间”分析

---

## `/review/list/mine`

用途：

- 拉单本书上的个人想法、点评、书摘等个人内容

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `bookid` | 是 | 书籍 ID |
| `synckey` | 否 | 翻页游标 |
| `count` | 否 | 每页数量 |

实时回包顶层字段：

- `reviews`
- `totalCount`
- `hasMore`
- `synckey`
- `removed`

本次验证说明：

- 接口已成功调用
- 当前账号样本里，这个接口回空列表，因此没有拿到稳定的 `reviews[].review` 实际字段样本
- 字段解释仍应参考官方 skill 文档中的定义：核心内容是 `content / createTime / star / chapterName / isFinish`

开发建议：

- 这个接口适合补充“个人想法/点评”层
- 但对当前账号来说，不能把它当主数据源
