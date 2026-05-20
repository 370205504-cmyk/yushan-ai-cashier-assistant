# 第二阶段开发计划 - 智能营收分析系统

## 📋 项目概览

**目标**：构建一个功能完善的智能营收分析系统，包含数据集成、深度分析、智能预测和可视化报告功能。

**时间范围**：4-6周

---

## 📊 阶段一总结与现状

### ✅ 已完成功能（第一阶段）
- ✅ 数据录入与存储（日报数据录入）
- ✅ 基础API框架（完整的RESTful API）
- ✅ 前端界面（日报录入、趋势图表、历史查看）
- ✅ 多门店管理（门店切换、门店信息管理）
- ✅ 大模型集成框架（支持DeepSeek、OpenAI、文心一言等）
- ✅ Demo数据导入脚本
- ✅ 数据库初始化脚本

### 📈 第一阶段技术栈
- **后端**：Node.js + Express
- **数据库**：SQLite（开发）/ MySQL（生产）
- **前端**：原生HTML/JS + Chart.js
- **AI**：多LLM支持（DeepSeek、OpenAI、文心一言等）

---

## 🎯 第二阶段核心目标

### 1. 数据集成层
- ✅ 收银系统对接（美团、哗啦啦、银豹、科脉）
- ✅ 订单数据自动同步
- ✅ 支付渠道整合（微信、支付宝、现金）

### 2. 分析引擎层
- ✅ 智能营收分析与预测
- ✅ 菜品销量分析与推荐
- ✅ 客单价与消费行为分析
- ✅ 成本分析与优化建议
- ✅ 异常检测与预警

### 3. 报告与可视化
- ✅ 多维度可视化图表
- ✅ 自定义报告生成
- ✅ 自动日报/周报/月报
- ✅ 分享与导出功能

### 4. 增强功能
- ✅ 库存管理联动
- ✅ 员工绩效分析
- ✅ 会员消费画像
- ✅ 移动端优化

---

## 📅 详细开发计划

### Week 1-2：数据集成与自动同步

#### 任务1：收银系统适配器完善
**文件**：`lambda/adapters/`
- ✅ 完善美团收银适配器 - `meituan-adapter.js`
  - 订单数据拉取
  - 菜品分类同步
  - 支付记录获取
- ✅ 完善银豹收银适配器 - `yinbao-adapter.js`
  - API对接文档
  - 数据格式转换
  - 增量同步机制
- ✅ 完善哗啦啦适配器 - `hualala-adapter.js`
- ✅ 新增科脉适配器 - `kemai-adapter.js`
- ✅ 新增思迅适配器 - `sixun-adapter.js`

**接口定义**：
```javascript
// 统一适配器接口
interface CashierAdapter {
  // 初始化连接
  init(config: AdapterConfig): Promise<boolean>;
  
  // 获取订单数据
  getOrders(dateRange: DateRange): Promise<Order[]>;
  
  // 获取菜品目录
  getMenu(): Promise<MenuItem[]>;
  
  // 获取支付记录
  getPayments(dateRange: DateRange): Promise<Payment[]>;
  
  // 增量同步
  syncIncremental(lastSyncTime: Date): Promise<SyncResult>;
}
```

#### 任务2：数据同步引擎
**文件**：`lambda/services/sync-engine.js`
- ✅ 定时同步任务调度（node-cron）
- ✅ 数据去重与合并
- ✅ 冲突解决机制
- ✅ 同步状态记录与查询
- ✅ 失败重试机制

**API接口**：
```
POST   /api/v1/sync/trigger     - 手动触发同步
GET    /api/v1/sync/status      - 查看同步状态
POST   /api/v1/sync/config      - 配置同步设置
GET    /api/v1/sync/history     - 同步历史记录
```

#### 任务3：支付渠道整合
**文件**：`lambda/integrations/payment-gateway.js`
- ✅ 微信支付对接收据
- ✅ 支付宝对账接口
- ✅ 现金记账模块
- ✅ 支付数据统一格式

---

### Week 3-4：智能分析引擎

#### 任务4：数据分析服务增强
**文件**：`lambda/services/analytics-service.js`

**功能模块**：
1. **营收分析模块**
   - 趋势预测算法（ARIMA/Prophet）
   - 同期对比分析
   - 节假日效应分析
   - 天气关联分析

