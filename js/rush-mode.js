/**
 * 快消挑战模式
 * 扩展玩法：5×5网格 + 60秒限时挑战
 * 
 * 特色玩法：
 * - 限时60秒，时间到即结束
 * - 每次合成增加3秒奖励时间
 * - 5×5更大的操作空间
 * - 连击加成：连续合成获得额外分数
 */

export default class RushModeGame {
  constructor() {
    this.ctx = wx.createCanvas().getContext('2d');
    
    // 5×5网格
    this.gridSize = 5;
    this.cellSize = 55;  // 稍小一点以适应屏幕
    this.cellGap = 8;
    
    const systemInfo = wx.getSystemInfoSync();
    this.canvasWidth = systemInfo.windowWidth;
    this.canvasHeight = systemInfo.windowHeight;
    
    this.gridWidth = this.gridSize * this.cellSize + (this.gridSize + 1) * this.cellGap;
    this.gridX = (this.canvasWidth - this.gridWidth) / 2;
    this.gridY = 180;
    
    // 游戏状态
    this.gameState = 'start';
    this.grid = [];
    this.score = 0;
    this.bestScore = 0;
    
    // 限时模式参数
    this.maxTime = 60;           // 初始60秒
    this.remainingTime = 60;     // 剩余时间
    this.timeBonus = 3;          // 每次合成奖励3秒
    this.combo = 0;              // 连击数
    this.comboTimer = 0;         // 连击计时器
    this.lastMoveTime = 0;       // 上次移动时间
    
    // 动画
    this.newTiles = [];
    this.mergedTiles = [];
    this.timeWarning = false;    // 时间不足警告
    
    this.init();
  }
  
  init() {
    this.loadBestScore();
    this.bindEvents();
    this.renderLoop();
  }
  
  loadBestScore() {
    try {
      const data = wx.getStorageSync('rushMode_bestScore');
      if (data !== '') this.bestScore = parseInt(data) || 0;
    } catch (e) {}
  }
  
  saveBestScore() {
    try {
      wx.setStorageSync('rushMode_bestScore', this.bestScore.toString());
    } catch (e) {}
  }
  
  startGame() {
    this.gameState = 'playing';
    this.score = 0;
    this.remainingTime = this.maxTime;
    this.combo = 0;
    this.comboTimer = 0;
    this.timeWarning = false;
    this.initGrid();
    this.spawnTile();
    this.spawnTile();
    this.lastMoveTime = Date.now();
  }
  
  initGrid() {
    this.grid = [];
    for (let row = 0; row < this.gridSize; row++) {
      this.grid[row] = [];
      for (let col = 0; col < this.gridSize; col++) {
        this.grid[row][col] = 0;
      }
    }
  }
  
