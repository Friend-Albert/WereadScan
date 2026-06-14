# WeRead Reading Surface

> 把微信读书里的书架、进度、摘录和阅读习惯，整理成一张可浏览、可分享、可导出的个人阅读仪表盘。

![React](https://img.shields.io/badge/React-19-1f2937?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Tested_with-Vitest-6e9f18?logo=vitest&logoColor=white)

WeRead Reading Surface 是一个面向微信读书重度用户的可视化首页。它通过微信读书 Agent Gateway 拉取个人阅读数据，把分散在书架、阅读时长、划线和笔记里的信息聚合成更适合复盘与分享的阅读表面。

## Highlights

- **个人阅读首页**：聚合书架、阅读进度、最近阅读、阅读热力、榜单和季度偏好变化。
- **随机游走**：从个人划线或系统推荐中抽取一句值得停下来的摘录。
- **摘录弹幕**：把高价值划线以横向流动的方式呈现，适合快速回看近期阅读痕迹。
- **长图导出**：一键导出当前阅读页面为 PNG 长图，方便保存或分享。
- **API Key 弹窗**：支持环境变量、本地浏览器缓存和随时重新填写微信读书 API Key。
- **本地优先**：API Key 不写入仓库；浏览器内填写的 key 仅保存在当前浏览器的 `localStorage`。
- **完整测试覆盖**：核心数据转换、API 调用、首页模块和导出逻辑均有 Vitest 测试。

## Preview

运行项目后，你会看到一个以“阅读轨迹”为核心的沉浸式首页：

- 顶部是个人阅读标题、摘录流和快捷操作按钮。
- 右侧随机游走卡片展示一条推荐摘录。
- 下方依次展开热力图、时间线、阅读价值密度、季度偏好迁移和榜单模块。
- 点击右上角导出按钮可保存为长图，点击 API Key 按钮可重新配置微信读书访问凭证。

## Tech Stack

- **Framework**: React 19, TypeScript
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS 4
- **Charts**: ECharts
- **Export**: html2canvas
- **Testing**: Vitest, Testing Library, jsdom
- **Gateway**: Vite middleware proxy to WeRead Agent Gateway

## Quick Start

```bash
npm install
npm run dev
```

打开本地开发地址后，在页面右上角填写微信读书 API Key，或通过环境变量提前配置。

## Configure WeRead API Key

项目支持三种方式提供 API Key，优先级从高到低：

1. 请求头 `x-weread-api-key`
2. 环境变量 `WEREAD_API_KEY` 或 `VITE_WEREAD_API_KEY`
3. 页面弹窗填写后保存到浏览器 `localStorage`

推荐本地开发使用 `.env.local`：

```bash
WEREAD_API_KEY=wrk-your-api-key
```

也可以使用 Vite 客户端环境变量：

```bash
VITE_WEREAD_API_KEY=wrk-your-api-key
```

> 注意：`VITE_*` 变量会被注入前端构建产物。若你要公开部署项目，优先使用服务端环境变量 `WEREAD_API_KEY`，不要把私人 API Key 暴露在静态资源里。

## Available Scripts

```bash
npm run dev         # 启动 Vite 开发服务器
npm run build       # TypeScript 编译并生成生产构建
npm run preview     # 预览生产构建
npm run lint        # 运行 ESLint
npm run test        # 运行 Vitest 测试
npm run test:watch  # 以 watch 模式运行测试
```

## Project Structure

```text
src/
  components/homepage/   # 首页可视化模块与交互组件
  lib/                   # WeRead API、数据整理、洞察计算、导出逻辑
  types/                 # 阅读数据与微信读书响应类型
  test/                  # 测试环境配置
research/
  weread-api/            # 微信读书 Agent Gateway 调研文档
vite.config.ts           # Vite、Vitest 与 WeRead proxy 配置
```

## How It Works

```mermaid
flowchart LR
  A["WeRead Agent Gateway"] --> B["Vite proxy /api/weread"]
  B --> C["wereadApi.ts"]
  C --> D["homepage data modules"]
  D --> E["React homepage sections"]
  E --> F["PNG long-image export"]
```

前端只请求本地 `/api/weread`，由 Vite middleware 把请求转发到微信读书 Agent Gateway。这样可以避免浏览器直接跨域调用上游接口，也能在本地开发和 preview 环境里复用同一套数据访问路径。

## Privacy & Security

- 不要把真实 API Key 提交到 Git。
- 浏览器弹窗填写的 API Key 仅存储在本机 `localStorage`。
- 如果使用 `VITE_WEREAD_API_KEY` 构建公开站点，API Key 会出现在前端资源中。
- 推荐公开部署时通过服务端环境变量或自己的后端代理注入 `WEREAD_API_KEY`。

## Development Notes

- 新增首页模块时，优先把数据整理逻辑放在 `src/lib/` 并配套测试。
- 涉及导出截图的样式需避免 html2canvas 不支持的 CSS 颜色函数；当前导出流程会在克隆 DOM 中清洗 Tailwind v4 的 `oklch` / `color-mix(in oklab)`。
- 微信读书接口细节记录在 `research/weread-api/`，变更 API 调用前建议先更新对应文档。
