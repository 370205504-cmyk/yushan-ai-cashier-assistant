/**
 * AI餐饮经营日报 - 独立启动入口
 * 第一阶段 + 第二阶段配方管理
 */

const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 静态文件
app.use(express.static(path.join(__dirname, 'web')));

// 路由
const dailyReportRoutes = require('./routes/daily-report');
const authRoutes = require('./routes/auth-simple');
const storeRoutes = require('./routes/store');
const recipeRoutes = require('./routes/recipe');
const pricingRoutes = require('./routes/pricing');

app.use('/api/v1/daily-report', dailyReportRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/store', storeRoutes);
app.use('/api/v1/recipe', recipeRoutes);
app.use('/api/v1/pricing', pricingRoutes);

// 页面路由
app.get('/', (req, res) => res.redirect('/login'));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'web/login.html')));
app.get('/daily-report', (req, res) => res.sendFile(path.join(__dirname, 'web/daily-report.html')));
app.get('/recipe-management', (req, res) => res.sendFile(path.join(__dirname, 'web/recipe-management.html')));

// 健康检查
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 404
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ success: false, message: '接口不存在' });
  } else {
    res.sendFile(path.join(__dirname, 'web/404.html'));
  }
});

// 初始化数据库并启动
async function start() {
  const db = require('./database/db');
  await db.initialize();
  console.log('✅ 数据库初始化成功');
  
  app.listen(PORT, () => {
    console.log('');
    console.log('==========================================');
    console.log('  📊 AI餐饮经营日报 + 配方管理 已启动');
    console.log('  🌐 访问地址: http://localhost:' + PORT + '/login');
    console.log('==========================================');
    console.log('');
    console.log('📚 功能模块：');
    console.log('  - 日报管理: /daily-report');
    console.log('  - 配方管理: /recipe-management');
    console.log('');
  });
}

start().catch(err => {
  console.error('启动失败:', err);
  process.exit(1);
});
