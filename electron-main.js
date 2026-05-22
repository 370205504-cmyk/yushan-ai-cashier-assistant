const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;
let serverProcess;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    icon: path.join(__dirname, 'assets/icon.png')
  });

  // 先启动本地服务器
  startServer().then(() => {
    // 加载应用首页
    mainWindow.loadURL('http://localhost:3000');
    
    // 开发模式打开开发者工具
    if (process.env.NODE_ENV === 'development') {
      mainWindow.webContents.openDevTools();
    }
  });

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

function startServer() {
  return new Promise((resolve, reject) => {
    console.log('启动本地服务器...');
    
    // 启动 Express 服务器
    serverProcess = spawn('node', [path.join(__dirname, 'lambda/server.js')], {
      cwd: __dirname
    });

    serverProcess.stdout.on('data', (data) => {
      console.log(`服务器输出: ${data}`);
      if (data.toString().includes('雨姗AI收银助手已启动')) {
        console.log('服务器启动成功！');
        resolve();
      }
    });

    serverProcess.stderr.on('data', (data) => {
      console.error(`服务器错误: ${data}`);
    });

    serverProcess.on('close', (code) => {
      console.log(`服务器进程退出，退出码: ${code}`);
    });

    // 等待服务器启动（超时30秒）
    setTimeout(resolve, 5000);
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', function () {
  if (mainWindow === null) {
    createWindow();
  }
});

app.on('before-quit', () => {
  if (serverProcess) {
    console.log('正在关闭服务器...');
    serverProcess.kill();
  }
});
