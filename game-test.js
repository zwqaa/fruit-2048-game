/**
 * 音频测试入口
 * 用于测试音乐是否正常播放
 */

import Main from './js/main-simple.js';

new Main();

/**
 * 使用说明：
 * 1. 在微信开发者工具中，临时把 game.js 内容改成：
 *    import Main from './js/main-simple.js';
 *    new Main();
 * 
 * 2. 或者临时把 game.js 重命名为 game-backup.js
 *    然后把本文件重命名为 game.js
 * 
 * 3. 运行后点击"测试音乐"按钮
 * 
 * 4. 查看控制台输出：
 *    - 如果显示 "✅ 音乐开始播放"，说明正常
 *    - 如果显示 "❌ 播放错误"，查看错误信息
 * 
 * 5. 测试完成后，恢复原来的 game.js
 */
