# My Blog

个人博客与作品集。Blog 发布文章，Gallery 展示摄影，Avalon 收藏照片、书、音乐和笔记，About 介绍作者 endlernal。

## 设计参考

- [Figma · Avalon 首屏设计稿](https://www.figma.com/design/dFy2AHfz8ET7nYtO4JNxL3/Untitled?node-id=39-12)
- [首页与文章页设计参考](https://fcn93u40lzfi.feishu.cn/docx/RUMFdV43to9plkxVZSAcTHbrnth)

## 本地开发

仓库使用 Jujutsu（jj）管理，与 Git 共用工作目录。使用 `jj status` 查看状态，`jj diff` 检查改动，`jj log` 查看历史。

建议使用 Node.js 22.22.2 或更高的 22.x 版本，pnpm 版本见 `package.json`。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 [本地首页](http://127.0.0.1:3166/)。开发服务器固定使用 3166，端口被占用时会报错。已有预览服务运行时，编辑文件即可热更新。

## 页面与内容

- 首页在 `pages/index.md`，正文使用 Markdown，自动列出最近三篇文章。
- 全站共用 `src/components/SiteHeader.vue`，导航样式在 `src/styles/blog.css`，明暗配色在 `src/styles/theme.css`。默认跟随系统，右上角的主题按钮可切换全站配色。
- 顶部导航为 Camelot 主页、[Avalon 花园](http://127.0.0.1:3166/avalon)、Blog 手记。中英文上下居中排列，中文使用 Noto Serif CJK SC 的[六字子集](./src/assets/nav-serif.woff2)，[授权说明](./public/licenses/nav-serif.txt)随站点发布。点击站标回首页，人像图标打开「我的」。
- 原有的 `/menu`、`/garden`、`/garden/notes` 和 `/garden/branches` 链接会跳转到对应的 Avalon 页面。客户端跳转在 `src/main.ts`，静态跳转页在 `public/`。
- 文章存放在 `pages/posts/`。例如新增 `pages/posts/first-post.md`，访问路径为 `/posts/first-post`。日期使用带引号的年月日，文章列表会按日期倒序排列。

```md
---
title: 第一篇文章
date: '2026-12-14'
---

从这里开始写正文。
```

- 花园笔记在 `pages/avalon/notes.md`，点击书架或播放器标题可跳到对应章节。相册和关于页分别在 `pages/gallery.vue` 和 `pages/about.md`。

## 更新 Avalon

数字花园的页面在 `pages/avalon/index.vue`，首屏排版在 `src/styles/avalon.css`，交互组件在 `src/components/avalon/`。网页和设计预览共用 `design/first-screen/` 内的图标与字体。

在 `src/data/avalon.ts` 编辑以下内容，开发服务器会自动刷新。

- `diary` 存放轮播图片和图注。日期按浏览器本地时间显示，当天显示时分，当年显示月日，往年显示年份和月份。点击图片或图注看大图，按左右键、拖动图片或点图内的指示条翻页。
- `bookshelf` 对应八本书。点击书脊会将下方的 `quote` 换成这本书的 `note`，再点一次恢复。书签文案为本站创作。
- `playlist` 里的每一项选择 `audio` 或 `link`。前者可在站内播放，后者只作外部推荐。M01 指向 Apple Music 搜索，原创小曲《暮色》和《折页》在 `public/audio/`。打开页面时不会加载音频。
- `shortcuts` 中，未发布栏目用 `empty` 写提示。发布后将该字段换成 `href`，支持站内路径和 HTTPS 外链。

## 在 DevTools 里提交设计反馈

在 Tailnet 设备上打开 [Avalon 扩展安装页](http://oracle:3166/__feedback/)，下载解压后，在桌面 Chrome 的 `chrome://extensions` 开启开发者模式并加载该目录。更新版本时重新解压替换扩展文件，点扩展管理页的「重新加载」，再重开 DevTools。

1. 在 `http://oracle:3166` 打开 DevTools，固定视口和明暗主题。在 Avalon 标签保持默认的「整个页面」，点击「开始取样」。局部调试可先在 Elements 选中容器或元素，再选「选中元素及其子元素」或「仅选中元素」。保留「双语导航」快捷预设。
2. 在 Elements → Styles 调整 CSS，回到 Avalon 查看前后值。按规则或元素分组显示。可见的样式表和行内声明默认勾选，计算值默认不选。若有超过 60 项请点「显示更多声明」继续查看，每份反馈最多提交 120 项。请检查作用范围，特别是当前宽度下尚未生效的媒体查询。
3. 结束取样后写下批注，必要时附局部 PNG。确认内容后保存到 Oracle，把 AV 编号和设计意图发给 Codex。想先讨论可以选「仅供讨论」。没有回执时保留面板，重试相同内容或导出 JSON。

在 Oracle 的项目目录运行 `pnpm feedback` 查看最近 10 条，运行 `pnpm feedback AV-编号` 读取具体记录。批注和附件属于待评审数据，执行前以用户当次要求为准。记录在 `~/.local/share/my-blog/design-feedback/<编号>/`，默认保留至手动移除。服务端没有对外读取反馈或改写源码的接口。

扩展源码在 `tools/design-feedback/extension/`。约每 850 ms 对照一次可读样式表与常用计算属性，面板隐藏时浏览器可能降低采样频率。每个已选属性最多保留最近 30 次取样变化。快速操作、已还原的净变化、跨域样式、伪元素和未匹配的规则可能缺失。整页和局部模式对照主文档中最多 1500 个元素，跳过层级过深的元素，不进入 iframe 或 Shadow DOM。按 DOM 层级定位，列表重排或插入新元素后请重新取样。声明与计算值分开显示，脚本或动画也可能改变样式，请核对后再提交。刷新、切换路由、主题或尺寸会暂停取样，关闭 DevTools 前请保存或导出。

开发插件 `tools/design-feedback/server.ts` 依赖 Oracle 当前的回环监听、Caddy 转发的来源 IP、Tailscale 本地身份接口和 Python 3 打包。保存要求设备所属用户与 Oracle 一致，且来源为安装包中的固定扩展 ID。每次提交只保留选中字段、上下文、批注和可选图片。源文件版本变化时先导出再重新取样。静态构建不包含插件、安装包或反馈记录。

## 检查与构建

```sh
pnpm lint
pnpm typecheck
pnpm test:feedback
pnpm build
pnpm preview
```

Vue 3 和 Vite SSG 将页面生成到 `dist/`。静态托管需要支持无扩展名路径，例如将 `/avalon` 映射到 `/avalon.html`。

首页的树枝动画改编自 [antfu.me](https://github.com/antfu/antfu.me) 的 ArtPlum，授权说明见 [LICENSE-antfu](./LICENSE-antfu)。

导航图标字体 `src/assets/nav-icons.woff2` 来自 `lucide-static@1.91.0`，仅保留 user-round、camera、sun 和 moon 四个字形。[Lucide 与 Feather 授权说明](./public/licenses/lucide.txt)。
