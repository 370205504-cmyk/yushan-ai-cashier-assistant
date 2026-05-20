/**
 * 第二阶段配方管理数据库初始化
 */
const path = require('path');
const fs = require('fs');
const { init } = require('../database/db');

async function initRecipeDatabase() {
    console.log('📦 开始初始化配方管理数据库...');
    
    try {
        const db = await init();
        
        // 读取SQL脚本
        const sqlPath = path.join(__dirname, 'init-recipe-cost.sql');
        let sqlContent;
        
        try {
            sqlContent = fs.readFileSync(sqlPath, 'utf8');
        } catch (e) {
            console.warn('⚠️  直接读取SQL文件失败，将执行内置SQL');
            
            // 内置SQL脚本（简化版）
            sqlContent = `
-- 食材分类表
CREATE TABLE IF NOT EXISTS ingredient_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  icon VARCHAR(50),
  sort_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
);

-- 插入分类
INSERT OR IGNORE INTO ingredient_categories (id, name, icon, sort_order) VALUES
(1, '肉类', '🥩', 1),
(2, '蔬菜', '🥬', 2),
(3, '水产', '🐟', 3),
(4, '禽蛋', '🥚', 4),
(5, '粮油调料', '🧂', 5),
(6, '其他', '📦', 10);

-- 食材表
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
);

-- 食材价格历史
CREATE TABLE IF NOT EXISTS ingredient_price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ingredient_id INTEGER NOT NULL,
  old_price DECIMAL(10, 2),
  new_price DECIMAL(10, 2) NOT NULL,
  change_reason VARCHAR(200),
  operator VARCHAR(100),
  created_at DATETIME DEFAULT (datetime('now', 'localtime'))
);

-- 菜品分类表
CREATE TABLE IF NOT EXISTS dish_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  icon VARCHAR(50),
  sort_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
);

-- 插入菜品分类
INSERT OR IGNORE INTO dish_categories (id, name, icon, sort_order) VALUES
(1, '招牌菜', '⭐', 1),
(2, '凉菜', '🥗', 2),
(3, '热菜', '🍳', 3),
(4, '汤羹', '🍲', 4),
(5, '主食', '🍚', 5),
(6, '其他', '📦', 10);

-- 菜品表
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
);

-- 配方表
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
);

-- 配方食材表
CREATE TABLE IF NOT EXISTS recipe_ingredients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipe_id INTEGER NOT NULL,
  ingredient_id INTEGER NOT NULL,
  quantity DECIMAL(10, 3) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  unit_price DECIMAL(10, 2),
  cost DECIMAL(10, 2),
  created_at DATETIME DEFAULT (datetime('now', 'localtime'))
);

-- 成本计算记录表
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
);

-- AI定价建议表
CREATE TABLE IF NOT EXISTS price_suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dish_id INTEGER NOT NULL,
  cost_price DECIMAL(10, 2) NOT NULL,
  current_price DECIMAL(10, 2),
  suggested_price DECIMAL(10, 2) NOT NULL,
  price_range_min DECIMAL(10, 2),
  price_range_max DECIMAL(10, 2),
  confidence DECIMAL(3, 2),
  factors TEXT,
  reasoning TEXT,
  status VARCHAR(20) DEFAULT 'pending',
  created_at DATETIME DEFAULT (datetime('now', 'localtime'))
);

-- 定价历史表
CREATE TABLE IF NOT EXISTS price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dish_id INTEGER NOT NULL,
  old_price DECIMAL(10, 2),
  new_price DECIMAL(10, 2) NOT NULL,
  change_reason VARCHAR(200),
  change_type VARCHAR(50),
  operator VARCHAR(100),
  created_at DATETIME DEFAULT (datetime('now', 'localtime'))
);
`;
        }
        
        // 执行SQL
        const statements = sqlContent.split(';').filter(s => s.trim());
        
        for (const stmt of statements) {
            try {
                await db.run(stmt);
            } catch (e) {
                // 忽略表已存在的错误
                if (!e.message.includes('already exists')) {
                    console.warn('⚠️  执行SQL出错:', e.message);
                }
            }
        }
        
        console.log('✅ 配方管理数据库表创建完成');
        
        // 检查并创建索引
        const indexSQLs = [
            'CREATE INDEX IF NOT EXISTS idx_ingredients_category ON ingredients(category_id)',
            'CREATE INDEX IF NOT EXISTS idx_ingredients_name ON ingredients(name)',
            'CREATE INDEX IF NOT EXISTS idx_dishes_category ON dishes(category_id)',
            'CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id)',
            'CREATE INDEX IF NOT EXISTS idx_price_suggestions_dish ON price_suggestions(dish_id)'
        ];
        
        for (const idxSQL of indexSQLs) {
            try {
                await db.run(idxSQL);
            } catch (e) {
                // 忽略索引已存在的错误
            }
        }
        
        console.log('✅ 数据库索引创建完成');
        
        await db.close();
        console.log('\n🎉 配方管理数据库初始化成功！');
        
    } catch (error) {
        console.error('❌ 初始化数据库失败:', error);
        throw error;
    }
}

// 如果直接运行此文件
if (require.main === module) {
    initRecipeDatabase().catch(err => {
        console.error(err);
        process.exit(1);
    });
}

module.exports = { initRecipeDatabase };
