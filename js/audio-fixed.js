/**
 * 音频管理器 - 修复版
 * 解决路径和兼容性问题
 */

export default class AudioManager {
  constructor() {
    this.bgm = null;
    this.bgmEnabled = true;
    this.soundEnabled = true;
    this.bgmVolume = 0.5;
    this.isPlaying = false;
    
    // 尝试加载设置
    try {
      const saved = wx.getStorageSync('audio_settings');
      if (saved) {
        const s = JSON.parse(saved);
        this.bgmEnabled = s.bgmEnabled !== false;
        this.soundEnabled = s.soundEnabled !== false;
        this.bgmVolume = s.bgmVolume || 0.5;
      }
    } catch (e) {}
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
   * 播放背景音乐
   */
  playBGM() {
    if (!this.bgmEnabled) {
      console.log('[音频] 音乐已关闭');
      return;
    }
    
    // 如果已经在播放，先停止
    this.stopBGM();
    
    console.log('[音频] 准备播放音乐...');
    
    try {
      // 创建音频上下文
      const bgm = wx.createInnerAudioContext();
      
      // 使用相对于项目根目录的路径
      // 微信小游戏中音频路径不需要加 ./ 开头
      bgm.src = 'audio/bgm.mp3';
      
      console.log('[音频] 路径设置:', bgm.src);
      
      // 设置属性
      bgm.loop = true;
      bgm.volume = this.bgmVolume;
      bgm.autoplay = false;  // 不要自动播放，等设置完成后再播放
      
      // 绑定事件
      bgm.onCanplay(() => {
        console.log('[音频] ✅ 加载完成，可以播放');
        // 加载完成后再播放
        bgm.play();
      });
      
      bgm.onPlay(() => {
        console.log('[音频] ▶️ 开始播放');
        this.isPlaying = true;
      });
      
      bgm.onError((res) => {
        console.error('[音频] ❌ 播放失败:');
        console.error('   错误码:', res.errCode);
        console.error('   错误信息:', res.errMsg);
        console.error('   当前路径:', bgm.src);
        this.isPlaying = false;
        
        // 显示错误提示
        wx.showToast({
          title: `音乐错误: ${res.errCode || 'unknown'}`,
          icon: 'none',
          duration: 3000
        });
      });
      
      bgm.onEnded(() => {
        console.log('[音频] 播放结束');
        if (!bgm.loop) {
          this.isPlaying = false;
        }
      });
      
      // 保存引用
      this.bgm = bgm;
      
      console.log('[音频] 音频对象创建成功，等待加载...');
      
    } catch (err) {
      console.error('[音频] 创建音频对象失败:', err);
    }
  }
  
  stopBGM() {
    if (this.bgm) {
      try {
        this.bgm.stop();
        this.bgm.destroy();
      } catch (e) {
        console.log('[音频] 停止时出错:', e);
      }
      this.bgm = null;
      this.isPlaying = false;
      console.log('[音频] 已停止');
    }
  }
  
  pauseBGM() {
    if (this.bgm) {
      try {
        this.bgm.pause();
        this.isPlaying = false;
      } catch (e) {}
    }
  }
  
  resumeBGM() {
    if (this.bgm && this.bgmEnabled) {
      try {
        this.bgm.play();
      } catch (e) {}
    }
  }
  
  toggleBGM() {
    this.bgmEnabled = !this.bgmEnabled;
    this.saveSettings();
    
    if (this.bgmEnabled) {
      this.playBGM();
    } else {
      this.stopBGM();
    }
    
    return this.bgmEnabled;
  }
  
  playSound(filename) {
    if (!this.soundEnabled) return;
    
    try {
      const sound = wx.createInnerAudioContext();
      sound.src = `audio/${filename}`;
      sound.volume = 1;
      
      sound.onError(() => {
        // 静默失败
      });
      
      sound.play();
      
      setTimeout(() => {
        sound.destroy();
      }, 1000);
    } catch (e) {}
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
 * 创建游戏音效
 */
export function createGameSounds(audioManager) {
  return {
    start: () => audioManager.playSound('start.mp3'),
    move: () => audioManager.playSound('move.mp3'),
    merge: () => audioManager.playSound('merge.mp3'),
    spawn: () => audioManager.playSound('spawn.mp3'),
    gameover: () => audioManager.playSound('gameover.mp3'),
    record: () => audioManager.playSound('record.mp3'),
    click: () => audioManager.playSound('click.mp3')
  };
}
