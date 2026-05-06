import Pool from './base/pool';

let instance;

/**
 * 全局状态管理器
 * 负责管理游戏的状态，包括帧数、分数、子弹、敌人和动画等
 */
export default class DataBus {
  // 直接在类中定义实例属性
  enemys = []; // 存储敌人
  bullets = []; // 存储子弹
  coins = []; // 存储金币
  animations = []; // 存储动画
  frame = 0; // 当前帧数
  score = 0; // 当前分数
  isGameOver = false; // 游戏是否结束
  pool = new Pool(); // 初始化对象池

  constructor() {
    // 确保单例模式
    if (instance) return instance;

    instance = this;
  }

  // 重置游戏状态
  reset() {
    // 清理所有动画的定时器
    this.animations.forEach((ani) => {
      if (ani.isPlaying) {
        ani.stopAnimation();
      }
    });

    this.frame = 0; // 当前帧数
    this.score = 0; // 当前分数

    // 清理并回收所有金币到对象池
    this.coins.forEach((coin) => {
      coin.visible = false;
      coin.isActive = false;
      this.pool.recover('coin', coin);
    });

    this.bullets = []; // 清空子弹
    this.enemys = []; // 清空敌人
    this.coins = []; // 清空金币数组
    this.animations = []; // 清空动画
    this.isGameOver = false; // 游戏是否结束
  }

  // 游戏结束
  gameOver() {
    this.isGameOver = true;
  }

  /**
   * 回收敌人，进入对象池
   * 此后不进入帧循环
   * @param {Object} enemy - 要回收的敌人对象
   */
  removeEnemy(enemy) {
    const index = this.enemys.indexOf(enemy);
    if (index > -1) {
      this.enemys.splice(index, 1);
      this.pool.recover('enemy', enemy); // 回收敌人到对象池
    }
  }

  /**
   * 回收子弹，进入对象池
   * 此后不进入帧循环
   * @param {Object} bullet - 要回收的子弹对象
   */
  removeBullets(bullet) {
    const index = this.bullets.indexOf(bullet);
    if (index > -1) {
      this.bullets.splice(index, 1);
      this.pool.recover('bullet', bullet); // 回收子弹到对象池
    }
  }

  /**
   * 回收金币，进入对象池
   * 此后不进入帧循环
   * @param {Object} coin - 要回收的金币对象
   */
  removeCoin(coin) {
    const index = this.coins.indexOf(coin);
    if (index > -1) {
      this.coins.splice(index, 1);
      this.pool.recover('coin', coin); // 回收金币到对象池
    }
  }
}
