# 魔一键（MagicOne） - 项目说明书

## 1. 项目概述

魔一键（MagicOne）是一款基于 Electron + Vue 3 + Python 的混合桌面应用，专注于视频分镜分析。该应用允许用户选择视频文件，通过 AI 分析生成分镜，并在时间轴上展示和管理这些分镜。

## 2. 技术栈

### 2.1 前端技术栈

- **Vue 3**：使用 Composition API 构建响应式用户界面
- **Vite**：现代化的前端构建工具，提供快速的开发体验
- **Tailwind CSS**：实用优先的 CSS 框架，用于构建美观的 UI
- **Vue Router**：Vue 官方路由管理器
- **Axios**：HTTP 客户端，用于与后端 API 通信

### 2.2 桌面框架

- **Electron**：跨平台桌面应用开发框架，提供原生功能访问

### 2.3 后端技术栈

- **Python FastAPI**：高性能的 Python Web 框架，用于构建 API
- **Uvicorn**：ASGI 服务器，用于运行 FastAPI 应用
- **OpenCV**：计算机视觉库，用于视频处理和分镜分析

### 2.4 开发工具

- **Node.js**：JavaScript 运行时环境
- **npm**：Node.js 包管理器
- **Python**：后端开发语言
- **VS Code**：推荐的代码编辑器

## 3. 项目架构

### 3.1 整体架构

魔一键（MagicOne）采用分层架构设计，主要分为以下几个层次：

```
┌─────────────────────────────────────────────────────────────────────┐
│                          Electron 应用                              │
├─────────────┬───────────────────────────────────────────────────────┤
│             │                     渲染进程 (Renderer)               │
│             │  ┌─────────────────────────────────────────────────┐  │
│             │  │                Vue 应用                         │  │
│             │  │  ┌─────────────────┐  ┌───────────────────────┐  │  │
│             │  │  │   组件层        │  │   业务逻辑层 (Composables)  │  │
│             │  │  └─────────────────┘  └───────────────────────┘  │  │
│             │  └─────────────────────────────────────────────────┘  │
│             │                                                       │
│             │                     预加载进程 (Preload)               │
│             │  ┌─────────────────────────────────────────────────┐  │
│             │  │  安全 API 暴露层 (contextBridge)                 │  │
│             │  └─────────────────────────────────────────────────┘  │
│             │                                                       │
│  主进程     │                     Python 后端进程                     │
│ (Main)      │  ┌─────────────────────────────────────────────────┐  │
│             │  │                FastAPI 应用                     │  │
│             │  │  ┌─────────────────┐  ┌───────────────────────┐  │  │
│             │  │  │   API 路由层    │  │   核心分析层 (Analyzer)     │  │
│             │  │  └─────────────────┘  └───────────────────────┘  │  │
│             │  └─────────────────────────────────────────────────┘  │
│             │                                                       │
└─────────────┴───────────────────────────────────────────────────────┘
```

### 3.2 进程通信模型

1. **渲染进程 ↔ 主进程**：
   - 使用 Electron 的 IPC (Inter-Process Communication) 机制
   - 通过 `contextBridge` 安全暴露 API 给渲染进程
   - 主要用于调用原生功能（如文件选择器）

2. **渲染进程 ↔ Python 后端**：
   - 使用 HTTP 请求进行通信
   - 后端运行在 `http://localhost:8000`
   - 主要用于视频分析和 AI 请求

3. **主进程 ↔ Python 后端**：
   - 主进程负责启动和管理 Python 后端进程
   - 使用 `child_process.spawn` 创建 Python 子进程
   - 监听 Python 进程的退出事件

### 3.3 自定义协议

- 注册了 `momo-asset://` 协议，用于安全加载本地图片资源
- 解决浏览器安全限制问题
- 映射到 `file:///` URL，实现本地文件的安全访问

## 4. 目录结构

```
├── backend/                 # Python 后端代码
│   ├── core/               # 核心功能模块
│   │   ├── ai_client.py    # AI 客户端
│   │   └── analyzer.py     # 视频分析器
│   ├── utils/              # 工具函数
│   │   └── file_utils.py   # 文件处理工具
│   ├── app.py              # FastAPI 应用入口
│   └── requirements.txt    # Python 依赖
├── electron/               # Electron 相关代码
│   ├── main.js             # Electron 主进程
│   └── preload.js          # 预加载脚本
├── src/                    # Vue 前端代码
│   ├── components/         # Vue 组件
│   │   ├── Base/          # 基础组件
│   │   ├── Business/      # 业务组件
│   │   └── Layout/        # 布局组件
│   ├── composables/        # Vue 组合式函数
│   ├── utils/             # 工具函数
│   ├── App.vue            # 根组件
│   ├── main.js            # Vue 应用入口
│   └── style.css          # 全局样式
├── package.json            # Node.js 依赖配置
├── vite.config.js          # Vite 配置
├── tailwind.config.js      # Tailwind CSS 配置
└── README.md               # 项目说明书
```

