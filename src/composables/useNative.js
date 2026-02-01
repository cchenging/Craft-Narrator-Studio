import { ref } from 'vue'

// 检查是否在 Electron 环境中
const isElectron = () => {
  return typeof window !== 'undefined' && window.electronAPI
}

// 获取软件根目录路径
const getAppRootPath = async () => {
  if (isElectron()) {
    try {
      if (window.electronAPI && window.electronAPI.getAppRootPath) {
        return await window.electronAPI.getAppRootPath()
      }
    } catch (e) {
      console.error('获取软件根目录失败', e)
    }
  }
  return null
}

// 获取系统标准文档路径
const getDocumentsPath = async () => {
  if (isElectron()) {
    try {
      if (window.electronAPI && window.electronAPI.getDocumentsPath) {
        return await window.electronAPI.getDocumentsPath()
      }
    } catch (e) {
      console.error('获取文档路径失败', e)
    }
  }
  return 'C:/Users/Public/Documents'
}

// 在浏览器中选择文件
const selectFileInBrowser = async () => {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'video/*'
    input.onchange = () => {
      const file = input.files[0]
      if (file) {
        resolve({
          path: URL.createObjectURL(file),
          name: file.name,
          size: file.size,
          file: file
        })
      } else {
        resolve(null)
      }
    }
    input.click()
  })
}

// 将文件路径转换为安全的视频URL
const getSafeVideoUrl = (filePath) => {
  if (!filePath || filePath.startsWith('blob:') || filePath.startsWith('file:')) {
    return filePath
  }
  if (isElectron()) {
    let normalizedPath = filePath.replace(/\\/g, '/').replace(/^\/+/, '')
    if (/^[a-zA-Z]:\//.test(normalizedPath)) {
      return `file:///${normalizedPath}`
    }
    return `file:///${normalizedPath}`
  }
  return filePath
}

// 选择文件
const selectFile = async () => {
  if (isElectron()) {
    try {
      if (window.electronAPI && window.electronAPI.selectFile) {
        const filePath = await window.electronAPI.selectFile()
        return filePath || null
      }
    } catch (error) {
      console.error('选择文件失败:', error)
    }
  }
  return await selectFileInBrowser()
}

// 保存文件
const saveFile = async (content, filename, mimeType) => {
  if (isElectron() && window.electronAPI && window.electronAPI.saveFile) {
    try {
      await window.electronAPI.saveFile(content, filename)
      return true
    } catch (error) {
      return false
    }
  } else {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    return true
  }
}

// 创建目录
const createDirectory = async (path) => {
  if (isElectron() && window.electronAPI && window.electronAPI.createDirectory) {
    return await window.electronAPI.createDirectory(path)
  }
  return true // 浏览器环境假装成功
}

// 读取文件
const readFile = async (path) => {
  if (isElectron() && window.electronAPI && window.electronAPI.readFile) {
    return await window.electronAPI.readFile(path)
  }
  return null
}

// 写入文件
const writeFile = async (path, content) => {
  if (isElectron() && window.electronAPI && window.electronAPI.writeFile) {
    await window.electronAPI.writeFile(path, content)
    return true
  }
  return false
}

// 读取目录列表
const readDirectory = async (path) => {
  if (isElectron() && window.electronAPI && window.electronAPI.readDirectory) {
    return await window.electronAPI.readDirectory(path)
  }
  return []
}

// 选择目录
const selectDirectory = async () => {
  if (isElectron()) {
    try {
      if (window.electronAPI && window.electronAPI.selectDirectory) {
        const result = await window.electronAPI.selectDirectory()
        if (result && result.success) return result.path
      }
    } catch (error) {
      console.error('选择目录失败:', error)
    }
    return null
  }
  return 'C:/FakeDocuments/CraftNarrator_Projects'
}

// ✅ 新增：删除文件或路径
const deletePath = async (path) => {
  if (isElectron() && window.electronAPI) {
    // 优先使用 invoke
    if (window.electronAPI.invoke) {
      try {
        return await window.electronAPI.invoke('delete-path', path)
      } catch (e) {
        console.error('删除文件失败', e)
        return false
      }
    }
    // 兼容旧API
    if (window.electronAPI.deletePath) {
      return await window.electronAPI.deletePath(path)
    }
  }
  return false
}

// 窗口控制
const onWindowCloseRequest = (callback) => {
  if (isElectron() && window.electronAPI && window.electronAPI.on) {
    window.electronAPI.on('window:close-request', callback)
  } else {
    window.addEventListener('beforeunload', (event) => {
      callback()
      event.preventDefault()
      event.returnValue = ''
    })
  }
}

const confirmClose = () => {
  if (isElectron() && window.electronAPI && window.electronAPI.confirmClose) {
    window.electronAPI.confirmClose()
  }
}

const cancelClose = () => {
  if (isElectron() && window.electronAPI && window.electronAPI.cancelClose) {
    window.electronAPI.cancelClose()
  }
}

// 1. 命名导出 (Named Exports) - 供 useProject.js 等工具库使用
export {
  isElectron,
  selectFile,
  selectDirectory,
  saveFile,
  createDirectory,
  readFile,
  writeFile,
  readDirectory,
  deletePath, // ✅ 包含 deletePath
  onWindowCloseRequest,
  confirmClose,
  cancelClose,
  getSafeVideoUrl,
  getAppRootPath,
  getDocumentsPath
}

// 2. 默认导出 (Default Export) - 供 Vue 组件 (Sidebar.vue) 使用
export default function useNative() {
  return {
    isElectron,
    selectFile,
    selectDirectory,
    saveFile,
    createDirectory,
    readFile,
    writeFile,
    deletePath, // ✅ 包含 deletePath
    onWindowCloseRequest,
    confirmClose,
    cancelClose,
    getSafeVideoUrl,
    getAppRootPath,
    getDocumentsPath
  }
}