# 听潮阁　乐

这是一张海上七弦琴台。琴、箫、钟与鼓的发音全部由本地程序合成。琴身和弦序为本作的虚构设定，没有按照某件历史乐器复原。游玩、创作、存档与导出的过程都无需联网，不会开启麦克风。

## 从第一次拨弦到带着自己的旋律出海

- 轻点琴弦立即发音。按住一根弦左右移动可让筝、箫弯音，滑过多根弦可以连奏。试试一口气划过七弦，再注意湖心。拖动琴台上方可稍微转动视角。键盘可用 A S D F G H J。
- 即兴弹过四个音，顶端会出现「留住刚才的旋律」。可以保留长短停顿，也可以均匀排列。记谱按半拍量化，可和同时按下的音组成和弦，会保留最近最多 64 格，揉弦与力度细节不会带入。计时信息只保留在本次听潮阁会话里。
- 点「闯曲」挑选九首固定练习曲或当日新调。试听按钮会先演奏带旋律的版本。听潮抓节拍，辨弦认音高，凌波加速并加入装饰音。听记先听再答，每句三到八个音，答题不限时。前两种可以练听鼓点和辨别音的高低。空格在听潮时可代替拨弦。慢练降低速度，不计进度。
- 闯曲结束先展示接住的拍数或答完的音数，再反馈连奏、得分、额外点击的影响与星级。在没有操作时不提交成绩。手指点早或点晚会给提示。使用无线耳机可以在玩法里调节 -120 至 300 毫秒的判定偏移。
- 「摘谱」会把刚才通过的曲子最多八小节的基础旋律放进谱曲，避免面对一张空谱。筝、箫、钟分三个颜色显示，另有鼓点。点按添加或取消，拖动连续写，左右方向键选列，空格开始或结束合奏。可以移半拍、倒序、复制、增添小节或调整速度。手机每页八格，宽屏每页十六格。
- 「合写」是同机轮换。第一人执筝，第二人执箫，交棒后继续写。撤销与变奏只改自己负责的声部，两个草稿分别保存。两个人各自写满两个不同时间格，就可以为共同作品起名。左下角常显双方填格数。同一列的几个音是和弦，用左右方向键换列。没有联网匹配。
- 可收藏 24 首曲子，重新编辑、用于灯会或通过「藏曲」下载 44.1 kHz 双声道 16 位 WAV。收藏首作可换上双鲤琴「游鳞」。三个不同的闯曲项目出现满星后可换上「月鹤」。入口是右上的叶子按钮。

## 场景和声音

3D 近景使用程序构建的琴箱、弦、岳山、琴轸、护边、插梅、瓷瓶和灯笼。弧面有自定义 UV，另绘漆木纹理、波纹与金嵌。画面采用暖灯、青色月光、柔阴影、轻烟和粒子。以投影实况计算弦位，因此调整窗口尺寸或转动视角时指尖与弦仍然重合。远处的水墨山湖是一张生成的静态背景。星鲸使用独立的三维点阵，按起伏、侧倾、尾鳍和胸鳍运动进行透视投影。系统开启减少动态效果时，花瓣、弦形振动、星鲸等效果会收敛或停用。无 WebGL2 时改用精简二维琴台，保留演奏与谱面。

弦声采用带分数延迟的回授、多个非整次模态、弹拨瞬态与琴体共振。箫声混入气流与吹压起伏。编钟采用多组相近频率拍频，鼓声采用音高衰减和鼓皮泛音。Web Audio 使用声像、双声道混响、低通回声、压缩、包络与缓冲池。背景配乐按地点切换动机和配器，部分乐段留给海声。切到听潮阁时世界主旋律暂停。体验仍受设备音箱、音频缓冲和系统后台策略影响。

## 与主程序衔接

`src/muse.js` 的 `mount(host,ctx)` 返回销毁函数，退出时清除监听、动画、声音上下文和 GPU 资源。`ctx.progress.saved` 为从新到旧排列的数组。每项有 `name`、`beat`、`notes`、`duet`、`color`，部分合写谱附有上次交棒的 `duetVoice`。其中 beat 是每分钟四分音符数，每格持续 30 / beat 秒。notes 的每个整数表示一格，位 0–6 为筝，7–13 为箫，14–20 为钟，21 为鼓，低位至高位的音级为宫、商、角、徵、羽、高宫、高商。

