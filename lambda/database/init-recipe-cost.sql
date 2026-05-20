-- ============================================
-- 第二阶段：配方管理与成本计算系统
-- 数据库表结构
-- ============================================

-- ============================================
-- 1. 食材分类表
-- ============================================
CREATE TABLE IF NOT EXISTS ingredient_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  name_en VARCHAR(100),
  description TEXT,
  icon VARCHAR(50),
  color VARCHAR(20),
  sort_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
);

-- 插入常见食材分类
INSERT OR IGNORE INTO ingredient_categories (id, name, icon, sort_order) VALUES
(1, '肉类', '🥩', 1),
(2, '蔬菜', '🥬', 2),
(3, '水产', '🐟', 3),
(4, '禽蛋', '🥚', 4),
(5, '粮油调料', '🧂', 5),
(6, '豆制品', '🫘', 6),
(7, '菌菇类', '🍄', 7),
(8, '米面主食', '🍚', 8),
(9, '酒水饮料', '🍺', 9),
(10, '其他', '📦', 10);

-- ============================================
-- 2. 食材表
-- ============================================
CREATE TABLE IF NOT EXISTS ingredients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  name_en VARCHAR(100),
  category_id INTEGER,
  unit VARCHAR(20) NOT NULL,              -- 计量单位：kg/g/个/升/ml
  unit_price DECIMAL(10, 2) DEFAULT 0,   -- 单价（元/单位）
  supplier VARCHAR(200),                  -- 供应商
  min_order DECIMAL(10, 2) DEFAULT 0,     -- 最小采购量
  shelf_life_days INTEGER DEFAULT 0,      -- 保质期（天）
  storage_method VARCHAR(50),             -- 存储方式
  specification VARCHAR(100),             -- 规格
  barcode VARCHAR(50),                   -- 条码
  status VARCHAR(20) DEFAULT 'active',    -- active/inactive
  remarks TEXT,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (category_id) REFERENCES ingredient_categories(id)
);

-- ============================================
-- 3. 食材价格历史表
-- ============================================
CREATE TABLE IF NOT EXISTS ingredient_price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ingredient_id INTEGER NOT NULL,
  old_price DECIMAL(10, 2),
  new_price DECIMAL(10, 2) NOT NULL,
  change_amount DECIMAL(10, 2),
  change_percent DECIMAL(5, 2),
  change_reason VARCHAR(200),             -- 调价原因
  supplier VARCHAR(200),
  operator VARCHAR(100),
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- ============================================
-- 4. 菜品分类表
-- ============================================
CREATE TABLE IF NOT EXISTS dish_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  name_en VARCHAR(100),
  description TEXT,
  icon VARCHAR(50),
  color VARCHAR(20),
  sort_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
);

-- 插入常见菜品分类
INSERT OR IGNORE INTO dish_categories (id, name, icon, sort_order) VALUES
(1, '招牌菜', '⭐', 1),
(2, '凉菜', '🥗', 2),
(3, '热菜', '🍳', 3),
(4, '汤羹', '🍲', 4),
(5, '主食', '🍚', 5),
(6, '饮品', '🥤', 6),
(7, '小吃', '🍟', 7),
(8, '套餐', '🍱', 8);

-- ============================================
-- 5. 菜品表
-- ============================================
CREATE TABLE IF NOT EXISTS dishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  name_en VARCHAR(100),
  category_id INTEGER,
  code VARCHAR(50),                      -- 菜品编码
  description TEXT,
  image_url TEXT,
  unit VARCHAR(20) DEFAULT '份',         -- 单位
  selling_price DECIMAL(10, 2) DEFAULT 0, -- 售价
  cost_price DECIMAL(10, 2) DEFAULT 0,   -- 成本价
  gross_margin DECIMAL(5, 2) DEFAULT 0,  -- 毛利率
  gross_margin_percent DECIMAL(5, 2) DEFAULT 0, -- 毛利率百分比
  prep_time INTEGER DEFAULT 15,          -- 准备时间（分钟）
  cook_time INTEGER DEFAULT 10,          -- 烹饪时间（分钟）
  difficulty VARCHAR(20) DEFAULT 'easy', -- difficulty: easy/medium/hard
  tags VARCHAR(200),                     -- 标签
  is_recommended BOOLEAN DEFAULT FALSE,   -- 是否推荐
  is_signature BOOLEAN DEFAULT FALSE,     -- 是否招牌菜
  status VARCHAR(20) DEFAULT 'active',    -- active/inactive/sold_out
  remarks TEXT,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (category_id) REFERENCES dish_categories(id)
);

-- ============================================
-- 6. 配方表（菜品配方）
-- ============================================
CREATE TABLE IF NOT EXISTS recipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dish_id INTEGER NOT NULL UNIQUE,
  name VARCHAR(200),
  description TEXT,
  servings INTEGER DEFAULT 1,             -- 份数
  prep_method TEXT,                      -- 准备方法
  cook_method TEXT,                      -- 烹饪方法
  tips TEXT,                             -- 小贴士
  image_url TEXT,
  video_url TEXT,
  difficulty VARCHAR(20) DEFAULT 'easy',
  estimated_cost DECIMAL(10, 2) DEFAULT 0, -- 估算成本
  actual_cost DECIMAL(10, 2) DEFAULT 0,   -- 实际成本
  cost_updated_at DATETIME,
  status VARCHAR(20) DEFAULT 'active',
  version INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (dish_id) REFERENCES dishes(id)
);

