import Emitter from '../libs/tinyemitter';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../render';

// 尝试加载图片资源
let atlas = null;
let atlasLoaded = false;
try {
  atlas = wx.createImage();
  atlas.onload = () => { atlasLoaded = true; };
  atlas.onerror = () => { atlasLoaded = false; };
  atlas.src = 'images/Common.png';
} catch (e) {
  atlasLoaded = false;
}

export default class GameInfo extends Emitter {
  constructor() {
    super();

    this.btnArea = {
      startX: SCREEN_WIDTH / 2 - 60,
      startY: SCREEN_HEIGHT / 2 - 100 + 180,
      endX: SCREEN_WIDTH / 2 + 60,
      endY: SCREEN_HEIGHT / 2 - 100 + 220,
    };

    // 绑定触摸事件
    wx.onTouchStart(this.touchEventHandler.bind(this))
  }

  render(ctx) {
    this.renderGameScore(ctx, GameGlobal.databus.score); // 绘制当前分数

    // 游戏结束时停止帧循环并显示游戏结束画面
    if (GameGlobal.databus.isGameOver) {
      this.renderGameOver(ctx, GameGlobal.databus.score); // 绘制游戏结束画面
    }
  }

  renderGameScore(ctx, score) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('分数: ' + score, 10, 30);
  }

  renderGameOver(ctx, score) {
    this.drawGameOverImage(ctx);
    this.drawGameOverText(ctx, score);
    this.drawRestartButton(ctx);
  }

  drawGameOverImage(ctx) {
    if (atlasLoaded && atlas) {
      ctx.drawImage(
        atlas,
        0,
        0,
        119,
        108,
        SCREEN_WIDTH / 2 - 150,
        SCREEN_HEIGHT / 2 - 100,
        300,
        300
      );
    } else {
      // 图片加载失败，绘制简单的背景框
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(SCREEN_WIDTH / 2 - 150, SCREEN_HEIGHT / 2 - 100, 300, 300);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(SCREEN_WIDTH / 2 - 150, SCREEN_HEIGHT / 2 - 100, 300, 300);
    }
  }

  drawGameOverText(ctx, score) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      '游戏结束',
      SCREEN_WIDTH / 2,
      SCREEN_HEIGHT / 2 - 100 + 50
    );
    ctx.fillText(
      `得分: ${score}`,
      SCREEN_WIDTH / 2,
      SCREEN_HEIGHT / 2 - 100 + 130
    );
  }

  drawRestartButton(ctx) {
    const btnX = SCREEN_WIDTH / 2 - 60;
    const btnY = SCREEN_HEIGHT / 2 - 100 + 180;
    const btnWidth = 120;
    const btnHeight = 40;

    if (atlasLoaded && atlas) {
      ctx.drawImage(
        atlas,
        120,
        6,
        39,
        24,
        btnX,
        btnY,
        btnWidth,
        btnHeight
      );
    } else {
      // 图片加载失败，绘制简单的按钮
      ctx.fillStyle = '#4CAF50';
      ctx.fillRect(btnX, btnY, btnWidth, btnHeight);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(btnX, btnY, btnWidth, btnHeight);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('重新开始', btnX + btnWidth / 2, btnY + btnHeight / 2);
  }

  touchEventHandler(event) {
    const { clientX, clientY } = event.touches[0]; // 获取触摸点的坐标

    // 当前只有游戏结束时展示了UI，所以只处理游戏结束时的状态
    if (GameGlobal.databus.isGameOver) {
      // 检查触摸是否在按钮区域内
      if (
        clientX >= this.btnArea.startX &&
        clientX <= this.btnArea.endX &&
        clientY >= this.btnArea.startY &&
        clientY <= this.btnArea.endY
      ) {
        // 调用重启游戏的回调函数
        this.emit('restart');
      }
    }
  }
}