### 4.1 目录说明

- **backend/**：Python 后端代码，负责视频分析和 AI 功能
  - **core/**：核心功能模块，包含视频分析器和 AI 客户端
  - **utils/**：工具函数，提供文件处理等功能

- **electron/**：Electron 相关代码，负责桌面应用的窗口管理和原生功能
  - **main.js**：Electron 主进程，管理窗口和 Python 进程
  - **preload.js**：预加载脚本，安全暴露 API 给渲染进程

- **src/**：Vue 前端代码，负责用户界面的渲染
  - **components/**：Vue 组件，按照功能类型进行分类
  - **composables/**：Vue 组合式函数，封装可复用的业务逻辑
  - **utils/**：工具函数，提供通用功能

## 5. 编码规范

### 5.1 JavaScript/Vue 编码规范

1. **代码风格**：
   - 使用 ES6+ 语法
   - 使用 2 个空格进行缩进
   - 行末不使用分号
   - 使用单引号

2. **Vue 组件**：
   - 优先使用 Composition API
   - 组件命名使用 PascalCase（如 `VideoPlayer.vue`）
   - 组件文件放在对应的功能目录下

3. **组合式函数**：
   - 使用 `use` 前缀命名（如 `useAnalysis.js`）
   - 封装可复用的业务逻辑
   - 遵循单一职责原则

4. **文件命名**：
   - JavaScript 文件使用 kebab-case（如 `use-analysis.js`）
   - Vue 组件使用 PascalCase（如 `VideoPlayer.vue`）

### 5.2 Python 编码规范

1. **代码风格**：
   - 遵循 PEP 8 规范
   - 使用 4 个空格进行缩进
   - 使用蛇形命名法（snake_case）

2. **FastAPI 路由**：
   - 使用清晰的路由路径
   - 添加适当的文档字符串
   - 处理 CORS 跨域请求

3. **视频处理**：
   - 使用 OpenCV 进行视频帧提取
   - 处理异常情况
   - 清理临时文件

## 6. 安全规范

1. **Electron 安全**：
   - 启用 `contextIsolation` 和 `nodeIntegration: false`
   - 通过 `contextBridge` 安全暴露 API
   - 不直接在渲染进程中使用 Node.js API

2. **网络安全**：
   - 限制 CORS 允许的域名
   - 验证 API 请求参数
   - 处理异常情况

3. **文件安全**：
   - 使用自定义协议加载本地资源
   - 不直接暴露文件系统路径给渲染进程
   - 验证用户输入的文件路径

## 7. 开发流程

### 7.1 开发环境搭建

1. **安装 Node.js 依赖**：

   ```bash
   npm install
   ```

2. **安装 Python 依赖**：
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

### 7.2 开发命令

1. **启动前端开发服务器**：

   ```bash
   npm run dev
   ```

2. **启动 Electron 应用**：

   ```bash
   npm run electron:dev
   ```

3. **构建前端应用**：

   ```bash
   npm run build
   ```

4. **构建 Electron 应用**：
   ```bash
   npm run electron:build
   ```

### 7.3 代码提交流程

1. **代码审查**：确保代码符合编码规范
2. **运行测试**：确保功能正常
3. **提交代码**：使用清晰的提交信息

## 8. 功能模块

### 8.1 视频选择模块

- 允许用户选择本地视频文件
- 支持常见的视频格式（mp4、avi、mov、mkv）
- 通过 Electron 原生文件选择器实现

### 8.2 视频分析模块

- 调用 Python 后端进行视频分析
- 使用 **稀疏抽帧 (Sparse Sampling)** 策略，默认每隔5秒抽取一帧
- 支持将抽取的图片保存到 `project_dir/.momo_cache/frames/` 目录
- 生成包含 FPS、视频时长和抽帧结果的结构化数据
- 支持进度显示

#### 8.2.1 核心算法 (`backend/core/analyzer.py`)

```python
class VideoAnalyzer:
    def __init__(self, video_path, project_dir):
        # 初始化视频分析器
        # 创建缓存目录

    def run(self, interval_seconds=5.0):
        # 使用 OpenCV 读取视频
        # 计算抽帧间隔 (帧数 = fps * interval_seconds)
        # 每隔固定间隔抽取一帧并保存
        # 返回结构化的分析结果
```

#### 8.2.2 API 端点 (`backend/app.py`)

- **POST /api/analyze**：视频分析接口
  - 请求体：`{"video_path": "...", "project_dir": "...", "options": {"interval_seconds": 5.0}}`
  - 响应：包含 FPS、视频时长和抽帧结果的 JSON 数据
- **GET /api/health**：服务健康检查接口
  - 响应：`{"status": "ok", "version": "2.0.0"}`

#### 8.2.3 Electron 进程管理 (`electron/main.js`)

```javascript
// 启动Python后端
function startPythonBackend() {
  pythonProcess = spawn(pythonPath, [backendPath], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  // 处理输出日志
}

// 关闭Python后端
function stopPythonBackend() {
  if (pythonProcess) {
    pythonProcess.kill();
  }
}

// 在应用生命周期事件中调用
app.on("window-all-closed", stopPythonBackend);
app.on("before-quit", stopPythonBackend);
```

#### 8.2.4 前端调用逻辑 (`src/composables/useAnalysis.js`)

```javascript
const analyzeVideo = async (filePath) => {
  // 向 Python 后端发起 POST 请求
  const response = await fetch("http://127.0.0.1:8000/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      video_path: filePath,
      project_dir: projectDir,
      options: { interval_seconds: settings.value.frame_interval || 5.0 },
    }),
  });
  // 处理响应，将相对路径转换为 momo-asset:// 协议
  const processedFrames = result.timeline.map((item) => ({
    frame_index: item.frame_index,
    image_path: processImagePath(item.img_path, projectDir),
    timestamp: item.timestamp,
    fps: result.fps,
    description: item.description,
  }));
};
```

### 8.3 分镜管理模块

- 在时间轴上展示分镜
- 支持点击分镜跳转到对应的视频时间点
- 支持分镜的删除和编辑

### 8.4 视频播放模块

- 播放选中的视频文件
- 支持时间轴控制
- 支持分镜时间点跳转

### 8.5 Settings模块（控制中心）

#### 8.5.1 核心功能

- **AI连接配置**：设置AI服务商（OpenAI/DeepSeek/Anthropic/Custom）、API Key和Base URL
- **导演设定**：选择解说风格（速看/深解/吐槽）和配置System Prompt/User Prompt模板
- **系统管理**：设置默认存储路径、清理缓存和配置交互反馈选项
- **连通性测试**：测试AI服务连接状态和延迟

#### 8.5.2 入口交互

- 位于顶部导航栏右侧的齿轮图标
- 点击图标打开设置抽屉，悬停时有旋转动画效果
- 支持点击遮罩层或关闭按钮关闭抽屉

#### 8.5.3 实现逻辑

- 使用Vue 3 Composition API构建响应式状态
- 通过`useSettings.js`管理设置状态和持久化
- API Key使用XOR加密算法安全存储在localStorage
- 使用Electron原生功能选择系统存储路径
- 自动保存配置变更，无需手动保存

#### 8.5.4 交互设计

- 标签页切换：支持连接、导演、系统三个标签页的快速切换
- 风格选择：通过卡片形式选择解说风格，选中时有视觉反馈
- 变量注入：支持快速插入可用变量到Prompt模板
- 连接测试：点击测试按钮显示加载动画和连接结果

### 8.6 Welcome Screen（欢迎页）

#### 8.6.1 核心功能

- **项目管理**：展示最近项目列表，支持快速打开项目
- **快速开始**：提供一键进入草稿模式的快捷方式
- **项目创建**：支持新建项目的入口
- **项目打开**：支持打开现有项目的入口

#### 8.6.2 布局设计

- **Logo区域**：顶部居中显示项目Logo和名称，使用蓝紫渐变文字效果
- **操作按钮区**：采用卡片式布局，提供三个主要操作按钮（快速开始、新建项目、打开现有项目）
- **项目列表区**：展示最近创建的项目，包含项目名称和创建时间
- **版本信息**：底部显示应用版本和技术栈信息

#### 8.6.3 交互设计

- **按钮交互**：所有操作按钮都有悬停效果（阴影增强、轻微上浮）
- **项目列表**：点击项目项可直接打开对应项目
- **快速开始**：一键进入草稿模式，无需创建新项目
- **响应式设计**：适配不同屏幕尺寸，在移动设备上按钮布局会自动调整

#### 8.6.4 实现逻辑

- 使用Vue 3 Composition API管理组件状态
- 在组件挂载时自动加载项目列表
- 通过事件发射（emit）机制与父组件通信
- 与`useProject.js`组合式函数交互，实现项目相关功能

## 9. UI设计规范

### 9.1 设计风格

- **风格定义**："Deep Space & Aurora" (深空极光)
- **基调**：使用 `bg-slate-900` 深黑色背景，护眼且符合深空主题
- **品牌色**：使用 `bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600` 渐变，用于头部和主按钮

### 9.2 全局布局 (App.vue)

- **结构**：Header (顶部) + Grid (左中右三栏) + Drawer (右侧浮层)
- **要求**：全屏无滚动 (`h-screen overflow-hidden`)，禁止出现浏览器滚动条

### 9.3 顶部导航 (HeaderBar.vue)

- **背景**：使用品牌渐变色 (`from-blue-700 via-indigo-700 to-purple-800`)
- **功能**：必须包含 `-webkit-app-region: drag` 以支持窗口拖拽
- **按钮布局**：
  - 移除了顶部右侧的冗余"选择视频"按钮，统一通过左侧资源栏进行视频导入
  - "保存为项目"按钮使用紫蓝渐变样式：`bg-gradient-to-r from-violet-500 to-blue-500`
- **草稿状态显示**：
  - 使用琥珀色徽章显示未保存状态：`bg-amber-50 border border-amber-200 text-amber-600`
  - 添加脉冲动画效果：`animate-pulse` 增强视觉提醒
  - 替代了原有的乱码式文本显示

### 9.3.1 草稿状态徽章实现

```html
<span
  v-if="isDraft"
  class="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center gap-1.5"
>
  <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
  未保存草稿
</span>
```

### 9.3.2 左侧资源栏 (App.vue)

- **布局结构**：
  - 添加了清晰的"资源列表"标题，提升界面层次感
  - 统一了视频导入入口，仅保留左侧资源栏的"选择分析视频"按钮
- **视频项目展示**：
  - 每个视频项包含图标、文件名和文件大小信息
  - 选中项使用紫色高亮样式：`bg-violet-50 border-r-2 border-violet-500`
  - 实现了动态视频列表渲染和选择逻辑
- **交互设计**：
  - 点击视频项自动切换播放并更新项目状态
  - 视频导入后自动添加到资源列表并选中

### 9.3.3 资源列表实现

```html
<div class="flex-1 overflow-y-auto">
  <h3 class="text-sm font-medium text-gray-400 mb-2 px-4">资源列表</h3>
  <div
    v-for="(video, index) in videoList"
    :key="index"
    @click="selectVideoItem(video)"
    :class="{
         'bg-violet-50 border-r-2 border-violet-500': selectedVideoIndex === index
       }"
    class="py-2 px-4 hover:bg-gray-800 transition-colors"
  >
    <div class="flex items-center gap-2">
      <svg
        class="w-4 h-4 text-blue-500"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polygon points="23 7 16 12 23 17 23 7"></polygon>
        <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
      </svg>
      <span class="text-sm truncate">{{ getVideoFileName(video) }}</span>
    </div>
    <div class="text-xs text-gray-400">{{ formatFileSize(video.size) }}</div>
  </div>
</div>
```

### 9.4 中间监视器 (VideoPlayer.vue) - 核心设计

#### 9.4.1 空闲态

- 黑色背景
- 中央巨大虚线框 (`border-dashed`)
- 极光色图标
- "拖入电影文件"提示文字

#### 9.4.2 播放态

- 视频居中悬浮显示
- **控制条**：底部悬浮的玻璃磨砂条 (`backdrop-blur-md`)
- **进度条**：极细线条，鼠标悬停变粗，已播放部分使用极光渐变色
- **时间码**：使用等宽字体 (`font-mono`) 显示 `HH:MM:SS:FF` 格式

### 9.5 右侧设置抽屉 (SettingsDrawer.vue)

- **核心视觉风格**："Soft Tech" (柔和科技风)
- **容器设计**：纯白悬浮面板，无圆角，右侧滑入动画
- **头部**：淡紫色标识条 + 白色背景，简洁标题设计
- **导航**：胶囊风格标签页，选中状态有阴影效果
- **内容**：白色背景，清晰的表单布局和卡片式设计
- **保存按钮**：蓝紫渐变背景，圆角设计，点击有缩放效果

## 10. 常见问题与解决方案

### 10.1 本地图片加载问题

- **问题**：浏览器安全限制导致本地图片无法加载
- **解决方案**：注册 `momo-asset://` 自定义协议，安全加载本地资源

### 10.2 进程通信问题

- **问题**：渲染进程无法直接调用 Node.js API
- **解决方案**：通过 Preload 脚本使用 `contextBridge` 安全暴露 API

### 10.3 视频时间轴同步问题

- **问题**：分镜时间点与视频播放时间不同步
- **解决方案**：使用物理时间计算（timestamp = frameIndex / fps）确保准确同步

## 11. 未来计划

1. **功能增强**：
   - 支持更多视频格式
   - 提供更多分镜分析选项
   - 支持分镜的批量操作

2. **性能优化**：
   - 优化视频分析速度
   - 减少内存占用

3. **用户体验**：
   - 改进 UI 设计
   - 提供更多快捷键支持
   - 支持多语言

## 12. 联系方式

如有问题或建议，请联系项目团队。

---

© 2025 魔一键（MagicOne）项目团队
