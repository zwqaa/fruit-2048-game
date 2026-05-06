let instance;

/**
 * 统一的音效管理器
 */
export default class Music {
  bgmAudio = null;
  shootAudio = null;
  boomAudio = null;
  collectAudio = null;

  constructor() {
    if (instance) return instance;

    instance = this;

    this.initAudio('bgmAudio', 'audio/bgm.mp3', true);
    this.initAudio('shootAudio', 'audio/bullet.mp3');
    this.initAudio('boomAudio', 'audio/boom.mp3');
    this.initAudio('collectAudio', 'audio/collect.mp3');
  }

  /**
   * 初始化音频，处理文件不存在的情况
   */
  initAudio(propName, src, loop = false) {
    try {
      const audio = wx.createInnerAudioContext();
      audio.src = src;
      audio.loop = loop;
      audio.autoplay = loop; // 背景音乐自动播放

      // 监听错误，如果文件不存在则标记为null
      audio.onError(() => {
        this[propName] = null;
      });

      this[propName] = audio;
    } catch (e) {
      this[propName] = null;
    }
  }

  playShoot() {
    if (this.shootAudio) {
      this.shootAudio.currentTime = 0;
      this.shootAudio.play();
    }
  }

  playExplosion() {
    if (this.boomAudio) {
      this.boomAudio.currentTime = 0;
      this.boomAudio.play();
    }
  }

  playCollect() {
    if (this.collectAudio) {
      this.collectAudio.currentTime = 0;
      this.collectAudio.play();
    }
  }
}
