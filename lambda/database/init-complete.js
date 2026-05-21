/**
 * 完整数据库初始化脚本
 * 第一阶段 + 第二阶段 所有表
 */
const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

// 数据库路径
const DB_PATH = path.join(__dirname, 'data', 'cashier.db');

// 确保目录存在
const fs = require('fs');
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

console.log('🔧 正在初始化完整数据库...\n');
const db = new Database(DB_PATH);

try {
  // ============================================
  // 第一阶段：日报管理表
  // ============================================
  console.log('📊 初始化第一阶段表结构...');

  // 门店表
  db.exec(`
    CREATE TABLE IF NOT EXISTS stores (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      address VARCHAR(200),
      phone VARCHAR(20),
      created_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 用户表
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username VARCHAR(50) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(20) DEFAULT 'owner',
      store_id VARCHAR(50),
      name VARCHAR(100),
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      last_login DATETIME
    )
  `);

  // 日报主表
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id VARCHAR(50) DEFAULT 'default' NOT NULL,
      date DATE NOT NULL,
      revenue DECIMAL(12, 2) NOT NULL DEFAULT 0,
      customer_count INTEGER NOT NULL DEFAULT 0,
      avg_ticket DECIMAL(10, 2) DEFAULT 0,
      top_dishes TEXT,
      food_cost DECIMAL(10, 2) DEFAULT 0,
      labor_cost DECIMAL(10, 2) DEFAULT 0,
      other_cost DECIMAL(10, 2) DEFAULT 0,
      total_cost DECIMAL(10, 2) DEFAULT 0,
      gross_profit DECIMAL(12, 2) DEFAULT 0,
      gross_margin DECIMAL(5, 2) DEFAULT 0,
      weather VARCHAR(50) DEFAULT '',
      events TEXT DEFAULT '',
      ai_analysis TEXT,
      analyzed_at DATETIME,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
      UNIQUE(store_id, date)
    )
  `);

  // 索引
  db.exec('CREATE INDEX IF NOT EXISTS idx_daily_reports_store_date ON daily_reports(store_id, date)');

  // ============================================
  // 第二阶段：配方管理表
  // ============================================
  console.log('🍳 初始化第二阶段表结构...');

  // 食材分类表
  db.exec(`
    CREATE TABLE IF NOT EXISTS ingredient_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(100) NOT NULL,
      icon VARCHAR(50),
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 食材表
  db.exec(`
    CREATE TABLE IF NOT EXISTS ingredients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(100) NOT NULL,
      category_id INTEGER,
      unit VARCHAR(20) NOT NULL,
      unit_price DECIMAL(10, 2) DEFAULT 0,
      supplier VARCHAR(200),
      status VARCHAR(20) DEFAULT 'active',
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 食材价格历史表
  db.exec(`
    CREATE TABLE IF NOT EXISTS ingredient_price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ingredient_id INTEGER NOT NULL,
      old_price DECIMAL(10, 2),
      new_price DECIMAL(10, 2) NOT NULL,
      change_reason VARCHAR(200),
      operator VARCHAR(100),
      created_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 菜品分类表
  db.exec(`
    CREATE TABLE IF NOT EXISTS dish_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(100) NOT NULL,
      icon VARCHAR(50),
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 菜品表
  db.exec(`
    CREATE TABLE IF NOT EXISTS dishes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(100) NOT NULL,
      category_id INTEGER,
      unit VARCHAR(20) DEFAULT '份',
      selling_price DECIMAL(10, 2) DEFAULT 0,
      cost_price DECIMAL(10, 2) DEFAULT 0,
      gross_margin_percent DECIMAL(5, 2) DEFAULT 0,
      difficulty VARCHAR(20) DEFAULT 'easy',
      status VARCHAR(20) DEFAULT 'active',
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 配方表
  db.exec(`
    CREATE TABLE IF NOT EXISTS recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dish_id INTEGER NOT NULL UNIQUE,
      name VARCHAR(200),
      cook_method TEXT,
      tips TEXT,
      estimated_cost DECIMAL(10, 2) DEFAULT 0,
      status VARCHAR(20) DEFAULT 'active',
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 配方食材表
  db.exec(`
    CREATE TABLE IF NOT EXISTS recipe_ingredients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipe_id INTEGER NOT NULL,
      ingredient_id INTEGER NOT NULL,
      quantity DECIMAL(10, 3) NOT NULL,
      unit VARCHAR(20) NOT NULL,
      unit_price DECIMAL(10, 2),
      cost DECIMAL(10, 2),
      created_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 成本计算记录表
  db.exec(`
    CREATE TABLE IF NOT EXISTS cost_calculations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dish_id INTEGER NOT NULL,
      calculation_type VARCHAR(50) NOT NULL,
      total_cost DECIMAL(10, 2) NOT NULL,
      suggested_price DECIMAL(10, 2),
      selling_price DECIMAL(10, 2),
      gross_margin DECIMAL(5, 2),
      is_auto_calculated BOOLEAN DEFAULT TRUE,
      created_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 定价建议表
  db.exec(`
    CREATE TABLE IF NOT EXISTS price_suggestions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dish_id INTEGER NOT NULL,
      cost_price DECIMAL(10, 2) NOT NULL,
      current_price DECIMAL(10, 2),
      suggested_price DECIMAL(10, 2) NOT NULL,
      price_range_min DECIMAL(10, 2),
      price_range_max DECIMAL(10, 2),
      confidence DECIMAL(5, 2),
      factors TEXT,
      reasoning TEXT,
      status VARCHAR(20) DEFAULT 'pending',
      created_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 价格历史表
  db.exec(`
    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dish_id INTEGER NOT NULL,
      old_price DECIMAL(10, 2),
      new_price DECIMAL(10, 2) NOT NULL,
      change_reason VARCHAR(200),
      change_type VARCHAR(50),
      operator VARCHAR(100),
      created_at DATETIME DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // ============================================
  // 基础数据初始化
  // ============================================
  console.log('📝 插入基础数据...');

  // 插入默认门店
  db.prepare(`INSERT OR IGNORE INTO stores (id, name, phone) VALUES (?, ?, ?)`)
    .run('store_001', '雨姗餐厅（总店）', '13800138000');

  // 插入默认用户（密码：admin123）
  const adminHash = bcrypt.hashSync('admin123', 10);
  db.prepare(`INSERT OR IGNORE INTO users (username, password_hash, role, store_id, name) VALUES (?, ?, ?, ?, ?)`)
    .run('admin', adminHash, 'super_admin', 'store_001', '管理员');

  // 插入食材分类
  const ingredientCategories = [
    { id: 1, name: '肉类', icon: '🥩', sort_order: 1 },
    { id: 2, name: '蔬菜', icon: '🥬', sort_order: 2 },
    { id: 3, name: '水产', icon: '🐟', sort_order: 3 },
    { id: 4, name: '禽蛋', icon: '🥚', sort_order: 4 },
    { id: 5, name: '粮油调料', icon: '🧂', sort_order: 5 },
    { id: 6, name: '豆制品', icon: '🫘', sort_order: 6 },
    { id: 7, name: '菌菇类', icon: '🍄', sort_order: 7 },
    { id: 8, name: '米面主食', icon: '🍚', sort_order: 8 }
  ];
  const insertIngCat = db.prepare('INSERT OR IGNORE INTO ingredient_categories (id, name, icon, sort_order) VALUES (?, ?, ?, ?)');
  for (const cat of ingredientCategories) {
    insertIngCat.run(cat.id, cat.name, cat.icon, cat.sort_order);
  }

  // 插入菜品分类
  const dishCategories = [
    { id: 1, name: '招牌菜', icon: '⭐', sort_order: 1 },
    { id: 2, name: '凉菜', icon: '🥗', sort_order: 2 },
    { id: 3, name: '热菜', icon: '🍳', sort_order: 3 },
    { id: 4, name: '汤羹', icon: '🍲', sort_order: 4 },
    { id: 5, name: '主食', icon: '🍚', sort_order: 5 },
    { id: 6, name: '饮品', icon: '🥤', sort_order: 6 }
  ];
  const insertDishCat = db.prepare('INSERT OR IGNORE INTO dish_categories (id, name, icon, sort_order) VALUES (?, ?, ?, ?)');
  for (const cat of dishCategories) {
    insertDishCat.run(cat.id, cat.name, cat.icon, cat.sort_order);
  }

  // 插入示例食材
  const ingredients = [
    { name: '五花肉', category_id: 1, unit: 'kg', unit_price: 28.00, supplier: '本地市场' },
    { name: '里脊肉', category_id: 1, unit: 'kg', unit_price: 35.00, supplier: '本地市场' },
    { name: '排骨', category_id: 1, unit: 'kg', unit_price: 42.00, supplier: '本地市场' },
    { name: '鸡胸肉', category_id: 1, unit: 'kg', unit_price: 18.00, supplier: '本地市场' },
    { name: '土豆', category_id: 2, unit: 'kg', unit_price: 4.00, supplier: '本地市场' },
    { name: '西红柿', category_id: 2, unit: 'kg', unit_price: 6.00, supplier: '本地市场' },
    { name: '黄瓜', category_id: 2, unit: 'kg', unit_price: 5.00, supplier: '本地市场' },
    { name: '青椒', category_id: 2, unit: 'kg', unit_price: 7.00, supplier: '本地市场' },
    { name: '葱', category_id: 2, unit: 'kg', unit_price: 8.00, supplier: '本地市场' },
    { name: '姜', category_id: 2, unit: 'kg', unit_price: 12.00, supplier: '本地市场' },
    { name: '蒜', category_id: 2, unit: 'kg', unit_price: 15.00, supplier: '本地市场' },
    { name: '鸡蛋', category_id: 4, unit: '个', unit_price: 0.80, supplier: '本地市场' },
    { name: '食用油', category_id: 5, unit: 'L', unit_price: 12.00, supplier: '超市' },
    { name: '酱油', category_id: 5, unit: 'L', unit_price: 8.00, supplier: '超市' },
    { name: '盐', category_id: 5, unit: 'kg', unit_price: 3.00, supplier: '超市' },
    { name: '糖', category_id: 5, unit: 'kg', unit_price: 7.00, supplier: '超市' }
  ];
  const insertIng = db.prepare('INSERT OR IGNORE INTO ingredients (name, category_id, unit, unit_price, supplier) VALUES (?, ?, ?, ?, ?)');
  for (const ing of ingredients) {
    insertIng.run(ing.name, ing.category_id, ing.unit, ing.unit_price, ing.supplier);
  }

  // 插入示例菜品
  const dishes = [
    { name: '宫保鸡丁', category_id: 3, unit: '份', selling_price: 38.00, difficulty: 'easy', status: 'active' },
    { name: '鱼香肉丝', category_id: 3, unit: '份', selling_price: 32.00, difficulty: 'easy', status: 'active' },
    { name: '麻婆豆腐', category_id: 3, unit: '份', selling_price: 26.00, difficulty: 'easy', status: 'active' },
    { name: '红烧肉', category_id: 1, unit: '份', selling_price: 48.00, difficulty: 'medium', status: 'active' },
    { name: '西红柿炒鸡蛋', category_id: 3, unit: '份', selling_price: 18.00, difficulty: 'easy', status: 'active' },
    { name: '酸辣土豆丝', category_id: 3, unit: '份', selling_price: 16.00, difficulty: 'easy', status: 'active' }
  ];
  const insertDish = db.prepare('INSERT OR IGNORE INTO dishes (name, category_id, unit, selling_price, difficulty, status) VALUES (?, ?, ?, ?, ?, ?)');
  for (const dish of dishes) {
    insertDish.run(dish.name, dish.category_id, dish.unit, dish.selling_price, dish.difficulty, dish.status);
  }

  // ============================================
  // 插入示例日报数据
  // ============================================
  console.log('📅 插入示例日报数据...');
  
  const today = new Date();
  for (let i = 7; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    const revenue = 2000 + Math.floor(Math.random() * 2000);
    const customerCount = 30 + Math.floor(Math.random() * 50);
    const avgTicket = Math.round(revenue / customerCount * 100) / 100;
    const foodCost = Math.round(revenue * 0.35 * 100) / 100;
    const laborCost = Math.round(revenue * 0.25 * 100) / 100;
    const otherCost = Math.round(revenue * 0.1 * 100) / 100;
    const totalCost = foodCost + laborCost + otherCost;
    const grossProfit = revenue - totalCost;
    const grossMargin = revenue > 0 ? (grossProfit / revenue * 100).toFixed(2) : 0;
    
    const topDishes = JSON.stringify([
      { name: '宫保鸡丁', count: Math.floor(Math.random() * 20) + 5 },
      { name: '红烧肉', count: Math.floor(Math.random() * 15) + 3 },
      { name: '鱼香肉丝', count: Math.floor(Math.random() * 18) + 4 }
    ]);
    
    db.prepare(`
      INSERT OR IGNORE INTO daily_reports 
      (store_id, date, revenue, customer_count, avg_ticket, top_dishes, 
       food_cost, labor_cost, other_cost, total_cost, gross_profit, gross_margin)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'store_001', dateStr, revenue, customerCount, avgTicket, topDishes,
      foodCost, laborCost, otherCost, totalCost, grossProfit, grossMargin
    );
  }

  console.log('✅ 数据库初始化完成！\n');

  // 验证结果
  console.log('📊 数据统计:');
  const countTable = (name) => {
    const c = db.prepare(`SELECT COUNT(*) as c FROM ${name}`).get();
    console.log(`  ${name}: ${c.c} 条记录`);
  };
  countTable('stores');
  countTable('users');
  countTable('daily_reports');
  countTable('ingredient_categories');
  countTable('ingredients');
  countTable('dish_categories');
  countTable('dishes');

  db.close();
  console.log('\n🎉 初始化完成！');

} catch (error) {
  console.error('❌ 初始化失败:', error);
  db.close();
  process.exit(1);
}
