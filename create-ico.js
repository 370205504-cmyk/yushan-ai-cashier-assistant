const fs = require('fs');
const path = require('path');

console.log('🔄 正在安装 png-to-ico 依赖...');

const { execSync } = require('child_process');

try {
  console.log('📦 安装 png-to-ico...');
  execSync('npm install png-to-ico', { stdio: 'inherit' });
  
  const pngToIco = require('png-to-ico');
  const inputPath = path.join(__dirname, 'assets', 'icon.png');
  const outputPath = path.join(__dirname, 'assets', 'icon.ico');
  
  console.log(`\n📄 输入文件: ${inputPath}`);
  console.log(`💾 输出文件: ${outputPath}\n`);
  
  pngToIco(inputPath)
    .then(buf => {
      fs.writeFileSync(outputPath, buf);
      console.log('✅ ICO 文件创建成功！');
      console.log(`📁 文件位置: ${outputPath}`);
      
      const stats = fs.statSync(outputPath);
      console.log(`📊 文件大小: ${(stats.size / 1024).toFixed(2)} KB`);
    })
    .catch(err => {
      console.error('❌ 转换失败:', err);
      process.exit(1);
    });
    
} catch (error) {
  console.error('❌ 安装失败:', error.message);
  console.log('\n💡 备选方案：');
  console.log('1. 使用在线工具: https://convertio.co/png-ico/');
  console.log('2. 使用桌面工具: GIMP, Photoshop, IcoFX 等');
  console.log('3. 直接使用 PNG 图标 (electron-builder 也支持 PNG)');
  process.exit(1);
}
