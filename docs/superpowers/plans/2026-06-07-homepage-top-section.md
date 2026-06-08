# 微信读书首页上半部分实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现首页上半部分的第一版真实界面，包括近三年阅读时间线与三年前历史阅读档案。

**Architecture:** 使用静态 mock 数据先把界面结构、滚动行为、弃读过滤规则和年份折叠交互落到真实前端代码中。页面按“数据层、视图层、样式层”拆分，保证后续替换真实接口时不需要重写 UI 结构。

**Tech Stack:** Vite、React 19、TypeScript、Tailwind CSS 4、Vitest、Testing Library

---

## 文件结构

- 创建：`/Users/carpediem/project/weread/src/types/reading.ts`
  - 定义首页上半部分使用的阅读数据类型
- 创建：`/Users/carpediem/project/weread/src/data/homepageMock.ts`
  - 提供首页所需的 mock 阅读数据
- 创建：`/Users/carpediem/project/weread/src/lib/homepageTimeline.ts`
  - 放弃读过滤、周粒度计算、年份分组等纯函数
- 创建：`/Users/carpediem/project/weread/src/components/homepage/SectionHeading.tsx`
  - 小型通用标题组件
- 创建：`/Users/carpediem/project/weread/src/components/homepage/RecentTimeline.tsx`
  - 近三年阅读时间线模块
- 创建：`/Users/carpediem/project/weread/src/components/homepage/HistoricalArchive.tsx`
  - 三年前历史阅读档案模块
- 创建：`/Users/carpediem/project/weread/src/components/homepage/HomepageTopSection.tsx`
  - 首页上半部分组合组件
- 创建：`/Users/carpediem/project/weread/src/test/setup.ts`
  - Vitest 全局测试初始化
- 创建：`/Users/carpediem/project/weread/src/lib/homepageTimeline.test.ts`
  - 纯函数测试
- 创建：`/Users/carpediem/project/weread/src/components/homepage/HomepageTopSection.test.tsx`
  - 模块交互和渲染测试
- 修改：`/Users/carpediem/project/weread/package.json`
  - 增加测试脚本
- 修改：`/Users/carpediem/project/weread/vite.config.ts`
  - 增加 Vitest 配置
- 修改：`/Users/carpediem/project/weread/src/App.tsx`
  - 替换为真实首页上半部分容器
- 修改：`/Users/carpediem/project/weread/src/index.css`
  - 补全全局基线和适配当前视觉方向

## 执行约束

- 当前目录不是 `git` 仓库，因此本轮不包含提交步骤
- 本轮先使用 mock 数据实现真实界面，不接入 API 请求
- 严格按 TDD 执行：先写失败测试，再写实现

### Task 1: 建立测试环境与首页数据类型

**Files:**
- Create: `/Users/carpediem/project/weread/src/types/reading.ts`
- Create: `/Users/carpediem/project/weread/src/data/homepageMock.ts`
- Create: `/Users/carpediem/project/weread/src/test/setup.ts`
- Modify: `/Users/carpediem/project/weread/package.json`
- Modify: `/Users/carpediem/project/weread/vite.config.ts`

- [ ] **Step 1: 安装测试依赖**

Run:

```bash
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

Expected:

- 安装成功
- `package.json` 出现对应依赖

- [ ] **Step 2: 写出测试脚本与 Vitest 基础配置**

在 `package.json` 中加入：

```json
"test": "vitest run",
"test:watch": "vitest"
```

在 `vite.config.ts` 中加入测试配置：

```ts
test: {
  environment: 'jsdom',
  setupFiles: './src/test/setup.ts',
}
```

- [ ] **Step 3: 写测试初始化文件**

`/Users/carpediem/project/weread/src/test/setup.ts`

```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 4: 定义首页阅读数据类型**

`/Users/carpediem/project/weread/src/types/reading.ts`

```ts
export type ReadingStatus = 'finished' | 'reading'

export interface ReadingBook {
  id: string
  title: string
  author: string
  coverColor: string
  coverLabel: string
  startedAt: string
  finishedAt?: string
  status: ReadingStatus
}

export interface ArchiveYearGroup {
  year: number
  books: ReadingBook[]
}
```

- [ ] **Step 5: 写首页 mock 数据**

`/Users/carpediem/project/weread/src/data/homepageMock.ts`

要求：

- 包含最近三年书籍
- 至少包含 2 本超过 180 天未读完的书，供弃读过滤测试
- 包含多个三年前年份分组

- [ ] **Step 6: 运行基础构建确认配置仍然可用**

Run:

```bash
npm run build
```

Expected:

- build 成功

### Task 2: 先写纯函数失败测试，再实现时间线数据处理

**Files:**
- Create: `/Users/carpediem/project/weread/src/lib/homepageTimeline.ts`
- Create: `/Users/carpediem/project/weread/src/lib/homepageTimeline.test.ts`

