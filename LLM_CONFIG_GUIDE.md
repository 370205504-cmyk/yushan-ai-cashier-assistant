# 雨姗AI收银助手 - LLM配置指南

## 📋 目录
1. [LLM配置说明](#1-llm配置说明)
2. [获取API Key](#2-获取api-key)
3. [配置示例](#3-配置示例)
4. [验证配置](#4-验证配置)
5. [常见问题](#5-常见问题)

---

## 1. LLM配置说明

系统支持多种LLM大模型提供商，请根据您的需求选择合适的提供商：

### 推荐提供商

| 提供商 | 特点 | 推荐指数 | 免费额度 |
|--------|------|----------|----------|
| **DeepSeek** | 性价比高，性能强 | ⭐⭐⭐⭐⭐ | 新用户赠送 |
| **Qwen (通义千问)** | 阿里云，稳定可靠 | ⭐⭐⭐⭐ | 有免费token |
| **Moonshot (月之暗面)** | Kimi同源 | ⭐⭐⭐⭐ | 新用户赠送 |
| **Zhipu (智谱AI)** | 清华系 | ⭐⭐⭐⭐ | 有免费额度 |

---

## 2. 获取API Key

### 2.1 DeepSeek（推荐）

1. **访问官网**
   打开浏览器访问：https://platform.deepseek.com/

2. **注册账号**
   - 点击右上角"注册"
   - 可使用手机号或邮箱注册
   - 完成实名认证（必需）

3. **创建API Key**
   - 登录后进入控制台
   - 点击左侧菜单"API Keys"
   - 点击"创建API Key"按钮
   - 输入Key名称（随意）
   - 点击"创建"，复制生成的Key

4. **获取免费额度**
   - 新用户注册即送一定额度
   - 可以在控制台查看剩余额度
   - 点击"充值"可购买更多额度

### 2.2 Qwen（阿里云）

1. **访问官网**
   打开浏览器访问：https://dashscope.console.aliyun.com/

2. **开通服务**
   - 使用阿里云账号登录
   - 搜索"百炼大模型API"
   - 点击"立即开通"

3. **创建API Key**
   - 进入百炼控制台
   - 点击"API-KEY管理"
   - 创建新的API Key
   - 复制生成的Key

### 2.3 其他提供商

类似地访问相应官网注册并创建API Key：
- Moonshot: https://platform.moonshot.cn/
- Zhipu: https://open.bigmodel.cn/

---

## 3. 配置示例

### 3.1 配置文件位置

配置文件位于项目根目录：`/workspace/.env`

### 3.2 配置DeepSeek

编辑 `.env` 文件，修改以下内容：

```env
# LLM提供商
LLM_PROVIDER=deepseek

# DeepSeek API配置
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
DEEPSEEK_MODEL=deepseek-chat
```

### 3.3 配置Qwen

如果使用Qwen：

```env
# LLM提供商
LLM_PROVIDER=qwen

# Qwen API配置
QWEN_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
QWEN_MODEL=qwen-turbo
```

### 3.4 配置Moonshot

如果使用Moonshot：

```env
# LLM提供商
LLM_PROVIDER=moonshot

# Moonshot API配置
MOONSHOT_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
MOONSHOT_BASE_URL=https://api.moonshot.cn/v1
MOONSHOT_MODEL=moonshot-v1-8k
```

---

## 4. 验证配置

### 4.1 重启服务器

配置完成后，需要重启服务器以加载新配置：

```bash
# 在服务器终端中按 Ctrl+C 停止当前服务
# 然后重新启动
cd /workspace/lambda
node server.js
```

### 4.2 测试LLM功能

#### 方法1：使用curl测试

```bash
# 先登录获取token
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' \
  | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

# 测试日报AI分析
curl -X POST http://localhost:3000/api/v1/daily-report/analyze \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"storeId":"store_001","date":"2026-05-21"}'
```

#### 方法2：通过Web界面测试

1. 访问 http://localhost:3000/daily-report
2. 登录后选择一个日期
3. 填写日报数据
4. 点击"AI分析"按钮
5. 查看AI分析结果

### 4.3 查看日志

如果配置正确，启动日志应该显示：

```
==========================================
  🍳 雨姗AI收银助手已启动
  🌐 本地访问: http://localhost:3000
==========================================

📚 功能模块：
  - 日报管理: http://localhost:3000/daily-report
  - 配方管理: http://localhost:3000/recipe-management

✅ AI模型: DeepSeek (deepseek-chat)
```

---

## 5. 常见问题

### Q1: 配置后仍然提示"未配置大模型"？

**检查清单：**
1. ✅ .env 文件是否在项目根目录 `/workspace/.env`
2. ✅ 配置项名称是否正确（注意大小写）
3. ✅ API Key是否完整且正确
4. ✅ 服务器是否已重启
5. ✅ API Key是否已激活/充值

**解决方法：**

```bash
# 1. 检查.env文件是否存在
ls -la /workspace/.env

# 2. 查看.env文件内容
cat /workspace/.env | grep LLM

# 3. 确保没有注释掉关键配置
# LLM_PROVIDER=deepseek  # 不能有前面的#
# DEEPSEEK_API_KEY=sk-... # 不能有前面的#
```

### Q2: API调用失败？

**可能原因：**
1. API Key无效或过期
2. 账户额度用完
3. 网络连接问题
4. API地址配置错误

**解决方法：**

```bash
# 测试API Key是否有效
curl -X POST https://api.deepseek.com/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "model": "deepseek-chat",
    "messages": [{"role": "user", "content": "你好"}],
    "max_tokens": 10
  }'
```

如果返回错误信息，检查错误码：
- `401 Unauthorized`: API Key无效
- `403 Forbidden`: 账户问题或权限不足
- `429 Rate Limited`: 请求过快，稍后重试
- `500 Internal Error`: 服务器问题，稍后重试

### Q3: 响应速度慢？

**优化建议：**
1. 选择距离您最近的API服务商
2. 减少请求的token数量
3. 使用流式输出（已在代码中配置）

### Q4: 如何查看API使用量？

**DeepSeek：**
- 访问 https://platform.deepseek.com/
- 进入"用量"页面查看

**Qwen：**
- 访问 https://dashscope.console.aliyun.com/
- 进入"用量明细"查看

### Q5: 如何保护API Key安全？

**安全建议：**
1. ✅ 不要将API Key提交到Git仓库
2. ✅ 定期更换API Key
3. ✅ 设置API Key的使用限制
4. ✅ 监控异常调用

**已配置的安全措施：**
- ✅ .env 文件已添加到 .gitignore
- ✅ API Key不会在日志中输出
- ✅ 支持环境变量覆盖配置文件

---

## 🎯 下一步

配置完成后，您可以：

1. **测试日报AI分析**
   - 访问 http://localhost:3000/daily-report
   - 录入今日数据
   - 点击"AI分析"按钮
   - 查看AI提供的经营建议

2. **使用定价建议**
   - 访问 http://localhost:3000/recipe-management
   - 进入"定价建议"标签
   - 查看菜品定价建议

3. **添加更多菜品配方**
   - 在配方管理页面添加新菜品
   - 录入详细的配方和食材
   - 系统自动计算成本和毛利率

---

## 📞 获取帮助

如果遇到问题：
1. 查看服务器日志获取详细错误信息
2. 检查API Key是否正确配置
3. 确认账户余额是否充足
4. 查阅LLM服务商的官方文档

---

**祝您使用愉快！** 🎉
