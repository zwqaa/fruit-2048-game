/**
 * 物理引擎 - 自研轻量物理系统
 * 支持圆形刚体、碰撞检测、弹性响应
 */

export default class PhysicsEngine {
  constructor(bounds) {
    this.bodies = [];        // 刚体数组（文明球）
    this.constraints = []; // 约束数组
    this.gravity = { x: 0, y: 0.5 };  // 向下的重力
    this.bounds = bounds;    // 世界边界
    this.friction = 0.98;    // 摩擦系数
    this.restitution = 0.3;  // 弹性系数
    this.magneticRange = 35; // 磁性吸附范围
    this.snapStrength = 0.4; // 吸附强度
  }

  /**
   * 创建圆形刚体（文明球体）
   */
  createBody(x, y, level, radius) {
    const body = {
      id: Date.now() + Math.random(),
      x, y,
      level,
      radius,
      vx: 0,
      vy: 0,
      mass: Math.PI * radius * radius,
      isSleeping: false,
      toRemove: false,
      glowPhase: Math.random() * Math.PI * 2
    };
    this.bodies.push(body);
    return body;
  }

  /**
   * 圆形碰撞检测
   */
  checkCollision(b1, b2) {
    const dx = b1.x - b2.x;
    const dy = b1.y - b2.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    return {
      collided: dist < (b1.radius + b2.radius),
      distance: dist,
      dx, dy
    };
  }

  /**
   * 解决碰撞（位置分离 + 速度响应）
   */
  resolveCollision(b1, b2, collision) {
    const { distance, dx, dy } = collision;
    const overlap = (b1.radius + b2.radius) - distance;

    // 位置分离（防止重叠）
    const nx = dx / distance;
    const ny = dy / distance;
    const separationRatio = 0.5;

    b1.x += nx * overlap * separationRatio;
    b1.y += ny * overlap * separationRatio;
    b2.x -= nx * overlap * separationRatio;
    b2.y -= ny * overlap * separationRatio;

    // 速度响应（弹性碰撞）
    const dvx = b1.vx - b2.vx;
    const dvy = b1.vy - b2.vy;
    const velAlongNormal = dvx * nx + dvy * ny;

    if (velAlongNormal > 0) return; // 已经在分离

    const j = -(1 + this.restitution) * velAlongNormal / (1/b1.mass + 1/b2.mass);

    b1.vx += (j / b1.mass) * nx;
    b1.vy += (j / b1.mass) * ny;
    b2.vx -= (j / b2.mass) * nx;
    b2.vy -= (j / b2.mass) * ny;
  }

  /**
   * 磁性吸附 - 下落时吸附到最近的文明球
   */
  applyMagneticSnap(draggingBody, excludeId = null) {
    let nearestBody = null;
    let minDist = Infinity;

    for (const body of this.bodies) {
      if (body.id === excludeId) continue;

      const dx = draggingBody.x - body.x;
      const dy = draggingBody.y - body.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // 计算吸附范围（目标球半径 + 磁力范围）
      const magneticDist = body.radius + this.magneticRange;

      if (dist < magneticDist && dist < minDist) {
        minDist = dist;
        nearestBody = body;
      }
    }

    // 应用吸附力
    if (nearestBody) {
      const targetX = nearestBody.x;
      const diffX = targetX - draggingBody.x;
      draggingBody.x += diffX * this.snapStrength;
    }
  }

  /**
   * 单步物理更新
   */
  step(dt = 1) {
    const merges = []; // 记录需要合成的球对

    // 1. 更新位置和速度
    for (const body of this.bodies) {
      if (body.isSleeping) continue;

      // 应用重力
      body.vy += this.gravity.y;

      // 应用速度
      body.x += body.vx;
      body.y += body.vy;

      // 应用摩擦力
      body.vx *= this.friction;
      body.vy *= this.friction;

      // 边界检测
      if (body.x - body.radius < this.bounds.left) {
        body.x = this.bounds.left + body.radius;
        body.vx *= -this.restitution;
      }
      if (body.x + body.radius > this.bounds.right) {
        body.x = this.bounds.right - body.radius;
        body.vx *= -this.restitution;
      }
      if (body.y + body.radius > this.bounds.bottom) {
        body.y = this.bounds.bottom - body.radius;
        body.vy *= -this.restitution;
        // 底部摩擦力更大
        body.vx *= 0.9;
      }

      // 发光脉冲动画
      body.glowPhase += 0.05;
    }

    // 2. 碰撞检测和响应
    for (let i = 0; i < this.bodies.length; i++) {
      for (let j = i + 1; j < this.bodies.length; j++) {
        const b1 = this.bodies[i];
        const b2 = this.bodies[j];

        if (b1.toRemove || b2.toRemove) continue;

        const collision = this.checkCollision(b1, b2);

        if (collision.collided) {
          // 相同等级 -> 合成
          if (b1.level === b2.level) {
            merges.push([b1, b2]);
          } else {
            // 不同等级 -> 弹性碰撞
            this.resolveCollision(b1, b2, collision);
          }
        }
      }
    }

    // 3. 处理合成
    for (const [b1, b2] of merges) {
      if (b1.toRemove || b2.toRemove) continue;

      // 标记为移除
      b1.toRemove = true;
      b2.toRemove = true;

      // 计算新球属性
      const newLevel = b1.level + 1;
      const newRadius = Math.sqrt(b1.radius * b1.radius + b2.radius * b2.radius) * 0.8;
      const newX = (b1.x + b2.x) / 2;
      const newY = (b1.y + b2.y) / 2;

      // 创建新球（稍微向上弹起一点）
      const newBody = this.createBody(newX, newY - 5, newLevel, newRadius);
      newBody.vy = -2; // 合成时轻微弹起

      // 返回合成信息
      newBody.isMergeResult = true;
      newBody.mergePosition = { x: newX, y: newY };
    }

    // 4. 移除已合成的旧球
    this.bodies = this.bodies.filter(b => !b.toRemove);

    // 5. 检测游戏结束（球堆到顶部）
    let gameOver = false;
    for (const body of this.bodies) {
      if (body.y - body.radius < this.bounds.top && Math.abs(body.vy) < 0.1) {
        gameOver = true;
        break;
      }
    }

    return {
      merges: merges.length,
      gameOver
    };
  }

  /**
   * 获取所有刚体
   */
  getBodies() {
    return this.bodies;
  }

  /**
   * 清空所有刚体
   */
  clear() {
    this.bodies = [];
  }

  /**
   * 获取最新的合成结果
   */
  getNewMergeBodies() {
    return this.bodies.filter(b => b.isMergeResult);
  }

  /**
   * 清除合成标记
   */
  clearMergeMarks() {
    this.bodies.forEach(b => {
      b.isMergeResult = false;
    });
  }
}
