/**
 * 2048微信小游戏 - 完整版
 * 功能：
 * 1. 本地存储最高分（永久保存）
 * 2. 开始界面 + 玩法说明
 * 3. 游戏结束界面（再来一局 + 看广告复活）
 * 4. 水果主题皮肤
 * 5. 欢快背景音乐 + 音效
 */

import AudioManager, { createGameSounds } from './audio-final.js';

export default class Main {
  constructor() {
    // 画布
    this.ctx = wx.createCanvas().getContext('2d');
    
    // 屏幕尺寸
    const info = wx.getSystemInfoSync();
    this.width = info.windowWidth;
    this.height = info.windowHeight;
    
    // 网格配置
    this.gridSize = 4;
    this.cellSize = 70;
    this.cellGap = 10;
    this.gridWidth = this.gridSize * this.cellSize + (this.gridSize + 1) * this.cellGap;
    this.gridX = (this.width - this.gridWidth) / 2;
    this.gridY = 140;
    
    // 游戏状态
    this.state = 'start';  // 'start' | 'playing' | 'gameover'
    this.grid = [];
    this.score = 0;
    this.bestScore = 0;
    
    // 触摸
    this.touchStartX = 0;
    this.touchStartY = 0;
    
    // 动画
    this.newTiles = [];
    this.mergeEffects = [];      // 合并特效
    this.scoreFloats = [];       // 飘分动画
    this.screenShake = 0;        // 屏幕震动强度
    
    // 音频管理
    this.audio = new AudioManager();
    this.sounds = createGameSounds(this.audio);
    
    // 水果主题配置
    this.theme = {
      bg: '#F0F8E8',
      grid: '#A8D5A2',
      tiles: {
        0: { bg: '#C8E6C9', text: '', emoji: '' },
        2: { bg: '#FFF8E1', text: '2', emoji: '🥥' },
        4: { bg: '#FFECB3', text: '4', emoji: '🍈' },
        8: { bg: '#FFE082', text: '8', emoji: '🍋' },
        16: { bg: '#FFCC80', text: '16', emoji: '🍊' },
        32: { bg: '#FFAB91', text: '32', emoji: '🍎' },
        64: { bg: '#EF9A9A', text: '64', emoji: '🍓' },
        128: { bg: '#CE93D8', text: '128', emoji: '🍇' },
        256: { bg: '#B39DDB', text: '256', emoji: '🫐' },
        512: { bg: '#9FA8DA', text: '512', emoji: '🔵' },
        1024: { bg: '#90CAF9', text: '1024', emoji: '💎' },
        2048: { bg: '#FFD700', text: '2048', emoji: '👑' },
      }
    };
    
    // 初始化
    this.loadBestScore();
    this.bindEvents();
    this.startLoop();
  }
  
  // ==================== 本地存储 ====================
  loadBestScore() {
    try {
      const value = wx.getStorageSync('2048_best_score');
      if (value) {
        this.bestScore = parseInt(value);
        console.log('加载最高分:', this.bestScore);
      }
    } catch (e) {
      console.log('加载失败:', e);
    }
  }
  
  saveBestScore() {
    try {
      wx.setStorageSync('2048_best_score', this.bestScore.toString());
      console.log('保存最高分:', this.bestScore);
    } catch (e) {
      console.log('保存失败:', e);
    }
  }
  
  // ==================== 游戏控制 ====================
  initGame() {
    this.score = 0;
    this.grid = [];
    this.newTiles = [];
    
    for (let i = 0; i < this.gridSize; i++) {
      this.grid[i] = [];
      for (let j = 0; j < this.gridSize; j++) {
        this.grid[i][j] = 0;
      }
    }
    
    this.spawnTile();
    this.spawnTile();
  }
  
  startGame() {
    this.state = 'playing';
    this.initGame();
    
    // 播放背景音乐（自动选择本地或网络）
    this.audio.playBGM();
  }
  
  reviveGame() {
    this.state = 'playing';
    this.initGame();
    
    // 恢复背景音乐
    this.audio.resumeBGM();
  }
  
