// Electron路径测试脚本
const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')

// 模拟 Electron 主进程环境
console.log('=== Electron路径测试 ===')
console.log('process.cwd():', process.cwd())
console.log('app.isPackaged:', app.isPackaged)
console.log('process.execPath:', process.execPath)
console.log('dirname(execPath):', path.dirname(process.execPath))

// 测试 get-app-root-path IPC 处理器
ipcMain.handle('get-app-root-path', async () => {
  try {
    // 开发环境：返回项目源码根目录
    if (!app.isPackaged) {
      return process.cwd()
    }
    // 生产环境：返回 .exe 所在的文件夹
    return path.dirname(process.execPath)
  } catch (error) {
    console.error('获取软件根目录失败:', error)
    throw error
  }
})

// 测试配置路径计算
async function testConfigPath() {
  const appRoot = await new Promise((resolve) => {
    ipcMain.handleOnce('test-get-root', () => {
      if (!app.isPackaged) {
        resolve(process.cwd())
      }
      resolve(path.dirname(process.execPath))
    })
  })
  
  console.log('\n=== 配置路径测试 ===')
  console.log('应用根目录:', appRoot)
  
  const configDir = path.join(appRoot, 'config')
  const configFile = path.join(configDir, 'settings.json')
  
  console.log('配置目录:', configDir)
  console.log('配置文件:', configFile)
  
  // 检查文件是否存在
  const fs = require('fs')
  const configExists = fs.existsSync(configFile)
  console.log('配置文件存在:', configExists)
  
  if (configExists) {
    console.log('配置文件内容:')
    const content = fs.readFileSync(configFile, 'utf8')
    console.log(JSON.parse(content))
  }
}

// 运行测试
testConfigPath().then(() => {
  console.log('\n=== 测试完成 ===')
  process.exit(0)
}).catch(error => {
  console.error('测试失败:', error)
  process.exit(1)
})