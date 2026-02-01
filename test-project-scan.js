// 项目扫描功能测试脚本
const { app, BrowserWindow, ipcMain } = require('electron')
const fs = require('fs').promises
const path = require('path')

// 模拟 Electron API
const mockElectronAPI = {
  readJson: async (filePath) => {
    try {
      const data = await fs.readFile(filePath, 'utf8')
      return JSON.parse(data)
    } catch (error) {
      throw new Error(`读取文件失败: ${filePath}`)
    }
  },
  
  readDirectory: async (dirPath) => {
    try {
      const dirents = await fs.readdir(dirPath, { withFileTypes: true })
      return dirents.map(dirent => ({
        name: dirent.name,
        isDirectory: dirent.isDirectory(),
        isFile: dirent.isFile()
      }))
    } catch (error) {
      console.warn('读取目录失败 (文件夹可能不存在):', dirPath)
      return null
    }
  }
}

// 模拟 getAppRootPath 函数
async function getAppRootPath() {
  // 在开发环境中，返回当前工作目录
  return process.cwd()
}

// 模拟 loadProjects 函数
async function loadProjects() {
  try {
    // 1. 确定 Projects 目录位置
    const appRoot = await getAppRootPath()
    let projectsRoot = ''
    
    if (appRoot) {
      projectsRoot = path.join(appRoot, 'Projects')
    } else {
      // 兜底
      const docPath = path.join(require('os').homedir(), 'Documents')
      projectsRoot = path.join(docPath, 'CraftNarrator_Projects')
    }
    
    console.log('正在扫描项目目录:', projectsRoot)
    
    // 2. 读取目录内容
    const entries = await mockElectronAPI.readDirectory(projectsRoot)
    if (!entries) {
      console.log('没有找到项目目录或目录为空')
      return []
    }
    
    // 3. 遍历子文件夹，寻找 project.json
    const validProjects = []
    
    for (const entry of entries) {
      if (entry.isDirectory) {
        const projectJsonPath = path.join(projectsRoot, entry.name, 'project.json')
        try {
          // 尝试读取 project.json
          const projectData = await mockElectronAPI.readJson(projectJsonPath)
          if (projectData && projectData.id && projectData.name) {
            // 补充真实路径，方便后续打开
            validProjects.push({
              ...projectData,
              path: path.join(projectsRoot, entry.name)
            })
            console.log(`✅ 找到项目: ${projectData.name} (ID: ${projectData.id})`)
          }
        } catch (e) {
          // 忽略损坏的项目或非项目文件夹
          console.log(`❌ 跳过无效文件夹: ${entry.name}`)
          continue
        }
      }
    }
    
    // 4. 按更新时间倒序排列
    validProjects.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    
    console.log('\n=== 扫描结果 ===')
    console.log(`总共找到 ${validProjects.length} 个项目:`)
    validProjects.forEach((project, index) => {
      console.log(`${index + 1}. ${project.name} (${project.id}) - 更新于: ${project.updated_at}`)
    })
    
    return validProjects
    
  } catch (error) {
    console.error('加载项目列表失败:', error)
    return []
  }
}

// 运行测试
async function runTest() {
  console.log('开始测试项目扫描功能...\n')
  
  const projects = await loadProjects()
  
  console.log('\n=== 测试完成 ===')
  console.log(`成功扫描到 ${projects.length} 个项目`)
  
  // 验证项目数据
  if (projects.length > 0) {
    console.log('\n项目数据验证:')
    projects.forEach(project => {
      console.log(`- ${project.name}: ID=${project.id}, 路径=${project.path}`)
      console.log(`  描述: ${project.description}`)
      console.log(`  设置: ${JSON.stringify(project.director_settings, null, 2)}`)
    })
  }
}

// 执行测试
runTest().catch(console.error)