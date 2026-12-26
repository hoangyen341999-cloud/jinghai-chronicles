# 鲸海纪元 · 剑气长城 · 凌霄篇 v5.7.1

[中文入口](https://jinghai-chronicles.zilongchen1980.chatgpt.site/cn/)　·　[Play in English](https://jinghai-chronicles.zilongchen1980.chatgpt.site/en/)　·　[下载单机版和实机视频](https://github.com/hoangyen341999-cloud/jinghai-chronicles/releases/tag/v5.7.1)　·　[保留的 v5.4.0 御灵新章](https://github.com/hoangyen341999-cloud/jinghai-chronicles/releases/tag/v5.4.0)

## 全屏与净屏

- 开场和探索时，可点画面右侧四角展开图标切换全屏。电脑也能按 Alt + Enter。
- 在大世界或第一人称视角，点旁边的眼睛图标或按 H，隐藏界面后可继续走动、飞行和转向。再次按 H 或轻触右上角即可恢复。手机的左下摇杆在净屏后仍能使用。
- 手机浏览器若不支持网页全屏，可通过浏览器菜单添加到主屏幕，再从主屏幕启动。不同浏览器与主屏幕应用可能单独保存进度。
- [保留的 v5.7.0 凌霄同游](https://github.com/hoangyen341999-cloud/jinghai-chronicles/releases/tag/v5.7.0)

## 第一次和朋友玩

1. 用支持 WebGL 2 的浏览器打开上面的入口。在开场左上角选「好友同游」，输入昵称，选「创建队伍」。
2. 选「复制邀请」，私下发给朋友。对方在手机或电脑打开，取名后点「加入队伍」。不同入口也可手填同一组六位同游码。
3. 选「组队伏魔」，请队友加入后开始。最多六人。按住 J 出剑，K 闪身，L 格挡。剑意蓄满用 Q 放九剑，两位队友在短时间内接连发动可触发合击。E 回春可以救起倒地同伴。手机直接按屏幕技能。
4. 「好友切磋」需要对方接受。打开「好友集市」可上架、购买、赠礼、提货。同队时可以互递名帖，双方确认后离队仍能交易。游戏只使用虚拟贝钱，没有现金交易。
5. 单人探索时从「行游」进入「凌霄翼坊」，选舒展、引路、俯冲、悬停，调前倾和侧倾后试飞。外海的石峰和松林可飞近观赏。

**保存与隐私**　联机共享昵称、预设外观、位置、队伍和战况。联机名帖与交易账本由服务器核对。个人照片、捏脸数据、游记和主线进度留在本机。昵称和邀请码请避开真实姓名等个人信息。房间最多 6 人，掉线约 30 秒后退出。清除浏览器网站数据会丢失本机存档和名帖，请保留原浏览器与网址，换设备前先在设置中导出行囊。行囊不含交易凭证。不同域名的浏览器存档独立。其他单人挑战和剧情仍各自进行。

## Play with friends

Use the right-hand full-screen button or Alt + Enter. Hide the interface with the eye button or H. Tap the upper-right corner or press H to restore it.

Choose **Play Together** in the opening scene, register a nickname and create a team. Copy the invitation and send it privately. Your friends can join from phones or computers with the link or team code. Fight the Mountain Lord, spar by mutual consent, trade and meet in the islands. Hold J to strike, use K to dodge, L to guard, Q for Nine Blades and E to heal. Touch controls are available. Keep using the same site and browser to retain your save and market identity.

The language menu supports 简体中文, English, 日本語, 한국어, Français, Deutsch, Español, Português, Italiano, Русский, العربية, हिन्दी, Bahasa Indonesia, Tiếng Việt and ไทย. Some story passages and help screens use English or Chinese. Chinese poems and writing exercises keep their original text.

## 开发与运行

使用 Node.js 24 和桌面 Chrome。构建命令会生成内嵌素材的 HTML。直接打开文件可以离线玩，线上组队请使用网页入口。

```sh
npm ci
npm run build
npm test
npm start
```

本地打开 [127.0.0.1:4265](http://127.0.0.1:4265/)。在信任的局域网中可运行 `npm run lan`。使用 `npm run friends` 和 `node tests/arena-tour.mjs` 验证本地同游。运行 `npm run movie` 需要 FFmpeg。

线上客户端使用 Three.js，按需加载音频和机偶。可用 `node tools/prepare-site.mjs docs --pages` 重建静态入口。服务端逻辑在 `tools/tide-worker.mjs` 和 `tools/sea-ledger.mjs`，数据表迁移在 `online/drizzle`。如自行部署，请配置自己的 D1 数据库、API 地址和允许来源，避免接入原服。浏览器内的联机凭证、数据库和部署密钥不在仓库中。

欢迎通过 [Issues](https://github.com/hoangyen341999-cloud/jinghai-chronicles/issues) 留下设备、浏览器、进入位置和复现步骤。请遮挡房间码、邀请码和个人信息。
