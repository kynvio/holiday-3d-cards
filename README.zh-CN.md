# Kynvio 3D 节日贺卡

[English](README.md) · 简体中文

![水晶球、圣诞特快、星云灯塔、钟表工坊、温泉茶亭与天台剧场的六张实机画面](docs/preview-hexaptych.webp)

[在线体验](https://kynvioai.com/zh/christmas) · [定制一张贺卡](https://kynvioai.com/zh/christmas/snowglobe?play=1&edit=1) · [部署到 Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkynvio%2Fholiday-3d-cards) · [由 Kynvio 制作](https://kynvioai.com)

六个原创 WebGL2 场景共用一本冬日集章护照，里面可以收齐 36 件微缩藏品。你可以在夜车上拆邮包，到钟表匠的阁楼听咕咕钟报时，也能把祝福写上天台的电影银幕。中英文落地页都以实机截图开场，进场才加载 Three.js 和 SparkJS。[六景技术复盘](docs-blog/blog-zh.md)

| 场景 | 入场机位 | 外景机位 |
| --- | --- | --- |
| [极光水晶球](https://kynvioai.com/zh/christmas/snowglobe) | 点着壁炉的木屋和书桌 | 积雪的松林与木屋一起收进玻璃球，抬头能看见极光 |
| [极夜圣诞特快](https://kynvioai.com/zh/christmas/express) | 黄铜窗框、检票台和软座 | 从车外看蒸汽机车驶过雪原高架桥 |
| [星云圣诞灯塔](https://kynvioai.com/zh/christmas/lighthouse) | 星图工作台、螺旋梯和塔顶灯室 | 绕飞浮空小岛，看灯束扫过夜空。加上 `?play=1&newyear=1` 可开启烟花 |
| [咕咕钟糖霜工坊](https://kynvioai.com/zh/christmas/atelier) | 从钟表匠的阁楼透过镂空表盘向外看 | 雪林上方悬着雕花胡桃木咕咕钟 |
| [雪夜温泉茶亭](https://kynvioai.com/zh/christmas/teahouse) | 铁茶釜悬在下沉式炭炉上方 | 亭廊的暖灯倒映在露天温泉里 |
| [2027 跨年天台剧场](https://kynvioai.com/zh/christmas/rooftop) | 35 毫米放映机把寄语投上银幕 | 从城市夜空回望屋顶的露天放映场 |

## 冬日集章护照

拆开礼盒，藏品就会记入当前浏览器的护照。集齐同一场景的六件藏品可以拿到该景蜡封，隐藏的金邮票需要和场内道具互动。拿到三枚蜡封，或在六景中累计收集十八件藏品，就能在任意一景开启金色流星雨、自由放烟花。

| 场景 | 六件藏品，按礼盒顺序排列 | 金邮票与拿法 |
| --- | --- | --- |
| 水晶球 | 迷你黄铜幻灯投影熊、拍立得雪地狐狸、发条电影机小鹿、提灯读书猫头鹰、建筑模型师松鼠、极光八音盒北极熊 | 松枝炉火 · 给壁炉添三次柴 |
| 圣诞特快 | 时刻表检票兔、邮票明信片小猫、信号灯柯基列车长、地图手账獾先生、迷你发条蒸汽小火车、金票雪枭邮差 | 极夜长笛 · 拉响两次汽笛 |
| 星云灯塔 | 星图卷轴小海獭、棱镜捕光小企鹅、胶片望远镜小海豹、黄铜浑天仪球、迷你浮空灯塔瓶、守塔人星辰鲸 | 守塔人星轨 · 转动两次浑天仪 |
| 咕咕钟工坊 | 发条翻页猫头鹰、糖霜裱花小熊、走马灯电影兔、齿轮图纸刺猬、迷你咕咕钟模型、金翼布谷鸟八音盒 | 金翼报时 · 让咕咕钟报时两次 |
| 温泉茶亭 | 折扇说书狸猫、水墨梅枝白鹤、走马纸灯狐狸、围炉品茶柴犬、迷你温泉雪亭、鎏金孔明灯锦鲤 | 廊灯茶烟 · 给茶釜添炭两次 |
| 天台剧场 | 场记板法斗、复古胶片灰猫、35mm 放映员小熊、星空观演腊肠犬、迷你天台银幕、2027 钟楼金鸽 | 午夜胶卷 · 切换胶片放映机两次 |

## 写贺卡、拍壁纸、调混音

- **礼盒 Prompt。** 展开礼盒卡片的「创作提示词」，可以预览和复制当前语言的 Prompt。「在 Kynvio 打开」会带着这段文字、对应工具与模板进入工作台。
- **寄语与氛围。** 自己写一段话，也可以从温柔克制、复古书信、好友幽默、职场致谢四档语气里选一句本地草稿。分享链接会记住寄语、氛围和灯色。例如，朋友打开这个茶亭，就能看到你选的大雪和冰川青灯光。[打开雪夜茶亭](https://kynvioai.com/zh/christmas/teahouse?play=1&mood=snowfall&lamp=glacial)
- **冬日相机。** 按 `P` 取景，三种画幅都导出无 HUD 的 PNG。3:4 棉纸拍立得为 1080 × 1440，带寄语和二维码。9:16 手机壁纸为 1080 × 1920，16:9 桌面壁纸为 1920 × 1080，两款壁纸均可选底角署名。
- **Lofi 专注混音台。** 八音盒旋律、壁炉炭火、冬夜风雪、铁轨律动和茶釜沸水五轨均由 Web Audio API 合成。可以单独推拉音量，也可以直接选「专注壁炉」「夜行列车」「雪夜煮茶」或静音。

## 本地运行

使用 Node.js 24，在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

打开[中文总展厅](http://localhost:5173/zh/christmas)或[英文总展厅](http://localhost:5173/christmas)。点击礼盒即可拆封。桌面端按住鼠标右键环视，用 `WASD` 走动、`C` 下蹲、`V` 穿过玻璃、`E` 查看工程线框。手机上可以直接点底部机位换景。

```sh
npm run typecheck
npm run build
npm run test
npm run preview
```

构建结果位于 `dist/`，其中包含十四个 HTML 页面与隔离在 `/christmas/` 前缀下的本地静态资源（不会与主站 `/assets/` 或 `/sitemap.xml` 冲突）。可在 Vercel 选择仓库根目录与 Vite 预设配合 [vercel.json](vercel.json) 独立部署，或按 [AWS Nginx / S3 + CloudFront 部署指南](deploy/README.md) 挂载到主站子路径。

## 一分钟换品牌

1. 打开 [brand.config.ts](src/config/brand.config.ts)，修改 `brand.name`、`origin`、`github` 和 `utm`。`origin` 填实际部署的公开站点地址，规范网址、贺卡分享链接和二维码就会指向你的站点。
2. 把需要嵌入场景的父页面来源加入 `brand.allowedOrigins`。来源包含协议、域名，以及实际使用的端口。
3. 在 [scenes.config.ts](src/config/scenes.config.ts) 修改礼盒的 `workbenchScene`、`template` 和 `promptKey`，在 [winter-copy.ts](src/config/winter-copy.ts) 修改双语 Prompt。保留礼盒 ID，以便沿用已有护照记录和已注册的模型。运行 `npm run build` 后，两种语言的页面会一起更新。

## Chrome 实测

绘制调用、三角面和活跃 splat 数取自 1280 × 720 桌面入场机位的一帧。额外预热 96 帧后，另取六秒，用实际渲染帧数除以耗时得到 FPS。光比取同一张 PNG 中亮、暗两块 11 × 11 采样区，将 sRGB 转为线性相对亮度，再用亮区中位数除以暗区中位数。首屏体积累计落地页到进场期间请求的本地文件 gzip 字节数，扣除共享的 Three.js、SparkJS 和可选模型。

<!-- release-metrics:start -->

构建 `2dbc0ad728de` · ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version) · 交流电

| 场景 | FPS | 绘制调用 | 三角面 | 活跃 splat | 光比 | 首屏 gzip（字节） | 错误 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 极光水晶球 | 59.77 | 133 | 134,827 | 9,000 | 8.01× | 471,078 | 0 |
| 极夜圣诞特快 | 58.65 | 108 | 115,629 | 9,000 | 3.53× | 1,951,188 | 0 |
| 星云圣诞灯塔 | 59.97 | 152 | 163,305 | 9,000 | 5.51× | 332,858 | 0 |
| 咕咕钟糖霜工坊 | 59.98 | 157 | 111,877 | 9,640 | 12.38× | 1,283,844 | 0 |
| 雪夜温泉茶亭 | 59.99 | 129 | 107,682 | 10,116 | 7.43× | 450,718 | 0 |
| 2027 跨年天台剧场 | 58.78 | 110 | 116,529 | 9,000 | 4.40× | 441,637 | 0 |

<!-- release-metrics:end -->

[实测记录](docs/qa-summary.json)保留渲染器、构建指纹、截图名称、采样坐标与原始精度。复测时先构建一次，使用本地 Chrome 或 Chromium 执行以下命令。每景的 PNG 与 `report.json` 保存在对应的 `artifacts/qa/` 子目录。

```sh
for scene in snowglobe express lighthouse atelier teahouse rooftop; do
  node scripts/verify-scene.mjs --scene="$scene" --no-build || exit 1
done
node scripts/update-readme-metrics.mjs
node scripts/measure-dist.mjs
node scripts/verify-gallery.mjs
node scripts/verify-playability.mjs
node tests/release-audit.mjs
```

## 接入自己的 3D 模型

直接克隆仓库即可使用 36 件程序化微缩藏品。要替换其中一件，准备有权再分发、材质与贴图已内嵌的 GLB，以对应场景和礼盒 ID 命名。以下示例替换水晶球里的第一件藏品。

```sh
mkdir -p raw-models/snowglobe
cp /path/to/your-model.glb raw-models/snowglobe/gift_01_slides.glb
npm run optimize:models -- --input=raw-models
npm run build
```

[压缩脚本](scripts/optimize-models.mjs)通过 glTF Transform 和 Meshoptimizer 焊接顶点。大模型会以约 35,000 个三角面为目标减面，并将底部中心对齐原点。贴图缩放到 1024 × 1024 以内，以质量 82 转为 WebP，再对网格进行 Meshopt 编码。实际面数与体积见脚本输出。成品写入 `public/models/<scene>/<slot>.glb`，登记到 `public/models/manifest.json`。礼盒系统读取清单后，会在空闲时段或点击时加载模型。

## 录制导演演示

打开[本地导演模式](http://localhost:5173/zh/christmas/lighthouse?director=1&newyear=1)，选择 9:16 竖屏 22 秒或 16:9 横屏 24 秒。用安全框检查构图，按 `H` 可隐藏 HUD。

- **OBS 录屏。** 将录制画面设为 1080 × 1920 或 1920 × 1080、60 fps、SDR Rec.709，接入浏览器声音。Apple Silicon 的 1080p H.264 录制可从 25–35 Mbps 起步。开始录制后播放选定的分镜。
- **浏览器录屏。** 选好画幅后点「录屏」。场景从头播放分镜，用 `canvas.captureStream(60)` 请求视频轨，再合入 Web Audio 合成的音轨。录满时长会下载 WebM。实现调用 `MediaRecorder.start()` 时省略了 timeslice，实际录到的帧率取决于浏览器和 GPU。

## 从 iframe 宿主控制场景

在场景站点的 `brand.allowedOrigins` 中填入父页面来源。下面的父页面会等待场景发来 `ready`，核对来源窗口、origin 和协议版本后，再切到车票机位。向场景发送消息时，目标来源填实际部署场景的 origin。

```html
<iframe id="holiday-card" title="极夜圣诞特快贺卡" width="800" height="500"
        referrerpolicy="strict-origin-when-cross-origin"></iframe>
<script type="module">
  const frame = document.querySelector('#holiday-card');
  const url = new URL('https://kynvioai.com/zh/christmas/express?embed=1');

  window.addEventListener('message', event => {
    const message = event.data;
    if (event.source !== frame.contentWindow || event.origin !== url.origin) return;
    if (message?.source !== 'kynvio-holiday-3d' || message.version !== 1) return;
    if (message.type === 'ready' && message.payload?.sceneId === 'express') {
      frame.contentWindow.postMessage({
        source: 'kynvio-holiday-3d', version: 1,
        type: 'set_camera', payload: { preset: 'card' }
      }, url.origin);
    }
  });
  frame.src = url.href;
</script>
```

还可以用 `set_locale` 切换 `en` 或 `zh`，用 `open_gift`（空对象载荷）拆礼盒，或用 `update_postcard` 传入 `to`、`from`、`msg`。收件人与寄件人各限 24 个字素，寄语限 120 个。分享网址通过查询参数携带寄语，收件人可以查看或转发。消息结构见 [bridge.ts](src/engine/bridge.ts)。

宿主可用 `sync_passport` 合并护照，载荷示例为 `{version:2,gifts:["express.gift_01_slides"],stamps:["stamp.express"]}`。收到 `request_ai_greeting` 后，主站可发送 `ai_greeting_result` 并回传 `{requestId,message}`。节日权益由主站在登录后校验。

## 致谢与灵感来源

[gcz123123/artemis-christmas-spaceship](https://github.com/gcz123123/artemis-christmas-spaceship) 与 [gcz123123/douyin-3d-web-production](https://github.com/gcz123123/douyin-3d-web-production) 为本项目的实时网页架构和制作流程提供了参考。Kynvio 原创制作了六个 3D 主题、场景几何、GLSL 着色器、程序化贴图、合成音效、36 件微缩藏品与界面。八音盒采用公有领域节日曲调的编排。部署包随附所用第三方代码的许可文本。[第三方许可与版权声明](public/THIRD_PARTY_NOTICES.txt)

Kynvio 原创部分采用 [MIT 许可](LICENSE)。本地检查方法和素材提交说明见[贡献指南](CONTRIBUTING.md)。
