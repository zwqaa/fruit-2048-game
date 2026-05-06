/**
 * 颜色泡泡合成消除
 * 扩展玩法：将数字改成颜色，相同颜色碰撞合成更高级颜色
 * 
 * 玩法说明：
 * - 红色 + 红色 = 橙色
 * - 橙色 + 橙色 = 黄色
 * - 黄色 + 黄色 = 绿色
 * - ... 直到合成彩虹色
 */

export default class ColorBubbleGame {
  constructor() {
    this.ctx = wx.createCanvas().getContext('2d');
    
    this.gridSize = 4;
    this.cellSize = 70;
    this.cellGap = 10;
    
    const systemInfo = wx.getSystemInfoSync();
    this.canvasWidth = systemInfo.windowWidth;
    this.canvasHeight = systemInfo.windowHeight;
    
    this.gridWidth = this.gridSize * this.cellSize + (this.gridSize + 1) * this.cellGap;
    this.gridX = (this.canvasWidth - this.gridWidth) / 2;
    this.gridY = 140;
    
    this.gameState = 'start';
    this.grid = [];
    this.score = 0;
    this.bestScore = 0;
    
    // 颜色等级定义（由低到高）
    this.colorLevels = [
      { name: '红', color: '#FF6B6B', emoji: '🔴', value: 1 },
      { name: '橙', color: '#FF9F43', emoji: '🟠', value: 2 },
      { name: '黄', color: '#FFE66D', emoji: '🟡', value: 3 },
      { name: '绿', color: '#1DD1A1', emoji: '🟢', value: 4 },
      { name: '蓝', color: '#54A0FF', emoji: '🔵', value: 5 },
      { name: '紫', color: '#A29BFE', emoji: '🟣', value: 6 },
      { name: '粉', color: '#FD79A8', emoji: '💗', value: 7 },
      { name: '彩', color: 'linear-gradient', emoji: '🌈', value: 8 },  // 终极彩虹色
    ];
    
    this.init();
  }
  
  init() {
    this.loadBestScore();
    this.initGrid();
    this.spawnBubble();
    this.spawnBubble();
    this.bindEvents();
    this.renderLoop();
  }
  
  loadBestScore() {
    try {
      const data = wx.getStorageSync('colorBubble_bestScore');
      if (data !== '') this.bestScore = parseInt(data) || 0;
    } catch (e) {}
  }
  
  saveBestScore() {
    try {
      wx.setStorageSync('colorBubble_bestScore', this.bestScore.toString());
    } catch (e) {}
  }
  
  initGrid() {
    this.grid = [];
    for (let row = 0; row < this.gridSize; row++) {
      this.grid[row] = [];
      for (let col = 0; col < this.gridSize; col++) {
        this.grid[row][col] = null;
      }
    }
  }
  