-- ============================================
-- 7. 配方食材表（配方明细）
-- ============================================
CREATE TABLE IF NOT EXISTS recipe_ingredients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipe_id INTEGER NOT NULL,
  ingredient_id INTEGER NOT NULL,
  quantity DECIMAL(10, 3) NOT NULL,      -- 用量
  unit VARCHAR(20) NOT NULL,            -- 单位
  unit_price DECIMAL(10, 2),             -- 当时单价
  cost DECIMAL(10, 2),                  -- 小计成本
  is_optional BOOLEAN DEFAULT FALSE,     -- 是否可选
  notes TEXT,                            -- 备注
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- ============================================
-- 8. 成本计算记录表
-- ============================================
CREATE TABLE IF NOT EXISTS cost_calculations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dish_id INTEGER NOT NULL,
  recipe_id INTEGER,
  calculation_type VARCHAR(50) NOT NULL,  -- type: estimated/actual/adjusted
  total_cost DECIMAL(10, 2) NOT NULL,
  overhead_rate DECIMAL(5, 2) DEFAULT 0,  -- 间接费用率
  overhead_cost DECIMAL(10, 2) DEFAULT 0,
  labor_cost DECIMAL(10, 2) DEFAULT 0,    -- 人工成本
  total_cost_with_overhead DECIMAL(10, 2),
  suggested_price DECIMAL(10, 2),         -- 建议售价
  selling_price DECIMAL(10, 2),           -- 当前售价
  gross_margin DECIMAL(5, 2),            -- 毛利率
  competitor_price_min DECIMAL(10, 2),  -- 竞品最低价
  competitor_price_max DECIMAL(10, 2),  -- 竞品最高价
  market_factor DECIMAL(3, 2),           -- 市场系数
  calculation_notes TEXT,
  is_auto_calculated BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (dish_id) REFERENCES dishes(id),
  FOREIGN KEY (recipe_id) REFERENCES recipes(id)
);

-- ============================================
-- 9. AI定价建议表
-- ============================================
CREATE TABLE IF NOT EXISTS price_suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dish_id INTEGER NOT NULL,
  cost_price DECIMAL(10, 2) NOT NULL,
  current_price DECIMAL(10, 2),
  suggested_price DECIMAL(10, 2) NOT NULL,
  price_range_min DECIMAL(10, 2),
  price_range_max DECIMAL(10, 2),
  confidence DECIMAL(3, 2),              -- 置信度
  factors TEXT,                          -- 定价因素JSON
  reasoning TEXT,                        -- AI推理过程
  market_analysis TEXT,                  -- 市场分析
  competitor_analysis TEXT,              -- 竞品分析
  risk_analysis TEXT,                    -- 风险分析
  ai_model VARCHAR(50),
  status VARCHAR(20) DEFAULT 'pending',   -- pending/accepted/rejected
  applied_price DECIMAL(10, 2),          -- 最终应用价格
  applied_at DATETIME,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (dish_id) REFERENCES dishes(id)
);

-- ============================================
-- 10. 菜品定价历史表
-- ============================================
CREATE TABLE IF NOT EXISTS price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dish_id INTEGER NOT NULL,
  old_price DECIMAL(10, 2),
  new_price DECIMAL(10, 2) NOT NULL,
  change_reason VARCHAR(200),
  change_type VARCHAR(50),               -- manual/ai_suggestion/competitor
  operator VARCHAR(100),
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (dish_id) REFERENCES dishes(id)
);

-- ============================================
-- 创建索引
-- ============================================
CREATE INDEX IF NOT EXISTS idx_ingredients_category ON ingredients(category_id);
CREATE INDEX IF NOT EXISTS idx_ingredients_name ON ingredients(name);
CREATE INDEX IF NOT EXISTS idx_ingredients_status ON ingredients(status);
CREATE INDEX IF NOT EXISTS idx_dishes_category ON dishes(category_id);
CREATE INDEX IF NOT EXISTS idx_dishes_status ON dishes(status);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_ingredient ON recipe_ingredients(ingredient_id);
CREATE INDEX IF NOT EXISTS idx_cost_calculations_dish ON cost_calculations(dish_id);
CREATE INDEX IF NOT EXISTS idx_price_suggestions_dish ON price_suggestions(dish_id);
CREATE INDEX IF NOT EXISTS idx_price_suggestions_status ON price_suggestions(status);
CREATE INDEX IF NOT EXISTS idx_price_history_dish ON price_history(dish_id);
CREATE INDEX IF NOT EXISTS idx_ingredient_price_history_ingredient ON ingredient_price_history(ingredient_id);

-- ============================================
-- 触发器：自动更新updated_at
-- ============================================
CREATE TRIGGER IF NOT EXISTS update_ingredients_timestamp 
AFTER UPDATE ON ingredients
BEGIN
  UPDATE ingredients SET updated_at = datetime('now', 'localtime') WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_dishes_timestamp 
AFTER UPDATE ON dishes
BEGIN
  UPDATE dishes SET updated_at = datetime('now', 'localtime') WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_recipes_timestamp 
AFTER UPDATE ON recipes
BEGIN
  UPDATE recipes SET updated_at = datetime('now', 'localtime') WHERE id = NEW.id;
END;
