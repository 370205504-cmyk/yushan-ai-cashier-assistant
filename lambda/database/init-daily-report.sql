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
  owner_id INTEGER,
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

-- ============================================
-- 第二阶段扩展表
-- ============================================

-- 同步任务表
CREATE TABLE IF NOT EXISTS sync_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id VARCHAR(50) NOT NULL,
  cashier_type VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL,
  start_time DATETIME,
  end_time DATETIME,
  records_count INTEGER DEFAULT 0,
  error_message TEXT,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (store_id) REFERENCES stores(id)
);

-- 订单明细表
CREATE TABLE IF NOT EXISTS order_details (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id VARCHAR(50) NOT NULL,
  order_no VARCHAR(100) NOT NULL UNIQUE,
  order_time DATETIME NOT NULL,
  table_no VARCHAR(50),
  customer_count INTEGER DEFAULT 1,
  total_amount DECIMAL(12, 2) NOT NULL,
  pay_method VARCHAR(50) NOT NULL,
  pay_amount DECIMAL(12, 2),
  discount_amount DECIMAL(12, 2) DEFAULT 0,
  cashier VARCHAR(100),
  waiter VARCHAR(100),
  source VARCHAR(50),
  status VARCHAR(20) DEFAULT 'completed',
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (store_id) REFERENCES stores(id)
);

-- 订单菜品表
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  dish_name VARCHAR(200) NOT NULL,
  dish_code VARCHAR(100),
  category VARCHAR(100),
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  cost_price DECIMAL(10, 2),
  remarks TEXT,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (order_id) REFERENCES order_details(id)
);

-- 预测结果表
CREATE TABLE IF NOT EXISTS predictions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id VARCHAR(50) NOT NULL,
  prediction_type VARCHAR(50) NOT NULL,
  target_date DATE NOT NULL,
  predicted_value DECIMAL(12, 2),
  confidence DECIMAL(5, 2),
  actual_value DECIMAL(12, 2),
  model_version VARCHAR(50),
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (store_id) REFERENCES stores(id),
  UNIQUE(store_id, prediction_type, target_date)
);

-- 告警记录表
CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id VARCHAR(50) NOT NULL,
  alert_type VARCHAR(50) NOT NULL,
  alert_level VARCHAR(20) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (store_id) REFERENCES stores(id)
);

-- 门店设置表
CREATE TABLE IF NOT EXISTS store_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id VARCHAR(50) NOT NULL,
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (store_id) REFERENCES stores(id),
  UNIQUE(store_id, setting_key)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_order_details_store_time ON order_details(store_id, order_time);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_predictions_store_type_date ON predictions(store_id, prediction_type, target_date);
CREATE INDEX IF NOT EXISTS idx_alerts_store_read ON alerts(store_id, is_read);
CREATE INDEX IF NOT EXISTS idx_sync_tasks_store_status ON sync_tasks(store_id, status);
CREATE INDEX IF NOT EXISTS idx_store_settings_store_key ON store_settings(store_id, setting_key);

-- 完整门店表结构（扩展）
CREATE TABLE IF NOT EXISTS stores_full (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  name_en VARCHAR(100),
  address VARCHAR(200),
  phone VARCHAR(20),
  business_hours VARCHAR(100),
  lat DECIMAL(10, 7),
  lng DECIMAL(10, 7),
  image TEXT,
  description TEXT,
  status VARCHAR(20) DEFAULT 'active',
  is_default BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,
  owner_id VARCHAR(50),
  business_type VARCHAR(50) DEFAULT 'restaurant',
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
);
