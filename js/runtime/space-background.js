/**
 * 宇宙星空背景
 * 深空渐变 + 闪烁星星 + 星云效果
 */

export default class SpaceBackground {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.stars = [];
    this.nebulas = [];
    this.shootingStars = [];

    // 生成星星
    this.generateStars(150);

    // 生成星云
    this.generateNebulas(5);
  }

  /**
   * 生成星星
   */
  generateStars(count) {
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.5 + 0.3,
        twinkle: Math.random() * 0.02 + 0.01,
        twinklePhase: Math.random() * Math.PI * 2,
        color: this.getRandomStarColor()
      });
    }
  }

  /**
   * 获取随机星星颜色
   */
  getRandomStarColor() {
    const colors = [
      '#FFFFFF',  // 白色
      '#FFE4E1',  // 淡粉
      '#E0FFFF',  // 淡青
      '#FFFACD',  // 淡黄
      '#FFD700'   // 金色
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  /**
   * 生成星云
   */
  generateNebulas(count) {
    for (let i = 0; i < count; i++) {
      this.nebulas.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: Math.random() * 200 + 100,
        color: this.getRandomNebulaColor(),
        alpha: Math.random() * 0.1 + 0.05,
        drift: {
          x: (Math.random() - 0.5) * 0.2,
          y: (Math.random() - 0.5) * 0.2
        }
      });
    }
  }

  /**
   * 获取随机星云颜色
   */
  getRandomNebulaColor() {
    const colors = [
      '#4A0080',  // 紫色
      '#0066CC',  // 蓝色
      '#CC3300',  // 橙红
      '#009966',  // 青绿
      '#FF0066'   // 粉红
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  /**
   * 添加流星
   */
  addShootingStar() {
    const startY = Math.random() * this.height * 0.5;
    this.shootingStars.push({
      x: 0,
      y: startY,
      vx: 8 + Math.random() * 4,
      vy: 2 + Math.random() * 2,
      length: 30 + Math.random() * 20,
      life: 1.0,
      decay: 0.02
    });
  }

  /**
   * 更新背景动画
   */
  update() {
    // 更新星星闪烁
    this.stars.forEach(star => {
      star.twinklePhase += star.twinkle;
      star.alpha = 0.3 + Math.sin(star.twinklePhase) * 0.2;
    });

    // 更新星云飘动
    this.nebulas.forEach(nebula => {
      nebula.x += nebula.drift.x;
      nebula.y += nebula.drift.y;

      // 边界循环
      if (nebula.x > this.width + nebula.radius) nebula.x = -nebula.radius;
      if (nebula.x < -nebula.radius) nebula.x = this.width + nebula.radius;
      if (nebula.y > this.height + nebula.radius) nebula.y = -nebula.radius;
      if (nebula.y < -nebula.radius) nebula.y = this.height + nebula.radius;
    });

    // 更新流星
    this.shootingStars = this.shootingStars.filter(star => {
      star.x += star.vx;
      star.y += star.vy;
      star.life -= star.decay;
      return star.life > 0 && star.x < this.width + 100;
    });

    // 随机生成流星（低概率）
    if (Math.random() < 0.005) {
      this.addShootingStar();
    }
  }

  /**
   * 渲染背景
   */
  render(ctx) {
    // 1. 深空背景渐变
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, '#050510');
    gradient.addColorStop(0.5, '#0a0a20');
    gradient.addColorStop(1, '#150a30');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. 渲染星云（半透明）
    this.nebulas.forEach(nebula => {
      const nebulaGrad = ctx.createRadialGradient(
        nebula.x, nebula.y, 0,
        nebula.x, nebula.y, nebula.radius
      );
      nebulaGrad.addColorStop(0, nebula.color + '20'); // 12% 透明度
      nebulaGrad.addColorStop(0.5, nebula.color + '10'); // 6% 透明度
      nebulaGrad.addColorStop(1, 'transparent');

      ctx.fillStyle = nebulaGrad;
      ctx.beginPath();
      ctx.arc(nebula.x, nebula.y, nebula.radius, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. 渲染星星
    this.stars.forEach(star => {
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fillStyle = star.color;
      ctx.globalAlpha = star.alpha;
      ctx.fill();
      ctx.globalAlpha = 1;

      // 十字星光（大星星）
      if (star.size > 1.5) {
        ctx.strokeStyle = star.color;
        ctx.lineWidth = 0.5;
        ctx.globalAlpha = star.alpha * 0.5;

        ctx.beginPath();
        ctx.moveTo(star.x - star.size * 2, star.y);
        ctx.lineTo(star.x + star.size * 2, star.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(star.x, star.y - star.size * 2);
        ctx.lineTo(star.x, star.y + star.size * 2);
        ctx.stroke();

        ctx.globalAlpha = 1;
      }
    });

    // 4. 渲染流星
    this.shootingStars.forEach(star => {
      const tailX = star.x - star.vx * (star.length / 10);
      const tailY = star.y - star.vy * (star.length / 10);

      const meteorGrad = ctx.createLinearGradient(star.x, star.y, tailX, tailY);
      meteorGrad.addColorStop(0, 'rgba(255, 255, 255, ' + star.life + ')');
      meteorGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.strokeStyle = meteorGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(star.x, star.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      // 流星头部光点
      ctx.fillStyle = `rgba(255, 255, 255, ${star.life})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  /**
   * 调整尺寸
   */
  resize(width, height) {
    this.width = width;
    this.height = height;
    // 重新生成背景元素
    this.stars = [];
    this.nebulas = [];
    this.generateStars(150);
    this.generateNebulas(5);
  }
}