  spawnBubble() {
    const emptyCells = [];
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        if (!this.grid[row][col]) {
          emptyCells.push({ row, col });
        }
      }
    }
    
    if (emptyCells.length === 0) return;
    
    const { row, col } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    // 90%生成1级(红)，10%生成2级(橙)
    const level = Math.random() < 0.9 ? 0 : 1;
    this.grid[row][col] = { ...this.colorLevels[level], level };
  }
  
  bindEvents() {
    let startX, startY;
    
    wx.onTouchStart((e) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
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
  
  move(direction) {
    const prevGrid = JSON.stringify(this.grid);
    let scoreAdded = 0;
    
    switch (direction) {
      case 'left': scoreAdded = this.moveLeft(); break;
      case 'right': scoreAdded = this.moveRight(); break;
      case 'up': scoreAdded = this.moveUp(); break;
      case 'down': scoreAdded = this.moveDown(); break;
    }
    
    if (JSON.stringify(this.grid) !== prevGrid) {
      this.score += scoreAdded;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.saveBestScore();
      }
      this.spawnBubble();
      
      if (this.checkGameOver()) {
        this.gameState = 'gameover';
      }
    }
  }
  
  moveLeft() {
    let scoreAdded = 0;
    
    for (let row = 0; row < this.gridSize; row++) {
      let line = this.grid[row].filter(cell => cell !== null);
      
      for (let i = 0; i < line.length - 1; i++) {
        if (line[i].level === line[i + 1].level && line[i].level < this.colorLevels.length - 1) {
          // 合成下一级颜色
          const newLevel = line[i].level + 1;
          line[i] = { ...this.colorLevels[newLevel], level: newLevel };
          scoreAdded += newLevel * 10;
          line.splice(i + 1, 1);
        }
      }
      
      while (line.length < this.gridSize) line.push(null);
      this.grid[row] = line;
    }
    
    return scoreAdded;
  }
  
  moveRight() {
    let scoreAdded = 0;
    
    for (let row = 0; row < this.gridSize; row++) {
      let line = this.grid[row].filter(cell => cell !== null);
      
      for (let i = line.length - 1; i > 0; i--) {
        if (line[i].level === line[i - 1].level && line[i].level < this.colorLevels.length - 1) {
          const newLevel = line[i].level + 1;
          line[i] = { ...this.colorLevels[newLevel], level: newLevel };
          scoreAdded += newLevel * 10;
          line.splice(i - 1, 1);
          i--;
        }
      }
      
      while (line.length < this.gridSize) line.unshift(null);
      this.grid[row] = line;
    }
    
    return scoreAdded;
  }
  
  moveUp() {
    let scoreAdded = 0;
    
    for (let col = 0; col < this.gridSize; col++) {
      let line = [];
      for (let row = 0; row < this.gridSize; row++) {
        if (this.grid[row][col]) line.push(this.grid[row][col]);
      }
      
      for (let i = 0; i < line.length - 1; i++) {
        if (line[i].level === line[i + 1].level && line[i].level < this.colorLevels.length - 1) {
          const newLevel = line[i].level + 1;
          line[i] = { ...this.colorLevels[newLevel], level: newLevel };
          scoreAdded += newLevel * 10;
          line.splice(i + 1, 1);
        }
      }
      
      while (line.length < this.gridSize) line.push(null);
      for (let row = 0; row < this.gridSize; row++) {
        this.grid[row][col] = line[row];
      }
    }
    
    return scoreAdded;
  }
  
  moveDown() {
    let scoreAdded = 0;
    
    for (let col = 0; col < this.gridSize; col++) {
      let line = [];
      for (let row = 0; row < this.gridSize; row++) {
        if (this.grid[row][col]) line.push(this.grid[row][col]);
      }
      
      for (let i = line.length - 1; i > 0; i--) {
        if (line[i].level === line[i - 1].level && line[i].level < this.colorLevels.length - 1) {
          const newLevel = line[i].level + 1;
          line[i] = { ...this.colorLevels[newLevel], level: newLevel };
          scoreAdded += newLevel * 10;
          line.splice(i - 1, 1);
          i--;
        }
      }
      
      while (line.length < this.gridSize) line.unshift(null);
      for (let row = 0; row < this.gridSize; row++) {
        this.grid[row][col] = line[row];
      }
    }
    
    return scoreAdded;
  }
  
  checkGameOver() {
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        if (!this.grid[row][col]) return false;
      }
    }
    
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        const current = this.grid[row][col];
        if (col < this.gridSize - 1 && this.grid[row][col + 1]?.level === current.level) return false;
        if (row < this.gridSize - 1 && this.grid[row + 1][col]?.level === current.level) return false;
      }
    }
    
    return true;
  }
  
  // ==================== 渲染 ====================
  renderLoop() {
    this.render();
    requestAnimationFrame(() => this.renderLoop());
  }
  
  render() {
    const ctx = this.ctx;
    
    // 背景
    ctx.fillStyle = '#E8F4F8';
    ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
    
    // 标题
    ctx.fillStyle = '#2D3436';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🌈 泡泡合成', this.canvasWidth / 2, 40);
    
    // 分数
    this.renderScore(ctx);
    
    // 网格背景
    ctx.fillStyle = '#74B9FF';
    this.roundRect(ctx, this.gridX, this.gridY, this.gridWidth, this.gridWidth, 10);
    
    // 绘制泡泡
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        const bubble = this.grid[row][col];
        const x = this.gridX + this.cellGap + col * (this.cellSize + this.cellGap);
        const y = this.gridY + this.cellGap + row * (this.cellSize + this.cellGap);
        
        // 空白格背景
        if (!bubble) {
          ctx.fillStyle = 'rgba(255,255,255,0.3)';
          this.roundRect(ctx, x, y, this.cellSize, this.cellSize, 35);
          continue;
        }
        
        // 绘制彩色泡泡
        this.drawBubble(ctx, x, y, bubble);
      }
    }
    
    // 游戏结束
    if (this.gameState === 'gameover') {
      this.renderGameOver(ctx);
    }
  }
  
  drawBubble(ctx, x, y, bubble) {
    const centerX = x + this.cellSize / 2;
    const centerY = y + this.cellSize / 2;
    const radius = this.cellSize / 2 - 4;
    
    // 泡泡阴影
    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    
    // 彩虹色特殊处理
    if (bubble.level === 7) {
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
      gradient.addColorStop(0, '#FF6B6B');
      gradient.addColorStop(0.17, '#FFE66D');
      gradient.addColorStop(0.33, '#1DD1A1');
      gradient.addColorStop(0.5, '#54A0FF');
      gradient.addColorStop(0.67, '#A29BFE');
      gradient.addColorStop(1, '#FD79A8');
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = bubble.color;
    }
    
    // 绘制圆形泡泡
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();
    
    // 重置阴影
    ctx.shadowColor = 'transparent';
    
    // 高光效果
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.ellipse(centerX - radius * 0.3, centerY - radius * 0.3, radius * 0.25, radius * 0.15, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Emoji图标
    ctx.font = '28px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bubble.emoji, centerX, centerY);
  }
  
  renderScore(ctx) {
    const panelY = 65;
    const panelWidth = 100;
    
    // 当前分数
    ctx.fillStyle = '#74B9FF';
    this.roundRect(ctx, this.canvasWidth / 2 - panelWidth - 5, panelY, panelWidth, 45, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('分数', this.canvasWidth / 2 - panelWidth / 2 - 5, panelY + 15);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(this.score, this.canvasWidth / 2 - panelWidth / 2 - 5, panelY + 35);
    
    // 最高分
    ctx.fillStyle = '#74B9FF';
    this.roundRect(ctx, this.canvasWidth / 2 + 5, panelY, panelWidth, 45, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '11px Arial';
    ctx.fillText('最高分', this.canvasWidth / 2 + panelWidth / 2 + 5, panelY + 15);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(this.bestScore, this.canvasWidth / 2 + panelWidth / 2 + 5, panelY + 35);
  }
  
  renderGameOver(ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
    
    ctx.fillStyle = '#2D3436';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('游戏结束!', this.canvasWidth / 2, this.canvasHeight / 2 - 40);
    
    ctx.font = '20px Arial';
    ctx.fillText(`得分: ${this.score}`, this.canvasWidth / 2, this.canvasHeight / 2);
    
    // 按钮
    const btnWidth = 140;
    const btnHeight = 45;
    const btnX = (this.canvasWidth - btnWidth) / 2;
    const btnY = this.canvasHeight / 2 + 40;
    
    ctx.fillStyle = '#1DD1A1';
    this.roundRect(ctx, btnX, btnY, btnWidth, btnHeight, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial';
    ctx.fillText('再玩一次', this.canvasWidth / 2, btnY + btnHeight / 2 + 5);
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
 * 1. 将此文件保存为 js/color-bubble.js
 * 2. 在 game.js 中导入并实例化：
 *    import ColorBubbleGame from './js/color-bubble.js';
 *    new ColorBubbleGame();
 */
