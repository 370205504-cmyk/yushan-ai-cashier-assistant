const { app, BrowserWindow } = require('electron');
const path = require('path');

let mainWindow;

// 直接在Electron主进程中启动Express服务器
function startServer() {
  console.log('正在启动本地服务器...');
  
  try {
    // 直接require Express服务器
    const serverPath = path.join(__dirname, 'lambda', 'server.js');
    console.log('加载服务器:', serverPath);
    
    // 确保require之前没有缓存问题
    delete require.cache[require.resolve(serverPath)];
    require(serverPath);
    
    console.log('服务器启动成功！');
  } catch (error) {
    console.error('服务器启动失败:', error);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    icon: path.join(__dirname, 'assets', 'icon.png')
  });

  // 先启动服务器
  startServer();

  // 稍等后加载页面（给服务器启动时间）
  setTimeout(() => {
    // 尝试加载应用
    mainWindow.loadURL('http://localhost:3000').catch(err => {
      console.log('加载失败，尝试加载备用页面', err);
      mainWindow.loadFile(path.join(__dirname, 'lambda', 'web', 'index-test.html'));
    });
  }, 2000);

  // 开发模式打开开发者工具
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', function () {
    mainWindow = null;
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

// 处理未捕获的异常
process.on('uncaughtException', (error) => {
  console.error('未捕获的异常:', error);
});
