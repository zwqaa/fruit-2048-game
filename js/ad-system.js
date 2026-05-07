/**
 * 广告系统
 * 激励视频广告复活机制 + 插屏广告
 */

export default class AdSystem {
  constructor() {
    this.rewardedAd = null;
    this.interstitialAd = null;
    this.bannerAd = null;

    // 广告ID（需要替换为实际的广告单元ID）
    this.adUnitIds = {
      rewarded: 'adunit-rewarded-id',      // 激励视频
      interstitial: 'adunit-interstitial-id', // 插屏广告
      banner: 'adunit-banner-id'            // 横幅广告
    };

    this.isAdLoading = false;
    this.lastAdShowTime = 0;
    this.adCooldown = 60000; // 广告冷却时间（1分钟）

    this.init();
  }

  /**
   * 初始化广告
   */
  init() {
    this.initRewardedAd();
    this.initInterstitialAd();
  }

  /**
   * 初始化激励视频广告
   */
  initRewardedAd() {
    if (!wx.createRewardedVideoAd) {
      console.log('[广告] 激励视频广告不支持');
      return;
    }

    try {
      this.rewardedAd = wx.createRewardedVideoAd({
        adUnitId: this.adUnitIds.rewarded
      });

      // 监听关闭事件
      this.rewardedAd.onClose((res) => {
        this.isAdLoading = false;

        if (res && res.isEnded) {
          // 正常播放结束，发放奖励
          console.log('[广告] 激励视频播放完成');
          if (this.onRewardedAdComplete) {
            this.onRewardedAdComplete();
          }
        } else {
          // 中途关闭
          console.log('[广告] 激励视频中途关闭');
          if (this.onRewardedAdSkip) {
            this.onRewardedAdSkip();
          }
        }
      });

      // 监听错误事件
      this.rewardedAd.onError((err) => {
        console.error('[广告] 激励视频错误:', err);
        this.isAdLoading = false;
        if (this.onRewardedAdError) {
          this.onRewardedAdError(err);
        }
      });

      // 预加载
      this.rewardedAd.load().catch(err => {
        console.log('[广告] 激励视频预加载失败:', err);
      });

    } catch (e) {
      console.error('[广告] 激励视频初始化失败:', e);
    }
  }

  /**
   * 初始化插屏广告
   */
  initInterstitialAd() {
    if (!wx.createInterstitialAd) {
      console.log('[广告] 插屏广告不支持');
      return;
    }

    try {
      this.interstitialAd = wx.createInterstitialAd({
        adUnitId: this.adUnitIds.interstitial
      });

      this.interstitialAd.onError((err) => {
        console.error('[广告] 插屏广告错误:', err);
      });

    } catch (e) {
      console.error('[广告] 插屏广告初始化失败:', e);
    }
  }

  /**
   * 显示激励视频广告（复活用）
   */
  showReviveAd(onComplete, onSkip, onError) {
    if (!this.rewardedAd) {
      onError && onError({ errMsg: '广告未初始化' });
      return;
    }

    if (this.isAdLoading) {
      onError && onError({ errMsg: '广告加载中' });
      return;
    }

    this.isAdLoading = true;
    this.onRewardedAdComplete = () => {
      this.lastAdShowTime = Date.now();
      onComplete && onComplete();
    };
    this.onRewardedAdSkip = () => {
      onSkip && onSkip();
    };
    this.onRewardedAdError = (err) => {
      this.isAdLoading = false;
      onError && onError(err);
    };

    this.rewardedAd.show().catch(() => {
      // 如果展示失败，尝试加载后重新展示
      this.rewardedAd.load().then(() => {
        return this.rewardedAd.show();
      }).catch(err => {
        console.error('[广告] 激励视频展示失败:', err);
        this.isAdLoading = false;
        onError && onError(err);
      });
    });
  }

  /**
   * 显示插屏广告
   */
  showInterstitialAd() {
    if (!this.interstitialAd) return;

    // 检查冷却时间
    const now = Date.now();
    if (now - this.lastAdShowTime < this.adCooldown) {
      return;
    }

    this.interstitialAd.show().catch((err) => {
      console.error('[广告] 插屏广告展示失败:', err);
    });

    this.lastAdShowTime = now;
  }

  /**
   * 创建横幅广告
   */
  createBannerAd() {
    if (!wx.createBannerAd) return;

    try {
      // 获取系统信息以确定广告尺寸
      const sysInfo = wx.getSystemInfoSync();

      this.bannerAd = wx.createBannerAd({
        adUnitId: this.adUnitIds.banner,
        style: {
          left: 0,
          top: sysInfo.windowHeight - 80,
          width: sysInfo.windowWidth,
          height: 80
        },
        adIntervals: 30 // 自动刷新间隔（秒）
      });

      this.bannerAd.onError((err) => {
        console.error('[广告] 横幅广告错误:', err);
      });

      return this.bannerAd;
    } catch (e) {
      console.error('[广告] 横幅广告创建失败:', e);
      return null;
    }
  }

