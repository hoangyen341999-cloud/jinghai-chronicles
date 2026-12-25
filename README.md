# 鲸海纪元 · 剑气长城 v5.4.0

独立更新「御灵新章」。选择「御灵岛」领取一枚召唤晶石，寻访野兽，或从三处花丛中寻找灵兽蛋。按 K 查看六种灵兽与随行状态。封面的「山海群英录」可以环看 47 位角色和对照写真。「照影造型」保留原四侠、捏脸、塑形和剪发，增加男女各十个备选。进入世界按 U 或点左上角「问学」拜访岛主、先生和书僮。详见[启程指南](review/启程指南.txt)和[验证记录](review/验证记录.md)。

## 本机运行

安装依赖、构建并启动本机服务器。

```sh
npm ci
npm run build
npm start
```

打开[本机游戏](http://127.0.0.1:4245/)，或用支持 WebGL 2 的浏览器直接打开 `dist/剑气长城-v5.4.0.html`。单文件内嵌人物、原画和七首配乐，支持离线游玩。`dist/沧澜书院.html` 是供测试使用的同内容副本。

本版存档键为 `lingqi-v5`。新旧版独立，本机网址和直接打开的文件也可能各有存档。迁移前请先在设置中导出行囊。`npm run lan` 仅供可信局域网，默认端口 4246。

## 御灵新章

- `src/ling-rules.js` 管理晶石、野外成功率、灵兽蛋、契约与升阶。`src/ling-shrine.js`、`src/ling-stage.js`、`src/ling-animals.js` 与 `src/ling-hall.js` 负责岛屿渲染、镜头、灵兽动作和互动界面。
- `full/` 收录 31 张全身定妆照。`src/fitted-form.js` 与 `src/photo-forms.js` 提供各自的身材比例和面部采样。展示、主角和驻岛人物共用骨架和装束。原来的其他可编辑造型仍可按需选择。
- `src/own-studio.js` 与 `src/own-fit.js` 让玩家自行点选五处进行本地校准。个人脸部纹理保存在用户主动保存的形象、画册和行囊中。同游仅同步预设角色编号等游戏字段。
- `src/mentors.js` 将十处防区、十四处学堂与游览点、云上宫阙和二十五位岛主一一对应。六位老师兼任岛主，每人各有一名书僮，共三十一位可拜访人物。`src/mentor-world.js` 按距离复用两套立体人物，`src/mentor-hall.js` 管理名册与问答。
- `src/mentor-notes.js` 为每门十关提供指点。`src/curriculum.js` 管理关内请教、提示和结算。书僮各有三道温习题，可重试、重练。拜访和答题进度记在 `modes.mentors`。
- `cast/` 提供 47 幅参考写真和小像，`src/cast-data.js` 将人物编号与姓名关联。二十名可试用角色、十五位故人、十二位水榭宾客按人物去重，老师和岛主使用这些造型。`src/cast-stage.js` 管理环看、灯光、表情和原图对照。
- `src/cast-map.js` 与 `src/portrait-fit.js` 包含从本地原图预先取得的每人 478 个面部特征点及估计深度。`src/portrait-head.js` 将五官贴合可塑形的头部网格。运行时无需摄像头、检测服务或外部素材。
- `src/portrait-coifs.js`、`src/portrait-hair.js`、`src/portrait-detail.js`、`src/portrait-robes.js`、`src/cast-textiles.js` 和 `src/cast-accents.js` 管理分束头发、金玉头饰、耳颈、服饰和道具。选择其他衣冠会改变外衣，回到「同行」选「游侠」可看专属套装。
- `src/mirror*.js` 和 `src/visage*.js` 负责照影台。`src/portrait-salon.js` 管理原四侠和试听。`score/` 提供已有配乐。`src/front-rules.js` 推演各岛战况，`src/siege.js` 管理一日进程、灵游和终局。

## 验证和发行

- `npm test` 运行规则与模型单元测试。
- 构建后运行 `npm run verify`，通过 Playwright 与 Chrome 离线检查拜访、造型、六艺各关、守岛和终局。`npm run regress` 单独运行沿用的回归测试。
- `npm run plates` 从已构建的游戏中拍摄 47 个角色，排版生成三张实机人物图和一本离线定妆对照册。
- `npm run movie` 录制角色环看、岛上探索、结契孵化与骑乘，输出 30 秒 MP4 与版本校验记录。需要 Chrome、中文字体及支持 libx264 和 AAC 的 FFmpeg。
- `npm run release` 依次构建、运行单元测试、导出人物图、录制和打包。另需 zip、unzip。完整浏览器验证请单独运行 `npm run verify`。

## 反馈与发行版

欢迎通过 GitHub Issues 提交玩法建议、视觉问题和复现步骤。请不要在公开 issue 中上传个人照片、导出的行囊或其他私人资料。发行版的单机 HTML、30 秒实机视频和完整离线包请查看仓库 Releases。

当前仓库用于交流和反馈，未附开源许可证。公开仓库不会自动授予代码、模型、图片或音乐的再发布许可。
