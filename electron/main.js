const { app, BrowserWindow, ipcMain, protocol, dialog, Menu } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs-extra');
// 动态导入uuid模块
let uuidv4;
(async () => {
  const uuid = await import('uuid');
  uuidv4 = uuid.v4;
})();

let mainWindow;
let pythonProcess;

// 创建主窗口
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false, // 禁用web安全策略，允许加载本地文件
      allowRunningInsecureContent: true // 允许运行不安全内容
    }
  });

  // 加载应用
  if (app.isPackaged) {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  } else {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  }

  // 窗口关闭前事件 - 检查是否需要保存草稿
  mainWindow.on('close', (event) => {
    // 发送消息给渲染进程，检查是否处于草稿模式且需要保存
    mainWindow.webContents.send('window:close-request');
    
    // 暂时阻止窗口关闭
    event.preventDefault();
  });

  // 监听窗口关闭确认事件
  ipcMain.on('window:confirm-close', () => {
    // 确认关闭窗口
    mainWindow.destroy();
  });

  // 监听窗口关闭取消事件
  ipcMain.on('window:cancel-close', () => {
    // 取消关闭窗口，无需额外操作
    console.log('用户取消关闭窗口');
  });

  // 窗口关闭事件
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// 注册自定义协议
function registerProtocol() {
  protocol.registerFileProtocol('momo-asset', (request, callback) => {
    let url = request.url.substr(13) // 去掉 momo-asset://
    
    // Windows 下，如果是 /C:/Users... 这种形式，要去掉开头的 /
    if (process.platform === 'win32' && /^\/[a-zA-Z]:/.test(url)) {
        url = url.slice(1)
    }
    
    // 解码中文路径 (关键!)
    callback({ path: decodeURI(url) })
  })
}

// 启动Python后端
function startPythonBackend() {
  // 确保先停止之前的进程
  stopPythonBackend();
  
  const pythonPath = 'python'; // 假设python已在环境变量中

  pythonProcess = spawn(pythonPath, ['-m', 'backend.main'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    cwd: path.join(__dirname, '..') // 设置工作目录为项目根目录
  });

  // 处理stdout，将GBK编码转换为UTF-8
  pythonProcess.stdout.on('data', (data) => {
    try {
      // 尝试使用GBK解码（Windows Python默认编码）
      console.log(data.toString('gbk'));
    } catch (e) {
      // 如果解码失败，尝试使用UTF-8
      console.log(data.toString('utf8'));
    }
  });

  // 处理stderr，将GBK编码转换为UTF-8
  pythonProcess.stderr.on('data', (data) => {
    try {
      // 尝试使用GBK解码（Windows Python默认编码）
      console.error(data.toString('gbk'));
    } catch (e) {
      // 如果解码失败，尝试使用UTF-8
      console.error(data.toString('utf8'));
    }
  });

  pythonProcess.on('close', (code) => {
    console.log(`Python进程退出，代码: ${code}`);
  });
}

// 关闭Python后端
function stopPythonBackend() {
  if (pythonProcess) {
    pythonProcess.kill();
    pythonProcess = null;
  }
}

// IPC事件处理
ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: '视频文件', extensions: ['mp4', 'avi', 'mov', 'mkv'] },
      { name: '所有文件', extensions: ['*'] }
    ]
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// 选择目录
ipcMain.handle('dialog:selectDirectory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return { success: true, path: result.filePaths[0] };
  }
  return { success: false };
});

// 显示输入对话框
ipcMain.handle('dialog:showInputDialog', async (event, message, title, defaultValue) => {
  try {
    const result = await dialog.showMessageBox(mainWindow, {
      type: 'question',
      title: title || '输入',
      message: message || '请输入:',
      buttons: ['确定', '取消'],
      defaultId: 0,
      cancelId: 1,
      inputPlaceholder: defaultValue || '',
      inputValue: defaultValue || ''
    });

    if (result.response === 0) {
      // 用户点击了确定
      return result.inputValue || defaultValue || '';
    } else {
      // 用户点击了取消
      return null;
    }
  } catch (error) {
    console.error('显示输入对话框失败:', error);
    throw error;
  }
});

// 显示消息框
ipcMain.handle('dialog:showMessageBox', async (event, type, title, message) => {
  try {
    const result = await dialog.showMessageBox(mainWindow, {
      type: type || 'info',
      title: title || '提示',
      message: message || '',
      buttons: ['确定']
    });
    
    return result.response;
  } catch (error) {
    console.error('显示消息框失败:', error);
    throw error;
  }
});

// 创建临时目录
ipcMain.handle('fs:createTempDir', async (event, prefix) => {
  try {
    // 获取系统临时目录
    const tempDir = path.join(app.getPath('temp'), 'MomoStudio', `${prefix}_${uuidv4()}`);
    // 创建临时目录
    await fs.mkdir(tempDir, { recursive: true });
    return tempDir;
  } catch (error) {
    console.error('创建临时目录失败:', error);
    throw error;
  }
});

// 移动目录
ipcMain.handle('fs:moveDirectory', async (event, sourceDir, targetDir) => {
  try {
    // 确保目标目录不存在
    if (await fs.pathExists(targetDir)) {
      // 如果目标目录已存在，先删除
      await fs.remove(targetDir);
    }
    // 移动目录
    await fs.move(sourceDir, targetDir);
    return true;
  } catch (error) {
    console.error('移动目录失败:', error);
    throw error;
  }
});

