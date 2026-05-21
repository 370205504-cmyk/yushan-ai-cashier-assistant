# 🚀 第三阶段快速开始指南

## 📋 目录
1. [快速配置](#1-快速配置)
2. [银豹对接](#2-银豹对接)
3. [美团对接](#3-美团对接)
4. [同步服务](#4-同步服务)
5. [API使用](#5-api使用)
6. [常见问题](#6-常见问题)

---

## 1. 快速配置

### 1.1 编辑环境变量

编辑 `/workspace/.env` 文件：

```bash
# 银豹收银系统配置
YINBAO_APP_ID=your_yinbao_app_id
YINBAO_APP_KEY=your_yinbao_app_key

# 美团开放平台配置
MEITUAN_APP_ID=your_meituan_app_id
MEITUAN_APP_SECRET=your_meituan_app_secret
MEITUAN_TOKEN=your_meituan_token

# 同步设置
SYNC_INTERVAL=3600000    # 1小时，单位毫秒
SYNC_AUTO_START=true      # 自动启动
```

### 1.2 重启服务

```bash
cd /workspace/lambda
# 停止当前服务 (Ctrl+C)
node server.js
```

---

## 2. 银豹对接

### 2.1 获取API凭证

1. 访问 [银豹开放平台](https://www.pospal.cn/)
2. 注册账号并完成商户认证
3. 进入 **开放平台 → 应用管理**
4. 点击 **创建应用**
5. 填写应用信息
6. 获取 **AppId** 和 **AppKey**
7. 配置 **IP白名单**（服务器IP）
8. 开通所需API权限

### 2.2 配置项说明

```env
YINBAO_APP_ID=           # 应用ID
YINBAO_APP_KEY=          # 应用密钥
YINBAO_BASE_URL=         # API地址（生产环境：https://api.pospal.cn）
```

### 2.3 功能支持

- ✅ 门店信息查询
- ✅ 营业日报获取
- ✅ 销售订单列表
- ✅ 商品销售报表
- ✅ 支付方式统计
- ✅ 会员信息查询

---

## 3. 美团对接

### 3.1 获取API凭证

1. 访问 [美团开放平台](https://open.meituan.com/)
2. 注册开发者账号
3. 进入 **控制台 → 应用管理**
4. 点击 **创建应用**
5. 选择 **外卖商家版**
6. 获取 **AppId**、**AppSecret** 和 **Token**
7. 申请接口权限（订单、账单等）
8. 配置回调地址（可选）

### 3.2 配置项说明

```env
MEITUAN_APP_ID=          # 应用ID
MEITUAN_APP_SECRET=      # 应用密钥
MEITUAN_TOKEN=           # 访问令牌
MEITUAN_BASE_URL=        # API地址（沙箱：https://openapi-sandbox.dianping.com）
```

### 3.3 功能支持

- ✅ 外卖订单查询
- ✅ 订单详情获取
- ✅ 账单日结查询
- ✅ 门店信息同步
- ✅ 商品数据同步
- ✅ 评价数据获取

---

## 4. 同步服务

### 4.1 启动同步服务

```bash
# 方式1：自动启动（配置 SYNC_AUTO_START=true）
# 重启服务后自动启动

# 方式2：手动启动
curl -X POST http://localhost:3000/api/v1/sync/start \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 4.2 同步间隔配置

```env
# 推荐配置
SYNC_INTERVAL=3600000          # 1小时
SYNC_INTERVAL=1800000          # 30分钟
SYNC_INTERVAL=900000           # 15分钟
```

### 4.3 同步流程

```
定时触发
    ↓
并行拉取各平台数据
    ↓
数据格式标准化
    ↓
计算汇总统计
    ↓
自动生成日报
    ↓
通知监听器
```

---

## 5. API使用

### 5.1 查看同步状态

```bash
curl http://localhost:3000/api/v1/sync/status \
  -H "Authorization: Bearer YOUR_TOKEN"
```

响应：
```json
{
  "success": true,
  "isRunning": true,
  "syncInterval": 3600000,
  "lastSync": {
    "startTime": "2026-05-21T08:00:00Z",
    "success": true
  }
}
```

### 5.2 手动触发同步

```bash
curl -X POST http://localhost:3000/api/v1/sync/trigger \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 5.3 查看同步历史

```bash
curl http://localhost:3000/api/v1/sync/history?limit=10 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 5.4 健康检查

```bash
curl http://localhost:3000/api/v1/sync/health
```

响应：
```json
{
  "success": true,
  "serviceEnabled": true,
  "isRunning": true,
  "checks": [
    {
      "success": true,
      "status": "healthy",
      "message": "银豹API连接正常"
    }
  ]
}
```

---

## 6. 常见问题

### Q1: 同步服务无法启动？

**检查清单**：
1. ✅ 是否配置了至少一个平台的API凭证
2. ✅ API凭证是否正确
3. ✅ IP白名单是否包含服务器IP
4. ✅ API权限是否开通

**解决方法**：
```bash
# 查看详细错误日志
tail -f /workspace/lambda/logs/error.log

# 检查健康状态
curl http://localhost:3000/api/v1/sync/health
```

### Q2: API调用失败？

**可能原因**：
1. API凭证无效或过期
2. IP不在白名单内
3. 接口权限未开通
4. API配额用尽

**解决方法**：
```bash
# 测试单个平台连接
# 银豹
curl -X POST https://api.pospal.cn/OpenApi/V1/Store/query \
  -H "Content-Type: application/json" \
  -d '{"appId":"YOUR_APP_ID"}'

# 美团
curl -X POST https://openapi-sandbox.dianping.com/openapi/v1/store/list \
  -H "Content-Type: application/json" \
  -d '{"appId":"YOUR_APP_ID"}'
```

### Q3: 数据不同步？

**检查步骤**：
1. 查看同步历史是否有记录
2. 检查API返回数据是否正常
3. 验证数据格式转换是否正确

**解决方法**：
```bash
# 查看详细同步历史
curl http://localhost:3000/api/v1/sync/history?limit=1

# 手动触发同步
curl -X POST http://localhost:3000/api/v1/sync/trigger
```

### Q4: 同步间隔太长？

**调整配置**：
```env
# 编辑 .env 文件
SYNC_INTERVAL=1800000  # 30分钟

# 重启服务
```

### Q5: 如何关闭同步服务？

```bash
curl -X POST http://localhost:3000/api/v1/sync/stop \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 📞 获取帮助

- 📖 详细文档: [PHASE3_SUMMARY.md](./PHASE3_SUMMARY.md)
- 💻 银豹文档: https://www.pospal.cn/helpfiles/docs/DeveloperDocuments/OpenApi.html
- 💻 美团文档: https://open.meituan.com/

---

**第三阶段配置完成！** 🎉