  /**
   * 显示横幅广告
   */
  showBannerAd() {
    if (!this.bannerAd) {
      this.createBannerAd();
    }

    if (this.bannerAd) {
      this.bannerAd.show().catch(err => {
        console.error('[广告] 横幅广告展示失败:', err);
      });
    }
  }

  /**
   * 隐藏横幅广告
   */
  hideBannerAd() {
    if (this.bannerAd) {
      this.bannerAd.hide();
    }
  }

  /**
   * 销毁横幅广告
   */
  destroyBannerAd() {
    if (this.bannerAd) {
      this.bannerAd.destroy();
      this.bannerAd = null;
    }
  }

  /**
   * 渲染复活按钮（游戏结束界面）
   */
  renderReviveButton(ctx, x, y, onClick) {
    const btnWidth = 160;
    const btnHeight = 50;

    // 按钮背景（金色渐变）
    const grad = ctx.createLinearGradient(0, y - btnHeight/2, 0, y + btnHeight/2);
    grad.addColorStop(0, '#FFD700');
    grad.addColorStop(0.5, '#FFA500');
    grad.addColorStop(1, '#FF8C00');

    ctx.fillStyle = grad;
    this.roundRect(ctx, x - btnWidth/2, y - btnHeight/2, btnWidth, btnHeight, 25);
    ctx.fill();

    // 按钮边框
    ctx.strokeStyle = '#FF6347';
    ctx.lineWidth = 3;
    this.roundRect(ctx, x - btnWidth/2, y - btnHeight/2, btnWidth, btnHeight, 25);
    ctx.stroke();

    // 按钮文字
    ctx.fillStyle = '#8B0000';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📺 观看广告复活', x, y);

    // 副标题
    ctx.fillStyle = '#666666';
    ctx.font = '11px Arial';
    ctx.fillText('继续当前进度', x, y + 25);

    // 存储回调
    this._reviveCallback = onClick;
  }

  /**
   * 处理复活按钮触摸
   */
  handleReviveTouch(touchX, touchY, buttonX, buttonY) {
    const btnWidth = 160;
    const btnHeight = 50;

    if (touchX >= buttonX - btnWidth/2 && touchX <= buttonX + btnWidth/2 &&
        touchY >= buttonY - btnHeight/2 && touchY <= buttonY + btnHeight/2) {
      if (this._reviveCallback) {
        this._reviveCallback();
      }
      return true;
    }
    return false;
  }

  /**
   * 绘制圆角矩形辅助方法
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
   * 检查是否可以显示广告（冷却时间）
   */
  canShowAd() {
    return Date.now() - this.lastAdShowTime >= this.adCooldown;
  }

  /**
   * 获取剩余冷却时间（秒）
   */
  getCooldownSeconds() {
    const remaining = this.adCooldown - (Date.now() - this.lastAdShowTime);
    return Math.max(0, Math.ceil(remaining / 1000));
  }
}

/**
 * 分享功能（微信好友/朋友圈）
 */
export function initShareMenu() {
  if (wx.showShareMenu) {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  }

  // 设置分享内容
  wx.onShareAppMessage(() => {
    return {
      title: '文明火种：卡尔达舍夫进化',
      desc: '从陨石到宇宙主宰，见证文明的终极进化！',
      imageUrl: '', // 可替换为分享图URL
      query: 'from=share'
    };
  });

  wx.onShareTimeline(() => {
    return {
      title: '我创造了' + (this.highScore || 0) + '分的文明！你能超越吗？',
      query: 'from=timeline'
    };
  });
}

/**
 * 云端排行榜（使用微信云开发）
 */
export class Leaderboard {
  constructor() {
    this.db = null;
    this.isCloudAvailable = false;

    this.init();
  }

  async init() {
    try {
      if (wx.cloud) {
        wx.cloud.init({
          env: 'your-cloud-env-id',  // 替换为实际云环境ID
          traceUser: true
        });
        this.db = wx.cloud.database();
        this.isCloudAvailable = true;
      }
    } catch (e) {
      console.log('[云开发] 初始化失败:', e);
    }
  }

  /**
   * 提交分数到排行榜
   */
  async submitScore(score, maxLevel) {
    if (!this.isCloudAvailable) return false;

    try {
      const { data: openid } = await wx.cloud.callFunction({
        name: 'getOpenId'
      });

      await this.db.collection('leaderboard').add({
        data: {
          openid: openid,
          score: score,
          maxLevel: maxLevel,
          createTime: this.db.serverDate()
        }
      });

      return true;
    } catch (e) {
      console.error('[排行榜] 提交失败:', e);
      return false;
    }
  }

  /**
   * 获取排行榜数据
   */
  async getLeaderboard(limit = 10) {
    if (!this.isCloudAvailable) return [];

    try {
      const { data } = await this.db.collection('leaderboard')
        .orderBy('score', 'desc')
        .limit(limit)
        .get();

      return data;
    } catch (e) {
      console.error('[排行榜] 获取失败:', e);
      return [];
    }
  }
}
