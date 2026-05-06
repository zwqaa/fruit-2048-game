/**
 * 2048游戏 - 极简音频测试版
 * 这个版本专门用来测试音频是否正常工作
 */

export default class Main {
  constructor() {
    this.ctx = wx.createCanvas().getContext('2d');
    const info = wx.getSystemInfoSync();
    this.width = info.windowWidth;
    this.height = info.windowHeight;
    
    this.state = 'start';
    this.bgmPlaying = false;
    this.bgm = null;
    
    this.bindEvents();
    this.loop();
  }
  
  bindEvents() {
    wx.onTouchStart((e) => {
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      
      if (this.state === 'start') {
        // 检查是否点击"测试音乐"按钮
        if (x > 50 && x < this.width - 50 && y > 300 && y < 360) {
          this.testMusic();
        }
        // 检查是否点击"开始游戏"
        else if (x > 50 && x < this.width - 50 && y > 400 && y < 460) {
          this.startGame();
        }
      }
    });
  }
  
  testMusic() {
    console.log('🎵 测试音乐按钮被点击');
    
    if (this.bgm) {
      this.bgm.stop();
      this.bgm.destroy();
      this.bgm = null;
      this.bgmPlaying = false;
      console.log('音乐已停止');
      return;
    }
    
    // 创建音频
    this.bgm = wx.createInnerAudioContext();
    this.bgm.src = 'audio/bgm.mp3';
    this.bgm.loop = true;
    this.bgm.volume = 0.8;
    
    console.log('音乐路径:', this.bgm.src);
    
    this.bgm.onCanplay(() => {
      console.log('✅ 音乐加载完成！');
    });
    
    this.bgm.onPlay(() => {
      console.log('✅ 音乐开始播放！');
      this.bgmPlaying = true;
      
      wx.showToast({
        title: '🎵 音乐播放中',
        icon: 'none',
        duration: 2000
      });
    });
    
    this.bgm.onError((err) => {
      console.error('❌ 播放错误:', err);
      wx.showModal({
        title: '播放失败',
        content: `错误: ${err.errMsg || '未知错误'}\n\n请确认 audio/bgm.mp3 文件存在`,
        showCancel: false
      });
      this.bgmPlaying = false;
    });
    
    console.log('正在调用 play()...');
    this.bgm.play();
  }
  
  startGame() {
    this.state = 'playing';
    
    // 自动播放音乐
    if (!this.bgm) {
      this.testMusic();
    }
  }
  
  loop() {
    this.render();
    requestAnimationFrame(() => this.loop());
  }
  
  render() {
    const ctx = this.ctx;
    
    // 背景
    ctx.fillStyle = '#F0F8E8';
    ctx.fillRect(0, 0, this.width, this.height);
    
    if (this.state === 'start') {
      // 标题
      ctx.fillStyle = '#4A6741';
      ctx.font = 'bold 36px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('2048 音频测试', this.width / 2, 100);
      
      // 状态
      ctx.font = '18px Arial';
      ctx.fillText(`音乐状态: ${this.bgmPlaying ? '播放中 ✅' : '未播放 ❌'}`, this.width / 2, 160);
      
      // 音乐测试按钮
      ctx.fillStyle = this.bgmPlaying ? '#EF5350' : '#66BB6A';
      this.roundRect(50, 300, this.width - 100, 60, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 24px Arial';
      ctx.fillText(this.bgmPlaying ? '🔇 停止音乐' : '▶️ 测试音乐', this.width / 2, 340);
      
      // 开始游戏按钮
      ctx.fillStyle = '#42A5F5';
      this.roundRect(50, 400, this.width - 100, 60, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('🎮 开始游戏', this.width / 2, 440);
      
      // 提示
      ctx.fillStyle = '#757575';
      ctx.font = '14px Arial';
      ctx.fillText('1. 先点击"测试音乐"按钮', this.width / 2, 520);
      ctx.fillText('2. 查看控制台日志', this.width / 2, 550);
      ctx.fillText('3. 如果能听到音乐，再点开始游戏', this.width / 2, 580);
    } else {
      // 游戏画面
      ctx.fillStyle = '#4A6741';
      ctx.font = 'bold 32px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('游戏进行中', this.width / 2, 200);
      
      ctx.font = '18px Arial';
      ctx.fillText(this.bgmPlaying ? '🎵 音乐播放中' : '🔇 音乐未播放', this.width / 2, 300);
      
      // 返回按钮
      ctx.fillStyle = '#EF5350';
      this.roundRect(50, 400, this.width - 100, 60, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 24px Arial';
      ctx.fillText('返回测试', this.width / 2, 440);
    }
  }
  
  roundRect(x, y, w, h, r) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
  }
}
