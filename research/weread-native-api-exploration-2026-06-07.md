# 微信读书 API 文档索引

最后验证时间：`2026-06-07`

这份旧调研文档已经重构为正式的 API 文档入口。后续不再往这里追加零散调研结论，而是维护下面这套按能力拆分的中文 API 文档。

## 入口文档

- [微信读书 API 文档总览](./weread-api/README.md)
- [网关与通用约定](./weread-api/gateway-and-conventions.md)
- [个人阅读类接口](./weread-api/personal-reading.md)
- [图书检索与发现类接口](./weread-api/book-discovery.md)
- [公开内容与社区类接口](./weread-api/public-content.md)

## 本轮重构范围

- 基于实时 `/_list` 全量目录重做
- 当前目录下 `16` 个接口全部实测
- 额外验证 `/readdata/detail` 的 `weekly / monthly / annually / overall` 四种模式
- 用真实回包修正文档中的字段说明和边界条件

## 实测产物

- [catalog.json](/Users/carpediem/project/weread/tmp/weread-api-probe/catalog.json)
- [verified-summary.json](/Users/carpediem/project/weread/tmp/weread-api-probe/verified-summary.json)
- [raw.json](/Users/carpediem/project/weread/tmp/weread-api-probe/raw.json)

## 当前最关键的接口勘误

- `/book/getprogress.book.startReadingTime` 真实存在，可用于阅读时间线起点
- `/book/getprogress.book.finishTime` 不能单独视为读完
- `/user/notebooks.books[].markedStatus` 不能直接解释为“已读完”
- `/store/search` 与 `/book/similar` 都不是扁平数组
- `/review/single` 的字段返回具有条件性，不保证每个样本都带 `htmlContent`

Observed top-level fields:

- `reviews`
- `reviewsCnt`
- `reviewsHasMore`
- `reviewsHas5Star`
- `reviewsHas1Star`
- `reviewsHasRecent`
- `recentTotalCnt`
- `friendCommentCount`
- `friendUniqueCount`
- `deepVRecommendInfo`

Observed review body fields include nested:

- author info
- content
- likes/comments count
- star
- create time
- embedded book info

Observed `/book/readreviews` behavior:

- fetches review/comment discussions attached to specific highlight ranges
- good for "this hot highlight triggered what discussion" interactions

Design implication:

- book pages can include both:
  - general public reviews
  - highlight-anchored discussions

## Known Limits And Caveats

### `/book/similar`

This endpoint appears in the official `/_list`, but the straightforward probe returned:

- `errcode: -2003`
- `errmsg: 参数格式错误`

Current conclusion:

- likely supported
- exact parameter contract or response handling still needs a focused follow-up
- do not treat as V1-critical until revalidated

### Search Result Shape

`/store/search` is not a simple `results[] -> book` structure.

Current conclusion:

- adapter logic is required
- UI and data layer should normalize grouped results before use

### Some Public APIs Are Book-Centric

Endpoints like:

- `/book/bestbookmarks`
- `/review/list`
- `/book/readreviews`

all require a concrete `bookId`, and sometimes `chapterUid` or highlight `range`.

Current conclusion:

- the app should support a book-first exploration flow
- these are not generic homepage feeds unless we build one on top

## Recommended Product Scope Impact

### Safe For V1

- personal reading dashboard
- personal bookshelf
- personal notes/highlights export and visualization
- bookstore search
- book detail page
- personalized recommendations
- hot highlights for a book
- public review list for a book

### Better As V1.5 Or V2

- similar books via `/book/similar`
- highlight-discussion drill-down via `/book/readreviews`
- chapter-level underline heat visualizations via `/book/underlines`
- multi-scope search beyond books

## Suggested Follow-Up Work

1. Build a normalized domain model for:
   - `BookSummary`
   - `BookDetail`
   - `RecommendationItem`
   - `HotHighlight`
   - `PublicReview`
   - `MyReadingProgress`

2. Split product information architecture into:
   - `My Reading`
   - `Explore Books`
   - `Book Detail`

3. Add a second exploration pass dedicated to:
   - exact `/book/similar` contract
   - `scope` variants for `/store/search`
   - `reviewListType` variants for `/review/list`

## Raw Exploration Status

This document is a curated, reusable summary.

It is based on live requests completed on `2026-06-07`, including:

- official capability listing from `/_list`
- successful probes for search, book info, chapter info, recommendations, hot highlights, and public reviews
- previously verified personal reading/report endpoints
