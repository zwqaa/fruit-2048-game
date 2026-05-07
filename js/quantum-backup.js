/**
 * 量子备份存档系统
 * 死亡时选择一项永久继承到下一局
 */

export default class QuantumBackup {
  constructor() {
    this.key = 'civilization_legacy';
    this.legacy = this.loadLegacy();
  }

  /**
   * 加载永久存档
   */
  loadLegacy() {
    try {
      const saved = wx.getStorageSync(this.key);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('[量子备份] 加载失败:', e);
    }

    return {
      permanentUpgrades: [],
      highestAscension: 0,
      totalPlayTime: 0,
      civilizationsEvolved: 0,
      lastRunScore: 0
    };
  }

  /**
   * 保存永久存档
   */
  saveLegacy() {
    try {
      wx.setStorageSync(this.key, JSON.stringify(this.legacy));
    } catch (e) {
      console.error('[量子备份] 保存失败:', e);
    }
  }

  /**
   * 死亡时生成继承选项
   */
  onDeath(currentRun) {
    // 根据本局表现生成不同的选项
    const choices = [];

    // 选项1: 引力记忆 - 根据本局重力调整效果
    if (currentRun.score > 100) {
      choices.push({
        id: 'gravity_memory',
        name: '引力记忆',
        desc: `永久降低重力 ${Math.min(5, Math.floor(currentRun.score / 200))}%`,
        icon: '🌌',
        effect: {
          type: 'gravity',
          value: Math.min(0.05, currentRun.score / 10000)
        }
      });
    }

    // 选项2: 视界扩展 - 增加预览数量
    choices.push({
      id: 'vision_expansion',
      name: '视界扩展',
      desc: '预览球数量+1（最高5个）',
      icon: '🔭',
      effect: {
        type: 'vision',
        value: 1,
        max: 5
      }
    });

    // 选项3: 初始优势 - 提升初始投放等级
    if (currentRun.score > 300) {
      const maxStartLevel = Math.min(3, 1 + Math.floor(currentRun.score / 1000));
      choices.push({
        id: 'initial_advantage',
        name: '初始优势',
        desc: `初始投放等级提升至 ${maxStartLevel}`,
        icon: '🚀',
        effect: {
          type: 'startLevel',
          value: maxStartLevel
        }
      });
    }

    // 选项4: 磁性强化 - 增强吸附
    if (currentRun.maxMergedLevel >= 5) {
      choices.push({
        id: 'magnetic_enhance',
        name: '磁化核心',
        desc: '磁性吸附范围+10%',
        icon: '🧲',
        effect: {
          type: 'magnetic',
          value: 0.1
        }
      });
    }

    // 选项5: 分数加成 - 如果成绩优异
    if (currentRun.score > this.legacy.lastRunScore * 1.5 && currentRun.score > 500) {
      choices.push({
        id: 'score_genius',
        name: '进化天才',
        desc: '分数获取永久+10%',
        icon: '🧠',
        effect: {
          type: 'scoreBonus',
          value: 0.1
        }
      });
    }

    // 确保至少有两个选项
    if (choices.length < 2) {
      choices.push({
        id: 'quantum_flux',
        name: '量子涨落',
        desc: '随机获得一项小型强化',
        icon: '✨',
        effect: {
          type: 'random',
          value: 0.05
        }
      });
    }

    // 更新统计数据
    this.legacy.lastRunScore = currentRun.score;
    this.legacy.civilizationsEvolved++;

    return choices;
  }

  /**
   * 保存选中的永久升级
   */
  saveUpgrade(choice) {
    // 检查是否已有同类型升级，如果有则合并
    const existing = this.legacy.permanentUpgrades.find(u => u.effect.type === choice.effect.type);

    if (existing) {
      // 合并数值
      if (choice.effect.max) {
        existing.effect.value = Math.min(choice.effect.max, existing.effect.value + choice.effect.value);
      } else {
        existing.effect.value += choice.effect.value;
      }
    } else {
      this.legacy.permanentUpgrades.push({
        id: choice.id,
        name: choice.name,
        icon: choice.icon,
        effect: choice.effect,
        acquiredAt: Date.now()
      });
    }

    this.saveLegacy();
  }

  /**
   * 获取所有永久加成的综合效果
   */
  getPermanentEffects() {
    const effects = {
      gravity: 0,
      vision: 1,
      startLevel: 1,
      magnetic: 0,
      scoreBonus: 0
    };

    for (const upgrade of this.legacy.permanentUpgrades) {
      const eff = upgrade.effect;
      switch (eff.type) {
        case 'gravity':
          effects.gravity += eff.value;
          break;
        case 'vision':
          effects.vision += eff.value;
          break;
        case 'startLevel':
          effects.startLevel = Math.max(effects.startLevel, eff.value);
          break;
        case 'magnetic':
          effects.magnetic += eff.value;
          break;
        case 'scoreBonus':
          effects.scoreBonus += eff.value;
          break;
        case 'random':
          // 随机效果平均分配
          const randomType = ['gravity', 'magnetic', 'scoreBonus'][Math.floor(Math.random() * 3)];
          effects[randomType] += eff.value;
          break;
      }
    }

    return effects;
  }

