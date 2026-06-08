# 网关与通用约定

最后验证时间：`2026-06-07`

## 统一入口

```text
POST https://i.weread.qq.com/api/agent/gateway
```

## 鉴权

Header:

```text
Authorization: Bearer <WEREAD_API_KEY>
Content-Type: application/json
```

说明：

- `WEREAD_API_KEY` 绑定用户身份
- 需要登录的接口不必手动传 `vid`
- `book/info`、`book/chapterinfo` 这类公共接口在 `/_list` 中标记为无需登录，但实际开发中建议仍沿用统一网关调用方式

## 请求体格式

所有请求都走 JSON body，通用格式：

```json
{
  "api_name": "/book/info",
  "skill_version": "1.0.3",
  "...业务参数": "..."
}
```

重要约定：

- 业务参数必须与 `api_name`、`skill_version` 平铺
- 不要自行包 `params`、`data`、`body`
- `/user/notebooks`、`/book/readreviews` 这类接口对参数结构较敏感，嵌套层写错会直接导致分页失效或返回第一页

## `/_list`

作用：

- 拉取当前网关暴露的全量接口目录
- 查询每个接口的参数、默认值、登录要求、顶层响应字段

请求：

```json
{
  "api_name": "/_list"
}
```

当前实时回包顶层字段：

| 字段 | 说明 |
|---|---|
| `errcode` | 错误码，`0` 表示成功 |
| `usage` | 网关调用说明 |
| `request_format` | 请求体格式提示 |
| `apis` | 接口目录数组 |

`apis[]` 字段：

| 字段 | 说明 |
|---|---|
| `api_name` | 接口路径 |
| `description` | 中文说明 |
| `need_login` | 是否需要登录 |
| `params` | 参数定义数组 |
| `response_fields` | 顶层回包字段名数组 |

## 时间戳规则

当前网关里大量字段使用 Unix 秒级时间戳，开发时建议统一转换成 `YYYY-MM-DD` 或本地时间对象后再使用。

常见时间字段：

- `updateTime`
- `readUpdateTime`
- `startReadingTime`
- `finishTime`
- `createTime`
- `publishTime`
- `chapterUpdateTime`

## 分页模式总结

不同接口的分页机制并不统一：

| 接口 | 分页模式 |
|---|---|
| `/store/search` | `count + maxIdx` |
| `/book/recommend` | `count + maxIdx` |
| `/book/similar` | `count + maxIdx + sessionId` |
| `/review/list` | `count + maxIdx + synckey` |
| `/review/list/mine` | `count + synckey` |
| `/user/notebooks` | `count + lastSort` |
| `/book/readreviews` | 每个 `reviews[]` 条目内部自己带 `count + maxIdx + synckey` |
| `/book/bestbookmarks` | 当前观察为固定热门列表，不做常规翻页 |

## 已确认的通用坑

- `/book/getprogress.book.finishTime` 不能单独判定为已读完
- `/user/notebooks.books[].markedStatus` 不能直接当作完成状态字段
- `/store/search`、`/book/similar` 都不是扁平数组
- `/review/single` 的字段并不稳定，`/_list` 列出的字段不保证每个样本都出现

## 相关探针输出

- [catalog.json](/Users/carpediem/project/weread/tmp/weread-api-probe/catalog.json)
- [verified-summary.json](/Users/carpediem/project/weread/tmp/weread-api-probe/verified-summary.json)
- [raw.json](/Users/carpediem/project/weread/tmp/weread-api-probe/raw.json)
