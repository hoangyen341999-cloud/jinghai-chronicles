# 行游声景

设计参考了 [OpenAI 的 Afterlight 开发复盘](https://developers.openai.com/blog/building-afterlight-with-astra)。书院采用碰撞结算后的真实位移来触发脚步。转身时，树丛、塔钟和屋檐挂铃仍在各自原来的地方。室内增加短时反射，潜入水中同时压低环境、脚步和音乐中的高频。所有音色均在本机生成，不读取外部音频。

## 主程序接线

- `sound.volume(n)` 延续总音量。`sound.mute(true)` 使全部通道静音。
- `sound.mix({ music, effects, ambience })` 的三项都在 0 到 1 之间，默认 1，支持单项更新。无参调用会返回当前设置的副本。音乐包括听潮阁、合奏与背景曲，音效包括脚步、马蹄、雪板、按键和剑击，环境包括风、海浪、微雨和鸟鸣。
- 手势启动后，世界每帧调用 `sound.spatial(dt, { x, y, z, view, ground, speed, on, zone, mode, first, inside, night, submerged, rain })`。时间用秒，速度用米每秒，朝向用弧度。0 面向 −Z，正 π/2 面向 −X。`ground` 是绝对地面高，`on` 表示着地。室内、夜色、潜水和降雨使用 0 至 1 的权重，也接受布尔值。
- `zone` 可选 `campus`、`sea`、`ski`、`sword`、`horse`。`mode` 可选 `walk`、`wing`、`sword`、`horse`、`ski`、`boat`、`aboard`。课程与世界交接时只让当前场景更新坐标。暂停、退出或切换时调用 `sound.spatial(0, null)`，以免上个位置留下脚步和风声。
- `sound.sfx(name, strength)` 保留旧事件。剑术可传 `draw`、`slash`、`clash`、`parry`、`dodge`、`sheath`，骑术和滑雪可传 `hoof`、`rein`、`ski`、`jump`、`landing`、`bell`、`splash`。这些新增事件的可选强度是 0 到 1，默认 1。行走、马蹄、落地会依据移动自动触发。

## 独立验收

`node --test tests/soundscape.test.js tests/muse.test.js tests/muse-orchestra.test.js` 运行 19 项测试。覆盖转向、遮挡、高度、材质、传送、顶墙停步、不同帧率下的步数、音色边界和旧乐谱兼容。

`node tests/soundscape-live.mjs` 在浏览器的独立页面上运行 Web Audio，直接打包当前音频模块，不修改游戏发行文件。

1. 原生离线音频上下文渲染 33 秒，包含桥面、檐内、舟上、水下、高空、鲸背、滑雪、骑马、剑术、塔钟和暂停段。脚本核对声音电平、左右差异、入水高频和暂停衰减。
2. 对公开混音器另渲染 12 秒。测试让调度器在每个音频块之间按固定间隔工作，检查各通道独奏、总静音、微雨、听雨石与场景切换。
3. 点击页面启用实时音频，再切场、调音、静音及释放资源。检查浏览器异常和页面网络请求。
4. 需要听取 33 秒测试序列时，可运行 `SOUNDSCAPE_PREVIEW=1 node tests/soundscape-live.mjs > tmp/soundscape.wav`。导听文件按峰值归一化，游戏内实际混音电平以常规测试打印的数值为准。

这是独立音频模块的验收。游戏内第一人称、潜水、微雨和课程能否触发对应声音，还取决于世界与课程提供的状态。
