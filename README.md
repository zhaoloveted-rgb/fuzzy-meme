# 商品参数抓取器 MVP（Next.js + TypeScript）

一个最小可运行网页应用：输入商品网址后，服务端抓取页面 HTML，用 Cheerio 提取参数并结构化展示。

## 功能

- URL 输入框 + 「抓取参数」按钮
- API 接口接收 URL 并抓取网页 HTML（带超时、内容类型校验）
- 优先提取 `table`、`dl/dt/dd`、`ul/li` 参数结构
- 返回结构化结果：`title + parameters[key/value/source] + rawText + sourceUrl`
- 前端以表格展示参数，并支持复制 JSON（带复制反馈）
- 错误处理：无效网址、抓取失败、超时、非 HTML 页面、空内容
- 中文界面，简洁风格
- 对动态渲染页面提示“可能需要浏览器模式”

## 运行步骤

```bash
npm install
npm run dev
```

打开浏览器访问：`http://localhost:3000`

## 项目结构

```text
.
├── app/
│   ├── api/scrape/route.ts   # 抓取入口 API：校验、超时、错误分类
│   ├── globals.css           # 全局样式
│   ├── layout.tsx            # 全局布局与页面元信息
│   └── page.tsx              # 前端页面：输入、请求、结果展示、复制 JSON
├── lib/
│   └── scraper.ts            # Cheerio 参数提取逻辑（table/dl/list + 去重）
├── package.json              # 依赖与脚本
└── README.md                 # 项目说明
```

## 如何测试

1. 输入合法商品 URL（带参数表）检查参数是否展示。
2. 输入非法 URL（如 `abc`）应提示“请输入有效网址”。
3. 输入不可达地址，观察 502 / 504 错误提示。
4. 输入非 HTML 链接（如图片直链），观察“暂不支持解析”提示。

## 已做优化（相对初版）

- 解析器增强：
  - 自动移除 `script/style/noscript` 噪音。
  - 标题优先读取 `og:title`，再回退 `title`。
  - 参数项新增 `source` 字段，标记来源结构（table/definition-list/list）。
  - 增加键名清洗、去重优化和低质量 key 过滤。
- API 增强：
  - 增加 `OPTIONS` 支持。
  - 增加 `content-type` 校验（非 HTML 直接报错）。
  - 响应中返回 `sourceUrl` 便于追踪来源。
- 前端增强：
  - 展示参数来源、参数总数。
  - 复制 JSON 改为非阻塞提示，不再使用 `alert`。

## 已知限制

- 仅抓取静态 HTML；需登录或强依赖 JS 渲染的网站可能提取不到。
- 复杂嵌套参数组件（如折叠块、Canvas 渲染）命中率有限。
- 暂未接入代理池、重试策略、反爬处理。

## 下一步优化建议

- 增加浏览器模式（Playwright）支持动态渲染页面。
- 增加“参数候选区域定位”（根据标题关键词锁定规格区域）。
- 增加字段标准化（品牌/厂商、型号/SKU 合并）与导出能力（CSV/Excel）。
- 增加单元测试（解析器）和 E2E 测试（页面流程）。
