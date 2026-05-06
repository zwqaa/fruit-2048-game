/**
 * 音频测试工具
 * 在微信开发者工具控制台运行，检测音频是否能正常播放
 */

export function testAudio() {
  console.log('========== 音频测试 ==========');
  
  // 测试背景音乐
  console.log('1. 测试背景音乐播放...');
  const bgm = wx.createInnerAudioContext();
  bgm.src = 'audio/bgm.mp3';
  
  bgm.onCanplay(() => {
    console.log('✅ bgm.mp3 加载成功，可以播放');
  });
  
  bgm.onPlay(() => {
    console.log('✅ bgm.mp3 开始播放');
    // 3秒后停止测试
    setTimeout(() => {
      bgm.stop();
      bgm.destroy();
      console.log('测试结束');
    }, 3000);
  });
  
  bgm.onError((err) => {
    console.error('❌ bgm.mp3 播放失败:', err);
    console.error('   错误码:', err.errCode);
    console.error('   错误信息:', err.errMsg);
    console.log('\n可能的原因：');
    console.log('   1. 文件 audio/bgm.mp3 不存在');
    console.log('   2. 文件名拼写错误（注意大小写）');
    console.log('   3. 音频格式不支持（需要 MP3）');
    console.log('   4. iOS 静音模式开启');
  });
  
  console.log('正在加载 audio/bgm.mp3...');
  bgm.play();
  
  // 检查微信音频权限
  console.log('\n2. 检查系统信息...');
  const info = wx.getSystemInfoSync();
  console.log('   平台:', info.platform);
  console.log('   系统:', info.system);
  console.log('   微信版本:', info.version);
}

export function checkAudioFiles() {
  console.log('========== 检查音频文件 ==========');
  
  const files = [
    'audio/bgm.mp3',
    'audio/start.mp3',
    'audio/move.mp3',
    'audio/merge.mp3',
    'audio/spawn.mp3',
    'audio/gameover.mp3',
    'audio/record.mp3',
    'audio/click.mp3'
  ];
  
  files.forEach(file => {
    const sound = wx.createInnerAudioContext();
    sound.src = file;
    
    sound.onCanplay(() => {
      console.log(`✅ ${file} 存在`);
      sound.destroy();
    });
    
    sound.onError(() => {
      console.log(`❌ ${file} 不存在或无法加载`);
      sound.destroy();
    });
    
    // 尝试加载但不播放
    setTimeout(() => sound.destroy(), 100);
  });
}

// 在控制台运行：
// import { testAudio, checkAudioFiles } from './js/audio-test.js';
// testAudio();
