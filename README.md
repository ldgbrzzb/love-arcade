# 恋爱游戏厅 · Love Arcade

> 两个人才算开局，一部手机就够了。
> 飞行棋、真心话大冒险、心有灵犀、心动骰子、情话盲盒——全部为两个人设计。

一个纯静态的情侣小游戏合集：**没有后端、不用登录、不装依赖**，双击 `index.html` 就能玩，也可以直接扔到 GitHub Pages 上，把链接发给那个人。

![恋爱游戏厅首页预览](preview.jpg)

---

## 五个游戏

| 游戏 | 一句话 | 玩法 |
| --- | --- | --- |
| 🛫 心形飞行棋 | 沿着心形跑道走到「心里」 | 一颗骰子，每格都有任务；到终点后进入三连终局（真心话 / 大冒险 / 一起收尾） |
| 💋 真心话大冒险 | 甜 / 酥 / 辣三档 | 甜档走心深聊，酥档心跳，辣档别装睡 |
| 💘 心有灵犀 | 同一道题，你们会选同一个答案吗 | 各自暗选 8 题，最后揭晓默契分 |
| 🎲 心动骰子 | 摇到几点就做第几条 | 三个尺度、十八张指令，秒开一局 |
| 💌 情话盲盒 | 每天一件小事 | 一天一张，把喜欢落到具体的事上 |

所有题目都可以跳过；尺度自己选，舒服最重要。数据只存在浏览器 `localStorage` 里，不会上传到任何地方。

---

## 本地打开

三种方式任选：

1. **直接双击** `index.html`（推荐，全部功能都能用）；
2. 用 VS Code 的 Live Server 打开；
3. 起一个静态服务：

```bash
python -m http.server 8000
# 打开 http://localhost:8000
```

## 发布到 GitHub Pages

### 方式一：网页上传（不需要装 Git）

1. 在 GitHub 右上角 **New repository**，名字随意，比如 `love-arcade`，选 **Public**（Pages 免费版需要公开仓库）。
2. 进仓库，点 **Add file → Upload files**，把 `love-arcade` **里面的内容**拖进去：`index.html`、`assets/`（整个文件夹）、`README.md`、`preview.jpg`、`.nojekyll`。注意是上传内容，不是把 `love-arcade` 文件夹本身套一层。
3. 打开 **Settings → Pages**，`Source` 选 **Deploy from a branch**，分支选 `main`、目录选 `/(root)`，保存。
4. 等 1～2 分钟，访问 `https://你的用户名.github.io/love-arcade/`。

`.nojekyll` 一定要上传，它能让 GitHub Pages 原样发布这些文件。如果上传时看不到以点开头的文件，可以在仓库里 **Add file → Create new file**，文件名填 `.nojekyll`、内容留空，提交即可。

### 方式二：GitHub Desktop（推荐给不想碰命令行的人）

1. 安装 GitHub Desktop，登录你的账号，**File → Add local repository**，选择 `love-arcade` 文件夹。
2. 如果提示还不是仓库，点 **create a repository**，然后 **Publish repository**（取消勾选 Private）。
3. 之后每次改完内容，Desktop 里会自动列出改动，写一句 summary，点 **Commit to main**，再点 **Push origin**。

### 方式三：命令行

```bash
cd love-arcade
git init
git add .
git commit -m "feat: 恋爱游戏厅"
git branch -M main
git remote add origin https://github.com/你的用户名/love-arcade.git
git push -u origin main
```

然后在仓库 **Settings → Pages** 里把分支设成 `main` / `root`。

> 想换成 `用户名.github.io` 这种根域名？把仓库名改成 `你的用户名.github.io` 再发布即可。

### 发布后常见问题

- **打开是 404**：先在 **Settings → Pages** 确认分支是 `main`、目录是 `/(root)`，再等 1～2 分钟；地址末尾要有 `/`。
- **页面空白**：确认 `index.html` 在仓库根目录，且 `.nojekyll` 已上传；打开浏览器控制台看 `assets/` 是否 404。
- **改了内容没变化**：GitHub Pages 有缓存，等 1 分钟再按 `Ctrl+F5` 强制刷新。
- **手机上震动没反应**：iPhone Safari 不支持网页震动，换安卓 Chrome；系统静音/省电模式也可能拦截。

---

## 顺手的小工具

- **计时器**：右上角 ⏱，或首页最下面的「工具箱」。支持倒计时（10 秒～5 分钟）和正计时；可暂停、继续、重置，切到别的游戏也会继续走，倒计时到点会响铃撒花。
- **震动**：首页最下面的「工具箱」里，独立于游戏。弱 / 中 / 强 三种连续，加上心跳、渐强、双拍、断续慢、断续快，共 8 种。点一下开始持续震动，**再点一次同一个按钮**或关掉面板才会停，不自动结束；强档每 4 秒只留 20 毫秒间隙，基本是连着震。iPhone 的 Safari 不支持网页震动，安卓 Chrome 可以。

---

## 改成你们自己的版本

称呼默认写死在 `assets/js/data.js` 顶部的 `couple` 里（现在是 **W** 和 **Z**），想换直接改这两行。其余文案也集中在 **`assets/js/data.js`**，改完保存刷新就生效，不需要构建：

- `couple`：两个人的名字，全站都会用
- `truth` / `dare`：真心话、大冒险，按 `[甜, 酥, 辣]` 三档分组（甜档偏走心深聊，酥档心跳，辣档亲密）
- `chemistry`：心有灵犀的二选一题目
- `dice`：心动骰子，三档 × 六条
- `fortune`：情话盲盒的日常任务
- `ludo`：飞行棋的三档分区、每格任务卡与规则

想加一句只有你们懂的话？直接塞进 `truth` 或 `fortune` 数组就行。

---

## 目录结构

```
love-arcade/
├─ index.html                 页面骨架（顶栏 / 视图容器 / 脚本入口）
├─ assets/
│  ├─ css/
│  │  ├─ base.css             设计系统：配色、首页、顶栏、弹层、动效
│  │  └─ games.css            五个游戏的界面样式
│  └─ js/
│     ├─ data.js              所有文案（想改内容只改这里）
│     ├─ core.js              路由、存档、音效、弹层、首页
│     └─ games/
│        ├─ ludo.js           心形飞行棋（SVG 心形跑道 + 骰子 + 事件格）
│        ├─ truth.js          真心话大冒险
│        ├─ chemistry.js      心有灵犀
│        ├─ dice.js           心动骰子
│        └─ fortune.js        情话盲盒
├─ .nojekyll                  GitHub Pages 用
└─ README.md
```

## 一些细节

- **一次只用一个设备**：页面按「两个人共用一部手机」设计，交替操作。
- **心动值**：完成卡片会加 ♥，攒到 10 / 30 / 60 会解锁小奖励，存在本地。
- **音效**：右上角可以静音，默认开启。
- **兼容**：iOS Safari / Android Chrome / 桌面浏览器都支持；不依赖任何 CDN，国内打开也快。
- **边界**：所有内容都可以跳过；亲密卡片是为稳定关系准备的，玩之前先问一句对方今天想不想。

## 还可以继续加的点子

- 情侣大富翁：买下「第一次约会」「一起搬家」，走到对方的地盘要付一个吻
- 你画我猜 · 双人版：画对方，猜自己
- 心跳测谎仪：一人问、一人答，另一人按「心动按钮」判定真假
- 30 天恋爱清单：每天解锁一格，全部完成生成一张纪念卡
- 异地模式：把今天的盲盒生成一张图，发给对方

---

MIT License · 愿你们今晚赢的人是他/她，输的人也开心。
