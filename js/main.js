/**
 * 文明火种：卡尔达舍夫进化 - 主游戏逻辑
 * 宇宙文明版的物理合成游戏
 */

import PhysicsEngine from './physics-engine.js';
import SpaceBackground from './runtime/space-background.js';
import AudioManager, { createGameSounds } from './audio-final.js';
import RogueSystem from './rogue-system.js';
import QuantumBackup from './quantum-backup.js';
import PredatorSystem from './predator-system.js';
import AdSystem, { initShareMenu } from './ad-system.js';

export default class Main {
  constructor() {
    // 画布设置
    this.canvas = wx.createCanvas();
    this.ctx = this.canvas.getContext('2d');
    this.width = this.canvas.width;
    this.height = this.canvas.height;

    // 卡尔达舍夫文明等级配置
    this.civilizationLevels = [
      { level: 1, name: '陨石', color: '#4A4A4A', radius: 15, glow: 0 },
      { level: 2, name: '行星胚胎', color: '#5A6A7A', radius: 20, glow: 5 },
      { level: 3, name: 'I型文明', color: '#2196F3', radius: 25, glow: 10 },      // 行星文明
      { level: 4, name: '星际前哨', color: '#03A9F4', radius: 30, glow: 15 },
      { level: 5, name: 'II型文明', color: '#FF9800', radius: 35, glow: 20 },     // 恒星文明
      { level: 6, name: '戴森球', color: '#FF5722', radius: 40, glow: 25 },
      { level: 7, name: '星团文明', color: '#9C27B0', radius: 45, glow: 30 },
      { level: 8, name: 'III型文明', color: '#E91E63', radius: 50, glow: 35 },    // 星系文明
      { level: 9, name: '超星系', color: '#673AB7', radius: 55, glow: 40 },
      { level: 10, name: '宇宙主宰', color: '#FFD700', radius: 60, glow: 50 }     // 奇点预备
    ];

    // 游戏状态
    this.state = 'start';  // start | playing | paused | gameover | choosing_buff | inheritance
    this.score = 0;
    this.highScore = 0;
    this.gameTime = 0;  // 游戏时间（帧数）
    this.maxMergedLevel = 1;  // 本局最高合成等级

    // 从本地存储读取最高分
    try {
      this.highScore = wx.getStorageSync('civilization_highscore') || 0;
    } catch (e) {}

    // 游戏区域设置
    this.dropZoneHeight = 120;  // 顶部投放区高度
    this.gameArea = {
      top: this.dropZoneHeight,
      left: 15,
      right: this.width - 15,
      bottom: this.height - 15
    };

    // 物理引擎
    this.physics = new PhysicsEngine({
      left: this.gameArea.left,
      right: this.gameArea.right,
      top: this.gameArea.top,
      bottom: this.gameArea.bottom
    });

    // 星空背景
    this.background = new SpaceBackground(this.width, this.height);

    // 音频管理
    this.audio = new AudioManager();
    this.sounds = createGameSounds(this.audio);

    // Roguelite系统
    this.rogue = new RogueSystem();

    // 量子备份系统
    this.quantumBackup = new QuantumBackup();
    this.permanentEffects = this.quantumBackup.getPermanentEffects();

    // 掠食者系统
    this.predators = new PredatorSystem(this.width, this.height, this.gameArea);

    // 广告系统
    this.adSystem = new AdSystem();
    this.hasRevived = false;  // 本局是否已复活过

    // 初始化分享
    initShareMenu();

    // 投放控制
    this.dragX = this.width / 2;
    this.isDragging = false;
    this.draggingLevel = this.permanentEffects.startLevel;  // 当前投放的文明等级
    this.previewLevel = this.generateNextLevel();   // 下一个投放的文明等级
    this.previewList = [];  // 多预览支持

    // 特效
    this.mergeEffects = [];  // 合成特效
    this.scoreFloats = [];   // 飘分动画
    this.ascensionEffect = null;  // 飞升特效

    // 绑定事件
    this.bindEvents();

    // 启动游戏循环
    this.loop();
  }

