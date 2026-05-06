/**
 * 极简音乐测试 - 直接运行这个文件
 * 在微信开发者工具 Console 中粘贴这段代码即可测试
 */

// 方法1：使用 wx.createInnerAudioContext
function testMusic1() {
  console.log('=== 方法1: InnerAudioContext ===');
  
  const bgm = wx.createInnerAudioContext();
  
  // 使用正确的路径格式
  bgm.src = 'audio/bgm.mp3';
  
  console.log('设置的路径:', bgm.src);
  
  bgm.onCanplay(() => {
    console.log('✅ 可以播放了');
    bgm.play();
  });
  
  bgm.onPlay(() => {
    console.log('▶️ 开始播放！');
    wx.showToast({ title: '播放成功！', icon: 'success' });
  });
  
  bgm.onError((err) => {
    console.error('❌ 错误:', err);
    wx.showModal({
      title: '播放失败',
      content: `错误码: ${err.errCode}\n错误信息: ${err.errMsg}`,
      showCancel: false
    });
  });
  
  // 不自动播放，等待 onCanplay
  console.log('等待加载...');
}

// 方法2：检查文件是否存在
function checkFile() {
  console.log('=== 检查文件 ===');
  
  const fs = wx.getFileSystemManager();
  
  try {
    // 检查用户文件路径
    fs.access({
      path: `${wx.env.USER_DATA_PATH}/audio/bgm.mp3`,
      success: () => console.log('✅ 文件在用户目录存在'),
      fail: () => console.log('❌ 文件不在用户目录')
    });
  } catch (e) {
    console.log('检查失败:', e);
  }
}

// 方法3：直接使用网络音频测试（如果本地不行）
function testNetworkMusic() {
  console.log('=== 测试网络音频 ===');
  
  const bgm = wx.createInnerAudioContext();
  // 使用一个公开可用的测试音频
  bgm.src = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
  
  bgm.onPlay(() => {
    console.log('✅ 网络音频播放成功');
    wx.showToast({ title: '网络音频正常', icon: 'success' });
  });
  
  bgm.onError((err) => {
    console.error('❌ 网络音频也失败:', err);
  });
  
  bgm.play();
}

// 使用方法：在微信开发者工具 Console 中运行：
// testMusic1();
// 或
// testNetworkMusic();

console.log('音乐测试工具已加载');
console.log('运行 testMusic1() 测试本地音频');
console.log('运行 testNetworkMusic() 测试网络音频');

export { testMusic1, testNetworkMusic, checkFile };
