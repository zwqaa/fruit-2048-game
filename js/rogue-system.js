/**
 * Roguelite Buff系统
 * 合成触发3选1随机Buff
 */

export default class RogueSystem {
  constructor() {
    // Buff池
    this.buffPool = [
      {
        id: 'gravity_well',
        name: '引力增强',
        desc: '掉落速度+20%，合成效率提升',
        icon: '🌀',
        effect: { gravity: 1.2, scoreBonus: 1.1 },
        rare: 'common'
      },
      {
        id: 'curvature_drive',
        name: '曲率驱动',
        desc: '投放后瞬移到底部',
        icon: '⚡',
        effect: { teleport: true },
        rare: 'rare'
      },
      {
        id: 'quantum_vision',
        name: '量子视界',
        desc: '预览下3个文明球',
        icon: '👁️',
        effect: { previewCount: 3 },
        rare: 'common'
      },
      {
        id: 'mass_reduction',
        name: '质量压缩',
        desc: '文明球体积-15%，可容纳更多',
        icon: '🔬',
        effect: { sizeScale: 0.85 },
        rare: 'common'
      },
      {
        id: 'symbiosis',
        name: '共生协议',
        desc: '合成时额外+1级',
        icon: '☯️',
        effect: { mergeBonus: 1 },
        rare: 'epic'
      },
      {
        id: 'time_dilation',
        name: '时间膨胀',
        desc: '整体速度-30%，更多思考时间',
        icon: '⏳',
        effect: { timeScale: 0.7 },
        rare: 'common'
      },
      {
        id: 'magnetic_field',
        name: '强磁力场',
        desc: '磁性吸附范围+50%',
        icon: '🧲',
        effect: { magneticRange: 1.5 },
        rare: 'common'
      },
      {
        id: 'nebula_shield',
        name: '星云护盾',
        desc: '抵御一次掠食者攻击',
        icon: '🛡️',
        effect: { shield: 1 },
        rare: 'rare'
      },
      {
        id: 'big_bang',
        name: '创世余波',
        desc: '初始投放等级+1',
        icon: '💥',
        effect: { startLevelBonus: 1 },
        rare: 'epic'
      },
      {
        id: 'dark_matter',
        name: '暗物质核心',
        desc: '分数获取+50%',
        icon: '⚫',
        effect: { scoreMultiplier: 1.5 },
        rare: 'legendary'
      }
    ];

    this.activeBuffs = [];
    this.pendingChoices = null;
    this.mergeCount = 0;
    this.lastChoiceLevel = 0;

    // Buff稀有度概率
    this.rarityChance = {
      common: 0.6,
      rare: 0.25,
      epic: 0.12,
      legendary: 0.03
    };
  }

  /**
   * 记录合成，触发Buff选择
   */
  onMerge(mergedLevel) {
    this.mergeCount++;

    // 每3次合成触发一次选择，或合成到重要等级
    const importantLevels = [3, 5, 7, 8, 9, 10];
    const shouldTrigger = this.mergeCount % 3 === 0 ||
                          (importantLevels.includes(mergedLevel) && mergedLevel > this.lastChoiceLevel);

    if (shouldTrigger && !this.pendingChoices) {
      this.lastChoiceLevel = mergedLevel;
      return this.generateChoices();
    }

    return null;
  }

  /**
   * 生成3选1 Buff
   */
  generateChoices() {
    const choices = [];
    const usedIds = new Set();

    for (let i = 0; i < 3; i++) {
      const rarity = this.rollRarity();
      const available = this.buffPool.filter(b => b.rare === rarity && !usedIds.has(b.id));

      if (available.length > 0) {
        const buff = available[Math.floor(Math.random() * available.length)];
        usedIds.add(buff.id);
        choices.push(buff);
      }
    }

    this.pendingChoices = choices;
    return choices;
  }

  /**
   * 根据概率抽取稀有度
   */
  rollRarity() {
    const rand = Math.random();
    let cumulative = 0;

    for (const [rarity, chance] of Object.entries(this.rarityChance)) {
      cumulative += chance;
      if (rand <= cumulative) {
        return rarity;
      }
    }

    return 'common';
  }

  /**
   * 应用选中的Buff
   */
  applyBuff(buffId) {
    const buff = this.buffPool.find(b => b.id === buffId);
    if (!buff) return false;

    this.activeBuffs.push(buff);
    this.pendingChoices = null;
    return true;
  }

