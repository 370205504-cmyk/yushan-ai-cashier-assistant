#!/bin/bash
# 第一阶段快速启动脚本

echo "========================================"
echo "  🚀 雨姗AI收银助手 - 第一阶段快速启动"
echo "========================================"
echo ""

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 错误：未找到Node.js，请先安装Node.js 18+"
    exit 1
fi

NODE_VERSION=$(node -v | sed 's/v//')
echo "✅ Node.js版本: v$NODE_VERSION"

# 进入lambda目录
cd "$(dirname "$0")/lambda" || exit 1

# 安装依赖
echo ""
echo "📦 安装依赖包..."
if [ ! -d "node_modules" ]; then
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ 依赖安装失败"
        exit 1
    fi
fi
echo "✅ 依赖安装完成"

# 初始化数据库
echo ""
echo "🗄️ 初始化数据库..."
node database/init-sqlite.js
if [ $? -ne 0 ]; then
    echo "❌ 数据库初始化失败"
    exit 1
fi
echo "✅ 数据库初始化完成"

# 导入Demo数据
echo ""
echo "🎯 导入Demo数据..."
node scripts/import-demo-data.js
if [ $? -ne 0 ]; then
    echo "❌ Demo数据导入失败"
    exit 1
fi
echo "✅ Demo数据导入完成"

# 复制环境变量文件
echo ""
echo "⚙️ 配置环境变量..."
if [ ! -f "../.env" ]; then
    cp ../.env.example ../.env
    echo "✅ 已创建 .env 文件，请根据需要修改配置"
fi

echo ""
echo "========================================"
echo "  ✅ 第一阶段环境准备完成！"
echo "========================================"
echo ""
echo "📝 使用说明："
echo "  1. 编辑 .env 文件配置LLM（可选）"
echo "  2. 运行以下命令启动服务："
echo ""
echo "     cd lambda"
echo "     node server.js"
echo ""
echo "🌐 访问地址："
echo "  - 日报页面: http://localhost:3000/daily-report.html"
echo "  - 管理后台: http://localhost:3000/admin.html"
echo "  - 登录页面: http://localhost:3000/login.html"
echo "  - LLM配置: http://localhost:3000/llm-config.html"
echo ""
echo "👤 测试账号："
echo "  - 用户名: admin"
echo "  - 密码: admin123"
echo ""
echo "📚 文档请查看: docs/PHASE_2_PLAN.md"
echo ""