// 写入JSON文件
ipcMain.handle('fs:writeJson', async (event, filePath, data) => {
  try {
    // 确保目录存在
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    // 写入JSON文件
    await fs.writeJson(filePath, data, { spaces: 2 });
    return true;
  } catch (error) {
    console.error('写入JSON文件失败:', error);
    throw error;
  }
});

// 读取JSON文件
ipcMain.handle('fs:readJson', async (event, filePath) => {
  try {
    // 读取JSON文件
    return await fs.readJson(filePath);
  } catch (error) {
    console.error('读取JSON文件失败:', error);
    throw error;
  }
});

// 检查路径是否存在
ipcMain.handle('fs:pathExists', async (event, filePath) => {
  try {
    return await fs.pathExists(filePath);
  } catch (error) {
    console.error('检查路径存在失败:', error);
    throw error;
  }
});

// ✅ 新增：读取目录内容 (用于扫描项目列表)
ipcMain.handle('fs:readDirectory', async (event, dirPath) => {
  try {
    // 读取目录下的所有文件/文件夹
    const dirents = await fs.readdir(dirPath, { withFileTypes: true })
    return dirents.map(dirent => ({
      name: dirent.name,
      isDirectory: dirent.isDirectory(),
      isFile: dirent.isFile()
    }))
  } catch (err) {
    console.warn('读取目录失败 (文件夹可能不存在):', dirPath)
    return null
  }
})

// 创建目录
ipcMain.handle('fs:createDirectory', async (event, dirPath) => {
  try {
    await fs.mkdir(dirPath, { recursive: true });
    return true;
  } catch (error) {
    console.error('创建目录失败:', error);
    return false;
  }
});

// 写入文件
ipcMain.handle('fs:writeFile', async (event, filePath, content) => {
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, content, 'utf-8');
    return true;
  } catch (error) {
    console.error('写入文件失败:', error);
    throw error;
  }
});

// 读取文件
ipcMain.handle('fs:readFile', async (event, filePath) => {
  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch (error) {
    console.error('读取文件失败:', error);
    return null;
  }
});

// ✅ 新增：通用删除接口（支持文件和文件夹）
ipcMain.handle('delete-path', async (event, targetPath) => {
  try {
    if (!(await fs.pathExists(targetPath))) return true; // 文件不存在也算删除成功
    
    const stats = await fs.stat(targetPath);
    if (stats.isDirectory()) {
      // 递归删除文件夹 (相当于 rm -rf)
      await fs.remove(targetPath);
    } else {
      // 删除文件
      await fs.unlink(targetPath);
    }
    return true;
  } catch (error) {
    console.error('删除失败:', error);
    return false;
  }
});

// ✅ 核心修复：智能区分开发环境和生产环境
ipcMain.handle('get-app-root-path', () => {
  // 情况 1: 如果是打包后的生产环境 (用户安装的 .exe)
  if (app.isPackaged) {
    // 返回 .exe 文件所在的目录
    return path.dirname(app.getPath('exe'))
  }
  
  // 情况 2: 如果是开发环境 (npm start / npm run dev)
  // 返回项目根目录 (即 package.json 所在的目录)
  return process.cwd()
});

// 获取系统文档路径
ipcMain.handle('get-documents-path', async () => {
  try {
    return app.getPath('documents');
  } catch (error) {
    console.error('获取文档路径失败:', error);
    throw error;
  }
});

// 创建中文菜单
function createChineseMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        {
          label: '打开文件',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            const result = await dialog.showOpenDialog(mainWindow, {
              properties: ['openFile'],
              filters: [
                { name: '视频文件', extensions: ['mp4', 'avi', 'mov', 'mkv'] },
                { name: '所有文件', extensions: ['*'] }
              ]
            });
            if (!result.canceled && result.filePaths.length > 0) {
              mainWindow.webContents.send('file-opened', result.filePaths[0]);
            }
          }
        },
        { type: 'separator' },
        {
          label: '退出',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
        { label: '重做', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
        { type: 'separator' },
        { label: '剪切', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: '复制', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: '粘贴', accelerator: 'CmdOrCtrl+V', role: 'paste' },
        { label: '全选', accelerator: 'CmdOrCtrl+A', role: 'selectAll' }
      ]
    },
    {
      label: '查看',
      submenu: [
        {
          label: '重载',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            mainWindow.reload();
          }
        },
        {
          label: '开发者工具',
          accelerator: 'CmdOrCtrl+Shift+I',
          click: () => {
            mainWindow.webContents.openDevTools();
          }
        }
      ]
    },
    {
      label: '窗口',
      submenu: [
        { label: '最小化', accelerator: 'CmdOrCtrl+M', role: 'minimize' },
        { label: '关闭', accelerator: 'CmdOrCtrl+W', role: 'close' }
      ]
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '关于',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              title: '关于魔王漫食堂',
              message: '魔王漫食堂 - 视频分镜分析工具',
              detail: '版本 1.0.0\n基于 Electron + Vue 3 + Python 开发',
              buttons: ['确定']
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// 应用生命周期事件
app.whenReady().then(() => {
  createWindow();
  registerProtocol();
  startPythonBackend();
  createChineseMenu();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    stopPythonBackend();
    app.quit();
  }
});

app.on('before-quit', () => {
  stopPythonBackend();
});