# 首页上半部分真实 API 接入实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把首页上半部分的两个核心模块从 mock 数据切换到微信读书实时 API，并保留本地配置优先、手动输入 API Key 兜底的使用方式。

**Architecture:** 保留现有展示层组件，把“取数、鉴权、字段映射、加载/错误状态”上提到容器层。真实数据源以 `/shelf/sync + /book/getprogress` 为主，先构造稳定的阅读区间数据，再复用已有的时间线和历史档案布局。`/user/notebooks` 本轮不作为主数据源，只保留后续补强空间。

**Tech Stack:** Vite、React 19、TypeScript、Tailwind CSS 4、Vitest、Testing Library、原生 fetch

---

## 文件结构

- 新建：`/Users/carpediem/project/weread/src/types/weread.ts`
  - 定义微信读书网关请求和关键回包类型
- 新建：`/Users/carpediem/project/weread/src/lib/wereadApi.ts`
  - 封装网关请求、分页和逐本进度请求
- 新建：`/Users/carpediem/project/weread/src/lib/homepageWereadData.ts`
  - 把 `/shelf/sync + /book/getprogress` 映射成首页需要的 `ReadingBook[]`
- 新建：`/Users/carpediem/project/weread/src/lib/homepageWereadData.test.ts`
  - 真实字段映射测试
- 新建：`/Users/carpediem/project/weread/src/components/homepage/HomepageTopSectionContainer.test.tsx`
  - 容器层测试：API Key 回退、加载成功、错误状态
- 修改：`/Users/carpediem/project/weread/src/types/reading.ts`
  - 为真实封面、最近活动时间增加字段
- 修改：`/Users/carpediem/project/weread/src/lib/homepageTimeline.ts`
  - 适配真实数据字段，但保留现有时间线计算方式
- 修改：`/Users/carpediem/project/weread/src/components/homepage/RecentTimeline.tsx`
  - 优先显示真实封面，保留无封面兜底
- 修改：`/Users/carpediem/project/weread/src/components/homepage/HistoricalArchive.tsx`
  - 优先显示真实封面，保留无封面兜底
- 修改：`/Users/carpediem/project/weread/src/components/homepage/HomepageTopSection.tsx`
  - 拆成容器层 + 纯展示层

## 执行约束

- 仍然不改已有英文 spec，本轮新增和修改的文档继续使用中文
- 本轮页面直接从浏览器请求微信读书网关
- API Key 读取顺序固定为：
  - `import.meta.env.VITE_WEREAD_API_KEY`
  - `localStorage`
  - 用户手动输入
- 起止时间口径固定为：
  - `startedAt = /book/getprogress.book.startReadingTime`
  - `finishedAt = progress === 100 时的 finishTime`
  - `status = progress === 100 ? finished : reading`
- `finishTime` 不能单独信任，必须和 `progress === 100` 一起判定
- 只展示真正开始阅读过的书：`isStartReading === 1` 且存在 `startReadingTime`

### Task 1: 先写真实字段映射失败测试，再实现映射层

**Files:**
- Create: `/Users/carpediem/project/weread/src/types/weread.ts`
- Create: `/Users/carpediem/project/weread/src/lib/homepageWereadData.ts`
- Create: `/Users/carpediem/project/weread/src/lib/homepageWereadData.test.ts`
- Modify: `/Users/carpediem/project/weread/src/types/reading.ts`

- [ ] **Step 1: 写失败测试，锁定真实字段映射规则**

测试覆盖：
- `startReadingTime` 会映射为 `startedAt`
- `progress === 100` 且 `finishTime` 存在时才映射为 `finished`
- `progress < 100` 即使返回了 `finishTime` 也仍是 `reading`
- `isStartReading !== 1` 或缺少 `startReadingTime` 的书不会进入首页数据

- [ ] **Step 2: 运行映射测试并确认失败**

Run:

```bash
rtk npm run test -- src/lib/homepageWereadData.test.ts
```

Expected:

- 因映射函数不存在或行为未实现而失败

- [ ] **Step 3: 实现最小映射层**

实现内容：
- `WereadShelfBook`
- `WereadBookProgress`
- `buildHomepageReadingBooks(...)`
- `toReadingStatus(...)`
- 时间戳转 `YYYY-MM-DD`

- [ ] **Step 4: 运行映射测试并确认通过**

Run:

```bash
rtk npm run test -- src/lib/homepageWereadData.test.ts
```

Expected:

- 所有映射测试通过

### Task 2: 先写容器层失败测试，再实现 API Key 回退与实时取数

**Files:**
- Create: `/Users/carpediem/project/weread/src/lib/wereadApi.ts`
- Create: `/Users/carpediem/project/weread/src/components/homepage/HomepageTopSectionContainer.test.tsx`
- Modify: `/Users/carpediem/project/weread/src/components/homepage/HomepageTopSection.tsx`

- [ ] **Step 1: 写失败测试，锁定容器行为**

测试覆盖：
- 没有环境变量和本地缓存时，展示 API Key 输入态
- 输入 API Key 并提交后，会调用加载器并展示首页模块
- 加载失败时，会展示错误信息而不是空白页面

- [ ] **Step 2: 运行容器测试并确认失败**

Run:

```bash
rtk npm run test -- src/components/homepage/HomepageTopSectionContainer.test.tsx
```

Expected:

- 因容器结构不存在或交互未实现而失败

- [ ] **Step 3: 实现最小 API 客户端与容器**

实现内容：
- `postWereadGateway(...)`
- `fetchHomepageTopSectionData(...)`
- API Key 读取顺序：env -> localStorage -> 表单输入
- 本地缓存手动输入的 API Key
- 加载、错误、成功三种状态

- [ ] **Step 4: 运行容器测试并确认通过**

Run:

```bash
rtk npm run test -- src/components/homepage/HomepageTopSectionContainer.test.tsx
```

Expected:

- 容器测试通过

### Task 3: 把展示层切到真实字段，并完成整体验证

**Files:**
- Modify: `/Users/carpediem/project/weread/src/components/homepage/RecentTimeline.tsx`
- Modify: `/Users/carpediem/project/weread/src/components/homepage/HistoricalArchive.tsx`
- Modify: `/Users/carpediem/project/weread/src/lib/homepageTimeline.ts`

- [ ] **Step 1: 适配真实封面和真实状态字段**

要求：
- 有 `cover` 时显示真实封面图
- 没有 `cover` 时保留颜色块兜底
- 维持现有近三年滚动时间线和历史折叠结构

- [ ] **Step 2: 回归现有展示测试**

Run:

```bash
rtk npm run test -- src/components/homepage/HomepageTopSection.test.tsx
```

Expected:

- 展示层测试通过

- [ ] **Step 3: 运行完整验证**

Run:

```bash
rtk npm run test
rtk npm run lint
rtk npm run build
```

Expected:

- 测试、静态检查、构建全部通过

- [ ] **Step 4: 本地手工验证**

验证点：
- `VITE_WEREAD_API_KEY` 存在时页面可直接加载
- 清掉本地配置后会回退到手动输入
- 近三年时间线与历史档案都能展示真实书籍
- 弃读规则和历史折叠仍生效
