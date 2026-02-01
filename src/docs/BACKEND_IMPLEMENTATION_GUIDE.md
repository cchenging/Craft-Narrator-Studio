# 后端与主进程实现指南

## 概述
本文档详细说明 Craft Narrator Studio 项目中需要后端和主进程配合实现的缺失功能。

## 1. Electron 主进程协议缺失 (momo-asset://)

### 问题描述
`useAnalysis.js` 中使用了 `momo-asset://` 协议来加载本地图片，但需要在 Electron 主进程中注册该协议才能生效。

### 解决方案
在 `electron/main.js` 中添加以下代码：

```javascript
// Electron main process - 注册自定义协议
const { protocol, app } = require('electron')

app.whenReady().then(() => {
  protocol.registerFileProtocol('momo-asset', (request, callback) => {
    const url = request.url.substr(13) // 剥离协议头 "momo-asset://"
    callback({ path: decodeURI(url) })
  })
})
```

### 使用场景
- 分析结果中的本地图片路径：`momo-asset:///path/to/image.jpg`
- 确保本地资源能够通过自定义协议安全加载

## 2. IPC 接口缺失

### 问题描述
`useProject.js` 依赖以下高级文件操作接口，需要在 Electron 主进程中实现：

```javascript
// 需要实现的 IPC 接口
window.electronAPI.moveDirectory    // 移动目录
window.electronAPI.writeJson        // 写入 JSON 文件
window.electronAPI.createTempDir    // 创建临时目录
window.electronAPI.readJson         // 读取 JSON 文件
window.electronAPI.selectDirectory  // 选择目录对话框
```

### 推荐实现方案

#### 2.1 在 `electron/preload.js` 中暴露接口

```javascript
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // 文件操作
  moveDirectory: (source, target) => ipcRenderer.invoke('move-directory', source, target),
  writeJson: (path, data) => ipcRenderer.invoke('write-json', path, data),
  readJson: (path) => ipcRenderer.invoke('read-json', path),
  createTempDir: (prefix) => ipcRenderer.invoke('create-temp-dir', prefix),
  
  // 对话框
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  
  // 其他现有接口...
  selectFile: () => ipcRenderer.invoke('select-file'),
  saveFile: (content, filename) => ipcRenderer.invoke('save-file', content, filename),
  createDirectory: (path) => ipcRenderer.invoke('create-directory', path),
  readFile: (path) => ipcRenderer.invoke('read-file', path),
  writeFile: (path, content) => ipcRenderer.invoke('write-file', path, content),
  
  // 窗口控制
  on: (channel, callback) => ipcRenderer.on(channel, callback),
  confirmClose: () => ipcRenderer.invoke('confirm-close'),
  cancelClose: () => ipcRenderer.invoke('cancel-close')
})
```

#### 2.2 在 `electron/main.js` 中实现处理程序

```javascript
const { ipcMain, dialog, app } = require('electron')
const fs = require('fs').promises
const path = require('path')
const os = require('os')

// 移动目录
ipcMain.handle('move-directory', async (event, source, target) => {
  try {
    await fs.rename(source, target)
    return { success: true }
  } catch (error) {
    console.error('移动目录失败:', error)
    return { success: false, error: error.message }
  }
})

// 写入 JSON 文件
ipcMain.handle('write-json', async (event, filePath, data) => {
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true })
    await fs.writeFile(filePath, JSON.stringify(data, null, 2))
    return { success: true }
  } catch (error) {
    console.error('写入 JSON 失败:', error)
    return { success: false, error: error.message }
  }
})

// 读取 JSON 文件
ipcMain.handle('read-json', async (event, filePath) => {
  try {
    const content = await fs.readFile(filePath, 'utf-8')
    return { success: true, data: JSON.parse(content) }
  } catch (error) {
    console.error('读取 JSON 失败:', error)
    return { success: false, error: error.message }
  }
})

// 创建临时目录
ipcMain.handle('create-temp-dir', async (event, prefix) => {
  try {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), prefix))
    return { success: true, path: tempDir }
  } catch (error) {
    console.error('创建临时目录失败:', error)
    return { success: false, error: error.message }
  }
})

// 选择目录对话框
ipcMain.handle('select-directory', async (event) => {
  try {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory']
    })
    
    if (!result.canceled && result.filePaths.length > 0) {
      return { success: true, path: result.filePaths[0] }
    }
    return { success: false, canceled: true }
  } catch (error) {
    console.error('选择目录失败:', error)
    return { success: false, error: error.message }
  }
})
```