  /**
   * 获取所有活跃Buff的效果叠加
   */
  getCombinedEffects() {
    const effects = {
      gravity: 1,
      scoreBonus: 1,
      teleport: false,
      previewCount: 1,
      sizeScale: 1,
      mergeBonus: 0,
      timeScale: 1,
      magneticRange: 1,
      shield: 0,
      startLevelBonus: 0,
      scoreMultiplier: 1
    };

    for (const buff of this.activeBuffs) {
      const eff = buff.effect;
      if (eff.gravity) effects.gravity *= eff.gravity;
      if (eff.scoreBonus) effects.scoreBonus *= eff.scoreBonus;
      if (eff.teleport) effects.teleport = true;
      if (eff.previewCount) effects.previewCount = Math.max(effects.previewCount, eff.previewCount);
      if (eff.sizeScale) effects.sizeScale *= eff.sizeScale;
      if (eff.mergeBonus) effects.mergeBonus += eff.mergeBonus;
      if (eff.timeScale) effects.timeScale *= eff.timeScale;
      if (eff.magneticRange) effects.magneticRange *= eff.magneticRange;
      if (eff.shield) effects.shield += eff.shield;
      if (eff.startLevelBonus) effects.startLevelBonus += eff.startLevelBonus;
      if (eff.scoreMultiplier) effects.scoreMultiplier *= eff.scoreMultiplier;
    }

    return effects;
  }

  /**
   * 获取稀有度颜色
   */
  getRarityColor(rarity) {
    const colors = {
      common: '#9E9E9E',
      rare: '#2196F3',
      epic: '#9C27B0',
      legendary: '#FFD700'
    };
    return colors[rarity] || colors.common;
  }

  /**
   * 获取稀有度名称
   */
  getRarityName(rarity) {
    const names = {
      common: '普通',
      rare: '稀有',
      epic: '史诗',
      legendary: '传说'
    };
    return names[rarity] || '普通';
  }

  /**
   * 渲染Buff选择界面
   */
  renderChoices(ctx, width, height, onSelect) {
    if (!this.pendingChoices) return;

    const choices = this.pendingChoices;
    const cardWidth = width * 0.28;
    const cardHeight = 160;
    const startX = (width - cardWidth * 3 - 20) / 2;
    const y = height / 2 - cardHeight / 2;

    // 背景遮罩
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(0, 0, width, height);

    // 标题
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('获得文明祝福', width / 2, y - 30);

    ctx.font = '14px Arial';
    ctx.fillStyle = '#AAAAAA';
    ctx.fillText('选择一项能力强化你的文明', width / 2, y - 10);

    // 渲染三张卡片
    for (let i = 0; i < choices.length; i++) {
      const buff = choices[i];
      const x = startX + i * (cardWidth + 10);
      this.renderBuffCard(ctx, buff, x, y, cardWidth, cardHeight, i);
    }

    // 保存选择回调供触摸事件使用
    this._choiceCallback = onSelect;
    this._choiceRects = choices.map((_, i) => ({
      x: startX + i * (cardWidth + 10),
      y: y,
      width: cardWidth,
      height: cardHeight,
      index: i
    }));
  }

  /**
   * 渲染单个Buff卡片
   */
  renderBuffCard(ctx, buff, x, y, w, h, index) {
    const rarityColor = this.getRarityColor(buff.rare);

    // 卡片背景
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, 'rgba(30, 30, 50, 0.95)');
    grad.addColorStop(1, 'rgba(20, 20, 35, 0.95)');

    ctx.fillStyle = grad;
    ctx.strokeStyle = rarityColor;
    ctx.lineWidth = 2;

    // 圆角矩形
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    // 稀有度标签
    ctx.fillStyle = rarityColor;
    ctx.font = '10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(this.getRarityName(buff.rare), x + w / 2, y + 18);

    // 图标
    ctx.font = '32px Arial';
    ctx.fillText(buff.icon, x + w / 2, y + 50);

    // 名称
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px Arial';
    ctx.fillText(buff.name, x + w / 2, y + 75);

    // 描述
    ctx.fillStyle = '#AAAAAA';
    ctx.font = '11px Arial';
    const words = buff.desc.split('');
    let line = '';
    let lineY = y + 95;
    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i];
      const metrics = ctx.measureText(testLine);
      if (metrics.width > w - 16 && i > 0) {
        ctx.fillText(line, x + w / 2, lineY);
        line = words[i];
        lineY += 14;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x + w / 2, lineY);

    // 选择提示
    ctx.fillStyle = rarityColor;
    ctx.font = '12px Arial';
    ctx.fillText(`点击选择`, x + w / 2, y + h - 15);
  }

  /**
   * 处理触摸选择
   */
  handleTouch(x, y) {
    if (!this._choiceRects || !this._choiceCallback) return false;

    for (const rect of this._choiceRects) {
      if (x >= rect.x && x <= rect.x + rect.width &&
          y >= rect.y && y <= rect.y + rect.height) {
        const buff = this.pendingChoices[rect.index];
        this.applyBuff(buff.id);
        this._choiceCallback(buff);
        return true;
      }
    }

    return false;
  }

  /**
   * 重置（新一局）
   */
  reset() {
    this.activeBuffs = [];
    this.pendingChoices = null;
    this.mergeCount = 0;
    this.lastChoiceLevel = 0;
  }

  /**
   * 获取活跃Buff描述（用于显示）
   */
  getActiveBuffsText() {
    if (this.activeBuffs.length === 0) return null;
    return this.activeBuffs.map(b => `${b.icon} ${b.name}`).join('  ');
  }
}
