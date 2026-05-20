-- ============================================
-- AI餐饮经营日报 - 数据库表结构
-- 第一阶段核心表
-- ============================================

-- 日报主表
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
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_daily_reports_store_date ON daily_reports(store_id, date);
CREATE INDEX IF NOT EXISTS idx_daily_reports_date ON daily_reports(date);

-- 门店表（简化版）
CREATE TABLE IF NOT EXISTS stores (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  address VARCHAR(200),
  phone VARCHAR(20),
  owner_name VARCHAR(50),
  business_type VARCHAR(50) DEFAULT 'restaurant',
  created_at DATETIME DEFAULT (datetime('now', 'localtime'))
);

-- 用户表（简化版）
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'owner',
  store_id VARCHAR(50),
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  last_login DATETIME
);

-- 插入默认门店
INSERT OR IGNORE INTO stores (id, name, address) VALUES ('default', '我的餐厅', '请设置地址');

-- 插入默认管理员（密码：admin123，实际部署需修改）
-- 注意：这是演示密码，生产环境必须修改
INSERT OR IGNORE INTO users (username, password_hash, role, store_id) 
VALUES ('admin', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin', 'default');

-- ============================================
-- 视图：日报统计视图
-- ============================================
CREATE VIEW IF NOT EXISTS v_daily_stats AS
SELECT 
  store_id,
  date,
  revenue,
  customer_count,
  avg_ticket,
  gross_margin,
  LAG(revenue) OVER (PARTITION BY store_id ORDER BY date) as prev_day_revenue,
  LAG(customer_count) OVER (PARTITION BY store_id ORDER BY date) as prev_day_customers
FROM daily_reports
ORDER BY date DESC;

-- ============================================
-- 触发器：自动更新 updated_at
-- ============================================
CREATE TRIGGER IF NOT EXISTS update_daily_reports_timestamp 
AFTER UPDATE ON daily_reports
BEGIN
  UPDATE daily_reports SET updated_at = datetime('now', 'localtime') WHERE id = NEW.id;
END;