- [ ] **Step 1: 先写失败测试**

`/Users/carpediem/project/weread/src/lib/homepageTimeline.test.ts`

测试覆盖：

- 超过 180 天未完成的书会被过滤
- 最近三年内的书会按开始时间从晚到早排序
- 历史书会按年份分组
- 每本书会被映射成周粒度跨度

- [ ] **Step 2: 运行测试并确认失败**

Run:

```bash
npm run test -- src/lib/homepageTimeline.test.ts
```

Expected:

- 因目标函数不存在或行为未实现而失败

- [ ] **Step 3: 实现最小纯函数**

`/Users/carpediem/project/weread/src/lib/homepageTimeline.ts`

至少实现这些函数：

```ts
export function isAbandonedBook(...)
export function splitRecentAndHistoricalBooks(...)
export function sortBooksByStartedAtDesc(...)
export function groupHistoricalBooksByYear(...)
export function buildRecentTimelineRows(...)
```

- [ ] **Step 4: 运行测试并确认通过**

Run:

```bash
npm run test -- src/lib/homepageTimeline.test.ts
```

Expected:

- 所有纯函数测试通过

### Task 3: 先写组件失败测试，再实现首页上半部分

**Files:**
- Create: `/Users/carpediem/project/weread/src/components/homepage/SectionHeading.tsx`
- Create: `/Users/carpediem/project/weread/src/components/homepage/RecentTimeline.tsx`
- Create: `/Users/carpediem/project/weread/src/components/homepage/HistoricalArchive.tsx`
- Create: `/Users/carpediem/project/weread/src/components/homepage/HomepageTopSection.tsx`
- Create: `/Users/carpediem/project/weread/src/components/homepage/HomepageTopSection.test.tsx`
- Modify: `/Users/carpediem/project/weread/src/App.tsx`
- Modify: `/Users/carpediem/project/weread/src/index.css`

- [ ] **Step 1: 先写失败测试**

`/Users/carpediem/project/weread/src/components/homepage/HomepageTopSection.test.tsx`

测试覆盖：

- 页面会渲染“近三年阅读时间线”
- 页面会渲染“历史阅读档案”
- 弃读书不会出现在最近时间线里
- 底部会显示弃读说明文案和数量
- 历史年份默认折叠
- 点击年份后会展开对应书块

- [ ] **Step 2: 运行测试并确认失败**

Run:

```bash
npm run test -- src/components/homepage/HomepageTopSection.test.tsx
```

Expected:

- 因组件不存在或结构不匹配而失败

- [ ] **Step 3: 实现最小组件结构**

实现目标：

- `RecentTimeline.tsx`
  - 固定视窗容器
  - 横向与纵向滚动
  - 周粒度头部
  - 左侧书名列
  - 右侧阅读条块
- `HistoricalArchive.tsx`
  - 年份折叠栏
  - 默认全部收起
  - 展开后显示书块
- `HomepageTopSection.tsx`
  - 组合两个模块

- [ ] **Step 4: 用真实视觉方向补样式**

要求：

- 保持暖纸色背景
- 顶部时间线更分析、更克制
- 底部档案区更柔和、更像档案柜
- 避免默认模板风格

- [ ] **Step 5: 让 `App.tsx` 接入首页上半部分**

`/Users/carpediem/project/weread/src/App.tsx`

目标：

- 去掉现有占位页
- 用 `HomepageTopSection` 作为当前首页主内容

- [ ] **Step 6: 运行组件测试并确认通过**

Run:

```bash
npm run test -- src/components/homepage/HomepageTopSection.test.tsx
```

Expected:

- 组件测试通过

### Task 4: 整体校验与收尾

**Files:**
- Modify: `/Users/carpediem/project/weread/src/**/*`

- [ ] **Step 1: 运行完整测试**

Run:

```bash
npm run test
```

Expected:

- 所有测试通过

- [ ] **Step 2: 运行 lint**

Run:

```bash
npm run lint
```

Expected:

- lint 通过

- [ ] **Step 3: 运行 build**

Run:

```bash
npm run build
```

Expected:

- build 通过

- [ ] **Step 4: 人工检查首页上半部分**

Run:

```bash
npm run dev
```

Expected:

- 首页上半部分出现真实时间线与折叠档案区
- 最近时间线是固定视窗
- 存在横向和纵向滚动
- 历史年份默认折叠

## 自检结果

- Spec 覆盖检查：已覆盖最近时间线、周粒度、滚动视窗、弃读过滤、历史年份折叠、书块档案展示
- 占位词检查：无 `TODO`、`TBD`
- 一致性检查：所有数据语义都围绕“单段阅读区间 + 年份折叠档案”展开，无加入书架时间推断
