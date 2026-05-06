/**
 * 音频管理器 - 最终稳定版
 * 支持本地音频 + 网络音频自动降级
 */

export default class AudioManager {
  constructor() {
    this.bgm = null;
    this.bgmEnabled = true;
    this.soundEnabled = true;
    this.bgmVolume = 0.5;
    this.isPlaying = false;
    this.useNetworkAudio = false;  // 默认使用本地音乐
    this.autoSwitchToNetwork = false; // 本地失败时不自动切换
    
    // 网络音频备选（轻快的背景音乐）
    // 使用更欢快的音乐，适合小游戏氛围
    this.networkBgm = 'https://files.freemusicarchive.org/storage-freemusicarchive-org/music/ccCommunity/Chad_Crouch/Arps/Chad_Crouch_-_Algorithms.mp3';
    
    // 加载设置
    try {
      const saved = wx.getStorageSync('audio_settings');
      if (saved) {
        const s = JSON.parse(saved);
        this.bgmEnabled = s.bgmEnabled !== false;
        this.useNetworkAudio = s.useNetworkAudio || false;
      }
    } catch (e) {}
  }
  
  saveSettings() {
    try {
      wx.setStorageSync('audio_settings', JSON.stringify({
        bgmEnabled: this.bgmEnabled,
        useNetworkAudio: this.useNetworkAudio
      }));
    } catch (e) {}
  }
  
  /**
   * 播放背景音乐 - 智能选择本地或网络音频
   */
  playBGM() {
    if (!this.bgmEnabled) {
      console.log('[音频] 音乐已关闭');
      return;
    }
    
    // 停止之前的
    this.stopBGM();
    
    if (this.useNetworkAudio) {
      this.playNetworkBGM();
    } else {
      this.playLocalBGM();
    }
  }
  
  /**
   * 尝试播放本地音频
   */
  playLocalBGM() {
    console.log('[音频] 尝试播放本地音乐: audio/bgm.mp3');
    
    try {
      const bgm = wx.createInnerAudioContext();
      bgm.src = 'audio/bgm.mp3';
      bgm.loop = true;
      bgm.volume = this.bgmVolume;
      
      let hasError = false;
      
      bgm.onCanplay(() => {
        console.log('[音频] ✅ 本地音乐加载完成');
        if (!hasError) {
          bgm.play();
        }
      });
      
      bgm.onPlay(() => {
        console.log('[音频] ▶️ 本地音乐播放成功');
        this.isPlaying = true;
        this.bgm = bgm;
        
        wx.showToast({
          title: '🎵 本地音乐播放中',
          icon: 'none',
          duration: 2000
        });
      });
      
      bgm.onError((res) => {
        hasError = true;
        console.error('[音频] ❌ 本地音乐失败:', res.errCode, res.errMsg);
        
        // 只有在允许自动切换时才切换到网络
        if (this.autoSwitchToNetwork) {
          console.log('[音频] 自动切换到网络音频...');
          bgm.destroy();
          this.useNetworkAudio = true;
          this.saveSettings();
          this.playNetworkBGM();
        } else {
          console.log('[音频] 本地音乐失败，未开启自动切换');
          bgm.destroy();
          
          // 显示友好的提示
          wx.showToast({
            title: '本地音乐播放失败',
            icon: 'none',
            duration: 2000
          });
        }
      });
      
      // 超时检测：3秒后如果没播放，提示用户
      setTimeout(() => {
        if (!this.isPlaying && !hasError && !this.autoSwitchToNetwork) {
          console.log('[音频] 加载超时，请检查本地文件');
          bgm.destroy();
        }
      }, 3000);
      
    } catch (err) {
      console.error('[音频] 创建失败:', err);
      this.playNetworkBGM();
    }
  }
  
  /**
   * 播放网络音频（备选方案）
   */
  playNetworkBGM() {
    console.log('[音频] 播放网络音乐...');
    
    wx.showToast({
      title: '使用网络音乐...',
      icon: 'loading',
      duration: 2000
    });
    
    try {
      const bgm = wx.createInnerAudioContext();
      bgm.src = this.networkBgm;
      bgm.loop = true;
      bgm.volume = this.bgmVolume;
      
      bgm.onCanplay(() => {
        console.log('[音频] ✅ 网络音乐加载完成');
        bgm.play();
      });
      
      bgm.onPlay(() => {
        console.log('[音频] ▶️ 网络音乐播放成功');
        this.isPlaying = true;
        this.bgm = bgm;
        this.useNetworkAudio = true;
        this.saveSettings();
        
        wx.showToast({
          title: '🎵 网络音乐播放中',
          icon: 'none',
          duration: 2000
        });
      });
      
      bgm.onError((res) => {
        console.error('[音频] ❌ 网络音乐也失败:', res);
        bgm.destroy();
        this.isPlaying = false;
        
        wx.showModal({
          title: '音乐播放失败',
          content: '本地和网络音乐都无法播放\n\n建议：\n1. 检查网络连接\n2. 更换本地音乐文件\n3. 压缩音乐文件大小',
          showCancel: false
        });
      });
      
    } catch (err) {
      console.error('[音频] 网络播放失败:', err);
    }
  }
  
  stopBGM() {
    if (this.bgm) {
      try {
        this.bgm.stop();
        this.bgm.destroy();
      } catch (e) {}
      this.bgm = null;
      this.isPlaying = false;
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
  
  /**
   * 切换音频源（本地/网络）
   */
  toggleSource() {
    this.useNetworkAudio = !this.useNetworkAudio;
    this.saveSettings();
    
    const msg = this.useNetworkAudio ? '已切换到网络音乐' : '已切换到本地音乐';
    wx.showToast({
      title: msg,
      icon: 'none',
      duration: 2000
    });
    
    // 如果正在播放，重新加载
    if (this.isPlaying) {
      this.stopBGM();
      setTimeout(() => this.playBGM(), 500);
    }
    
    return this.useNetworkAudio;
  }
  
  /**
   * 切换自动降级设置
   */
  toggleAutoSwitch() {
    this.autoSwitchToNetwork = !this.autoSwitchToNetwork;
    this.saveSettings();
    
    wx.showToast({
      title: this.autoSwitchToNetwork ? '已开启自动切换' : '已关闭自动切换',
      icon: 'none'
    });
    
    return this.autoSwitchToNetwork;
  }
  
  playSound(filename) {
    if (!this.soundEnabled) return;
    
    try {
      const sound = wx.createInnerAudioContext();
      sound.src = `audio/${filename}`;
      sound.volume = 1;
      
      sound.onError(() => {});
      sound.play();
      
      setTimeout(() => sound.destroy(), 1000);
    } catch (e) {}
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
