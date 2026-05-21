# 🚀 快速配置指南

## ✅ 已完成的工作

1. **创建.env配置文件**
   - 位置：`/workspace/.env`
   - 包含完整的配置模板和说明

2. **添加完整菜品配方**
   - 所有6个菜品都已添加详细配方
   - 包含食材、用量、烹饪方法
   - 自动计算成本和毛利率

## 📝 LLM配置步骤

### 第一步：获取API Key（选择一种）

#### DeepSeek（推荐）
1. 访问 https://platform.deepseek.com/
2. 注册账号并完成实名认证
3. 创建API Key
4. 复制Key

#### Qwen（阿里云）
1. 访问 https://dashscope.console.aliyun.com/
2. 开通百炼服务
3. 创建API Key
4. 复制Key

### 第二步：修改配置文件

编辑 `/workspace/.env` 文件：

```bash
# 修改这一行，将 your_deepseek_api_key_here 替换为你的API Key
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### 第三步：重启服务器

```bash
cd /workspace/lambda
# 按 Ctrl+C 停止当前服务
node server.js
```

### 第四步：验证配置

访问 http://localhost:3000/daily-report

登录后，点击"AI分析"按钮，如果配置正确，会显示AI分析结果。

## 📊 菜品配方统计

| 菜品名称 | 售价 | 成本 | 毛利率 |
|---------|------|------|--------|
| 宫保鸡丁 | ¥38 | ¥7.34 | 80.68% |
| 鱼香肉丝 | ¥32 | ¥12.79 | 60.03% |
| 红烧肉 | ¥48 | ¥15.76 | 67.18% |
| 麻婆豆腐 | ¥26 | ¥7.77 | 70.12% |
| 西红柿炒鸡蛋 | ¥18 | ¥4.79 | 73.39% |
| 酸辣土豆丝 | ¥16 | ¥3.56 | 77.75% |

## 🎯 下一步操作

1. **配置LLM API Key**（必需，启用AI功能）
2. **访问系统**：http://localhost:3000
3. **登录账号**：admin / admin123
4. **测试功能**：
   - 日报管理：录入数据，使用AI分析
   - 配方管理：查看成本，测试定价建议

## 📖 详细文档

- 完整配置指南：`/workspace/LLM_CONFIG_GUIDE.md`
- LLM配置模板：`/workspace/.env`

## ⚠️ 注意事项

1. **API Key安全**：不要将API Key泄露给他人
2. **费用监控**：定期检查API使用量，避免超额
3. **配置生效**：修改.env后必须重启服务器
4. **格式要求**：API Key前后不要有空格

## 🆘 常见问题

**Q: 重启服务器后配置没生效？**
A: 检查.env文件格式，确保没有注释掉关键行

**Q: AI功能提示"未配置大模型"？**
A: 确认LLM_PROVIDER和对应的API_KEY都已正确配置

**Q: API调用失败？**
A: 检查API Key是否有效，账户余额是否充足

---

**配置完成后，系统将具备完整的AI能力！** 🎉
