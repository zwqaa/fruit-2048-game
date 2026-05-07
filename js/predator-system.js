/**
 * 红色AI掠食者系统
 * 可吞噬或反杀的高风险敌人
 */

export default class PredatorSystem {
  constructor(gameWidth, gameHeight, gameArea) {
    this.width = gameWidth;
    this.height = gameHeight;
    this.gameArea = gameArea;

    this.predators = [];
    this.spawnTimer = 0;
    this.baseSpawnInterval = 600; // 基础生成间隔（帧数，约10秒）
    this.spawnInterval = this.baseSpawnInterval;

    // 掠食者等级池（随时间解锁更高等级）
    this.unlockedLevels = [1, 2];
    this.maxUnlockedLevel = 2;

    // 粒子效果
    this.particles = [];
  }

  /**
   * 更新掠食者系统
   */
  update(civilizationBodies, gameTime) {
    // 根据游戏时间解锁更高等级掠食者
    this.updateUnlockedLevels(gameTime);

    // 生成计时
    this.spawnTimer++;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnPredator();
      this.spawnTimer = 0;
      // 随游戏进行加快生成速度
      this.spawnInterval = Math.max(300, this.baseSpawnInterval - gameTime * 2);
    }

    // 更新所有掠食者
    for (let i = this.predators.length - 1; i >= 0; i--) {
      const predator = this.predators[i];
      this.updatePredator(predator, civilizationBodies);

      // 移除超出底部或死亡的掠食者
      if (predator.y > this.height + 50 || predator.hp <= 0) {
        if (predator.hp <= 0) {
          this.createDeathParticles(predator.x, predator.y, predator.color);
        }
        this.predators.splice(i, 1);
      }
    }

