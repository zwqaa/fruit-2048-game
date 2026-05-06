import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../render';

const COIN_WIDTH = 30;
const COIN_HEIGHT = 30;
const GRAVITY = 0.3; // 重力加速度
const BOUNCE_DAMPING = 0.6; // 弹跳衰减系数
const GROUND_Y = SCREEN_HEIGHT - 50; // 地面Y坐标

// 尝试加载金币图片，如果不存在则使用绘制模式
let coinImg = null;
let imgLoaded = false;
try {
  coinImg = wx.createImage();
  coinImg.onload = () => { imgLoaded = true; };
  coinImg.onerror = () => { imgLoaded = false; };
  coinImg.src = 'images/coin.png';
} catch (e) {
  imgLoaded = false;
}

/**
 * 金币类 - 被击中的敌机爆出金币
 */
export default class Coin {
  visible = true;
  isActive = true;
  x = 0;
  y = 0;
  width = COIN_WIDTH;
  height = COIN_HEIGHT;

  constructor() {
    this.vx = 0; // 水平速度
    this.vy = 0; // 垂直速度
    this.collected = false; // 是否已被收集
    this.lifeTime = 300; // 金币存活时间（帧数），约5秒
  }

  /**
   * 初始化金币 - 从指定位置爆开
   * @param {number} x - 爆开中心X坐标
   * @param {number} y - 爆开中心Y坐标
   * @param {number} angle - 爆开角度（弧度）
   * @param {number} speed - 爆开速度
   */
  init(x, y, angle, speed) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.isActive = true;
    this.visible = true;
    this.collected = false;
    this.lifeTime = 300;
  }

  /**
   * 绘制金币 - 如果没有图片资源，使用canvas绘制
   */
  render(ctx) {
    if (!this.visible) return;

    // 如果有图片且加载成功，使用图片
    if (imgLoaded && coinImg) {
      ctx.drawImage(coinImg, this.x, this.y, this.width, this.height);
    } else {
      // 否则用canvas绘制一个简单的金币图形
      const centerX = this.x + this.width / 2;
      const centerY = this.y + this.height / 2;
      const radius = this.width / 2 - 2;

      // 外圈（金色）
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD700';
      ctx.fill();
      ctx.strokeStyle = '#FFA500';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 内圈（高亮）
      ctx.beginPath();
      ctx.arc(centerX - 3, centerY - 3, radius * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = '#FFEC8B';
      ctx.fill();

      // 绘制金币符号
      ctx.fillStyle = '#B8860B';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', centerX, centerY);
    }
  }

  /**
   * 碰撞检测
   */
  isCollideWith(sp) {
    const spX = sp.x + sp.width / 2;
    const spY = sp.y + sp.height / 2;

    if (!this.visible || !sp.visible) return false;
    if (!this.isActive || !sp.isActive) return false;

    return !!(
      spX >= this.x &&
      spX <= this.x + this.width &&
      spY >= this.y &&
      spY <= this.y + this.height
    );
  }

  /**
   * 更新金币状态
   */
  update() {
    if (this.collected || !this.visible) {
      return;
    }

    // 应用重力
    this.vy += GRAVITY;

    // 更新位置
    this.x += this.vx;
    this.y += this.vy;

    // 空气阻力（减速）
    this.vx *= 0.99;

    // 地面碰撞检测和弹跳
    if (this.y + this.height > GROUND_Y) {
      this.y = GROUND_Y - this.height;
      this.vy = -this.vy * BOUNCE_DAMPING; // 弹跳并衰减

      // 速度很小时停止弹跳
      if (Math.abs(this.vy) < 1) {
        this.vy = 0;
      }
    }

    // 墙壁碰撞
    if (this.x < 0) {
      this.x = 0;
      this.vx = -this.vx * 0.5;
    } else if (this.x + this.width > SCREEN_WIDTH) {
      this.x = SCREEN_WIDTH - this.width;
      this.vx = -this.vx * 0.5;
    }

    // 减少存活时间
    this.lifeTime--;

    // 时间到或被收集后移除
    if (this.lifeTime <= 0 || this.y > SCREEN_HEIGHT) {
      this.remove();
    }
  }

  /**
   * 收集金币
   */
  collect() {
    if (this.collected) return;

    this.collected = true;
    this.visible = false;
    this.isActive = false;

    // 播放收集音效
    GameGlobal.musicManager.playCollect();

    // 增加分数
    GameGlobal.databus.score += 10;

    this.remove();
  }

  /**
   * 移除金币
   */
  remove() {
    this.isActive = false;
    this.visible = false;
    GameGlobal.databus.removeCoin(this);
  }
}
