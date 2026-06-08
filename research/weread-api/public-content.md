# 公开内容与社区类接口

最后验证时间：`2026-06-07`

本页覆盖：

- `/review/list`
- `/review/single`
- `/book/bestbookmarks`
- `/book/underlines`
- `/book/readreviews`

---

## `/review/list`

用途：

- 拉某本书的公开点评/想法

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `bookId` | 是 | 书籍 ID |
| `reviewListType` | 否 | `0=全部, 1=推荐, 2=不行, 3=最新, 4=一般` |
| `count` | 否 | 每页数量 |
| `maxIdx` | 否 | 翻页偏移 |
| `synckey` | 否 | 翻页游标 |

实时回包顶层字段：

- `synckey`
- `reviews`
- `reviewsHasMore`
- `reviewsHas5Star`
- `reviewsHas1Star`
- `reviewsHasRecent`
- `reviewsCnt`
- `recentTotalCnt`
- `friendCommentCount`
- `friendUniqueCount`
- `deepVRecommendInfo`
- `deepVRecommendValue`
- `deepVUniqueCount`

`reviews[]` 已观测字段：

- `idx`
- `review`

已观测到的嵌套结构：

- `review.review.reviewId`
- `review.review.author`
- `review.review.star`
- `review.review.createTime`
- `review.review.content`
- `review.review.chapterName`
- `review.review.isFinish`
- `review.review.book`
- `review.likesCount`
- `review.commentsCount`

开发要点：

- 公开点评本身就嵌了多一层 `review.review`
- `deepVRecommendInfo` 适合做“资深会员推荐率”展示

---

## `/review/single`

用途：

- 拉单条公开点评详情

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `reviewId` | 是 | 评论 ID |
| `commentsCount` | 否 | 拉取评论数量 |
| `commentsDirection` | 否 | 评论排序方向 |
| `likesCount` | 否 | 拉取点赞数量 |
| `likesDirection` | 否 | 点赞排序方向 |
| `synckey` | 否 | 增量同步 key |

实时回包顶层字段：

- `reviewId`
- `review`
- `synckey`

本次验证说明：

- `/_list` 中声明的 `htmlContent`、`bookReviewCount` 在当前样本里没有返回
- 因此这个接口的字段是“条件出现型”，不要假设所有字段必然都有

已观测 `review` 嵌套字段：

- `bookVersion`
- `bookId`
- `content`
- `type`
- `star`
- `chapterName`
- `chapterIdx`
- `reviewId`
- `userVid`
- `topics`
- `createTime`
- `isFinish`
- `isDeepV`
- `newRatingLevel`
- `flag`
- `isLike`
- `isReposted`
- `book`
- `bookFinderSuccessCount`
- `author`
- `isDislike`

---

## `/book/bestbookmarks`

用途：

- 拉全书热门划线

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `bookId` | 是 | 书籍 ID |
| `chapterUid` | 否 | 章节 UID，`0` 表示全书 |
| `synckey` | 否 | 增量同步 key |

实时回包顶层字段：

- `synckey`
- `totalCount`
- `items`
- `chapters`

`items[]` 已观测字段：

- `bookId`
- `userVid`
- `bookmarkId`
- `chapterUid`
- `range`
- `simplifiedRange`
- `traditionalRange`
- `markText`
- `totalCount`

`chapters[]` 已观测字段：

- `bookId`
- `chapterUid`
- `chapterIdx`
- `title`

开发要点：

- 当前观察为固定热门列表，适合直接展示 Top 20
- `range + chapterUid + userVid` 足以拼微信读书深链

---

## `/book/underlines`

用途：

- 拉章节级划线热度统计

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `bookId` | 是 | 书籍 ID |
| `chapterUid` | 是 | 章节 UID |
| `synckey` | 否 | 增量同步 key |

实时回包顶层字段：

- `synckey`
- `bookId`
- `chapterUid`
- `underlines`

`underlines[]` 已观测字段：

- `count`
- `score`
- `type`
- `range`

关键结论：

- 这个接口不返回划线原文
- 适合做热度图，不适合直接做引用卡片

---

## `/book/readreviews`

用途：

- 拉某条热门划线下的想法/评论

是否需要登录：是

请求参数：

| 参数 | 必填 | 说明 |
|---|---:|---|
| `bookId` | 是 | 书籍 ID |
| `chapterUid` | 是 | 章节 UID |
| `reviews` | 是 | 数组，每项至少带 `range` |

本次验证请求中 `reviews` 使用了：

```json
[
  {
    "range": "393-401",
    "maxIdx": 0,
    "count": 5,
    "synckey": 0
  }
]
```

实时回包顶层字段：

- `reviews`
- `bookId`
- `chapterUid`

`reviews[]` 已观测字段：

- `range`
- `bookMarkCount`
- `maxIdx`
- `totalCount`
- `hasMore`
- `synckey`
- `pageReviews`

`pageReviews[].review` 已观测字段：

- `abstract`
- `atUserVids`
- `bookId`
- `bookVersion`
- `chapterUid`
- `content`
- `friendship`
- `htmlContent`
- `isPrivate`
- `range`
- `title`
- `type`
- `reviewId`
- `userVid`
- `topics`
- `createTime`
- `flag`
- `isLike`
- `isReposted`
- `book`
- `chapterIdx`
- `chapterTitle`
- `author`

开发要点：

- 这是“热门划线 -> 想法详情”的关键桥梁接口
- 分页不是接口顶层分页，而是每个 `reviews[]` 项内部各自维护 `maxIdx / synckey`
