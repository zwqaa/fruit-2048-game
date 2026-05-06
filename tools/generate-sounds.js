/**
 * 音频生成工具 - 使用 Web Audio API 生成简单的测试音效
 * 使用方法：
 * 1. 在浏览器开发者工具控制台运行此代码
 * 2. 生成的音频会自动下载
 */

// 创建音频上下文
const AudioContext = window.AudioContext || window.webkitAudioContext;
const ctx = new AudioContext();

/**
 * 生成并下载音频
 * @param {Function} soundFunc - 生成音频的函数
 * @param {string} filename - 下载的文件名
 * @param {number} duration - 音频时长(秒)
 */
function generateAndDownload(soundFunc, filename, duration) {
  const sampleRate = 44100;
  const numChannels = 1;
  const numFrames = duration * sampleRate;
  
  // 创建离线音频上下文
  const offlineCtx = new OfflineAudioContext(numChannels, numFrames, sampleRate);
  
  // 生成声音
  soundFunc(offlineCtx, duration);
  
  // 渲染音频
  offlineCtx.startRendering().then(renderedBuffer => {
    // 转换为 WAV 格式
    const wavData = audioBufferToWav(renderedBuffer);
    const blob = new Blob([wavData], { type: 'audio/wav' });
    
    // 下载
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    
    console.log(`已生成: ${filename}`);
  });
}

/**
 * 音频缓冲区转 WAV
 */
function audioBufferToWav(buffer) {
  const length = buffer.length * 2 + 44;
  const arrayBuffer = new ArrayBuffer(length);
  const view = new DataView(arrayBuffer);
  const channels = 1;
  const sampleRate = buffer.sampleRate;
  
  // WAV 头部
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + buffer.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, buffer.length * 2, true);
  
  // 音频数据
  const data = buffer.getChannelData(0);
  let offset = 44;
  for (let i = 0; i < data.length; i++) {
    const s = Math.max(-1, Math.min(1, data[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    offset += 2;
  }
  
  return arrayBuffer;
}

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

// ==================== 音效定义 ====================

/**
 * 点击音效 - 短促的"叮"
 */
function clickSound(ctx, duration) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(800, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.05);
  
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
  
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.1);
}

/**
 * 移动音效 - 滑动声
 */
function moveSound(ctx, duration) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(200, ctx.currentTime);
  osc.frequency.linearRampToValueAtTime(150, ctx.currentTime + 0.15);
  
  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
  
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.15);
}

/**
 * 合成音效 - 愉悦的上升音
 */
function mergeSound(ctx, duration) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(400, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.3);
  
  gain.gain.setValueAtTime(0.4, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
  
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.4);
}

/**
 * 新方块出现 - 弹出声
 */
function spawnSound(ctx, duration) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(600, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.1);
  
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
  
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.15);
}

/**
 * 游戏结束 - 下降音
 */
function gameoverSound(ctx, duration) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(300, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 1);
  
  gain.gain.setValueAtTime(0.4, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1);
  
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 1);
}

/**
 * 破纪录 - 庆祝音效
 */
function recordSound(ctx, duration) {
  const notes = [523.25, 659.25, 783.99, 1046.50]; // C E G C
  
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.value = freq;
    
    const time = ctx.currentTime + i * 0.15;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.3, time + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.3);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(time);
    osc.stop(time + 0.3);
  });
}

/**
 * 开始游戏 - 启动音
 */
function startSound(ctx, duration) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'square';
  osc.frequency.setValueAtTime(440, ctx.currentTime);
  osc.frequency.setValueAtTime(554, ctx.currentTime + 0.1);
  osc.frequency.setValueAtTime(659, ctx.currentTime + 0.2);
  
  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.setValueAtTime(0.2, ctx.currentTime + 0.2);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
  
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.5);
}

// ==================== 批量生成 ====================

console.log('开始生成测试音效...');

// 生成所有音效
generateAndDownload(clickSound, 'click.wav', 0.1);
setTimeout(() => generateAndDownload(moveSound, 'move.wav', 0.15), 100);
setTimeout(() => generateAndDownload(mergeSound, 'merge.wav', 0.4), 200);
setTimeout(() => generateAndDownload(spawnSound, 'spawn.wav', 0.15), 300);
setTimeout(() => generateAndDownload(gameoverSound, 'gameover.wav', 1), 400);
setTimeout(() => generateAndDownload(recordSound, 'record.wav', 0.6), 500);
setTimeout(() => generateAndDownload(startSound, 'start.wav', 0.5), 600);

console.log('音效生成完成！文件将自动下载。');
console.log('注意：这是 WAV 格式，需要转换为 MP3 才能在微信中使用。');
console.log('可以使用在线工具转换：https://cloudconvert.com/wav-to-mp3');
