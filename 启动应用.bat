@echo off
chcp 65001 >nul
echo ========================================
echo   雨姗AI收银助手 - 启动脚本
echo ========================================
echo.

echo [1/3] 检查 Node.js 环境...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 错误：未找到 Node.js
    echo 请先安装 Node.js 18.x 或更高版本
    echo 下载地址：https://nodejs.org/
    pause
    exit /b 1
)
echo ✅ Node.js 已安装
echo.

echo [2/3] 检查项目依赖...
if not exist "node_modules" (
    echo 正在安装依赖...
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ 依赖安装失败
        pause
        exit /b 1
    )
)
echo ✅ 依赖已就绪
echo.

echo [3/3] 启动应用...
echo.
echo ========================================
echo   应用启动中，请稍候...
echo   按 Ctrl+C 停止应用
echo ========================================
echo.

call npm run electron:dev

if %errorlevel% neq 0 (
    echo.
    echo ❌ 应用启动失败
    echo.
    echo 如果是第一次运行，请尝试：
    echo 1. npm install
    echo 2. npm run electron:dev
    echo.
)

pause
