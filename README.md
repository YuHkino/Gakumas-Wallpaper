# Gakumas-Wallpaper

基于 OriginalCube 的网页壁纸制作的学园偶像大师主题播放器，沿用 React 18、Create React App 和 Tailwind CSS。界面保留中央封面、右侧歌单、时钟、播放控件和原有图标动画。角色名单取自学园偶像大师官网角色页，覆盖 14 位偶像和 2 位在同页列出的教职员。每个角色附一首合成音占位曲和一张原创测试封面。该复刻项目由GPT生成。[官方角色页](https://gakuen.idolmaster-official.jp/idol/)

## 安装、运行和构建

使用 Node.js 22 和 pnpm 8.15.9。仓库沿用原项目的 v6 锁文件。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm run test --watch=false --runInBand
pnpm build
```

开发服务器默认在 `http://localhost:3000/`。生产文件在 `build/`。浏览器若拦截自动播放，点击播放即可。

## 添加角色和歌曲

在 `src/components/IdolData.json` 的数组中追加角色。为角色使用唯一且稳定的 ID。

```json
{ "id": "new-idol", "name": "新角色名" }
```

把有权使用的音频和方形封面分别放入 `public/assets/songs/` 和 `public/assets/covers/`。在 `src/components/SongData.json` 的数组中追加歌曲，例如：

```json
{
  "id": "new-idol-stage-01",
  "name": "新的舞台",
  "nameOriginal": "新しいステージ",
  "nameRomanized": "Atarashii Stage",
  "idolId": "new-idol",
  "idolName": "新角色名",
  "audioPath": "assets/songs/stage-01.mp3",
  "coverPath": "assets/covers/stage-art.jpg",
  "backgroundColor": "#33203D",
  "lineColor": "#E9A9FA"
}
```

- `id` 用于自定义歌单存储。调整歌曲顺序、标题或素材路径时，保留原 ID。
- `idolId` 对应角色配置的 ID。`idolName` 可省略，此时使用角色配置中的名称。
- `name` 是默认标题，可直接填写中文或日文。`nameOriginal` 和 `nameRomanized` 可选，Wallpaper Engine 可在设置中选择显示方式。字体使用系统中日韩字体回退，Windows 可使用微软雅黑、游ゴシック或 Meiryo。
- `audioPath` 和 `coverPath` 都相对于 `public/`，从 `assets/` 开始，并与实际文件名的大小写一致。名称、封面和音频文件可以各自独立，同一素材也可以复用。MP3 和 JPEG 是示例配置使用的格式。
- `backgroundColor` 控制背景，`lineColor` 控制歌单边框、选中项、进度条和频谱。可使用十六进制或 `rgba(...)` 颜色。Wallpaper Engine 的颜色覆盖设置优先。
- 如需使用原版已有的歌词面板，可在歌曲中填入可选的 `lyrics.original` 或 `lyrics.romanized` LRC 文本字符串，用 `\n` 表示换行。占位歌曲无歌词。

保留至少一首可播放的歌曲。修改完数据或素材后重新构建。歌单里的「全部偶像」下拉框可筛选默认歌单和两套自定义歌单。切换筛选时当前曲目继续播放，上一首、下一首和自动续播使用筛选后的队列。自定义歌单、音量和界面显示设置保存在当前浏览器或壁纸的本地存储。本项目使用全新的曲库和歌曲 ID，首次运行时从空的自定义歌单开始。

## 部署到 GitHub Pages

1. 将当前源码放入自己的 GitHub 仓库。如需公开发布，请使用当前文件创建干净的仓库历史，并检查所含媒体的授权。
2. 在仓库 **Settings → Pages → Build and deployment** 中选择 **GitHub Actions**。
3. 将代码推送到 `main`。`.github/workflows/deploy.yml` 会安装依赖、构建并发布 `build/`。
4. 在 Actions 部署完成后访问 Pages 提供的网址，项目站点通常为 `https://<用户名>.github.io/<仓库名>/`。

构建输出使用相对路径，适用于项目站点子路径。若手动部署，请上传 `build/` 下的全部内容。

## 导入 Wallpaper Engine

1. 在 Windows 上将完整的 `build/` 目录复制到固定位置，保留 `index.html`、`project.json`、`static/` 和 `assets/` 的相对位置。
2. 在 Wallpaper Engine 中选择「打开壁纸 → 打开离线壁纸」，选择 `build/index.html`。需要作为可编辑项目管理时，可在编辑器中以该 HTML 为入口创建 Web 壁纸，并把同目录的构建文件一起放入项目目录。
3. 应用壁纸后，点播放并检查音量。更新后替换整个构建内容，再重新加载壁纸。

## 素材和许可证

正式曲库需要自行准备有相应使用权限的音乐、专辑封面或角色图。公开部署或发布到创意工坊前，请分别确认其分发权限。本仓库中的测试音频、封面和图标均为本次制作的占位素材。

代码沿用 MIT 许可证，保留原作者 Lance Miraflor（OriginalCube）的版权声明。鸣谢 Joehu、Fruity Trump、Angelcr 和 MRKM。 [原项目](https://github.com/OriginalCube/Bocchi-Wallpaper) · [MIT 许可证](./LICENSE)