## 3. Python 后端服务

### 问题描述
`useAnalysis.js` 尝试连接 `http://127.0.0.1:8000/api/analyze`，需要实际运行的 Python 后端服务。

### 推荐实现方案

#### 3.1 确保后端服务运行

确保 `backend/app.py` 包含以下接口：

```python
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio

app = FastAPI(title="Craft Narrator Studio Backend")

# 允许跨域请求
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Vite 开发服务器
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalysisRequest(BaseModel):
    video_path: str
    frame_interval: int = 5
    ai_model: str = "default"

class AnalysisResponse(BaseModel):
    success: bool
    result: dict = None
    error: str = None
    progress: float = 0.0

@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_video(request: AnalysisRequest):
    """分析视频并生成分镜"""
    try:
        # 这里实现视频分析逻辑
        # 1. 视频帧提取
        # 2. AI 分析
        # 3. 结果生成
        
        # 模拟分析过程
        result = {
            "timeline": [
                {
                    "timestamp": 0,
                    "description": "开场画面",
                    "image_path": "momo-asset:///temp/frame_0.jpg"
                }
            ],
            "summary": "视频分析完成"
        }
        
        return AnalysisResponse(success=True, result=result)
        
    except Exception as e:
        return AnalysisResponse(success=False, error=str(e))

@app.get("/api/health")
async def health_check():
    """健康检查接口"""
    return {"status": "healthy", "service": "Craft Narrator Backend"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
```

#### 3.2 启动后端服务

```bash
# 在 backend 目录下
python -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload
```

## 4. 优化建议

### 4.1 最近项目的有效性检查

在 `useProject.js` 的 `loadProjects` 或 `openProject` 中添加逻辑：

```javascript
// 检查项目路径是否存在
const checkProjectExists = async (projectPath) => {
  if (isElectron()) {
    try {
      // 在 Electron 环境中检查文件系统
      const result = await window.electronAPI.checkPathExists(projectPath)
      return result.exists
    } catch (error) {
      console.error('检查项目路径失败:', error)
      return false
    }
  } else {
    // 浏览器环境中直接返回 true（Mock 数据）
    return true
  }
}

// 在 loadProjects 中过滤无效项目
const loadProjects = async () => {
  try {
    // ... 加载项目逻辑
    
    // 过滤无效项目
    const validProjects = []
    for (const project of projects.value) {
      const isValid = await checkProjectExists(project.path)
      if (isValid) {
        validProjects.push(project)
      } else {
        console.warn(`项目路径不存在: ${project.path}`)
      }
    }
    
    projects.value = validProjects
    
  } catch (error) {
    console.error('加载项目列表失败:', error)
  }
}
```

### 4.2 侧边栏与播放器的状态同步

将 `selectedVideo` 状态提升到 `useProject.js` 中进行全局管理：

```javascript
// 在 useProject.js 中添加全局视频状态
const selectedVideo = ref(null)

// 导出供其他组件使用
export {
  // ... 其他导出
  selectedVideo
}

// 在 Sidebar.vue 中直接修改全局状态
const handleSelectVideo = async () => {
  const file = await selectFile()
  if (file) {
    selectedVideo.value = file
    // ... 其他逻辑
  }
}

// 在 App.vue 中直接使用全局状态
const videoSrc = computed(() => selectedVideo.value?.path)
```

## 5. 部署检查清单

- [ ] Electron 主进程注册了 `momo-asset://` 协议
- [ ] 所有 IPC 接口在主进程中实现
- [ ] Python 后端服务正常运行在 8000 端口
- [ ] 跨域配置正确
- [ ] 项目路径有效性检查逻辑已实现
- [ ] 全局状态管理优化完成

## 6. 故障排除

### 常见问题

1. **协议加载失败**：检查 `momo-asset://` 协议是否在主进程中正确注册
2. **IPC 通信失败**：确认 `preload.js` 和 `main.js` 中的接口名称一致
3. **后端连接失败**：确保 Python 服务在 8000 端口运行，检查防火墙设置
4. **跨域错误**：确认后端 CORS 配置允许前端域名

### 调试技巧

- 使用 Chrome DevTools 检查 Console 错误信息
- 在 Electron 主进程中添加日志输出
- 使用网络面板检查 API 请求状态
- 验证文件路径和权限设置