  spawnTile() {
    const emptyCells = [];
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        if (this.grid[row][col] === 0) {
          emptyCells.push({ row, col });
        }
      }
    }
    
    if (emptyCells.length === 0) return;
    
    const { row, col } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    this.grid[row][col] = Math.random() < 0.9 ? 2 : 4;
    this.newTiles.push({ row, col, scale: 0 });
  }
  
  bindEvents() {
    let startX, startY;
    
    wx.onTouchStart((e) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      
      // 开始界面点击检测
      if (this.gameState === 'start') {
        this.checkStartButtonClick(startX, startY);
      }
    });
    
    wx.onTouchEnd((e) => {
      if (this.gameState !== 'playing') return;
      
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const dx = endX - startX;
      const dy = endY - startY;
      
      if (Math.abs(dx) < 30 && Math.abs(dy) < 30) return;
      
      const direction = Math.abs(dx) > Math.abs(dy) 
        ? (dx > 0 ? 'right' : 'left')
        : (dy > 0 ? 'down' : 'up');
      
      this.move(direction);
    });
  }
  
  checkStartButtonClick(x, y) {
    const btnX = (this.canvasWidth - 180) / 2;
    const btnY = 350;
    const btnWidth = 180;
    const btnHeight = 55;
    
    if (x >= btnX && x <= btnX + btnWidth && y >= btnY && y <= btnY + btnHeight) {
      this.startGame();
    }
  }
  
  move(direction) {
    const prevGrid = this.grid.map(row => [...row]);
    let moved = false;
    let mergedCount = 0;
    
    switch (direction) {
      case 'left': mergedCount = this.moveLeft(); break;
      case 'right': mergedCount = this.moveRight(); break;
      case 'up': mergedCount = this.moveUp(); break;
      case 'down': mergedCount = this.moveDown(); break;
    }
    
    // 检查是否移动
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        if (this.grid[row][col] !== prevGrid[row][col]) {
          moved = true;
          break;
        }
      }
      if (moved) break;
    }
    
    if (moved) {
      // 连击计算：3秒内连续合成算连击
      const now = Date.now();
      if (mergedCount > 0) {
        if (now - this.lastMoveTime < 3000) {
          this.combo += mergedCount;
        } else {
          this.combo = mergedCount;
        }
        this.lastMoveTime = now;
        
        // 每次合成奖励时间
        this.remainingTime += this.timeBonus * mergedCount;
        if (this.remainingTime > 99) this.remainingTime = 99; // 上限
      }
      
      // 连击分数加成
      const comboBonus = this.combo > 1 ? this.combo * 5 : 0;
      this.score += mergedCount * 10 + comboBonus;
      
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.saveBestScore();
      }
      
      this.spawnTile();
    }
  }
  
  moveLeft() {
    let mergedCount = 0;
    
    for (let row = 0; row < this.gridSize; row++) {
      let line = this.grid[row].filter(val => val !== 0);
      
      for (let i = 0; i < line.length - 1; i++) {
        if (line[i] === line[i + 1]) {
          line[i] *= 2;
          mergedCount++;
          this.mergedTiles.push({ row, col: i, scale: 1.3 });
          line.splice(i + 1, 1);
        }
      }
      
      while (line.length < this.gridSize) line.push(0);
      this.grid[row] = line;
    }
    
    return mergedCount;
  }
  
  moveRight() {
    let mergedCount = 0;
    
    for (let row = 0; row < this.gridSize; row++) {
      let line = this.grid[row].filter(val => val !== 0);
      
      for (let i = line.length - 1; i > 0; i--) {
        if (line[i] === line[i - 1]) {
          line[i] *= 2;
          mergedCount++;
          this.mergedTiles.push({ row, col: i, scale: 1.3 });
          line.splice(i - 1, 1);
          i--;
        }
      }
      
      while (line.length < this.gridSize) line.unshift(0);
      this.grid[row] = line;
    }
    
    return mergedCount;
  }
  
  moveUp() {
    let mergedCount = 0;
    
    for (let col = 0; col < this.gridSize; col++) {
      let line = [];
      for (let row = 0; row < this.gridSize; row++) {
        if (this.grid[row][col] !== 0) line.push(this.grid[row][col]);
      }
      
      for (let i = 0; i < line.length - 1; i++) {
        if (line[i] === line[i + 1]) {
          line[i] *= 2;
          mergedCount++;
          this.mergedTiles.push({ row: i, col, scale: 1.3 });
          line.splice(i + 1, 1);
        }
      }
      
      while (line.length < this.gridSize) line.push(0);
      for (let row = 0; row < this.gridSize; row++) {
        this.grid[row][col] = line[row];
      }
    }
    
    return mergedCount;
  }
  
  moveDown() {
    let mergedCount = 0;
    
    for (let col = 0; col < this.gridSize; col++) {
      let line = [];
      for (let row = 0; row < this.gridSize; row++) {
        if (this.grid[row][col] !== 0) line.push(this.grid[row][col]);
      }
      
      for (let i = line.length - 1; i > 0; i--) {
        if (line[i] === line[i - 1]) {
          line[i] *= 2;
          mergedCount++;
          this.mergedTiles.push({ row: i, col, scale: 1.3 });
          line.splice(i - 1, 1);
          i--;
        }
      }
      
      while (line.length < this.gridSize) line.unshift(0);
      for (let row = 0; row < this.gridSize; row++) {
        this.grid[row][col] = line[row];
      }
    }
    
    return mergedCount;
  }
  
  update() {
    if (this.gameState !== 'playing') return;
    
    // 倒计时
    this.remainingTime -= 1 / 60;  // 假设60fps
    if (this.remainingTime <= 0) {
      this.remainingTime = 0;
      this.gameState = 'gameover';
    }
    
    // 时间警告（剩余10秒时）
    this.timeWarning = this.remainingTime <= 10 && this.remainingTime > 0;
    
    // 连击衰减
    if (this.combo > 0 && Date.now() - this.lastMoveTime > 3000) {
      this.combo = 0;
    }
    
    // 动画更新
    this.newTiles = this.newTiles.filter(t => {
      t.scale += 0.1;
      return t.scale < 1;
    });
    
    this.mergedTiles = this.mergedTiles.filter(t => {
      t.scale -= 0.05;
      return t.scale > 1;
    });
  }
  
  // ==================== 渲染 ====================
  renderLoop() {
    this.update();
    this.render();
    requestAnimationFrame(() => this.renderLoop());
  }
  
  render() {
    const ctx = this.ctx;
    
    // 背景
    ctx.fillStyle = this.timeWarning ? '#FFF3E0' : '#E3F2FD';
    ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
    
    if (this.gameState === 'start') {
      this.renderStartScreen(ctx);
    } else {
      this.renderGameScreen(ctx);
    }
  }
  
  renderStartScreen(ctx) {
    const centerX = this.canvasWidth / 2;
    
    // 标题
    ctx.fillStyle = '#1565C0';
    ctx.font = 'bold 40px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('⏱️ 快消挑战', centerX, 120);
    
    // 规则说明
    ctx.fillStyle = '#424242';
    ctx.font = '16px Arial';
    ctx.fillText('5×5 网格 | 60秒限时', centerX, 170);
    ctx.fillText('每次合成 +3秒奖励', centerX, 195);
    ctx.fillText('连续合成有连击加成！', centerX, 220);
    
    // 最高分
    if (this.bestScore > 0) {
      ctx.fillStyle = '#FF9800';
      ctx.font = 'bold 20px Arial';
      ctx.fillText(`历史最高分: ${this.bestScore}`, centerX, 280);
    }
    
    // 开始按钮
    const btnX = (this.canvasWidth - 180) / 2;
    const btnY = 350;
    
    ctx.fillStyle = '#4CAF50';
    this.roundRect(ctx, btnX, btnY, 180, 55, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px Arial';
    ctx.fillText('开始挑战', centerX, btnY + 35);
  }
  
  renderGameScreen(ctx) {
    // 计时条背景
    const barWidth = this.gridWidth;
    const barHeight = 20;
    const barX = this.gridX;
    const barY = 50;
    
    ctx.fillStyle = '#E0E0E0';
    this.roundRect(ctx, barX, barY, barWidth, barHeight, 10);
    
    // 剩余时间条
    const timePercent = this.remainingTime / this.maxTime;
    const timeColor = this.timeWarning ? '#FF5722' : '#4CAF50';
    ctx.fillStyle = timeColor;
    this.roundRect(ctx, barX, barY, barWidth * timePercent, barHeight, 10);
    
    // 时间文字
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(this.remainingTime)}s`, barX + barWidth / 2, barY + 14);
    
    // 分数和时间奖励
    ctx.fillStyle = '#1565C0';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`分数: ${this.score}`, 20, 100);
    
    ctx.textAlign = 'right';
    ctx.fillText(`+${this.timeBonus}秒/合成`, this.canvasWidth - 20, 100);
    
    // 连击显示
    if (this.combo > 1) {
      ctx.fillStyle = '#FF5722';
      ctx.font = 'bold 28px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`${this.combo} 连击!`, this.canvasWidth / 2, 135);
    }
    
    // 网格背景
    ctx.fillStyle = '#90CAF9';
    this.roundRect(ctx, this.gridX, this.gridY, this.gridWidth, this.gridWidth, 8);
    
    // 绘制方块
    const tileColors = {
      0: '#BBDEFB',
      2: '#E3F2FD',
      4: '#90CAF9',
      8: '#64B5F6',
      16: '#42A5F5',
      32: '#2196F3',
      64: '#1E88E5',
      128: '#1976D2',
      256: '#1565C0',
      512: '#0D47A1',
      1024: '#FF9800',
      2048: '#FF5722',
    };
    
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        const value = this.grid[row][col];
        const x = this.gridX + this.cellGap + col * (this.cellSize + this.cellGap);
        const y = this.gridY + this.cellGap + row * (this.cellSize + this.cellGap);
        
        const newTile = this.newTiles.find(t => t.row === row && t.col === col);
        const mergedTile = this.mergedTiles.find(t => t.row === row && t.col === col);
        
        ctx.save();
        
        if (newTile) {
          const scale = newTile.scale;
          ctx.translate(x + this.cellSize / 2, y + this.cellSize / 2);
          ctx.scale(scale, scale);
          ctx.translate(-(x + this.cellSize / 2), -(y + this.cellSize / 2));
        } else if (mergedTile) {
          const scale = mergedTile.scale;
          ctx.translate(x + this.cellSize / 2, y + this.cellSize / 2);
          ctx.scale(scale, scale);
          ctx.translate(-(x + this.cellSize / 2), -(y + this.cellSize / 2));
        }
        
        ctx.fillStyle = tileColors[value] || '#FF1744';
        this.roundRect(ctx, x, y, this.cellSize, this.cellSize, 6);
        
        if (value !== 0) {
          ctx.fillStyle = value <= 4 ? '#1565C0' : '#FFFFFF';
          ctx.font = `bold ${value >= 100 ? 14 : 18}px Arial`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(value.toString(), x + this.cellSize / 2, y + this.cellSize / 2 + 1);
        }
        
        ctx.restore();
      }
    }
    
    // 游戏结束界面
    if (this.gameState === 'gameover') {
      this.renderGameOver(ctx);
    }
  }
  
  renderGameOver(ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
    
    const centerX = this.canvasWidth / 2;
    
    ctx.fillStyle = '#1565C0';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('时间到!', centerX, 200);
    
    ctx.font = '24px Arial';
    ctx.fillText(`最终得分: ${this.score}`, centerX, 250);
    
    if (this.score >= this.bestScore) {
      ctx.fillStyle = '#FF9800';
      ctx.font = 'bold 18px Arial';
      ctx.fillText('🎉 新纪录!', centerX, 285);
    }
    
    // 按钮
    const btnX = (this.canvasWidth - 160) / 2;
    const btnY = 320;
    
    ctx.fillStyle = '#4CAF50';
    this.roundRect(ctx, btnX, btnY, 160, 50, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('再来一局', centerX, btnY + 32);
  }
  
  roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * 使用说明：
 * 1. 将此文件保存为 js/rush-mode.js
 * 2. 在 game.js 中导入并实例化：
 *    import RushModeGame from './js/rush-mode.js';
 *    new RushModeGame();
 * 
 * 扩展建议：
 * - 添加道具系统：冻结时间、自动合成、重置网格
 * - 添加成就系统：连击大师、时间管理者
 * - 添加排行榜：微信好友排行榜
 */
