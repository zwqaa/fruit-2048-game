/**
 * 音频管理器 - 简化可靠版
 * 
 * 使用说明：
 * 1. 将背景音乐放入 audio/bgm.mp3
 * 2. 可选：放入音效文件到 audio/ 文件夹
 * 3. 游戏会自动播放 bgm.mp3
 */

export default class AudioManager {
  constructor() {
    this.bgm = null;
    this.bgmEnabled = true;
    this.soundEnabled = true;
    this.bgmVolume = 0.5;
    
    // 尝试加载设置
    try {
      const saved = wx.getStorageSync('audio_settings');
      if (saved) {
        const settings = JSON.parse(saved);
        this.bgmEnabled = settings.bgmEnabled !== false;
        this.soundEnabled = settings.soundEnabled !== false;
        this.bgmVolume = settings.bgmVolume || 0.5;
      }
    } catch (e) {}
    
    console.log('音频管理器初始化:', {
      bgmEnabled: this.bgmEnabled,
      volume: this.bgmVolume
    });
  }
  
  saveSettings() {
    try {
      wx.setStorageSync('audio_settings', JSON.stringify({
        bgmEnabled: this.bgmEnabled,
        soundEnabled: this.soundEnabled,
        bgmVolume: this.bgmVolume
      }));
    } catch (e) {}
  }
  
  /**
   * 播放背景音乐 - 使用简单的文件名
   */
  playBGM(filename = 'bgm.mp3', loop = true) {
    if (!this.bgmEnabled) {
      console.log('音乐已关闭，不播放');
      return;
    }
    
    // 停止之前的音乐
    this.stopBGM();
    
    const src = `audio/${filename}`;
    console.log('准备播放音乐:', src);
    
    // 创建音频上下文
    this.bgm = wx.createInnerAudioContext();
    this.bgm.src = src;
    this.bgm.loop = loop;
    this.bgm.volume = this.bgmVolume;
    
    // 监听事件
    this.bgm.onCanplay(() => {
      console.log('✅ 音乐加载完成，可以播放');
    });
    
    this.bgm.onPlay(() => {
      console.log('▶️ 音乐开始播放');
    });
    
    this.bgm.onError((err) => {
      console.error('❌ 音乐播放失败:', err.errCode, err.errMsg);
      console.error('请检查文件是否存在: audio/' + filename);
      
      // 显示提示
      wx.showToast({
        title: '音乐文件加载失败',
        icon: 'none',
        duration: 2000
      });
    });
    
    this.bgm.onWaiting(() => {
      console.log('⏳ 音乐缓冲中...');
    });
    
    // 尝试播放
    console.log('调用 play()...');
    this.bgm.play();
  }
  
  stopBGM() {
    if (this.bgm) {
      try {
        this.bgm.stop();
        this.bgm.destroy();
      } catch (e) {}
      this.bgm = null;
    }
  }
  
  pauseBGM() {
    if (this.bgm) {
      this.bgm.pause();
    }
  }
  
  resumeBGM() {
    if (this.bgm && this.bgmEnabled) {
      this.bgm.play();
    }
  }
  
  toggleBGM() {
    this.bgmEnabled = !this.bgmEnabled;
    this.saveSettings();
    
    if (this.bgmEnabled) {
      this.playBGM('bgm.mp3', true);
    } else {
      this.pauseBGM();
    }
    
    return this.bgmEnabled;
  }
  
  /**
   * 播放音效 - 如果文件不存在会自动跳过
   */
  playSound(filename) {
    if (!this.soundEnabled) return;
    
    const sound = wx.createInnerAudioContext();
    sound.src = `audio/${filename}`;
    sound.volume = 1;
    
    sound.onError(() => {
      // 音效文件不存在，静默失败
    });
    
    sound.play();
    
    // 播放后自动销毁
    setTimeout(() => {
      sound.destroy();
    }, 1000);
  }
  
  setVolume(vol) {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    if (this.bgm) {
      this.bgm.volume = this.bgmVolume;
    }
    this.saveSettings();
  }
}

/**
 * 创建游戏音效对象
 */
export function createGameSounds(audioManager) {
  // 简单的音效函数
  const play = (file) => audioManager.playSound(file);
  
  return {
    start: () => play('start.mp3'),
    move: () => play('move.mp3'),
    merge: () => play('merge.mp3'),
    spawn: () => play('spawn.mp3'),
    gameover: () => play('gameover.mp3'),
    record: () => play('record.mp3'),
    click: () => play('click.mp3')
  };
}