  /**
   * 绑定触摸事件
   */
  bindEvents() {
    // 触摸开始
    wx.onTouchStart((e) => {
      if (this.state === 'choosing_buff') {
        // Buff选择界面触摸
        const touch = e.touches[0];
        const buff = this.rogue.handleTouch(touch.clientX, touch.clientY);
        if (buff) {
          this.onBuffSelected(buff);
        }
        return;
      }

      if (this.state === 'inheritance') {
        // 继承选择界面触摸
        const touch = e.touches[0];
        if (this.quantumBackup.handleInheritanceTouch(touch.clientX, touch.clientY)) {
          // 找到点击的区域，执行回调
          const rect = this.quantumBackup._inheritanceRects.find(r =>
            touch.clientX >= r.x && touch.clientX <= r.x + r.width &&
            touch.clientY >= r.y && touch.clientY <= r.y + r.height
          );
          if (rect) {
            const choice = this.inheritanceChoices[rect.index];
            this.onInheritanceSelected(choice);
          }
        }
        return;
      }

      if (this.state === 'gameover') {
        // 游戏结束界面触摸 - 检测复活按钮
        const touch = e.touches[0];
        if (this._reviveButtonRect && !this.hasRevived) {
          const rect = this._reviveButtonRect;
          if (touch.clientX >= rect.x && touch.clientX <= rect.x + rect.width &&
              touch.clientY >= rect.y && touch.clientY <= rect.y + rect.height) {
            this.revive();
            return;
          }
        }
        return;
      }

      if (this.state !== 'playing') return;

      const touch = e.touches[0];
      if (touch.clientY < this.dropZoneHeight) {
        this.isDragging = true;
        this.updateDragPosition(touch.clientX);
      }
    });

    // 触摸移动
    wx.onTouchMove((e) => {
      if (!this.isDragging || this.state !== 'playing') return;

      const touch = e.touches[0];
      this.updateDragPosition(touch.clientX);
    });

    // 触摸结束
    wx.onTouchEnd((e) => {
      if (!this.isDragging || this.state !== 'playing') return;

      this.spawnCivilization();
      this.isDragging = false;
    });
  }

  /**
   * 更新拖动位置（带边界限制和磁性吸附预览）
   */
  updateDragPosition(x) {
    // 基础边界限制
    const minX = this.gameArea.left + 25;
    const maxX = this.gameArea.right - 25;
    this.dragX = Math.max(minX, Math.min(maxX, x));

    // 磁性吸附预览
    const levelData = this.civilizationLevels[this.draggingLevel - 1];
    const previewBody = {
      x: this.dragX,
      y: this.dropZoneHeight / 2,
      radius: levelData.radius * this.getSizeScale()
    };

    // 应用磁性吸附预览
    const magneticMultiplier = this.getMagneticMultiplier();
    this.physics.magneticRange = 35 * magneticMultiplier;
    this.physics.applyMagneticSnap(previewBody, -1);
    this.dragX = previewBody.x;
  }

  /**
   * 获取尺寸缩放（受Buff影响）
   */
  getSizeScale() {
    const effects = this.rogue.getCombinedEffects();
    return effects.sizeScale;
  }

  /**
   * 获取磁力倍率（受永久升级影响）
   */
  getMagneticMultiplier() {
    const buffEffects = this.rogue.getCombinedEffects();
    return buffEffects.magneticRange * (1 + this.permanentEffects.magnetic);
  }

  /**
   * 投放文明球
   */
  spawnCivilization() {
    const sizeScale = this.getSizeScale();
    const levelData = this.civilizationLevels[this.draggingLevel - 1];

    // 应用曲率驱动效果
    let spawnY = this.dropZoneHeight / 2;
    const effects = this.rogue.getCombinedEffects();
    if (effects.teleport) {
      // 瞬移到底部上方一点
      const bodies = this.physics.getBodies();
      let lowestY = this.gameArea.top;
      for (const b of bodies) {
        if (b.y - b.radius < lowestY + levelData.radius * 2) {
          lowestY = Math.max(lowestY, b.y - b.radius - levelData.radius * sizeScale * 2 - 5);
        }
      }
      spawnY = Math.max(lowestY, this.gameArea.top);
    }

    // 在拖拽位置创建文明球
    const body = this.physics.createBody(
      this.dragX,
      spawnY,
      this.draggingLevel,
      levelData.radius * sizeScale
    );

    // 应用重力调整
    const gravityMultiplier = effects.gravity * (1 - this.permanentEffects.gravity);
    this.physics.gravity.y = 0.5 * gravityMultiplier;

    // 播放音效
    this.sounds.spawn();

    // 切换到预览的等级作为下一个投放
    this.draggingLevel = this.previewLevel;
    // 生成新的预览列表
    this.updatePreviewList();

    // 重置拖拽位置
    this.dragX = this.width / 2;
  }

