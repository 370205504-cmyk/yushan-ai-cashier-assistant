#!/bin/bash
# 第二阶段快速启动脚本

echo "=========================================="
echo "  🍳 雨姗AI收银助手 - 第二阶段启动"
echo "  配方管理与成本计算系统"
echo "=========================================="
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

# 初始化第二阶段数据库
echo ""
echo "🗄️ 初始化第二阶段数据库（配方管理）..."
node database/init-recipe-cost.js
if [ $? -ne 0 ]; then
    echo "❌ 配方数据库初始化失败"
    exit 1
fi
echo "✅ 配方数据库初始化完成"

# 导入Demo数据
echo ""
echo "🎯 导入Demo数据..."
node scripts/import-demo-data.js
if [ $? -ne 0 ]; then
    echo "⚠️  第一阶段Demo数据导入失败（可跳过）"
fi

echo ""
echo "🍳 导入配方管理Demo数据..."
node scripts/import-recipe-demo.js
if [ $? -ne 0 ]; then
    echo "⚠️  配方Demo数据导入失败（可跳过）"
fi
echo "✅ Demo数据导入完成"

# 复制环境变量文件
echo ""
echo "⚙️ 配置环境变量..."
if [ ! -f "../.env" ]; then
    cp ../.env.example ../.env
    echo "✅ 已创建 .env 文件"
fi

echo ""
echo "=========================================="
echo "  ✅ 第二阶段环境准备完成！"
echo "=========================================="
echo ""
echo "📝 使用说明："
echo "  1. 编辑 .env 文件配置AI模型（可选）"
echo "  2. 运行以下命令启动服务："
echo ""
echo "     cd lambda"
echo "     node server.js"
echo ""
echo "🌐 访问地址："
echo "  - 配方管理: http://localhost:3000/recipe-management"
echo "  - 日报页面: http://localhost:3000/daily-report.html"
echo "  - 管理后台: http://localhost:3000/admin.html"
echo "  - 登录页面: http://localhost:3000/login.html"
echo ""
echo "👤 测试账号："
echo "  - 用户名: admin"
echo "  - 密码: admin123"
echo ""
echo "📚 功能模块："
echo "  🍳 菜品管理   - 菜品CRUD、分类管理"
echo "  🥬 食材库     - 食材录入、价格管理"
echo "  📝 配方管理   - 配方录入、成本计算"
echo "  💰 AI定价     - 智能定价建议"
echo "  📊 成本分析   - 多维度成本报表"
echo ""
echo "📖 详细文档请查看: docs/PHASE2_RECIPE_GUIDE.md"
echo ""