  // ==================== 核心玩法 ====================
  spawnTile() {
    const empty = [];
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        if (this.grid[r][c] === 0) empty.push({ r, c });
      }
    }
    
    if (empty.length === 0) return;
    
    const { r, c } = empty[Math.floor(Math.random() * empty.length)];
    this.grid[r][c] = Math.random() < 0.9 ? 2 : 4;
    this.newTiles.push({ r, c, scale: 0 });
    
    // 播放新方块出现音效
    this.sounds.spawn();
  }
  
  move(direction) {
    const prev = JSON.stringify(this.grid);
    let scoreAdd = 0;
    
    switch (direction) {
      case 'left': scoreAdd = this.moveLeft(); break;
      case 'right': scoreAdd = this.moveRight(); break;
      case 'up': scoreAdd = this.moveUp(); break;
      case 'down': scoreAdd = this.moveDown(); break;
    }
    
    if (JSON.stringify(this.grid) !== prev) {
      this.score += scoreAdd;
      
      // 播放音效：移动
      this.sounds.move();
      
      // 有合成时播放合成音效
      if (scoreAdd > 0) {
        setTimeout(() => this.sounds.merge(), 50);
      }
      
      // 更新最高分并保存
      const isNewRecord = this.score > this.bestScore;
      if (isNewRecord) {
        this.bestScore = this.score;
        this.saveBestScore();
        // 播放破纪录音效
        setTimeout(() => this.sounds.newRecord(), 300);
      }
      
      this.spawnTile();
      
      if (this.checkGameOver()) {
        this.state = 'gameover';
        // 停止背景音乐，播放游戏结束音效
        this.audio.pauseBGM();
        this.sounds.gameover();
      }
    }
  }
  
  moveLeft() {
    let added = 0;
    this.mergeEffects = [];  // 清空之前的特效
    
    for (let r = 0; r < this.gridSize; r++) {
      let line = this.grid[r].filter(v => v !== 0);
      for (let i = 0; i < line.length - 1; i++) {
        if (line[i] === line[i + 1]) {
          const mergedValue = line[i] * 2;
          line[i] = mergedValue;
          added += mergedValue;
          
          // 记录合并位置和数值，用于特效
          this.mergeEffects.push({
            r: r,
            c: i,
            value: mergedValue,
            scale: 1.5,           // 初始放大
            flash: 1.0,           // 闪光强度
            life: 1.0             // 特效持续时间
          });
          
          // 添加飘分动画
          this.addScoreFloat(r, i, mergedValue);
          
          line.splice(i + 1, 1);
        }
      }
      while (line.length < this.gridSize) line.push(0);
      this.grid[r] = line;
    }
    
    // 触发屏幕震动（如果有合成）
    if (this.mergeEffects.length > 0) {
      this.screenShake = Math.min(this.mergeEffects.length * 2, 8);
    }
    
    return added;
  }
  
  /**
   * 添加飘分动画
   */
  addScoreFloat(r, c, value) {
    const x = this.gridX + this.cellGap + c * (this.cellSize + this.cellGap) + this.cellSize / 2;
    const y = this.gridY + this.cellGap + r * (this.cellSize + this.cellGap);
    
    this.scoreFloats.push({
      x: x,
      y: y,
      value: '+' + value,
      opacity: 1.0,
      scale: 1.0,
      vy: -2,  // 向上飘动速度
      life: 1.0
    });
  }
  
  moveRight() {
    let added = 0;
    this.mergeEffects = [];
    
    for (let r = 0; r < this.gridSize; r++) {
      let line = this.grid[r].filter(v => v !== 0);
      for (let i = line.length - 1; i > 0; i--) {
        if (line[i] === line[i - 1]) {
          const mergedValue = line[i] * 2;
          line[i] = mergedValue;
          added += mergedValue;
          
          // 记录合并特效
          this.mergeEffects.push({
            r: r,
            c: i,
            value: mergedValue,
            scale: 1.5,
            flash: 1.0,
            life: 1.0
          });
          this.addScoreFloat(r, i, mergedValue);
          
          line.splice(i - 1, 1);
          i--;
        }
      }
      while (line.length < this.gridSize) line.unshift(0);
      this.grid[r] = line;
    }
    
    if (this.mergeEffects.length > 0) {
      this.screenShake = Math.min(this.mergeEffects.length * 2, 8);
    }
    
    return added;
  }
  
  moveUp() {
    let added = 0;
    this.mergeEffects = [];
    
    for (let c = 0; c < this.gridSize; c++) {
      let line = [];
      for (let r = 0; r < this.gridSize; r++) {
        if (this.grid[r][c]) line.push(this.grid[r][c]);
      }
      for (let i = 0; i < line.length - 1; i++) {
        if (line[i] === line[i + 1]) {
          const mergedValue = line[i] * 2;
          line[i] = mergedValue;
          added += mergedValue;
          
          // 记录合并特效
          this.mergeEffects.push({
            r: i,
            c: c,
            value: mergedValue,
            scale: 1.5,
            flash: 1.0,
            life: 1.0
          });
          this.addScoreFloat(i, c, mergedValue);
          
          line.splice(i + 1, 1);
        }
      }
      while (line.length < this.gridSize) line.push(0);
      for (let r = 0; r < this.gridSize; r++) {
        this.grid[r][c] = line[r];
      }
    }
    
    if (this.mergeEffects.length > 0) {
      this.screenShake = Math.min(this.mergeEffects.length * 2, 8);
    }
    
    return added;
  }
  
  moveDown() {
    let added = 0;
    this.mergeEffects = [];
    
    for (let c = 0; c < this.gridSize; c++) {
      let line = [];
      for (let r = 0; r < this.gridSize; r++) {
        if (this.grid[r][c]) line.push(this.grid[r][c]);
      }
      for (let i = line.length - 1; i > 0; i--) {
        if (line[i] === line[i - 1]) {
          const mergedValue = line[i] * 2;
          line[i] = mergedValue;
          added += mergedValue;
          
          // 记录合并特效
          this.mergeEffects.push({
            r: i,
            c: c,
            value: mergedValue,
            scale: 1.5,
            flash: 1.0,
            life: 1.0
          });
          this.addScoreFloat(i, c, mergedValue);
          
          line.splice(i - 1, 1);
          i--;
        }
      }
      while (line.length < this.gridSize) line.unshift(0);
      for (let r = 0; r < this.gridSize; r++) {
        this.grid[r][c] = line[r];
      }
    }
    
    if (this.mergeEffects.length > 0) {
      this.screenShake = Math.min(this.mergeEffects.length * 2, 8);
    }
    
    return added;
  }
  
  checkGameOver() {
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        if (this.grid[r][c] === 0) return false;
        if (c < 3 && this.grid[r][c] === this.grid[r][c + 1]) return false;
        if (r < 3 && this.grid[r][c] === this.grid[r + 1][c]) return false;
      }
    }
    return true;
  }
  
  // ==================== 事件处理 ====================
  bindEvents() {
    wx.onTouchStart((e) => {
      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;
    });
    
    wx.onTouchEnd((e) => {
      const x = e.changedTouches[0].clientX;
      const y = e.changedTouches[0].clientY;
      
      // 开始界面点击
      if (this.state === 'start') {
        this.handleStartClick(x, y);
        return;
      }
      
      // 游戏结束点击
      if (this.state === 'gameover') {
        this.handleGameOverClick(x, y);
        return;
      }
      
      // 游戏滑动
      if (this.state === 'playing') {
        const dx = x - this.touchStartX;
        const dy = y - this.touchStartY;
        
        if (Math.abs(dx) < 30 && Math.abs(dy) < 30) return;
        
        const dir = Math.abs(dx) > Math.abs(dy)
          ? (dx > 0 ? 'right' : 'left')
          : (dy > 0 ? 'down' : 'up');
        
        this.move(dir);
      }
    });
  }
  
  handleStartClick(x, y) {
    // 检查音频源切换按钮
    if (this.sourceBtnArea) {
      const sb = this.sourceBtnArea;
      if (x >= sb.x && x <= sb.x + sb.w && y >= sb.y && y <= sb.y + sb.h) {
        this.sounds.click();
        this.audio.toggleSource();
        return;
      }
    }
    
    // 检查音乐按钮点击
    if (this.musicBtnArea) {
      const mb = this.musicBtnArea;
      if (x >= mb.x && x <= mb.x + mb.w && y >= mb.y && y <= mb.y + mb.h) {
        this.sounds.click();
        const enabled = this.audio.toggleBGM();
        // 如果开启音乐，尝试播放
        if (enabled) {
          this.audio.playBGM();
        }
        return;
      }
    }
    
    // "开始游戏"按钮区域
    const btnW = 200, btnH = 60;
    const btnX = (this.width - btnW) / 2;
    const btnY = this.height / 2 + 40;
    
    if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
      this.sounds.click();
      this.startGame();
    }
  }
  
  handleGameOverClick(x, y) {
    const btnW = 160, btnH = 50;
    const btnX = (this.width - btnW) / 2;
    
    // "再来一局"按钮
    const btn1Y = this.height / 2 + 20;
    if (x >= btnX && x <= btnX + btnW && y >= btn1Y && y <= btn1Y + btnH) {
      this.sounds.click();
      this.startGame();
      return;
    }
    
    // "看广告复活"按钮
    const btn2Y = btn1Y + 70;
    if (x >= btnX && x <= btnX + btnW && y >= btn2Y && y <= btn2Y + btnH) {
      this.sounds.click();
      this.showAd();
    }
  }
  
  showAd() {
    wx.showModal({
      title: '复活确认',
      content: '观看广告即可复活继续游戏！',
      confirmText: '观看广告',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({ title: '复活成功!', icon: 'success' });
          setTimeout(() => this.reviveGame(), 1000);
        }
      }
    });
  }
  
  // ==================== 渲染循环 ====================
  startLoop() {
    const loop = () => {
      this.updateAnim();
      this.render();
      requestAnimationFrame(loop);
    };
    loop();
  }
  
  updateAnim() {
    // 新方块缩放动画
    this.newTiles = this.newTiles.filter(t => {
      t.scale += 0.12;
      return t.scale < 1;
    });
    
    // 合并特效动画
    this.mergeEffects = this.mergeEffects.filter(e => {
      e.scale = 1.0 + Math.sin(e.life * Math.PI) * 0.3;  // 呼吸缩放
      e.flash -= 0.05;  // 闪光衰减
      e.life -= 0.05;   // 生命衰减
      return e.life > 0;
    });
    
    // 飘分动画
    this.scoreFloats = this.scoreFloats.filter(s => {
      s.y += s.vy;      // 向上飘
      s.life -= 0.02;   // 生命衰减
      s.opacity = s.life;
      s.scale = 1.0 + (1.0 - s.life) * 0.5;  // 逐渐放大
      return s.life > 0;
    });
    
    // 屏幕震动衰减
    if (this.screenShake > 0) {
      this.screenShake *= 0.9;
      if (this.screenShake < 0.5) this.screenShake = 0;
    }
  }
  
  render() {
    const ctx = this.ctx;
    const t = this.theme;
    
    // 清空背景
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, this.width, this.height);
    
    switch (this.state) {
      case 'start':
        this.renderStart(ctx);
        break;
      case 'playing':
      case 'gameover':
        this.renderGame(ctx);
        break;
    }
  }
  
  // ==================== 开始界面 ====================
  renderStart(ctx) {
    const cx = this.width / 2;
    
    // 标题
    ctx.fillStyle = '#4A6741';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🍓 2048', cx, 100);
    
    // 最高分
    if (this.bestScore > 0) {
      ctx.fillStyle = '#81C784';
      this.roundRect(cx - 100, 140, 200, 55, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '14px Arial';
      ctx.fillText('历史最高分', cx, 165);
      ctx.font = 'bold 22px Arial';
      ctx.fillText(this.bestScore.toString(), cx, 190);
    }
    
    // 玩法说明框
    ctx.fillStyle = '#FFFFFF';
    this.roundRect(cx - 140, 230, 280, 120, 10);
    ctx.fillStyle = '#666666';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('玩法说明', cx, 260);
    ctx.font = '14px Arial';
    ctx.fillText('👆 上滑、下滑、左滑、右滑', cx, 290);
    ctx.fillText('🔢 相同数字碰撞合成翻倍', cx, 315);
    ctx.fillText('🎯 合成 2048 获得胜利！', cx, 340);
    
    // 开始按钮
    const btnW = 200, btnH = 60;
    const btnX = cx - btnW / 2;
    const btnY = this.height / 2 + 40;
    
    ctx.fillStyle = '#66BB6A';
    this.roundRect(btnX, btnY, btnW, btnH, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px Arial';
    ctx.fillText('开始游戏', cx, btnY + btnH / 2 + 8);
    
    // 音乐控制按钮
    const musicBtnX = cx + 120;
    const musicBtnY = 140;
    const musicBtnSize = 40;
    
    ctx.fillStyle = this.audio.bgmEnabled ? '#81C784' : '#E0E0E0';
    this.roundRect(musicBtnX - musicBtnSize/2, musicBtnY, musicBtnSize, musicBtnSize, 8);
    ctx.font = '20px Arial';
    ctx.fillText(this.audio.bgmEnabled ? '🔊' : '🔇', musicBtnX, musicBtnY + musicBtnSize/2 + 7);
    
    // 存储音乐按钮位置用于点击检测
    this.musicBtnArea = {
      x: musicBtnX - musicBtnSize/2,
      y: musicBtnY,
      w: musicBtnSize,
      h: musicBtnSize
    };
    
    // 音频源切换按钮（本地/网络）
    const sourceBtnX = cx - 120;
    ctx.fillStyle = this.audio.useNetworkAudio ? '#FFD54F' : '#90CAF9';
    this.roundRect(sourceBtnX - musicBtnSize/2, musicBtnY, musicBtnSize, musicBtnSize, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '16px Arial';
    ctx.fillText(this.audio.useNetworkAudio ? '🌐' : '📁', sourceBtnX, musicBtnY + musicBtnSize/2 + 5);
    
    // 存储音频源按钮位置
    this.sourceBtnArea = {
      x: sourceBtnX - musicBtnSize/2,
      y: musicBtnY,
      w: musicBtnSize,
      h: musicBtnSize
    };
    
    // 音频源说明
    ctx.fillStyle = '#757575';
    ctx.font = '10px Arial';
    ctx.fillText(this.audio.useNetworkAudio ? '网络音乐' : '本地音乐', sourceBtnX, musicBtnY + musicBtnSize + 12);
    
    // 提示
    ctx.fillStyle = '#9E9E9E';
    ctx.font = '14px Arial';
    ctx.fillText('点击按钮开始游戏', cx, this.height - 50);
  }
  
  // ==================== 游戏界面 ====================
  renderGame(ctx) {
    const t = this.theme;
    const cx = this.width / 2;
    
    // 屏幕震动效果
    ctx.save();
    if (this.screenShake > 0) {
      const shakeX = (Math.random() - 0.5) * this.screenShake;
      const shakeY = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(shakeX, shakeY);
    }
    
    // 标题
    ctx.fillStyle = '#4A6741';
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('2048', cx, 40);
    
    // 分数面板
    this.renderScorePanel(ctx);
    
    // 网格背景
    ctx.fillStyle = t.grid;
    this.roundRect(this.gridX, this.gridY, this.gridWidth, this.gridWidth, 10);
    
    // 绘制格子
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        this.renderCell(ctx, r, c);
      }
    }
    
    // 飘分特效（在格子之上）
    this.renderScoreFloats(ctx);
    
    // 恢复屏幕震动
    ctx.restore();
    
    // 游戏结束遮罩（不受震动影响）
    if (this.state === 'gameover') {
      this.renderGameOver(ctx);
    }
  }
  
  renderScorePanel(ctx) {
    const y = 65, w = 90, h = 50;
    const t = this.theme;
    
    // 当前分数
    ctx.fillStyle = t.grid;
    this.roundRect(this.width / 2 - w - 5, y, w, h, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('分数', this.width / 2 - w / 2 - 5, y + 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px Arial';
    ctx.fillText(this.score, this.width / 2 - w / 2 - 5, y + 40);
    
    // 最高分
    ctx.fillStyle = t.grid;
    this.roundRect(this.width / 2 + 5, y, w, h, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '11px Arial';
    ctx.fillText('最高分', this.width / 2 + w / 2 + 5, y + 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px Arial';
    ctx.fillText(this.bestScore, this.width / 2 + w / 2 + 5, y + 40);
  }
  
  renderCell(ctx, r, c) {
    const val = this.grid[r][c];
    const x = this.gridX + this.cellGap + c * (this.cellSize + this.cellGap);
    const y = this.gridY + this.cellGap + r * (this.cellSize + this.cellGap);
    const style = this.theme.tiles[val] || this.theme.tiles[2048];
    
    // 动画
    const anim = this.newTiles.find(t => t.r === r && t.c === c);
    const mergeAnim = this.mergeEffects.find(e => e.r === r && e.c === c);
    
    ctx.save();
    
    if (anim) {
      const s = anim.scale;
      const offset = (1 - s) * this.cellSize / 2;
      ctx.translate(x + offset, y + offset);
      ctx.scale(s, s);
    } else if (mergeAnim) {
      // 合并特效：缩放 + 闪光
      const centerX = x + this.cellSize / 2;
      const centerY = y + this.cellSize / 2;
      ctx.translate(centerX, centerY);
      ctx.scale(mergeAnim.scale, mergeAnim.scale);
      ctx.translate(-centerX, -centerY);
      
      // 绘制闪光背景
      if (mergeAnim.flash > 0) {
        ctx.save();
        ctx.globalAlpha = mergeAnim.flash * 0.5;
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 20;
        this.roundRect(x - 5, y - 5, this.cellSize + 10, this.cellSize + 10, 10);
        ctx.restore();
      }
    }
    
    // 绘制方块
    ctx.fillStyle = style.bg;
    this.roundRect(x, y, this.cellSize, this.cellSize, 6);
    
    if (val !== 0) {
      // Emoji
      ctx.font = '32px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(style.emoji, x + this.cellSize / 2, y + this.cellSize / 2 + 2);
      
      // 小字显示数值
      ctx.fillStyle = 'rgba(93,64,55,0.7)';
      ctx.font = 'bold 9px Arial';
      ctx.fillText(style.text, x + this.cellSize / 2, y + this.cellSize - 10);
    }
    
    ctx.restore();
  }
  
  /**
   * 渲染飘分特效
   */
  renderScoreFloats(ctx) {
    this.scoreFloats.forEach(s => {
      ctx.save();
      ctx.globalAlpha = s.opacity;
      ctx.fillStyle = '#FF6B00';
      ctx.font = `bold ${14 * s.scale}px Arial`;
      ctx.textAlign = 'center';
      ctx.shadowColor = '#FFFFFF';
      ctx.shadowBlur = 4;
      ctx.fillText(s.value, s.x, s.y);
      ctx.restore();
    });
  }
  
  // ==================== 游戏结束界面 ====================
  renderGameOver(ctx) {
    const cx = this.width / 2;
    const cy = this.height / 2;
    
    // 遮罩
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(0, 0, this.width, this.height);
    
    // 标题
    ctx.fillStyle = '#4A6741';
    ctx.font = 'bold 40px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('游戏结束', cx, cy - 80);
    
    // 分数
    ctx.font = '22px Arial';
    ctx.fillText(`本局得分: ${this.score}`, cx, cy - 40);
    
    // 破纪录提示
    if (this.score >= this.bestScore && this.score > 0) {
      ctx.fillStyle = '#FF9800';
      ctx.font = 'bold 18px Arial';
      ctx.fillText('🎉 新纪录！', cx, cy - 10);
    }
    
    const btnW = 160, btnH = 50;
    const btnX = cx - btnW / 2;
    
    // "再来一局"按钮（绿色）
    ctx.fillStyle = '#4CAF50';
    this.roundRect(btnX, cy + 20, btnW, btnH, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('再来一局', cx, cy + 20 + btnH / 2 + 6);
    
    // "看广告复活"按钮（橙色）
    ctx.fillStyle = '#FF9800';
    this.roundRect(btnX, cy + 90, btnW, btnH, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('看广告复活', cx, cy + 90 + btnH / 2 + 6);
  }
  
  // ==================== 工具函数 ====================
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
