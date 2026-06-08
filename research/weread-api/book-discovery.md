# 图书检索与发现类接口

最后验证时间：`2026-06-07`

本页覆盖：

- `/store/search`
- `/book/info`
- `/book/chapterinfo`
- `/book/recommend`
- `/book/similar`

---

## `/store/search`

用途：

- 搜索电子书、听书、作者、书单、文章、全文等

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `keyword` | 是 | 搜索词 |
| `scope` | 否 | `0=全部, 10=电子书, 14=微信听书, 6=作者, 12=全文, 13=书单, 2=公众号, 4=文章` |
| `maxIdx` | 否 | 翻页偏移 |
| `count` | 否 | 每页数量 |

实时回包顶层字段：

- `sid`
- `hasMore`
- `results`

`results[]` 已观测字段：

| 字段 | 说明 |
|---|---|
| `title` | 分组标题 |
| `books` | 当前分组书籍数组 |
| `scope` | 当前分组范围 |
| `scopeCount` | 总命中数 |
| `currentCount` | 当前页命中数 |
| `type` | 分组类型 |

`results[].books[].bookInfo` 已观测字段：

- `bookId`
- `title`
- `author`
- `translator`
- `cover`
- `payType`
- `type`
- `soldout`
- `newRatingDetail`
- `newRatingCount`
- `newRating`

关键结论：

- 结果不是扁平数组
- 电子书结果需要从 `results[].books[].bookInfo` 里取

---

## `/book/info`

用途：

- 拉书籍基础元信息

是否需要登录：否

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `bookId` | 是 | 书籍 ID |

实时回包顶层字段：

- `bookId`
- `title`
- `author`
- `translator`
- `cover`
- `intro`
- `category`
- `publisher`
- `publishTime`
- `isbn`
- `wordCount`
- `newRating`
- `newRatingCount`
- `newRatingDetail`

适用场景：

- 书详情页头部信息
- 搜索结果补全
- 推荐卡片详情展开

---

## `/book/chapterinfo`

用途：

- 拉章节目录

是否需要登录：否

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `bookId` | 是 | 书籍 ID |

实时回包顶层字段：

- `bookId`
- `synckey`
- `chapterUpdateTime`
- `chapters`

`chapters[]` 已观测字段：

- `chapterUid`
- `chapterIdx`
- `title`
- `wordCount`
- `level`
- `updateTime`
- `price`
- `paid`
- `isMPChapter`
- `anchors`

开发要点：

- `chapterUid` 是后续查热门划线、章节热度的关键参数

---

## `/book/recommend`

用途：

- 拉个性化推荐书单

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `count` | 否 | 每页数量，默认 `12` |
| `maxIdx` | 否 | 翻页偏移 |

实时回包顶层字段：

- `books`

`books[]` 已观测字段：

- `category`
- `bookId`
- `intro`
- `title`
- `author`
- `cover`
- `type`
- `payType`
- `price`

适用场景：

- 首页“为你推荐”
- 搜书页的推荐兜底

---

## `/book/similar`

用途：

- 拉相似书

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `bookId` | 是 | 书籍 ID |
| `count` | 否 | 每页数量 |
| `maxIdx` | 否 | 翻页偏移 |
| `sessionId` | 否 | 翻页会话 ID，首次不传 |

实时回包顶层字段：

- `booksimilar`

`booksimilar` 已观测字段：

- `sessionId`
- `books`
- `booksHasMore`

`booksimilar.books[].book.bookInfo` 已观测字段：

- `bookId`
- `format`
- `version`
- `soldout`
- `bookStatus`
- `payType`
- `cover`
- `title`
- `author`
- `type`

关键结论：

- 这也是嵌套结构，不是扁平书单
- 翻页要带回包中的 `sessionId`