    // 更新粒子
    this.updateParticles();
  }

  /**
   * 根据游戏时间解锁更高等级
   */
  updateUnlockedLevels(gameTime) {
    // 每30秒解锁一个新等级
    const newMaxLevel = Math.min(8, 2 + Math.floor(gameTime / 1800));
    if (newMaxLevel > this.maxUnlockedLevel) {
      this.maxUnlockedLevel = newMaxLevel;
      if (!this.unlockedLevels.includes(newMaxLevel)) {
        this.unlockedLevels.push(newMaxLevel);
      }
    }
  }

  /**
   * 生成掠食者
   */
  spawnPredator() {
    // 随机选择一个已解锁的等级
    const level = this.unlockedLevels[Math.floor(Math.random() * this.unlockedLevels.length)];
    const x = this.gameArea.left + Math.random() * (this.gameArea.right - this.gameArea.left);
    const y = -50; // 从屏幕上方生成

    const predator = this.createPredator(x, y, level);
    this.predators.push(predator);
  }

  /**
   * 创建掠食者
   */
  createPredator(x, y, level) {
    const radius = 12 + level * 4;

    return {
      id: Date.now() + Math.random(),
      x, y,
      level,
      radius,
      hp: level * 2,  // 生命值
      maxHp: level * 2,

      // 移动属性
      vx: (Math.random() - 0.5) * 1,
      vy: 1 + level * 0.3,  // 下沉速度随等级增加
      target: null,  // 追踪目标

      // 视觉效果
      color: '#FF0040',
      pulse: 0,
      glowSize: 15 + level * 3,

      // 行为参数
      huntRange: 100 + level * 20,  // 狩猎范围
      aggression: level * 0.1,  // 攻击性

      // 动画
      tentacles: this.generateTentacles(radius)
    };
  }

  /**
   * 生成触手动画数据
   */
  generateTentacles(radius) {
    const tentacles = [];
    const count = 6;
    for (let i = 0; i < count; i++) {
      tentacles.push({
        angle: (Math.PI * 2 * i) / count,
        length: radius * 0.8,
        wave: Math.random() * Math.PI * 2,
        speed: 0.1 + Math.random() * 0.1
      });
    }
    return tentacles;
  }

  /**
   * 更新单个掠食者
   */
  updatePredator(predator, civilizationBodies) {
    // 脉冲动画
    predator.pulse += 0.08;

    // 寻找最近的目标
    let nearest = null;
    let minDist = Infinity;

    for (const body of civilizationBodies) {
      const dx = body.x - predator.x;
      const dy = body.y - predator.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < minDist && dist < predator.huntRange) {
        minDist = dist;
        nearest = body;
      }
    }

    // 追踪行为
    if (nearest && predator.level >= nearest.level) {
      // 猎杀模式：追踪可吞噬的目标
      const dx = nearest.x - predator.x;
      const dy = nearest.y - predator.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      predator.vx += (dx / dist) * predator.aggression;
      predator.vy += (dy / dist) * predator.aggression * 0.5;
      predator.target = nearest;
    } else if (nearest && predator.level < nearest.level) {
      // 逃跑模式：远离更强大的文明
      const dx = nearest.x - predator.x;
      const dy = nearest.y - predator.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      predator.vx -= (dx / dist) * 0.5;
      predator.vy -= (dy / dist) * 0.3;
      predator.target = null;
    } else {
      // 游荡模式：随机移动
      predator.vx += (Math.random() - 0.5) * 0.2;
      predator.target = null;
    }

    // 速度限制
    const maxSpeed = 3 + predator.level * 0.5;
    const speed = Math.sqrt(predator.vx * predator.vx + predator.vy * predator.vy);
    if (speed > maxSpeed) {
      predator.vx = (predator.vx / speed) * maxSpeed;
      predator.vy = (predator.vy / speed) * maxSpeed;
    }

    // 应用速度
    predator.x += predator.vx;
    predator.y += predator.vy;

    // 边界限制
    if (predator.x < this.gameArea.left) {
      predator.x = this.gameArea.left;
      predator.vx *= -0.5;
    }
    if (predator.x > this.gameArea.right) {
      predator.x = this.gameArea.right;
      predator.vx *= -0.5;
    }

    // 更新触手动画
    predator.tentacles.forEach(t => {
      t.wave += t.speed;
    });
  }

  /**
   * 检测掠食者与文明的交互
   */
  checkInteractions(civilizationBodies) {
    const interactions = [];

    for (let i = this.predators.length - 1; i >= 0; i--) {
      const predator = this.predators[i];

      for (const body of civilizationBodies) {
        const dx = predator.x - body.x;
        const dy = predator.y - body.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < predator.radius + body.radius) {
          // 发生碰撞
          const result = this.resolveInteraction(predator, body);
          interactions.push({
            type: result,
            predator: predator,
            civilization: body,
            predatorIndex: i
          });

          if (result === 'eat') {
            // 掠食者吞噬文明
            predator.hp += 1;
            predator.radius += 2;
          } else if (result === 'counter') {
            // 文明反杀掠食者
            predator.hp = 0;
            this.createDeathParticles(predator.x, predator.y, predator.color);
          } else if (result === 'mutual') {
            // 同归于尽
            predator.hp = 0;
          }
        }
      }
    }

    // 移除死亡的掠食者
    this.predators = this.predators.filter(p => p.hp > 0);

    return interactions;
  }

  /**
   * 解决掠食者与文明的交互
   */
  resolveInteraction(predator, civilization) {
    const levelDiff = predator.level - civilization.level;

    if (levelDiff > 0) {
      // 掠食者更强：吞噬
      return 'eat';
    } else if (levelDiff < 0) {
      // 文明更强：反杀
      return 'counter';
    } else {
      // 同级：同归于尽或弹开（随机）
      return Math.random() < 0.3 ? 'mutual' : 'bounce';
    }
  }

  /**
   * 创建死亡粒子效果
   */
  createDeathParticles(x, y, color) {
    for (let i = 0; i < 15; i++) {
      const angle = (Math.PI * 2 * i) / 15 + Math.random() * 0.5;
      const speed = 2 + Math.random() * 3;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        color: color,
        size: 2 + Math.random() * 3
      });
    }
  }

  /**
   * 更新粒子
   */
  updateParticles() {
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.03;
      p.vx *= 0.95;
      p.vy *= 0.95;
      return p.life > 0;
    });
  }

  /**
   * 渲染掠食者
   */
  render(ctx) {
    // 渲染掠食者
    for (const predator of this.predators) {
      this.renderPredator(ctx, predator);
    }

    // 渲染粒子
    this.renderParticles(ctx);
  }

  /**
   * 渲染单个掠食者
   */
  renderPredator(ctx, predator) {
    const { x, y, radius, pulse, glowSize } = predator;

    ctx.save();

    // 发光效果
    ctx.shadowBlur = glowSize + Math.sin(pulse) * 5;
    ctx.shadowColor = predator.color;

    // 主体渐变
    const grad = ctx.createRadialGradient(
      x - radius * 0.3, y - radius * 0.3, 0,
      x, y, radius
    );
    grad.addColorStop(0, '#FF6B6B');
    grad.addColorStop(0.5, predator.color);
    grad.addColorStop(1, '#800020');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    // 绘制触手
    ctx.strokeStyle = predator.color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    predator.tentacles.forEach(t => {
      const wave = Math.sin(t.wave) * 5;
      const startX = x + Math.cos(t.angle) * radius;
      const startY = y + Math.sin(t.angle) * radius;
      const endX = startX + Math.cos(t.angle) * t.length + wave;
      const endY = startY + Math.sin(t.angle) * t.length + wave;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(
        startX + Math.cos(t.angle) * t.length * 0.5,
        startY + Math.sin(t.angle) * t.length * 0.5 + wave * 2,
        endX, endY
      );
      ctx.stroke();
    });

    // 核心脉冲
    ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + Math.sin(pulse * 2) * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // 等级标识
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${Math.max(10, radius * 0.5)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(predator.level.toString(), x, y);

    // 血条
    if (predator.hp < predator.maxHp) {
      const barWidth = radius * 2;
      const barHeight = 4;
      const hpRatio = predator.hp / predator.maxHp;

      ctx.fillStyle = '#333333';
      ctx.fillRect(x - barWidth / 2, y - radius - 10, barWidth, barHeight);

      ctx.fillStyle = hpRatio > 0.5 ? '#4CAF50' : '#FF5722';
      ctx.fillRect(x - barWidth / 2, y - radius - 10, barWidth * hpRatio, barHeight);
    }

    ctx.restore();
  }

  /**
   * 渲染粒子
   */
  renderParticles(ctx) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * 获取当前威胁等级
   */
  getThreatLevel() {
    return this.predators.length;
  }

  /**
   * 重置系统
   */
  reset() {
    this.predators = [];
    this.particles = [];
    this.spawnTimer = 0;
    this.spawnInterval = this.baseSpawnInterval;
    this.unlockedLevels = [1, 2];
    this.maxUnlockedLevel = 2;
  }
}
