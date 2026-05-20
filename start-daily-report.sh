#!/bin/bash

echo "=========================================="
echo "  AI餐饮经营日报 - 一键启动"
echo "=========================================="

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未安装Node.js，请先安装"
    exit 1
fi

echo "✅ Node.js版本: $(node -v)"

# 检查依赖
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖..."
    npm install --legacy-peer-deps
fi

# 检查.env文件
if [ ! -f ".env" ]; then
    echo "📝 创建.env配置文件..."
    cp .env.example .env
    echo "⚠️  请编辑 .env 文件配置你的API Key"
    echo "   必须配置: JWT_SECRET, DEEPSEEK_API_KEY"
    echo ""
    read -p "按回车继续..."
fi

# 初始化数据库
if [ ! -f "lambda/database/data/cashier.db" ]; then
    echo "🗄️  初始化数据库..."
    mkdir -p lambda/database/data
    cd lambda/database
    node init-db.js
    cd ../..
fi

# 启动服务
echo ""
echo "🚀 启动服务..."
echo "=========================================="
echo "  访问地址: http://localhost:3000/login"
echo "=========================================="
echo ""

PORT=${PORT:-3000} node lambda/server.js
