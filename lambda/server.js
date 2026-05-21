const express = require('express');
const app = express();
const path = require('path');
const os = require('os');
const db = require('./database/db');

// 简化版本，先让服务跑起来
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/', express.static(path.join(__dirname, 'web')));

// 路由
const dailyReportRoutes = require('./routes/daily-report');
const authSimpleRoutes = require('./routes/auth-simple');
const recipeRoutes = require('./routes/recipe');
const pricingRoutes = require('./routes/pricing');
const storeRoutes = require('./routes/store');

app.use('/api/v1/daily-report', dailyReportRoutes);
app.use('/api/v1/auth', authSimpleRoutes);
app.use('/api/v1/recipe', recipeRoutes);
app.use('/api/v1/pricing', pricingRoutes);
app.use('/api/v1/store', storeRoutes);

// 页面路由
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'web/index-test.html'));
});

app.get('/mobile', (req, res) => {
  res.sendFile(path.join(__dirname, 'web/mobile.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'web/admin.html'));
});

app.get('/setup', (req, res) => {
  res.sendFile(path.join(__dirname, 'web/setup.html'));
});

app.get('/llm-config', (req, res) => {
  res.sendFile(path.join(__dirname, 'web/llm-config.html'));
});

app.get('/daily-report', (req, res) => {
  res.sendFile(path.join(__dirname, 'web/daily-report.html'));
});

app.get('/recipe-management', (req, res) => {
  res.sendFile(path.join(__dirname, 'web/recipe-management.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'web/login.html'));
});

// 健康检查
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0'
  });
});

const PORT = process.env.PORT || 3000;

// 启动前初始化数据库
async function startServer() {
  try {
    console.log('🗄️  初始化数据库连接...');
    await db.initialize();
    console.log('✅ 数据库连接成功');
    
    app.listen(PORT, '0.0.0.0', () => {
      // 获取本机IP地址
      const interfaces = os.networkInterfaces();
      let ip = '127.0.0.1';
      for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
          if (iface.family === 'IPv4' && !iface.internal) {
            ip = iface.address;
            break;
          }
        }
      }
      
      console.log('');
      console.log('==========================================');
      console.log('  🍳 雨姗AI收银助手已启动');
      console.log('  🌐 本地访问: http://localhost:' + PORT);
      console.log('  🌐 网络访问: http://' + ip + ':' + PORT);
      console.log('==========================================');
      console.log('');
      console.log('📚 功能模块：');
      console.log('  - 首页: http://localhost:' + PORT);
      console.log('  - 移动端: http://localhost:' + PORT + '/mobile');
      console.log('  - 日报管理: http://localhost:' + PORT + '/daily-report');
      console.log('  - 配方管理: http://localhost:' + PORT + '/recipe-management');
      console.log('  - 登录页面: http://localhost:' + PORT + '/login');
      console.log('');
      console.log('🧪 测试账号：');
      console.log('  - 用户名: admin');
      console.log('  - 密码: admin123');
      console.log('');
    });
  } catch (error) {
    console.error('❌ 启动失败:', error.message);
    process.exit(1);
  }
}

startServer();

module.exports = app;
