const { contextBridge, ipcRenderer } = require('electron')

// 安全暴露API给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 文件选择API
  selectFile: () => ipcRenderer.invoke('dialog:openFile'),
  selectDirectory: () => ipcRenderer.invoke('dialog:selectDirectory'),
  
  // 对话框API
  showInputDialog: (message, title, defaultValue) => ipcRenderer.invoke('dialog:showInputDialog', message, title, defaultValue),
  showMessageBox: (type, title, message) => ipcRenderer.invoke('dialog:showMessageBox', type, title, message),
  
  // 文件系统API
  createTempDir: (prefix) => ipcRenderer.invoke('fs:createTempDir', prefix),
  moveDirectory: (sourceDir, targetDir) => ipcRenderer.invoke('fs:moveDirectory', sourceDir, targetDir),
  writeJson: (filePath, data) => ipcRenderer.invoke('fs:writeJson', filePath, data),
  readJson: (filePath) => ipcRenderer.invoke('fs:readJson', filePath),
  pathExists: (filePath) => ipcRenderer.invoke('fs:pathExists', filePath),
  createDirectory: (dirPath) => ipcRenderer.invoke('fs:createDirectory', dirPath),
  writeFile: (filePath, content) => ipcRenderer.invoke('fs:writeFile', filePath, content),
  readFile: (filePath) => ipcRenderer.invoke('fs:readFile', filePath),
  readDirectory: (path) => ipcRenderer.invoke('fs:readDirectory', path),
  
  // 系统路径API
  getAppRootPath: () => ipcRenderer.invoke('get-app-root-path'),
  getDocumentsPath: () => ipcRenderer.invoke('get-documents-path'),
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
  
  // 事件监听API
  on: (channel, callback) => {
    ipcRenderer.on(channel, (event, ...args) => callback(...args))
  },
  
  // 窗口控制API
  confirmClose: () => ipcRenderer.send('window:confirm-close'),
  cancelClose: () => ipcRenderer.send('window:cancel-close')
})