2. **菜品分析模块**
   - 销量排行榜
   - 毛利率分析
   - 关联推荐算法（Apriori）
   - 滞销菜品预警

3. **客户分析模块**
   - 客单价分布
   - 消费频次分析
   - 新老客占比
   - 会员画像

4. **成本分析模块**
   - 食材成本率监控
   - 人工成本分析
   - 水电燃气占比
   - 优化建议生成

#### 任务5：AI预测服务
**文件**：`lambda/services/ai-prediction.js`
- ✅ 营收预测（7天/30天）
- ✅ 客流量预测
- ✅ 热销菜品预测
- ✅ 库存需求建议

**提示词设计**：
```
你是一位专业的餐饮营收分析师。基于以下历史数据，预测未来7天的营收趋势：

历史数据（近30天）：
{historicalData}

门店信息：
{storeInfo}

请提供：
1. 未来7天的每日营收预测
2. 影响因素分析
3. 风险提示
4. 经营建议
```

#### 任务6：异常检测系统
**文件**：`lambda/services/anomaly-detector.js`
- ✅ 营收异常检测（突然下降/上升）
- ✅ 客单价异常
- ✅ 菜品销量突变
- ✅ 告警通知机制（企业微信/邮件）

---

### Week 5-6：可视化与报告系统

#### 任务7：高级可视化
**文件**：`lambda/web/analytics.html`

**图表组件**：
1. **营收概览仪表盘**
   - 实时营收卡片
   - 目标完成度进度条
   - 趋势图表（折线图/面积图）
   - 时段分布热力图

2. **菜品分析视图**
   - 销量排行榜（横向条形图）
   - 销售额占比（环形图）
   - 毛利率对比（柱状图）
   - 菜品生命周期（散点图）

3. **客户分析视图**
   - 客单价分布（直方图）
   - 消费频次（漏斗图）
   - 新老客趋势（堆叠面积图）

4. **成本分析视图**
   - 成本构成（饼图）
   - 成本率趋势（折线图）
   - 成本对比雷达图

**技术选型**：
- 图表库：ECharts（比Chart.js功能更丰富）
- 响应式：Bootstrap 5
- 交互：Vue 3（轻量级引入）

#### 任务8：智能报告生成
**文件**：`lambda/services/report-generator.js`

**报告类型**：
1. **日报**
   - 当日营收概览
   - 经营亮点/问题
   - AI分析与建议
   - 分享卡片生成

2. **周报**
   - 周度趋势分析
   - 环比/同比对比
   - 菜品表现
   - 下周预测

3. **月报**
   - 月度总结
   - 关键指标达成
   - 深度分析
   - 下月规划

**输出格式**：
- HTML报告
- PDF导出
- 图片分享
- 邮件发送

**API接口**：
```
POST   /api/v1/report/generate  - 生成报告
GET    /api/v1/report/:id       - 获取报告
GET    /api/v1/report/export    - 导出报告
POST   /api/v1/report/share     - 分享报告
```

#### 任务9：移动端优化
**文件**：`lambda/web/mobile-report.html`
- ✅ 响应式适配
- ✅ 快捷数据录入
- ✅ 推送通知
- ✅ 小程序版本框架

---

## 🗄️ 数据库设计变更

### 新增表结构

#### 1. 同步任务表
```sql
CREATE TABLE sync_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id TEXT NOT NULL,
  cashier_type TEXT NOT NULL,  -- meituan/yinbao/hualala
  status TEXT NOT NULL,        -- pending/running/completed/failed
  start_time DATETIME,
  end_time DATETIME,
  records_count INTEGER DEFAULT 0,
  error_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (store_id) REFERENCES stores(id)
);
```

#### 2. 订单明细表
```sql
CREATE TABLE order_details (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id TEXT NOT NULL,
  order_no TEXT NOT NULL UNIQUE,
  order_time DATETIME NOT NULL,
  table_no TEXT,
  customer_count INTEGER DEFAULT 1,
  total_amount DECIMAL(10,2) NOT NULL,
  pay_method TEXT NOT NULL,      -- wechat/alipay/cash/card
  pay_amount DECIMAL(10,2),
  discount_amount DECIMAL(10,2) DEFAULT 0,
  cashier TEXT,
  waiter TEXT,
  source TEXT,                  -- pos/wechat/online
  status TEXT DEFAULT 'completed',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (store_id) REFERENCES stores(id)
);
```

