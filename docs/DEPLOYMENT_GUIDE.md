# AI餐饮经营日报 - 部署指南

## 一、环境要求

| 项目 | 要求 |
|------|------|
| Node.js | 18.x 或更高版本 |
| npm | 9.x 或更高版本 |
| 内存 | 至少 512MB |
| 磁盘 | 至少 1GB |

---

## 二、快速部署（本地测试）

### 步骤1：克隆代码

```bash
git clone https://github.com/370205504-cmyk/yushan-ai-cashier-assistant.git
cd yushan-ai-cashier-assistant
git checkout feature/phase1-ai-daily-report
```

### 步骤2：安装依赖

```bash
npm install
```

### 步骤3：配置环境变量

创建 `.env` 文件：

```bash
# 复制示例文件
cp .env.example .env

# 编辑配置
nano .env
```

`.env` 文件内容：

```env
# 服务端口
PORT=3000

# JWT密钥（必须修改！）
JWT_SECRET=your-random-secret-key-change-this

# Session密钥（必须修改！）
SESSION_SECRET=your-session-secret-change-this

# 加密密钥（必须修改！）
ENCRYPTION_KEY=your-32-char-encryption-key-here

# LLM配置（选择一个）
LLM_PROVIDER=deepseek
DEEPSEEK_API_KEY=your-deepseek-api-key

# 可选：其他LLM
# LLM_PROVIDER=openai
# OPENAI_API_KEY=your-openai-api-key

# 可选：MySQL数据库（不配置则使用SQLite）
# DB_HOST=localhost
# DB_PORT=3306
# DB_USER=root
# DB_PASSWORD=your-password
# DB_NAME=yushan_restaurant
```

### 步骤4：初始化数据库

```bash
cd lambda/database
node init-db.js
cd ../..
```

### 步骤5：启动服务

```bash
npm start
```

访问：http://localhost:3000/login

---

## 三、生产部署

### 方案A：PM2部署（推荐）

#### 1. 安装PM2

```bash
npm install -g pm2
```

#### 2. 启动服务

```bash
pm2 start lambda/server.js --name "daily-report"
```

#### 3. 设置开机自启

```bash
pm2 startup
pm2 save
```

#### 4. 常用命令

```bash
pm2 status              # 查看状态
pm2 logs daily-report   # 查看日志
pm2 restart daily-report # 重启
pm2 stop daily-report   # 停止
```

---

### 方案B：Docker部署

#### 1. 构建镜像

```bash
docker build -t daily-report .
```

#### 2. 运行容器

```bash
docker run -d \
  --name daily-report \
  -p 3000:3000 \
  -v $(pwd)/data:/app/lambda/database/data \
  -e JWT_SECRET=your-secret \
  -e DEEPSEEK_API_KEY=your-key \
  daily-report
```

#### 3. 使用docker-compose

```bash
docker-compose up -d
```

---

### 方案C：云服务器部署

#### 阿里云/腾讯云/AWS

1. **购买服务器**
   - 配置：1核2G即可
   - 系统：Ubuntu 20.04 或 CentOS 7

2. **安装Node.js**

```bash
# Ubuntu
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# CentOS
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs
```

3. **上传代码**

```bash
# 方式1：Git克隆
git clone https://github.com/370205504-cmyk/yushan-ai-cashier-assistant.git

# 方式2：SCP上传
scp -r yushan-ai-cashier-assistant user@server:/home/user/
```

4. **配置Nginx反向代理**

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

5. **配置HTTPS（可选）**

```bash
# 安装certbot
sudo apt install certbot python3-certbot-nginx

# 申请证书
sudo certbot --nginx -d your-domain.com
```

---

## 四、获取DeepSeek API Key

1. 访问：https://platform.deepseek.com/
2. 注册账号
3. 进入「API Keys」页面
4. 点击「创建 API Key」
5. 复制Key到 `.env` 文件

**费用说明：**
- 新用户送500万tokens
- 约可分析1000+次日报
- 成本约0.001元/次分析

---

## 五、常见问题

### Q1: 启动报错 "Cannot find module 'better-sqlite3'"

```bash
npm install better-sqlite3 --legacy-peer-deps
```

### Q2: AI分析返回"未配置大模型"

检查 `.env` 文件：
- 确认 `LLM_PROVIDER=deepseek`
- 确认 `DEEPSEEK_API_KEY=sk-xxx`

### Q3: 登录后跳转失败

检查浏览器控制台，确认API返回正常。

### Q4: 数据库初始化失败

```bash
# 手动创建数据目录
mkdir -p lambda/database/data
cd lambda/database
node init-db.js
```

### Q5: 端口被占用

```bash
# 查看端口占用
lsof -i :3000

# 修改端口
PORT=3001 npm start
```

---

## 六、数据备份

### SQLite备份

```bash
# 备份
cp lambda/database/data/cashier.db backup/cashier_$(date +%Y%m%d).db

# 恢复
cp backup/cashier_20250520.db lambda/database/data/cashier.db
```

### 自动备份脚本

```bash
# 创建备份脚本
cat > backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/home/user/backup"
DATE=$(date +%Y%m%d)
mkdir -p $BACKUP_DIR
cp lambda/database/data/cashier.db $BACKUP_DIR/cashier_$DATE.db
# 保留最近30天
find $BACKUP_DIR -name "cashier_*.db" -mtime +30 -delete
EOF

chmod +x backup.sh

# 添加到crontab（每天凌晨3点备份）
crontab -e
# 添加：
0 3 * * * /home/user/yushan-ai-cashier-assistant/backup.sh
```

---

## 七、性能优化

### 1. 开启Gzip压缩

在 `server.js` 中添加：

```javascript
const compression = require('compression');
app.use(compression());
```

### 2. 静态资源缓存

已配置，静态文件缓存1天。

### 3. 数据库优化

```sql
-- 定期清理旧数据（保留1年）
DELETE FROM daily_reports WHERE date < date('now', '-1 year');
```

---

## 八、安全建议

1. **修改默认密钥**：JWT_SECRET、SESSION_SECRET、ENCRYPTION_KEY
2. **使用HTTPS**：生产环境必须
3. **定期备份**：至少每周一次
4. **限制访问**：使用防火墙限制端口访问
5. **更新依赖**：定期 `npm audit fix`

---

## 九、联系支持

- GitHub Issues: https://github.com/370205504-cmyk/yushan-ai-cashier-assistant/issues
- 项目文档: /docs 目录

---

**部署成功后，访问 http://你的域名/login 开始使用！**
