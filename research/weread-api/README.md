# 微信读书 API 文档

最后验证时间：`2026-06-07`

这套文档基于微信读书官方 Agent Gateway 的实时探测结果整理，目标是给后续产品开发提供一份可持续更新的 API 参考，而不是一次性的调研笔记。

网关地址：

```text
https://i.weread.qq.com/api/agent/gateway
```

鉴权方式：

```text
Authorization: Bearer <WEREAD_API_KEY>
```

## 文档结构

- [网关与通用约定](./gateway-and-conventions.md)
- [个人阅读类接口](./personal-reading.md)
- [图书检索与发现类接口](./book-discovery.md)
- [公开内容与社区类接口](./public-content.md)

## 验证方法

- 实时接口目录：`{"api_name":"/_list"}`
- 官方 skill 源码：`tmp/official-skill/WeChatReading/skills/`
- 本地全量探针输出：
  - [catalog.json](/Users/carpediem/project/weread/tmp/weread-api-probe/catalog.json)
  - [verified-summary.json](/Users/carpediem/project/weread/tmp/weread-api-probe/verified-summary.json)
  - [raw.json](/Users/carpediem/project/weread/tmp/weread-api-probe/raw.json)

## 全量接口目录

当前 `/_list` 返回 `16` 个接口，已全部实测；其中 `/readdata/detail` 额外验证了 `weekly / monthly / annually / overall` 四种模式。

| 接口 | 分类 | 登录 | 验证状态 |
|---|---|---:|---:|
| `/_list` | 网关目录 | 否 | 已验证 |
| `/shelf/sync` | 个人阅读 | 是 | 已验证 |
| `/book/getprogress` | 个人阅读 | 是 | 已验证 |
| `/readdata/detail` | 个人阅读 | 是 | 已验证 |
| `/user/notebooks` | 个人阅读 | 是 | 已验证 |
| `/book/bookmarklist` | 个人阅读 | 是 | 已验证 |
| `/review/list/mine` | 个人阅读 | 是 | 已验证 |
| `/store/search` | 图书发现 | 是 | 已验证 |
| `/book/info` | 图书发现 | 否 | 已验证 |
| `/book/chapterinfo` | 图书发现 | 否 | 已验证 |
| `/book/recommend` | 图书发现 | 是 | 已验证 |
| `/book/similar` | 图书发现 | 是 | 已验证 |
| `/review/list` | 公开内容 | 是 | 已验证 |
| `/review/single` | 公开内容 | 是 | 已验证 |
| `/book/bestbookmarks` | 公开内容 | 是 | 已验证 |
| `/book/underlines` | 公开内容 | 是 | 已验证 |
| `/book/readreviews` | 公开内容 | 是 | 已验证 |

## 本轮最重要的勘误

这些结论都是实时回包验证出来的，后续做产品时应直接采用：

- `/book/getprogress.book.startReadingTime` 真实存在，官方 skill 文档未完整列出。它是还原“开始阅读时间”的最可靠字段。
- `/book/getprogress.book.finishTime` 不能单独等同于“已读完”。在当前账号里，存在 `progress = 67 / 97 / 99` 但仍返回 `finishTime` 的样本。
- `/book/getprogress.book.progress === 100` 才能稳定视为读完；如果要更稳，可以同时结合 `/shelf/sync.books[].finishReading == 1`。
- `/user/notebooks.books[].markedStatus` 的真实取值在当前账号至少见到 `2` 和 `4`。但 `4` 同时出现在 `progress = 67 / 99 / 100` 的书上，因此 **不能**把 `markedStatus = 4` 直接解释为“已读完”。
- `/user/notebooks` 的分页是 `count + lastSort` 游标模式，不是 `offset + limit`。
- `/store/search` 和 `/book/similar` 都不是扁平书单：
  - `/store/search` 的电子书结果在 `results[].books[].bookInfo`
  - `/book/similar` 的结果在 `booksimilar.books[].book.bookInfo`
- `/review/single` 在当前样本中只返回了 `reviewId / review / synckey`，`/_list` 里列出的 `htmlContent / bookReviewCount` 并不是每次都出现。

## 建议的开发使用顺序

如果你要做“我的阅读主页”，推荐按照下面的链路组合：

1. `/shelf/sync`
2. `/book/getprogress`
3. `/user/notebooks`
4. `/book/bookmarklist`
5. `/review/list/mine`

如果你要做“搜书 + 书详情 + 热门划线”，推荐链路是：

1. `/store/search`
2. `/book/info`
3. `/book/chapterinfo`
4. `/book/bestbookmarks`
5. `/book/underlines`
6. `/review/list`
7. `/review/single`
8. `/book/readreviews`
