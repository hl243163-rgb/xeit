# Xeit · 小宇的后宫

纯手写静态个人站 + 极简博客。**零框架、零构建、零 npm 依赖。**

```
xeit-site/
├── index.html              主页（Hero / 关于 / 技能 / 足迹 / 友链）
├── blog.html               博客列表
├── post.html               文章详情（?p=文章slug）
├── 404.html                404 页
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
├── .nojekyll               让 GitHub Pages 跳过 Jekyll
├── .github/workflows/deploy.yml   自动部署
└── README.md
```

---

## 一、本地预览

**博客功能需要 HTTP 环境**（`fetch` 读 Markdown 会被 `file://` 的 CORS 策略拦截）：

```powershell
cd <本目录>
python -m http.server 8080
# 打开 http://127.0.0.1:8080
```

> 直接双击 `index.html` 也能看主页，但博客页会显示一段提示告诉你为什么读不到文章。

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

现在的头像是 `img/avatar.svg`（一个矢量小机器人）。

**换法**：把你的图片（建议正方形、≥200×200）放进 `img/`，然后在 `index.html` 里改一行：

```html
<img src="img/avatar.svg" alt="Xeit 头像" ...>
<!-- 改成 -->
<img src="img/avatar.jpg" alt="Xeit 头像" ...>
```

CSS 已做圆形裁切（`object-fit:cover`），不用自己处理尺寸。

---

## 四、深色 / 浅色主题

导航栏右上角的图标按钮可以切换，**选择会记在 localStorage**，下次打开保持。

优先级：**用户手动选择 > 系统偏好 > 默认深色**。

想改配色，编辑 `css/style.css`：

- 深色主题：文件开头 `:root{ ... }`
- 浅色主题：搜索 `[data-theme="light"]`，那一整段都是覆盖规则

---

## 五、访问统计（默认关闭）

默认**不加载任何统计脚本** —— 因为统计都是第三方请求，会拖慢加载也会把访客信息发出去。

想启用，编辑 `js/stats.js` 顶部：

```javascript
const CFG = {
  enabled: true,          // ← 改成 true
  provider: 'busuanzi',   // 三选一，见下
  ...
};
```

| provider | 说明 |
|---|---|
| `busuanzi` | **不蒜子**。无需注册，加上就能用，国内访问快。缺点：数据不能导出，服务偶有不稳 |
| `umami` | **推荐长期使用**。需自建或买服务（Vercel + Supabase 可免费搭），隐私友好，数据归你 |
| `51la` | 国内老牌统计，功能全，需注册 |

页脚的显示位置在三个 HTML 的 `<div class="visit-stats" id="visitStats" hidden>`。
脚本加载失败时会自动隐藏，不会留一个 `--` 在那儿。

---

## 六、部署到 GitHub Pages

### 方式 A：自动部署（推荐，已配好）

仓库里已经有 `.github/workflows/deploy.yml`，推代码就自动发布。

1. 建一个**公开**仓库
2. 推送代码：

```powershell
cd <本目录>
git init
git add .
git commit -m "init: Xeit"
git branch -M main
git remote add origin https://github.com/<用户名>/xeit.git
git push -u origin main
```

3. 仓库 → **Settings → Pages** → Source 选 **GitHub Actions**（注意不是 "Deploy from a branch"）
4. 推送后去 **Actions** 标签页能看到构建过程

以后每次 `git push` 都会自动更新，不用手动操作。

### 方式 B：手动（不用 Actions）

**Settings → Pages** → Source 选 **Deploy from a branch** → 分支 `main`、目录 `/ (root)` → Save。

两种方式都自带 HTTPS、免费、不用备案。

---

## 七、绑定自己的域名

假设买了 `xeit.moe`：

1. 在仓库根目录新建 **`CNAME`** 文件（无扩展名），内容一行：`xeit.moe`
2. DNS 添加记录：

| 类型 | 主机记录 | 值 |
|---|---|---|
| A | @ | `185.199.108.153` |
| A | @ | `185.199.109.153` |
| A | @ | `185.199.110.153` |
| A | @ | `185.199.111.153` |
| CNAME | www | `<用户名>.github.io` |

3. 回到 Pages 设置填 Custom domain，勾选 **Enforce HTTPS**

---

## 八、已知注意事项

**Google Fonts 在国内可能慢**。加载失败会自动回退系统字体（微软雅黑），**不影响使用**。想彻底解决就删掉各 HTML 里的这两行：

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC..." rel="stylesheet">
```

**导航栏是每个页面各写一份的**。这是不用框架的代价 —— 加新栏目时要改 3 个 HTML 文件。页面不多的话完全可接受。

**无障碍**：三个 HTML 的导航图标按钮都有 `aria-label`；`prefers-reduced-motion` 开启时所有动画自动关闭。

**性能**：全站约 90 KB（不含字体），零第三方库。粒子背景按屏幕尺寸自动调节数量，页面切到后台会暂停。

---

## 九、改动记录

- 博客系统（自写 Markdown 渲染器，零依赖）
- 深色 / 浅色主题切换（含防闪屏处理）
- SVG 头像 + 支持替换为真实图片
- 访问统计模块（可开关）
- GitHub Actions 自动部署
- 404 页面
- 移动端适配
