# Xeit · 小宇的后宫

**纯静态个人站 + 极简博客** · 零框架 · 零构建 · 零 npm 依赖 · 一个 `index.html` 打开即用

[![Deploy](https://github.com/hl243163-rgb/xeit/actions/workflows/pages.yml/badge.svg)](https://github.com/hl243163-rgb/xeit/actions/workflows/pages.yml)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen.svg)](package.json)

**在线预览**：https://hl243163-rgb.github.io/xeit/

---

## 特性

- **零依赖**：没有框架、没有打包器、没有 `node_modules`，HTML/CSS/JS 直接上线
- **双主题**：深色 / 浅色，跟随系统偏好，刷新不闪屏
- **自写 Markdown 渲染器**：标题、粗体、删除线、高亮、代码块、表格、嵌套列表全覆盖
- **博客系统**：`posts/index.json` 登记文章，摘要自动提取，支持置顶、标签筛选
- **RSS 订阅**：`feed.xml`，浏览器/阅读器可直接订阅
- **分享卡片**：`img/og.png`（1200×630），微信/QQ/Twitter 分享时显示
- **动效**：打字机、粒子背景、滚动进场、数字滚动，全部原生实现
- **响应式**：手机 / 平板 / 桌面三档布局
- **无障碍**：语义化标签、`aria-label`、键盘可操作
- **SEO**：`robots.txt`、`sitemap.xml`、Open Graph 元信息，文章页动态更新标题与描述

## 目录结构

```
xeit/
├── index.html              主页（Hero / 关于 / 技能 / 足迹 / 友链）
├── blog.html               博客列表
├── post.html               文章详情（?p=文章slug）
├── 404.html                404 页
├── robots.txt              搜索引擎抓取规则
├── sitemap.xml             站点地图
│
├── css/style.css           全部样式（含深/浅两套主题）
├── js/
│   ├── main.js             主页交互（打字机 / 粒子 / 进场动画 / 数字滚动）
│   ├── markdown.js         自写的极简 Markdown 渲染器
│   ├── blog.js             博客列表与详情逻辑
│   ├── theme.js            深色 / 浅色主题切换
│   └── stats.js            访问统计（默认关闭）
│
├── posts/
│   ├── index.json          文章索引（新文章在这里登记）
│   ├── hello-xeit.md
│   ├── markdown-guide.md
│   └── why-tinker.md
│
├── img/avatar.svg          头像（换成自己的图片见下方说明）
├── favicon.svg
├── serve.mjs               本地预览服务器（零依赖，只用 Node 内置模块）
├── 启动预览.cmd             双击起本地服务（Windows）
├── 启动预览-局域网.cmd       手机 / 平板同网段访问
│
├── feed.xml                RSS 订阅
├── img/og.png              分享卡片（1200×630）
├── .nojekyll               让 GitHub Pages 跳过 Jekyll
└── LICENSE                 MIT
```

---

## 一、本地预览

博客功能需要 HTTP 环境（`fetch` 读 Markdown 会被 `file://` 的 CORS 策略拦截）。

**方式 A：双击 `启动预览.cmd`**（Windows，需要 Node.js）

**方式 B：命令行**

```bash
node serve.mjs          # http://127.0.0.1:8090
node serve.mjs 3000     # 指定端口
node serve.mjs --lan    # 允许局域网访问（手机调试）
```

**方式 C：Python**

```bash
python -m http.server 8080
```

> 直接双击 `index.html` 也能看主页，但博客页会提示为什么读不到文章。

---

## 二、写一篇新文章

**第 1 步**：在 `posts/` 下新建 `我的文章.md`，用 Markdown 写正文。

**第 2 步**：在 `posts/index.json` 的数组里加一条：

```json
{
  "slug": "我的文章",
  "title": "文章标题",
  "date": "2026-10-10",
  "tags": ["标签A", "标签B"]
}
```

`slug` **必须和文件名一致**（不含 `.md`）。加 `"pinned": true` 可以置顶。
保存刷新即可，摘要会自动从正文提取。

**支持的 Markdown 语法**：标题 / 粗体 / 斜体 / ~~删除线~~ / ==高亮== / 行内代码 / 代码块 / 链接 / 图片 / 有序无序列表（可嵌套）/ 引用 / 分割线 / 表格。

---

## 三、换成自己的头像

默认头像是 `img/avatar.svg`（矢量小机器人）。

把图片（建议正方形、≥200×200）放进 `img/`，然后改 `index.html` 里的一行：

```html
<img src="img/avatar.svg" alt="Xeit 头像" ...>
<!-- 改成 -->
<img src="img/avatar.png" alt="Xeit 头像" ...>
```

---

## 四、部署

### GitHub Pages（已在用）

仓库根目录就是站点根目录，Pages 配置为 **分支模式**：`main` 分支根目录，推送即自动发布。

```
Settings → Pages → Build and deployment
  Source: Deploy from a branch
  Branch: main  /  (root)
```

部署完成后访问 `https://<用户名>.github.io/xeit/`。

### 其它静态托管

仓库根目录直接丢给 Netlify / Vercel / Cloudflare Pages / Nginx 都能跑，不需要构建步骤。

## 五、自定义

| 想改什么 | 改哪里 |
|---|---|
| 站点标题 / 描述 | `index.html`、`blog.html`、`post.html` 的 `<title>` 与 `<meta name="description">` |
| 配色 / 字体 | `css/style.css` 顶部的 CSS 变量 |
| 首页文案 | `index.html` 的 Hero 区 |
| 导航链接 | 各页面 `.nav-links` |
| 友链 | `index.html` 的 `#friends` 区块 |
| 访问统计 | `js/stats.js`（默认关闭） |

---

## 许可

[MIT](LICENSE) © 2026 hl243163-rgb