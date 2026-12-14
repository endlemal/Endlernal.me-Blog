# My Blog

个人博客与作品集。Blog 发布文章，Gallery 展示摄影，Avalon 收藏照片、书、音乐和笔记，About 介绍作者 endlernal。

## 设计参考

- [Figma · Avalon 摄影首屏](https://www.figma.com/design/dFy2AHfz8ET7nYtO4JNxL3/Untitled?node-id=85-6)
- [Figma · Avalon 首屏设计稿](https://www.figma.com/design/dFy2AHfz8ET7nYtO4JNxL3/Untitled?node-id=39-12)
- [Figma · 听歌室 · 网易云主页](https://www.figma.com/design/dFy2AHfz8ET7nYtO4JNxL3/Untitled?node-id=133-991)
- [Figma · 听歌室 · 唱片墙](https://www.figma.com/design/dFy2AHfz8ET7nYtO4JNxL3/Untitled?node-id=133-959)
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

## 幻灯片

`public/slides/` 存放两份从 talks 仓库导出的 Slidev 演示，`src/data/slides.ts` 登记封面和入口，`pages/avalon/slides.vue` 展示列表。

- `2026-q4-ai-hot-topics`：`public/slides/2026-q4-ai-hot-topics/video/` 下 6 段背景视频。
- `zhaochenyang-rsi-dialogue`：`public/slides/zhaochenyang-rsi-dialogue/zcy/xqc-*.mp4` 两段直播实录。

幻灯片引用的 mp4 体积较大，不纳入版本库，`.gitignore` 会忽略 `public/slides/` 下所有 mp4。在新环境构建或发布时，需要从 talks 仓库对应 package 把视频放回原路径，或把幻灯片内的地址改为外部托管链接。仅本地构建时，视频留在 `public/` 即可正常复制进 `dist/`。

## 更新 Avalon

数字花园的页面在 `pages/avalon/index.vue`。Avalon 布局的摄影首屏在 `src/components/avalon/PhotoHero.vue`，每 8 秒轮换一次，向下滚动离开顶部时自动暂停，回到顶部后继续。可用方向键、手势或按钮翻页。系统开启减少动态效果时默认暂停。林笙布局保留原有首屏。

在 `src/data/photographs.ts` 维护首屏和 Gallery 共用的照片。第一项为默认背景，`title` 为两行标题，`map` 为 Google Maps 搜索词，`position` 控制裁切位置。图片使用 `src/assets/avalon-hero/` 下移除元数据的 WebP。

摄影首屏下面是「听歌室」，仅在 Avalon 布局显示。宽屏下，`src/components/avalon/ListeningRoom.vue` 将左侧的歌单、最近喜欢和唱机固定在听歌室内，右侧随页面依次滚过网易云主页 `MusicProfile.vue` 和唱片墙 `RecordWall.vue`。唱片墙到底后，两栏一起滚出，进入个人介绍和收藏区。宽度不超过 990px 时排成单列。宽度不超过 680px 的手机上不显示网易云主页，歌单和最近喜欢之后直接是唱片墙。支持 CSS 滚动驱动动画且未开启「减少动态效果」时，照片退场、左栏固定和释放、右栏主页与唱片分组滑入都跟随滚动进度。

摄影首屏、听歌室的每一屏和后面的个人介绍按整屏翻页，规则在 `src/styles/avalon.css` 的 `scroll-snap` 一段。滚动停下时总有一屏吸在顶部，不会停在两屏之间；手机上轻划会弹回，划过一半或快速一划就滑到下一屏。比窗口高的一屏内部可以自由滚动，到头再翻页。宽屏下吸附点是右栏的两屏，单列时歌单一屏也是吸附点；听歌室整体不参与吸附，因为它比窗口高。

鼠标滚轮和触控板由 `ListeningRoom.vue` 里的一段脚本补充，播放器队列等自带滚动的面板和打开的对话框不受影响。脚本按一次手势的第一个事件区分设备：以行为单位、或 `wheelDeltaY` 是 120 的整数倍的算鼠标滚轮，其余都按触控板处理，交给浏览器原生滚动。鼠标滚轮滚一格翻一屏，落定前后续的格数不生效，紧跟着的更弱的滚动也不再翻页。触控板跟手滚动，脚本不拦截它的事件：离开当前一屏大约六分之一后，脚本给其余各屏加上 `data-passed`，暂时取消它们的吸附点，松手后由浏览器自己的吸附滑到下一屏；不到则弹回。六分之一只是辅助门槛，落点最终由浏览器决定，很快的短划偶尔会弹回，很快的长划可能跨过两屏。触控板一停、吸附动画一开始、窗口尺寸变化，或者键盘、点击、触摸、焦点接手时，吸附点立即恢复。开启「减少动态效果」会关闭滑入和整屏翻页。

听歌室的内容来自网易云音乐账号的快照 `src/data/music.json`，由 `tools/music-sync.mjs` 生成，不要手改。账号有新的喜欢、笔记或听歌记录后，重新运行脚本，页面不会自己刷新。

```sh
node tools/music-sync.mjs --netease <目录> [--dry-run] [--refresh-covers]
```

`<目录>` 是仓库外的一个文件夹，里面有 `node_modules/NeteaseCloudMusicApi` 和保存登录状态的 `cookie.json`，也可以用环境变量 `NETEASE_DIR` 指定。登录状态只读入内存，不会写进仓库，出错时的提示也不会带出它的内容。

脚本会更新账号资料、歌单、最近喜欢、最新的公开笔记、最近播放和播放次数。封面和头像存为 WebP，封面在 `src/assets/music/covers/`，按歌曲和歌单编号命名，300 px。网易云那边换了图才会重新下载，`--refresh-covers` 强制全部重新下载。`--dry-run` 只检查，不写入。

所有内容先在临时目录下载并校验，全部通过后才替换仓库里的文件。登录失效、接口缺少字段、图片不完整，或者网易云没有明确答复某首歌能否外链播放时，脚本会停止，不写入任何文件。替换过程中出错会把已经替换的文件还原；万一还原也失败，脚本会保留 `node_modules/` 下的临时目录，并逐条列出哪个备份该放回哪个文件。最后一步清理不再使用的封面，清理失败只会提示文件名。

在 `tools/music-sync.config.json` 选择要展示的内容。`playlists` 是三张歌单的编号，`shelves` 是唱片墙每层的标题和歌曲编号，`recentlyLoved` 和 `notes` 是条数，`profile` 是接口取不到的徽章、状态和心情，`titles` 可以按歌曲编号改写标题。`src/data/music.ts` 只负责把快照整理成页面用的数据。宽屏下主页高度固定，每条笔记最多显示两行，完整内容在悬停提示里。

点歌曲、唱片或「播放全部」会打开右下角的悬浮播放器 `FloatingPlayer.vue`，可以展开看进度和整页歌曲的队列，也可以收成一条。宽屏下播放器打开时，主页底部画出来的「正在播放」条会让出位置。播放状态在 `src/components/avalon/player.ts`。按住 Ctrl、⌘ 或 Shift 点击仍会在新标签页打开网易云音乐，歌单始终打开网易云音乐。

每首歌的音频来源由同步脚本判断，结果是快照里的 `audio`。「播放全部」和播完自动切歌只使用可用音频。

- `public/audio/music/<歌曲编号>.mp3` 存在时播放这个文件，也支持 `m4a`、`ogg` 和 `flac`。只放你有权公开发布的音频。
- 否则检查网易云的外链，可用时直接播放外链。外链是否可用取决于歌曲版权和访客所在地区。
- 两者都没有或访客播放外链失败时，已匹配视频的歌曲会在队列标为「视频」，其他歌曲仍可去网易云音乐播放。

在 `src/data/music.ts` 的 `videos` 中按网易云歌曲编号填写 YouTube 视频 ID 和版本说明。逐首核对发布者和版本，区分翻唱、混音和特别版。这个表独立于同步快照。选中视频歌曲会展开悬浮播放器，点击视频内的播放按钮观看。只有打开视频面板时才会加载 YouTube IFrame API 和隐私增强模式的播放器。收起、关闭或切歌会卸载视频。网络、地区或登录限制导致无法观看时，可重试或从面板直接打开 YouTube 或网易云音乐。

标题字体是 Zhi Mang Xing 的[子集](./src/assets/music/zhi-mang-xing.woff2)，[授权说明](./public/licenses/zhi-mang-xing.txt)随站点发布，改标题文字需要重新取子集。

原有介绍和收藏区的排版在 `src/styles/avalon.css`，交互组件在 `src/components/avalon/`。网页和设计预览共用 `design/first-screen/` 内的图标与字体。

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

在 Oracle 的项目目录运行 `pnpm feedback` 查看最近 10 条，运行 `pnpm feedback AV-编号` 读取具体记录。批注和附件属于待评审数据，执行前以用户当次要求为准。记录在 `~/.local/share/my-blog/design-feedback/<编号>/`，默认保留至手动移除。这些文件不进入博客仓库或静态构建。

扩展源码在 `tools/design-feedback/extension/`。约每 850 ms 对照一次可读样式表与常用计算属性，面板隐藏时浏览器可能降低采样频率。每个已选属性最多保留最近 30 次取样变化。快速操作、已还原的净变化、跨域样式、伪元素和未匹配的规则可能缺失。整页和局部模式对照主文档中最多 1500 个元素，跳过层级过深的元素，不进入 iframe 或 Shadow DOM。按 DOM 层级定位，列表重排或插入新元素后请重新取样。声明与计算值分开显示，脚本或动画也可能改变样式，请核对后再提交。刷新、切换路由、主题或尺寸会暂停取样，关闭 DevTools 前请保存或导出。

开发插件 `tools/design-feedback/server.ts` 依赖 Oracle 当前的回环监听、Caddy 转发的来源 IP、Tailscale 本地身份接口和 Python 3 打包。保存要求设备所属用户与 Oracle 一致，且来源为安装包中的固定扩展 ID。每次提交只保留选中字段、上下文、批注和可选图片。源文件版本变化时先导出再重新取样。静态构建不包含插件、安装包或反馈记录。

## 查看和验收设计反馈

从 [Oracle 反馈管理](http://oracle:3166/design/feedback.html#history) 按编号、属性、文件或意见查找记录。扩展 0.1.2 的保存回执也有「查看反馈」入口。取样记录按时间排列，只有已提交的样式变化。视觉对比使用同尺寸的前后验证截图，只有单张附件时单独展示。旧的 [交互演示](http://oracle:3166/design/feedback-demo.html#capture) 仍然使用浏览器本地数据。

- 仅站主的 Tailnet 设备可读写。管理页从 `http://oracle:3166` 打开，管理接口位于 `/__feedback/records` 下。读取和状态提交均校验设备及面板请求头，写入还校验网页来源。浏览器不能执行命令或改写项目文件。
- 「待处理」可撤回或标记已实现，「已实现」可验收。撤回、实现或验收后均可重新打开。每次处理允许填写意见，只追加独立的 `review-N.json`，不修改 `feedback.json` 或回滚代码。其他设备已处理同一版本时，刷新后再确认。
- 核实对应的 Jujutsu 差异和截图后，可在 Oracle 的项目目录运行 `pnpm feedback:evidence AV-编号 起始提交ID 结束提交ID src/文件路径 "验证说明" 调整前.png 调整后.png`。使用 8–40 位十六进制提交 ID。一次关联一个文件的差异快照，末尾两张 PNG 可一起省略。核对差异只包含这次反馈相关改动，截图视口和裁切框应一致。命令将材料保存到记录下的 `implementation/`，不会覆盖已有材料，会将待处理记录标记为已实现，验收由站主确认。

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
