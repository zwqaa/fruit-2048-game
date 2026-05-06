/**
 * 2048游戏 - 调试版本
 * 显示详细的音频加载信息
 */

export default class Main {
  constructor() {
    this.ctx = wx.createCanvas().getContext('2d');
    const info = wx.getSystemInfoSync();
    this.width = info.windowWidth;
    this.height = info.windowHeight;
    
    this.state = 'start';
    this.logs = [];  // 存储日志
    this.bgm = null;
    this.musicPlaying = false;
    this.errorMsg = '';
    
    this.addLog('游戏初始化');
    this.addLog(`屏幕: ${this.width}x${this.height}`);
    this.addLog(`平台: ${info.platform}`);
    
    this.bindEvents();
    this.loop();
    
    // 自动检测音频文件
    this.checkAudioFile();
  }
  
  addLog(msg) {
    const time = new Date().toLocaleTimeString();
    this.logs.unshift(`[${time}] ${msg}`);
    if (this.logs.length > 8) this.logs.pop();
    console.log(msg);
  }
  
  checkAudioFile() {
    this.addLog('检测音频文件...');
    
    const test = wx.createInnerAudioContext();
    test.src = 'audio/bgm.mp3';
    
    test.onCanplay(() => {
      this.addLog('✅ 文件存在且可播放');
      test.destroy();
    });
    
    test.onError((err) => {
      this.errorMsg = `错误${err.errCode}: ${err.errMsg}`;
      this.addLog('❌ ' + this.errorMsg);
      test.destroy();
    });
    
    // 2秒后如果没错误也没canplay，可能是文件不存在
    setTimeout(() => {
      if (!this.musicPlaying && this.errorMsg === '') {
        this.addLog('⚠️ 文件可能不存在');
      }
    }, 2000);
  }
  
  bindEvents() {
    wx.onTouchStart((e) => {
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      
      // 播放按钮
      if (y > 250 && y < 310) {
        this.playMusic();
      }
      // 停止按钮
      else if (y > 330 && y < 390) {
        this.stopMusic();
      }
      // 开始游戏按钮
      else if (y > 410 && y < 470) {
        this.state = 'playing';
        if (!this.musicPlaying) this.playMusic();
      }
    });
  }
  
  playMusic() {
    this.addLog('点击播放...');
    
    if (this.bgm) {
      this.addLog('停止之前的音乐');
      this.bgm.stop();
      this.bgm.destroy();
      this.bgm = null;
    }
    
    this.bgm = wx.createInnerAudioContext();
    this.bgm.src = 'audio/bgm.mp3';
    this.bgm.loop = true;
    this.bgm.volume = 0.8;
    
    this.addLog(`加载: ${this.bgm.src}`);
    
    this.bgm.onCanplay(() => {
      this.addLog('✅ 加载完成');
    });
    
    this.bgm.onPlay(() => {
      this.addLog('▶️ 开始播放');
      this.musicPlaying = true;
      this.errorMsg = '';
    });
    
    this.bgm.onError((err) => {
      this.errorMsg = `错误${err.errCode}: ${err.errMsg}`;
      this.addLog('❌ ' + this.errorMsg);
      this.musicPlaying = false;
    });
    
    this.bgm.onWaiting(() => {
      this.addLog('⏳ 缓冲中...');
    });
    
    this.bgm.onEnded(() => {
      this.addLog('⏹️ 播放结束');
    });
    
    this.addLog('调用 play()');
    this.bgm.play();
  }
  
  stopMusic() {
    if (this.bgm) {
      this.bgm.stop();
      this.bgm.destroy();
      this.bgm = null;
      this.musicPlaying = false;
      this.addLog('⏹️ 已停止');
    } else {
      this.addLog('没有音乐在播放');
    }
  }
  
  loop() {
    this.render();
    requestAnimationFrame(() => this.loop());
  }
  
  render() {
    const ctx = this.ctx;
    
    // 背景
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, this.width, this.height);
    
    // 标题
    ctx.fillStyle = '#eee';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🔊 音频调试工具', this.width / 2, 40);
    
    // 日志区域背景
    ctx.fillStyle = '#16213e';
    ctx.fillRect(10, 55, this.width - 20, 180);
    
    // 显示日志
    ctx.textAlign = 'left';
    ctx.font = '13px monospace';
    this.logs.forEach((log, i) => {
      ctx.fillStyle = log.includes('❌') ? '#ff6b6b' : 
                      log.includes('✅') ? '#51cf66' : 
                      log.includes('▶️') ? '#339af0' : '#adb5bd';
      ctx.fillText(log, 15, 75 + i * 20);
    });
    
    // 按钮区域
    const btnY = 250;
    
    // 播放按钮
    ctx.fillStyle = this.musicPlaying ? '#2b8a3e' : '#339af0';
    this.roundRect(20, btnY, this.width - 40, 60, 8);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(this.musicPlaying ? '🔊 正在播放' : '▶️ 播放音乐', this.width / 2, btnY + 38);
    
    // 停止按钮
    ctx.fillStyle = '#c92a2a';
    this.roundRect(20, btnY + 80, this.width - 40, 60, 8);
    ctx.fillStyle = '#fff';
    ctx.fillText('⏹️ 停止音乐', this.width / 2, btnY + 80 + 38);
    
    // 开始游戏按钮
    ctx.fillStyle = '#2b8a3e';
    this.roundRect(20, btnY + 160, this.width - 40, 60, 8);
    ctx.fillStyle = '#fff';
    ctx.fillText('🎮 开始游戏', this.width / 2, btnY + 160 + 38);
    
    // 状态提示
    ctx.fillStyle = '#868e96';
    ctx.font = '14px Arial';
    ctx.fillText('查看微信开发者工具 Console 获取更多信息', this.width / 2, this.height - 30);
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