`src/muse-sea.js` 的 `seaSound()` 提供 `enable`、`scene`、`sfx`、`play`、`stop`、`mute`、`volume`、`dispose`。play 接受单项藏曲并播放一遍，结束后恢复所在场景音乐。场景改变会清理正在播放的曲子。音量值为 0 到 1，应用于世界和琴台。

## 可复查的测试

运行目录为 `canglan`。浏览器测试使用本机 Chrome。

```sh
node --test tests/muse.test.js
MUSE_SHOTS=1 node tests/muse-play.mjs
MUSE_SHOTS=1 node tests/muse-live.mjs
MUSE_AUDIO=1 node tests/muse-audio.mjs
```

- 第一项验证 40 组曲试与日曲、乱按和挂机、声部变奏、即兴记谱、PCM 数据与 WAV 格式。
- 第二项让场景在独立页面通过 UI 游玩，覆盖八种视口，包括触屏、窄横屏、320 宽竖屏、平板和桌面。使用受控时钟核对判分和暂停。也测试听记存分、改编、换琴、导出、交棒和清理。
- 第三项使用真实时间、浏览器键鼠和完整音频调度，分别在 WebGL 与关闭 WebGL 的页面重跑。脚本按已知节拍按键，用来暴露时钟、帧间隔和输入路由故障。
- 第四项在 32、44.1 与 48 kHz 的 Web Audio 图中离线渲染，检查峰值、声道差异和混响尾音。另跑实时世界场景切换及藏曲回放。
- 截图与试听音频生成到 tmp。自动脚本的命中率不能推断真人会玩得多好。尤其需继续看新玩家能否区分试听和开局、辨弦速度上升时是否仍看得清、愿不愿把一段即兴发展为自己的成曲。

## 长测后的变化

初次游玩与亲子两个模拟场景都出现了只写一列、点击收藏却失败的情况。一轮输入多枚琴键可以形成漂亮的和弦，现可即时看到填了多少时间格。提示里会区分「横向换格」和「同列和弦」。听记重听半句以后会提示从第几个音继续。

此前多按会扣除固定分数，部分正确的节拍也可能全部被扣光。现在按实得分比例扣除，最多扣去 54%，满分 10000 分。5650、7850、9400 分分别为一、二、三星门槛。持续乱按仍不足以过关。回归用例接住 3 / 7 拍、准点 1 次、多拨 10 次，节奏分 3800，扣 1954 后保留 1846 分。合写和节奏回归截图为 `tmp/muse-unstack320.jpg` 与 `tmp/muse-partial412.jpg`。作品有四格以上旋律时，首次收藏还会写一条游记。

## 远景素材

`src/muse-stage.webp` 来自本次项目使用图像生成工具新作的湖景，转换为 WebP。提示词存档如下。

Use: Atmospheric distant panorama backdrop texture for a premium original Chinese fantasy historical 3D music game. Single full bleed picture with 16:9 or 2:1 wide composition. Looking out across a vast tranquil lake from a slightly elevated terrace at clear deep twilight in ancient China. At the far left and far right of the image, steep luminous karst ridges layered in teal and cobalt mist and distant tiered coastal Chinese palaces with sweeping charcoal tile roofs, glowing amber lantern windows, tall pagoda amid white waterfalls pouring into the lake. Distant flock of graceful egrets small in the air. Small luminous ivory full moon at (x=57%,y=21%), faded stars, faint horizontal cirrus clouds. Shoreline centered about y=37% of image. Lower 60% is mostly OPEN WATER with exquisite horizontal jade ripples under moonlight, warm golden reflections flowing from buildings, a few scattered floating paper lanterns on the water. Wide bowl-shaped valley with clear center perspective, blue dusk and rich turquoise black water, deep dark blues with cool bloom and luxurious golden lights. Extremely evocative mood, serene, refined, atmospheric, dramatic calm. Very fine eastern fantasy concept painting with distinctive Song-dynasty blue-green landscape approach, careful traditional old master brush textures and exceptionally detailed painted architecture, sophisticated adult color design, cinematic matte painting with atmospheric perspective, vibrant filmic lighting, sharp. Landscape and lake only. NO foreground framing, no near object, no furniture, no people, no musicians, no instruments or terrace visible, no buildings in foreground, no text or calligraphy, no lettering, no watermarks, NO UI.
