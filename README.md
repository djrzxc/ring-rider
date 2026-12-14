# 星环骑士 · Ring Rider

这是一款原创单人街机摩托竞速游戏。你从第六位出发，沿土星环、火星峡谷和海王星冰原连续骑行 5.4 公里。与五名电脑骑手同场比赛，争取最先冲线。

## 游玩

用现代浏览器直接打开 `ring-rider.html`。这个单文件可以独立复制、离线运行。也可以打开源码入口 `index.html`，它需要同目录下的脚本、样式和 `assets` 文件夹。

- 摩托自动前进。按 `←` / `→` 或 `A` / `D` 左右转向；鼠标或手指也可在赛道上左右拖动。
- 按住空格、`↑` 或 `W` 冲刺；按住 `↓` 或 `S` 刹车。手机支持同时按住转向与闪电按钮。
- `C` 切换车把与跟车视角，`P` 或 `Esc` 暂停和恢复，`M` 切换声音，`F` 切换全屏（浏览器支持时）。
- 贴在对手后方借尾流充能。金环既能补充能量也能得分；每收集三枚补满一层护盾，最多保留一层。避开带红色投影的陨石和护栏。距离、超车、近距离闪避、完赛名次和用时都会影响得分。
- 最高分、声音和视角偏好保存在本机浏览器中。禁用存储时可继续游玩，但刷新后不保留记录。

## 源码和重建

`race.js` 管理物理、赛道、对手、排名和得分；`renderer.js` 以透视投影绘制像素公路、场景和骑手；`game.js` 管理界面和输入；`audio.js` 使用 Web Audio 实时合成声音；`emblem.js` 绘制手工像素字标。

只有重新生成单文件版才需要 Node.js 18+ 与带 `libwebp` 编码器的 FFmpeg。在本目录运行 `node build.mjs`；构建脚本保留原始 PNG，将图像转码成内嵌 WebP 并加入脚本、字体及字体许可。运行游戏不需要 Node.js、服务器或网络。

## 美术和字体

像素场景与透明精灵由内置 ImageGen 工具生成。使用的主要提示词和构图约束如下：

| 文件 | 生成提示 |
| --- | --- |
| `assets/cover.png` | Original 16:9 Japanese 16-bit arcade pixel art. Dark indigo negative space on the left, radiant peach Saturn upper right. A pearl-white and scarlet armored motorcyclist from behind in rear three-quarter view, red scarf, cyan rim, luminous racetrack and sunset. No text or HUD. |
| `assets/portrait.png` | Adapt the cover to a tall mobile composition. Preserve the same rider and palette, open starry upper third and dark road at the bottom for controls. |
| `assets/saturn.png` | Extra wide arcade pixel-art sky panorama. Giant peach and cream striped Saturn with tilted gold and lavender rings, violet star field, blue moon and asteroid belt. No road. |
| `assets/mars.png` | Wide pixel panorama above an alien red rock canyon. Cratered rouge planet on the left, illuminated outposts and golden sunset on the low central horizon. |
| `assets/neptune.png` | Wide pixel panorama, azure planet with dark blue storm, teal violet aurora over crystalline ice peaks, crisp 16-bit dithering. |
| `assets/rider.png` | Transparent single rear view of the racing motorbike and white-helmeted rider, red stripe and scarf, bright red taillamp, cyan twin vents, thick central tire. |
| `assets/cockpit.png` | Transparent wide first-person foreground. Gloved hands grip a space motorcycle handlebar with cyan and amber gauges, white and red sleeves clipped at bottom edge. |
| `assets/rocks.png` | Transparent 3 by 2 sprite atlas of six separated craggy pixel asteroids: lava, red rock and ice variants, dark outlines and luminous highlights. |

Fusion Pixel 12px Proportional SC 和 Press Start 2P 通过 Fontsource 提供。许可及署名见 `assets/fusion-OFL.txt` 和 `assets/press-OFL.txt`。