#### 3. 订单菜品表
```sql
CREATE TABLE order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  dish_name TEXT NOT NULL,
  dish_code TEXT,
  category TEXT,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  cost_price DECIMAL(10,2),
  remarks TEXT,
  FOREIGN KEY (order_id) REFERENCES order_details(id)
);
```

#### 4. 预测结果表
```sql
CREATE TABLE predictions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id TEXT NOT NULL,
  prediction_type TEXT NOT NULL,  -- revenue/customer/dish
  target_date DATE NOT NULL,
  predicted_value DECIMAL(10,2),
  confidence DECIMAL(5,2),       -- 置信度 0-1
  actual_value DECIMAL(10,2),    -- 后续回填实际值
  model_version TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (store_id) REFERENCES stores(id),
  UNIQUE(store_id, prediction_type, target_date)
);
```

#### 5. 告警记录表
```sql
CREATE TABLE alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id TEXT NOT NULL,
  alert_type TEXT NOT NULL,        -- revenue_drop/anomaly/inventory
  alert_level TEXT NOT NULL,       -- info/warning/critical
  title TEXT NOT NULL,
  description TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (store_id) REFERENCES stores(id)
);
```

---

## 🔧 技术实现要点

### 1. 预测算法选择
- **短期预测**（7天内）：指数平滑法 / ARIMA
- **中期预测**（30天）：Prophet / LSTM
- **简单场景**：移动平均 + 季节因子
- **复杂场景**：集成学习

### 2. 缓存策略
```javascript
// Redis缓存热点数据
const cacheConfig = {
  revenueDashboard: 5 * 60 * 1000,        // 5分钟
  menuData: 30 * 60 * 1000,              // 30分钟
  predictions: 60 * 60 * 1000,           // 1小时
  reports: 24 * 60 * 60 * 1000           // 24小时
};
```

### 3. 异步处理架构
```javascript
// Bull队列处理耗时任务
const queues = {
  sync: 'sync-tasks',        // 数据同步
  analysis: 'analysis-tasks', // AI分析
  report: 'report-tasks',     // 报告生成
  notification: 'notification-tasks' // 通知推送
};
```

---

## 📦 交付物清单

### 代码交付
1. ✅ 完整的收银系统适配器（5+）
2. ✅ 数据同步引擎
3. ✅ 智能分析服务
4. ✅ AI预测模块
5. ✅ 高级可视化界面
6. ✅ 报告生成系统
7. ✅ 移动端适配

### 文档交付
1. ✅ API文档（Swagger/OpenAPI）
2. ✅ 部署文档
3. ✅ 数据库设计文档
4. ✅ 适配器开发指南
5. ✅ 用户操作手册

### 测试交付
1. ✅ 单元测试（覆盖率>70%）
2. ✅ 集成测试
3. ✅ 性能测试报告
4. ✅ 安全测试报告

---

## 🎯 成功指标

### 功能指标
- [ ] 支持3+主流收银系统对接
- [ ] 数据同步延迟 < 5分钟
- [ ] AI预测准确率 > 75%
- [ ] 报表生成时间 < 10秒

### 性能指标
- [ ] API响应时间 < 500ms（p95）
- [ ] 支持100+并发用户
- [ ] 数据库查询优化（索引覆盖）

### 质量指标
- [ ] 单元测试覆盖率 > 70%
- [ ] 代码通过ESLint检查
- [ ] 无高危安全漏洞

---

## ⚠️ 风险与应对

| 风险 | 影响 | 概率 | 应对措施 |
|-----|------|-----|---------|
| 收银系统API变更 | 高 | 中 | 适配器抽象层，快速更新 |
| LLM成本超支 | 中 | 高 | 缓存机制、配额管理 |
| 预测准确率不足 | 高 | 中 | 多模型对比、持续优化 |
| 数据安全问题 | 高 | 低 | 加密存储、权限控制、审计日志 |
| 开发进度延期 | 中 | 中 | 敏捷开发、优先级调整 |

---

## 📞 后续阶段展望

### 第三阶段：智能决策系统
- 自动营销活动生成
- 智能定价建议
- 供应链优化
- 多店协同分析

### 第四阶段：生态系统
- 开放平台API
- 第三方应用市场
- 开发者社区
- 数据交换平台

---

*文档版本：v1.0*
*最后更新：2026-05-20*
