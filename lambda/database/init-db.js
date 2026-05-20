/**
 * 初始化AI经营日报数据库
 */
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, 'data');
const dbPath = path.join(dataDir, 'cashier.db');

// 确保数据目录存在
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 创建数据库连接
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// 读取并执行SQL
const sqlPath = path.join(__dirname, 'init-daily-report.sql');
const sql = fs.readFileSync(sqlPath, 'utf8');

// 分割并执行每条SQL语句
const statements = sql.split(';').filter(s => s.trim());
for (const stmt of statements) {
  try {
    db.exec(stmt);
  } catch (e) {
    console.log('执行SQL:', stmt.substring(0, 50) + '...');
    console.log('错误:', e.message);
  }
}

console.log('✅ 数据库初始化完成');
console.log('📍 数据库位置:', dbPath);

// 插入一些测试数据
const today = new Date().toISOString().split('T')[0];
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

const testInsert = db.prepare(`
  INSERT OR REPLACE INTO daily_reports 
  (store_id, date, revenue, customer_count, avg_ticket, food_cost, weather)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

// 插入测试数据
testInsert.run('default', yesterday, 8500, 95, 89.47, 2800, '晴天');
testInsert.run('default', today, 9200, 102, 90.20, 3100, '多云');

console.log('✅ 测试数据已插入');
console.log('📊 今日营业额: 9200元, 客流: 102人');
console.log('📊 昨日营业额: 8500元, 客流: 95人');

db.close();