  /**
   * 更新预览列表
   */
  updatePreviewList() {
    const effects = this.rogue.getCombinedEffects();
    const previewCount = Math.max(effects.previewCount, this.permanentEffects.vision);

    this.previewLevel = this.previewList.shift() || this.generateNextLevel();

    // 补充预览列表
    while (this.previewList.length < previewCount - 1) {
      this.previewList.push(this.generateNextLevel());
    }
  }

  /**
   * 生成下一个投放的文明等级
   */
  generateNextLevel() {
    // 受永久升级影响，初始投放等级更高
    const minLevel = Math.min(1 + this.permanentEffects.startLevel - 1, 3);

    const rand = Math.random();
    if (rand < 0.6) return Math.max(1, minLevel);      // 60% 基础等级
    if (rand < 0.85) return Math.max(2, minLevel + 1); // 25% +1级
    return Math.max(3, minLevel + 2);                  // 15% +2级
  }

  /**
   * 开始游戏
   */
  startGame() {
    this.state = 'playing';
    this.score = 0;
    this.gameTime = 0;
    this.maxMergedLevel = 1;
    this.physics.clear();
    this.mergeEffects = [];
    this.scoreFloats = [];
    this.ascensionEffect = null;

    // 重置系统
    this.rogue.reset();
    this.predators.reset();
    this.previewList = [];

    // 重新加载永久效果
    this.permanentEffects = this.quantumBackup.getPermanentEffects();

    // 重置投放
    this.draggingLevel = this.permanentEffects.startLevel;
    this.updatePreviewList();
    this.dragX = this.width / 2;

    // 重置复活状态
    this.hasRevived = false;

    // 显示横幅广告
    this.adSystem.showBannerAd();

    // 播放背景音乐
    this.audio.playBGM();
    this.sounds.start();
  }