  /**
   * 检查是否达到飞升条件（达到III型文明）
   */
  checkAscension(maxLevel) {
    if (maxLevel >= 8) { // III型文明
      const ascensionLevel = Math.floor(maxLevel - 7);
      if (ascensionLevel > this.legacy.highestAscension) {
        this.legacy.highestAscension = ascensionLevel;
        this.saveLegacy();
        return {
          isNewAscension: true,
          ascensionLevel: ascensionLevel,
          reward: this.getAscensionReward(ascensionLevel)
        };
      }
    }
    return { isNewAscension: false };
  }

  /**
   * 获取飞升奖励
   */
  getAscensionReward(level) {
    const rewards = [
      { name: '奇点初现', desc: '初始文明等级永久+1', bonus: { startLevel: 1 } },
      { name: '维度跃迁', desc: '重力永久降低10%', bonus: { gravity: 0.1 } },
      { name: '宇宙觉醒', desc: '分数加成+20%', bonus: { scoreBonus: 0.2 } },
      { name: '无限轮回', desc: '所有属性小幅提升', bonus: { all: 0.05 } }
    ];

    return rewards[Math.min(level - 1, rewards.length - 1)];
  }

  /**
   * 渲染继承选择界面
   */
  renderInheritanceUI(ctx, width, height, choices, onSelect) {
    // 背景遮罩
    ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.fillRect(0, 0, width, height);

    // 量子效果标题
    ctx.save();
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#9C27B0';
    ctx.fillStyle = '#E91E63';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('量子备份', width / 2, 60);
    ctx.restore();

    // 副标题
    ctx.fillStyle = '#AAAAAA';
    ctx.font = '14px Arial';
    ctx.fillText('选择一项文明遗产，永久传承至下一轮回', width / 2, 85);

    // 渲染选项
    const cardWidth = width * 0.85;
    const cardHeight = 70;
    const startY = 120;
    const gap = 15;

    for (let i = 0; i < choices.length; i++) {
      const choice = choices[i];
      const y = startY + i * (cardHeight + gap);
      this.renderChoiceCard(ctx, choice, width / 2, y, cardWidth, cardHeight, i);
    }

    // 保存回调和区域
    this._inheritanceCallback = onSelect;
    this._inheritanceRects = choices.map((_, i) => ({
      x: (width - cardWidth) / 2,
      y: startY + i * (cardHeight + gap),
      width: cardWidth,
      height: cardHeight,
      index: i
    }));
  }

  /**
   * 渲染单个选项卡片
   */
  renderChoiceCard(ctx, choice, centerX, y, w, h, index) {
    const x = centerX - w / 2;

    // 量子风格渐变
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, 'rgba(156, 39, 176, 0.3)');
    grad.addColorStop(0.5, 'rgba(233, 30, 99, 0.2)');
    grad.addColorStop(1, 'rgba(156, 39, 176, 0.3)');

    // 边框发光
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#9C27B0';

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#E91E63';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 图标
    ctx.font = '28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(choice.icon, x + 35, y + h / 2 + 8);

    // 名称
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(choice.name, x + 65, y + 28);

    // 描述
    ctx.fillStyle = '#CCCCCC';
    ctx.font = '12px Arial';
    ctx.fillText(choice.desc, x + 65, y + 50);
  }

  /**
   * 处理继承选择触摸
   */
  handleInheritanceTouch(x, y) {
    if (!this._inheritanceRects || !this._inheritanceCallback) return false;

    for (const rect of this._inheritanceRects) {
      if (x >= rect.x && x <= rect.x + rect.width &&
          y >= rect.y && y <= rect.y + rect.height) {
        return true;
      }
    }

    return false;
  }

  /**
   * 渲染永久升级状态
   */
  renderLegacyStatus(ctx, x, y) {
    if (this.legacy.permanentUpgrades.length === 0) return;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(x, y, 200, 30);

    ctx.fillStyle = '#FFD700';
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('文明遗产:', x + 8, y + 12);

    const effects = this.getPermanentEffects();
    let textY = y + 25;

    if (effects.startLevel > 1) {
      ctx.fillStyle = '#AAAAAA';
      ctx.fillText(`初始等级: ${effects.startLevel}`, x + 8, textY);
      textY += 14;
    }

    if (effects.gravity > 0) {
      ctx.fillStyle = '#AAAAAA';
      ctx.fillText(`重力降低: ${(effects.gravity * 100).toFixed(0)}%`, x + 8, textY);
      textY += 14;
    }

    if (effects.vision > 1) {
      ctx.fillStyle = '#AAAAAA';
      ctx.fillText(`视界扩展: ${effects.vision}`, x + 8, textY);
    }
  }

  /**
   * 获取统计数据
   */
  getStats() {
    return {
      totalRuns: this.legacy.civilizationsEvolved,
      highestAscension: this.legacy.highestAscension,
      bestScore: Math.max(...this.legacy.permanentUpgrades.map(u => u.acquiredAt), this.legacy.lastRunScore)
    };
  }
}
