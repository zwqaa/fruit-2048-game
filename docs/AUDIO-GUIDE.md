# 🎵 音频系统使用指南

## 已实现功能

### 1. 背景音乐 (BGM)
- ✅ 自动循环播放
- ✅ 音量可调 (0-100%)
- ✅ 开关控制（记忆用户偏好）
- ✅ 游戏结束时自动暂停
- ✅ 复活时自动恢复

### 2. 音效系统
- ✅ 开始音效
- ✅ 移动音效
- ✅ 合成音效
- ✅ 新方块音效
- ✅ 游戏结束音效
- ✅ 破纪录庆祝音效
- ✅ 按钮点击音效

### 3. 音乐控制
- 开始界面右上角有 🔊/🔇 按钮
- 点击可开启/关闭背景音乐
- 设置会自动保存，下次打开保持状态

## 快速开始

### 方式1：使用已有音频文件
如果你已经有 `audio/bgm.mp3`，直接运行游戏即可！

### 方式2：使用免费在线资源

#### 推荐免费音乐网站：

**背景音乐（欢快）**
- 在 https://freepd.com/ 搜索 "happy" 或 "upbeat"
- 推荐下载: "Happy Day" 或 "Sunny"

**音效**
- https://www.freesoundeffects.com/
- https://freesound.org/
- 搜索关键词: "pop", "coin", "win", "click"

### 方式3：使用 AI 生成

**Suno AI** (推荐)
1. 访问 https://suno.com/
2. 输入提示词: "upbeat happy game music, 8-bit style, 2 minutes"
3. 下载生成的音乐

**Mubert**
- https://mubert.com/
- 选择 Genre: "Game", Mood: "Happy"

### 方式4：使用工具生成测试音效

1. 在浏览器打开微信开发者工具
2. 在控制台粘贴 `tools/generate-sounds.js` 的内容
3. 运行后会自动下载测试音效
4. 使用在线工具转换为 MP3

## 音频文件清单

```
audio/
├── bgm.mp3          ← 必须有，其他可选
├── start.mp3
├── move.mp3
├── merge.mp3
├── spawn.mp3
├── gameover.mp3
├── record.mp3
└── click.mp3
```

**最小化配置**：只需要 `bgm.mp3`，其他音效会自动跳过。

## 音量调节

在 `js/audio.js` 中修改默认音量：

```javascript
constructor() {
  this.bgmVolume = 0.5;      // 背景音乐 50%
  this.soundEnabled = true;   // 音效开启
  this.bgmEnabled = true;     // BGM开启
}
```

## 常见问题

### Q: 为什么听不到音乐？
**可能原因：**
1. 没有音频文件 → 放入 `audio/bgm.mp3`
2. 音乐被关闭 → 点击开始界面的 🔊 按钮
3. iOS 静音模式 → 关闭手机静音
4. 音量太低 → 调高 `bgmVolume`

### Q: 音频格式要求？
- 格式: MP3 (最兼容)
- 码率: 128kbps
- 采样率: 44100Hz

### Q: 文件放哪？
```
project/
├── audio/
│   └── bgm.mp3    ← 放这里
├── js/
│   ├── main.js
│   └── audio.js
└── game.js
```

### Q: 如何更换音乐？
直接替换 `audio/bgm.mp3` 文件，保持同名即可。

### Q: 如何完全禁用音频？
在 `js/main.js` 的 `startGame()` 中注释掉音频调用：

```javascript
startGame() {
  this.state = 'playing';
  this.initGame();
  // this.sounds.start();          // 注释掉
  // this.audio.playBGM(...);      // 注释掉
}
```

## 进阶：自定义音效

在 `js/audio.js` 中添加新的音效：

```javascript
// 在 createGameSounds 中添加
myCustomSound: () => audioManager.playSound('audio/custom.mp3')

// 在游戏中调用
this.sounds.myCustomSound();
```

## 推荐音乐风格

| 场景 | 推荐风格 | BPM |
|------|----------|-----|
| 开始界面 | 轻快、活泼 | 120-130 |
| 游戏中 | 轻松、不紧张 | 100-120 |
| 水果主题 | 田园、自然感 | 110 |

## 资源推荐

**免费音乐库**
- FreePD (https://freepd.com/)
- Incompetech (https://incompetech.com/)
- MusOpen (https://musopen.org/)

**免费音效**
- Freesound (https://freesound.org/)
- 小森平 (https://taira-komori.jpn.org/)
- 爱给网 (https://www.aigei.com/)

**音频编辑工具**
- Audacity (免费) - 裁剪、调整音量
- 格式工厂 - 格式转换
- Online Audio Converter (在线) - 转MP3