  /**
   * 游戏结束
   */
  gameOver() {
    this.state = 'gameover';
    this.sounds.gameover();

    // 更新最高分
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        wx.setStorageSync('civilization_highscore', this.highScore);
      } catch (e) {}
      this.sounds.record();
    }

    // 检查飞升
    const ascensionResult = this.quantumBackup.checkAscension(this.maxMergedLevel);
    if (ascensionResult.isNewAscension) {
      this.showAscensionEffect(ascensionResult);
    }

    // 生成继承选项
    this.inheritanceChoices = this.quantumBackup.onDeath({
      score: this.score,
      maxMergedLevel: this.maxMergedLevel
    });

    // 暂停音乐
    this.audio.pauseBGM();

    // 延迟显示继承界面
    setTimeout(() => {
      this.state = 'inheritance';
    }, 1500);
  }

  /**
   * 显示飞升特效
   */
  showAscensionEffect(result) {
    this.ascensionEffect = {
      phase: 0,
      reward: result.reward,
      duration: 180  // 3秒
    };
  }

  /**
   * Buff选择回调
   */
  onBuffSelected(buff) {
    this.state = 'playing';
    // 播放获得Buff音效
    this.sounds.merge();
  }

  /**
   * 继承选择回调
   */
  onInheritanceSelected(choice) {
    this.quantumBackup.saveUpgrade(choice);
    this.permanentEffects = this.quantumBackup.getPermanentEffects();
    this.state = 'gameover';  // 回到游戏结束界面等待重新开始
  }

  /**
   * 复活功能
   */
  revive() {
    if (this.hasRevived) {
      // 已经复活过一次了
      wx.showToast({
        title: '每局只能复活一次',
        icon: 'none'
      });
      return;
    }

    this.adSystem.showReviveAd(
      // 成功观看广告
      () => {
        this.hasRevived = true;
        this.state = 'playing';

        // 清除顶部的威胁
        const bodies = this.physics.getBodies();
        const threatThreshold = this.gameArea.top + 50;

        // 移除靠近顶部的掠食者
        this.predators.predators = this.predators.predators.filter(
          p => p.y > threatThreshold + 100
        );

        // 给所有文明球一点"推力"让它们下沉
        for (const body of bodies) {
          if (body.y < this.gameArea.top + 100) {
            body.vy += 5;
          }
        }

        // 播放音效
        this.sounds.start();
        this.audio.resumeBGM();

        wx.showToast({
          title: '文明延续！',
          icon: 'success'
        });
      },
      // 跳过广告
      () => {
        wx.showToast({
          title: '未观看完整广告',
          icon: 'none'
        });
      },
      // 广告错误
      (err) => {
        console.error('广告播放失败:', err);
        wx.showToast({
          title: '广告加载失败',
          icon: 'none'
        });
      }
    );
  }

  /**
   * 添加合成特效
   */
  addMergeEffect(x, y, level) {
    const levelData = this.civilizationLevels[level - 1];

    // 光晕特效
    this.mergeEffects.push({
      x, y,
      radius: levelData.radius,
      color: levelData.color,
      life: 1.0,
      maxLife: 1.0,
      scale: 1.5
    });

    // 计算分数（受Buff和永久升级影响）
    const effects = this.rogue.getCombinedEffects();
    let points = level * 10;
    points *= effects.scoreBonus;
    points *= effects.scoreMultiplier;
    points *= (1 + this.permanentEffects.scoreBonus);
    points = Math.floor(points);

    this.score += points;
    this.addScoreFloat(x, y, points);

    // 更新最高合成等级
    if (level > this.maxMergedLevel) {
      this.maxMergedLevel = level;
    }

    // 播放音效
    this.sounds.merge();

    // 触发Buff选择
    const choices = this.rogue.onMerge(level);
    if (choices) {
      this.state = 'choosing_buff';
    }
  }

  /**
   * 添加飘分动画
   */
  addScoreFloat(x, y, score) {
    this.scoreFloats.push({
      x, y,
      score,
      life: 1.0,
      vy: -2,
      scale: 1
    });
  }

  /**
   * 更新特效
   */
  updateEffects() {
    // 更新合成特效
    this.mergeEffects = this.mergeEffects.filter(e => {
      e.life -= 0.05;
      e.scale = 1.0 + (1.0 - e.life) * 0.5;
      return e.life > 0;
    });

    // 更新飘分
    this.scoreFloats = this.scoreFloats.filter(s => {
      s.y += s.vy;
      s.life -= 0.02;
      s.scale = 1.0 + (1.0 - s.life) * 0.3;
      return s.life > 0;
    });

    // 更新飞升特效
    if (this.ascensionEffect) {
      this.ascensionEffect.phase++;
      if (this.ascensionEffect.phase >= this.ascensionEffect.duration) {
        this.ascensionEffect = null;
      }
    }
  }

  /**
   * 游戏主循环
   */
  loop() {
    const frame = () => {
      this.update();
      this.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /**
   * 更新游戏状态
   */
  update() {
    // 更新星空背景
    this.background.update();

    if (this.state === 'playing') {
      this.gameTime++;

      // 更新物理（受时间膨胀Buff影响）
      const effects = this.rogue.getCombinedEffects();
      const timeScale = effects.timeScale;

      if (timeScale >= 1 || this.gameTime % Math.ceil(1 / timeScale) === 0) {
        const result = this.physics.step();

        // 处理新合成的球
        const newBodies = this.physics.getNewMergeBodies();
        for (const body of newBodies) {
          // 应用共生协议Buff
          if (effects.mergeBonus > 0) {
            body.level += effects.mergeBonus;
          }
          this.addMergeEffect(body.mergePosition.x, body.mergePosition.y, body.level);
        }
        this.physics.clearMergeMarks();

        // 检测游戏结束
        if (result.gameOver) {
          this.gameOver();
        }
      }

      // 更新掠食者
      const bodies = this.physics.getBodies();
      this.predators.update(bodies, this.gameTime);

      // 检测掠食者交互
      const interactions = this.predators.checkInteractions(bodies);
      for (const interaction of interactions) {
        if (interaction.type === 'eat') {
          // 掠食者吞噬了文明球
          const bodyIndex = bodies.findIndex(b => b.id === interaction.civilization.id);
          if (bodyIndex > -1) {
            bodies.splice(bodyIndex, 1);
          }
        } else if (interaction.type === 'counter') {
          // 反杀掠食者，获得分数
          this.score += interaction.predator.level * 20;
          this.addScoreFloat(interaction.predator.x, interaction.predator.y, interaction.predator.level * 20);
        }
      }
    }

    // 更新特效
    this.updateEffects();
  }

  /**
   * 渲染游戏
   */
  render() {
    const ctx = this.ctx;

    // 1. 渲染背景
    this.background.render(ctx);

    switch (this.state) {
      case 'start':
        this.renderStart(ctx);
        break;
      case 'playing':
      case 'paused':
        this.renderGame(ctx);
        break;
      case 'choosing_buff':
        this.renderGame(ctx);
        this.rogue.renderChoices(ctx, this.width, this.height, (buff) => this.onBuffSelected(buff));
        break;
      case 'inheritance':
        this.renderGame(ctx);
        this.quantumBackup.renderInheritanceUI(
          ctx, this.width, this.height,
          this.inheritanceChoices,
          (choice) => this.onInheritanceSelected(choice)
        );
        break;
      case 'gameover':
        this.renderGame(ctx);
        this.renderGameOver(ctx);
        break;
    }
  }

  /**
   * 渲染开始界面
   */
  renderStart(ctx) {
    // 标题
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 发光效果
    ctx.save();
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#2196F3';
    ctx.fillText('文明火种', this.width / 2, this.height / 2 - 80);

    ctx.font = '24px Arial';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#FF9800';
    ctx.fillText('卡尔达舍夫进化', this.width / 2, this.height / 2 - 40);
    ctx.restore();

    // 副标题
    ctx.fillStyle = '#AAAAAA';
    ctx.font = '14px Arial';
    ctx.fillText('拖拽投放 • 相同合成 • 文明进化', this.width / 2, this.height / 2 - 5);

    // 显示遗产状态
    this.quantumBackup.renderLegacyStatus(ctx, this.width / 2 - 100, this.height / 2 + 20);

    // 开始按钮
    const btnY = this.height / 2 + 80;
    this.renderButton(ctx, '开始进化', this.width / 2, btnY, () => {
      this.startGame();
    });

    // 最高分
    if (this.highScore > 0) {
      ctx.font = '16px Arial';
      ctx.fillStyle = '#FFD700';
      ctx.fillText(`历史最高分: ${this.highScore}`, this.width / 2, this.height / 2 + 135);
    }

    // 游戏说明
    ctx.fillStyle = '#666666';
    ctx.font = '11px Arial';
    ctx.fillText('小心红色掠食者 • 吞噬遗迹获得祝福', this.width / 2, this.height - 30);
  }

  /**
   * 渲染游戏界面
   */
  renderGame(ctx) {
    // 1. 渲染投放区提示线
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, this.dropZoneHeight);
    ctx.lineTo(this.width, this.dropZoneHeight);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. 渲染所有文明球
    const bodies = this.physics.getBodies();
    for (const body of bodies) {
      this.renderCivilization(ctx, body);
    }

    // 3. 渲染掠食者
    this.predators.render(ctx);

    // 4. 渲染正在拖动的文明球预览
    if (this.state === 'playing' && this.isDragging) {
      const levelData = this.civilizationLevels[this.draggingLevel - 1];
      this.renderCivilizationPreview(ctx, this.dragX, this.dropZoneHeight / 2, levelData);
    }

    // 5. 渲染预览列表（右上角）
    this.renderPreviewList(ctx);

    // 6. 渲染活跃Buff
    this.renderActiveBuffs(ctx);

    // 7. 渲染合成特效
    this.renderMergeEffects(ctx);

    // 8. 渲染飘分
    this.renderScoreFloats(ctx);

    // 9. 渲染分数
    this.renderScore(ctx);

    // 10. 渲染飞升特效
    if (this.ascensionEffect) {
      this.renderAscensionEffect(ctx);
    }
  }

  /**
   * 渲染文明球
   */
  renderCivilization(ctx, body) {
    const levelData = this.civilizationLevels[body.level - 1];
    if (!levelData) return;

    const x = body.x;
    const y = body.y;
    const r = body.radius;

    ctx.save();

    // 发光效果
    if (levelData.glow > 0) {
      ctx.shadowBlur = levelData.glow + Math.sin(body.glowPhase) * 5;
      ctx.shadowColor = levelData.color;
    }

    // 绘制球体主体（渐变）
    const grad = ctx.createRadialGradient(
      x - r * 0.3, y - r * 0.3, 0,
      x, y, r
    );
    grad.addColorStop(0, this.lightenColor(levelData.color, 40));
    grad.addColorStop(0.5, levelData.color);
    grad.addColorStop(1, this.darkenColor(levelData.color, 20));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    // 绘制光环（II型及以上）
    if (body.level >= 5) {
      ctx.strokeStyle = levelData.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.5 + Math.sin(body.glowPhase) * 0.3;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.3 + Math.sin(body.glowPhase * 2) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 绘制行星环（特定等级）
    if (body.level === 3 || body.level === 6 || body.level === 8) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(body.glowPhase * 0.5);
      ctx.scale(1, 0.3);

      ctx.strokeStyle = levelData.color;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    // 绘制等级文字
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${Math.max(10, r * 0.4)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (body.level >= 10) {
      ctx.fillText('∞', x, y);
    } else {
      ctx.fillText(body.level.toString(), x, y - 2);
    }

    // 绘制名称（小字）
    if (r > 20) {
      ctx.font = `${Math.max(8, r * 0.2)}px Arial`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.fillText(levelData.name, x, y + r * 0.4);
    }

    ctx.restore();
  }

  /**
   * 渲染拖动中的文明球预览
   */
  renderCivilizationPreview(ctx, x, y, levelData) {
    const sizeScale = this.getSizeScale();
    const r = levelData.radius * sizeScale;

    ctx.save();
    ctx.globalAlpha = 0.7;

    // 垂直投放线
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, this.dropZoneHeight);
    ctx.stroke();
    ctx.setLineDash([]);

    // 绘制预览球
    ctx.shadowBlur = levelData.glow;
    ctx.shadowColor = levelData.color;

    const grad = ctx.createRadialGradient(
      x - r * 0.3, y - r * 0.3, 0,
      x, y, r
    );
    grad.addColorStop(0, this.lightenColor(levelData.color, 40));
    grad.addColorStop(0.5, levelData.color);
    grad.addColorStop(1, this.darkenColor(levelData.color, 20));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // 文字
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${Math.max(10, r * 0.4)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(levelData.level.toString(), x, y - 2);

    ctx.restore();
  }

  /**
   * 渲染预览列表
   */
  renderPreviewList(ctx) {
    const x = this.width - 50;
    let y = 25;

    const effects = this.rogue.getCombinedEffects();
    const visionCount = Math.max(effects.previewCount, this.permanentEffects.vision);

    // 标题
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('预览', x, y - 5);

    // 当前投放
    const currentData = this.civilizationLevels[this.draggingLevel - 1];
    this.renderSmallPreview(ctx, x, y + 15, currentData, 0.8, true);

    // 后续预览
    for (let i = 0; i < Math.min(visionCount - 1, this.previewList.length); i++) {
      const level = this.previewList[i];
      const levelData = this.civilizationLevels[level - 1];
      this.renderSmallPreview(ctx, x, y + 45 + i * 25, levelData, 0.5, false);
    }
  }

  /**
   * 渲染小预览球
   */
  renderSmallPreview(ctx, x, y, levelData, scale, isCurrent) {
    const r = levelData.radius * scale;

    ctx.save();

    if (isCurrent) {
      ctx.shadowBlur = levelData.glow * 0.5;
      ctx.shadowColor = levelData.color;
    }

    ctx.fillStyle = levelData.color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `${isCurrent ? 12 : 9}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(levelData.level.toString(), x, y);

    ctx.restore();
  }

  /**
   * 渲染活跃Buff
   */
  renderActiveBuffs(ctx) {
    const buffs = this.rogue.activeBuffs;
    if (buffs.length === 0) return;

    const text = buffs.map(b => b.icon).join(' ');

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(this.width - 120, this.dropZoneHeight - 25, 110, 20);

    ctx.fillStyle = '#FFD700';
    ctx.font = '14px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(text, this.width - 15, this.dropZoneHeight - 11);
    ctx.restore();
  }

  /**
   * 渲染合成特效
   */
  renderMergeEffects(ctx) {
    for (const effect of this.mergeEffects) {
      const progress = 1 - effect.life / effect.maxLife;

      ctx.save();
      ctx.globalAlpha = effect.life;

      // 扩散光环
      ctx.strokeStyle = effect.color;
      ctx.lineWidth = 3 * effect.life;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, effect.radius * effect.scale, 0, Math.PI * 2);
      ctx.stroke();

      // 内部闪光
      ctx.fillStyle = effect.color;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, effect.radius * 0.5 * effect.life, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  /**
   * 渲染飘分
   */
  renderScoreFloats(ctx) {
    for (const float of this.scoreFloats) {
      ctx.save();
      ctx.globalAlpha = float.life;
      ctx.fillStyle = '#FFD700';
      ctx.font = `bold ${14 * float.scale}px Arial`;
      ctx.textAlign = 'center';
      ctx.fillText(`+${float.score}`, float.x, float.y);
      ctx.restore();
    }
  }

  /**
   * 渲染分数
   */
  renderScore(ctx) {
    // 分数面板背景
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(10, 10, 110, 60);

    // 当前分数
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '11px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('文明指数', 15, 25);

    ctx.font = 'bold 20px Arial';
    ctx.fillStyle = '#FFD700';
    ctx.fillText(this.score.toString(), 15, 48);

    // 当前最高等级
    if (this.maxMergedLevel > 1) {
      ctx.fillStyle = '#AAAAAA';
      ctx.font = '10px Arial';
      const levelData = this.civilizationLevels[this.maxMergedLevel - 1];
      ctx.fillText(`最高: ${levelData.name}`, 15, 62);
    }
  }

  /**
   * 渲染飞升特效
   */
  renderAscensionEffect(ctx) {
    const effect = this.ascensionEffect;
    const progress = effect.phase / effect.duration;
    const centerX = this.width / 2;
    const centerY = this.height / 2;

    ctx.save();

    // 背景变暗
    ctx.fillStyle = `rgba(0, 0, 0, ${progress * 0.5})`;
    ctx.fillRect(0, 0, this.width, this.height);

    // 奇点效果
    const ringRadius = 50 + progress * 100;
    const alpha = 1 - progress;

    const grad = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, ringRadius);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.5, `rgba(255, 215, 0, ${alpha * 0.8})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
    ctx.fill();

    // 文字
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#FFD700';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(effect.reward.name, centerX, centerY - 30);

    ctx.font = '14px Arial';
    ctx.fillText(effect.reward.desc, centerX, centerY + 10);

    ctx.restore();
  }

  /**
   * 渲染游戏结束界面
   */
  renderGameOver(ctx) {
    // 半透明遮罩
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, this.width, this.height);

    // 标题
    ctx.fillStyle = '#FF6B6B';
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('文明覆灭', this.width / 2, this.height / 2 - 100);

    // 本局统计
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '16px Arial';
    ctx.fillText(`最终得分: ${this.score}`, this.width / 2, this.height / 2 - 60);

    const levelData = this.civilizationLevels[this.maxMergedLevel - 1];
    ctx.fillStyle = '#AAAAAA';
    ctx.font = '14px Arial';
    ctx.fillText(`最高文明: ${levelData.name} (${this.maxMergedLevel}级)`, this.width / 2, this.height / 2 - 35);

    // 最高分标记
    if (this.score >= this.highScore) {
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 16px Arial';
      ctx.fillText('★ 新纪录 ★', this.width / 2, this.height / 2 - 5);
    }

    // 复活按钮（如果还没复活过）
    if (!this.hasRevived) {
      this.renderReviveButton(ctx, this.width / 2, this.height / 2 + 40);

      // 重新开始按钮（在复活按钮下方）
      this.renderButton(ctx, '重启文明', this.width / 2, this.height / 2 + 100, () => {
        this.startGame();
      });
    } else {
      // 已经复活过，只显示重新开始按钮
      this.renderButton(ctx, '重启文明', this.width / 2, this.height / 2 + 60, () => {
        this.startGame();
      });
    }

    // 遗产统计
    const stats = this.quantumBackup.getStats();
    ctx.fillStyle = '#666666';
    ctx.font = '11px Arial';
    const statsY = this.hasRevived ? this.height / 2 + 145 : this.height / 2 + 145;
    ctx.fillText(`已历经 ${stats.totalRuns} 个文明轮回`, this.width / 2, statsY);
  }

  /**
   * 渲染复活按钮
   */
  renderReviveButton(ctx, x, y) {
    const btnWidth = 160;
    const btnHeight = 45;

    // 金色渐变背景
    const grad = ctx.createLinearGradient(0, y - btnHeight/2, 0, y + btnHeight/2);
    grad.addColorStop(0, '#FFD700');
    grad.addColorStop(0.5, '#FFA500');
    grad.addColorStop(1, '#FF8C00');

    ctx.fillStyle = grad;
    this.roundRect(ctx, x - btnWidth/2, y - btnHeight/2, btnWidth, btnHeight, 22);
    ctx.fill();

    // 按钮边框
    ctx.strokeStyle = '#FF6347';
    ctx.lineWidth = 2;
    this.roundRect(ctx, x - btnWidth/2, y - btnHeight/2, btnWidth, btnHeight, 22);
    ctx.stroke();

    // 按钮文字
    ctx.fillStyle = '#8B0000';
    ctx.font = 'bold 15px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📺 观看广告复活', x, y);

    // 存储按钮区域供触摸检测
    this._reviveButtonRect = {
      x: x - btnWidth/2,
      y: y - btnHeight/2,
      width: btnWidth,
      height: btnHeight
    };
  }

  /**
   * 渲染按钮
   */
  renderButton(ctx, text, x, y, onClick) {
    const btnWidth = 140;
    const btnHeight = 44;

    // 检查是否需要绑定点击（简化版，实际需要事件系统）
    if (!this._buttonCallbacks) this._buttonCallbacks = [];

    // 按钮背景
    const grad = ctx.createLinearGradient(0, y - btnHeight/2, 0, y + btnHeight/2);
    grad.addColorStop(0, '#4A90E2');
    grad.addColorStop(1, '#357ABD');

    ctx.fillStyle = grad;
    this.roundRect(ctx, x - btnWidth/2, y - btnHeight/2, btnWidth, btnHeight, 22);
    ctx.fill();

    // 按钮文字
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);

    // 发光边框
    ctx.strokeStyle = 'rgba(74, 144, 226, 0.5)';
    ctx.lineWidth = 2;
    this.roundRect(ctx, x - btnWidth/2, y - btnHeight/2, btnWidth, btnHeight, 22);
    ctx.stroke();

    // 存储回调（实际游戏中需要更好的事件处理）
    this._pendingStart = onClick;
  }

  /**
   * 绘制圆角矩形
   */
  roundRect(ctx, x, y, w, h, r) {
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
  }

  /**
   * 颜色辅助函数：变亮
   */
  lightenColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.min(255, (num >> 16) + amt);
    const G = Math.min(255, (num >> 8 & 0x00FF) + amt);
    const B = Math.min(255, (num & 0x0000FF) + amt);
    return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
  }

  /**
   * 颜色辅助函数：变暗
   */
  darkenColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.max(0, (num >> 16) - amt);
    const G = Math.max(0, (num >> 8 & 0x00FF) - amt);
    const B = Math.max(0, (num & 0x0000FF) - amt);
    return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
  }
}
