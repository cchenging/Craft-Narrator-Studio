import { ref, computed } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import { toast, showPrompt } from './useUI.js'
import { getDocumentsPath, getAppRootPath, readDirectory, selectDirectory, createDirectory, deletePath } from './useNative.js'

const isElectron = () => typeof window !== 'undefined' && window.electronAPI

const timeoutPromise = (promise, ms) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Operation timed out')), ms)
    promise.then(
      (res) => { clearTimeout(timer); resolve(res) },
      (err) => { clearTimeout(timer); reject(err) }
    )
  })
}

// ----------------------------------------------------------------------
// 路径辅助 (核心修复区)
// ----------------------------------------------------------------------
const getContextRootPath = () => currentProjectPath.value || ''

// ✅ 核心修复：更强健的绝对路径检测
const isAbsolutePath = (path) => {
  if (!path || typeof path !== 'string') return false
  // 1. 协议头
  if (path.startsWith('blob:') || path.startsWith('http') || path.startsWith('momo-asset:')) return true
  // 2. Windows 盘符 (C:\ 或 C:/)
  if (/^[a-zA-Z]:[\\/]/.test(path)) return true
  // 3. Unix 根路径
  if (path.startsWith('/')) return true
  
  return false
}

// 转换相对路径 (存数据用)
const convertToRelativePath = (absolutePath) => {
  if (!absolutePath || typeof absolutePath !== 'string') return absolutePath
  if (absolutePath.startsWith('blob:') || absolutePath.startsWith('/virtual-')) return absolutePath
  
  const root = getContextRootPath()
  if (!root) return absolutePath
  
  // 统一转为正斜杠比较
  const normalizedRoot = root.replace(/\\/g, '/')
  const normalizedPath = absolutePath.replace(/\\/g, '/')
  
  if (normalizedPath.startsWith(normalizedRoot)) {
    let relative = normalizedPath.replace(normalizedRoot, '')
    // 去掉开头的 /
    if (relative.startsWith('/')) relative = relative.substring(1)
    return relative
  }
  return absolutePath
}

// 转绝对路径 (读数据用)
const convertToAbsolutePath = (relativePath) => {
  if (!relativePath || typeof relativePath !== 'string') return relativePath
  
  // ✅ 使用增强版判断，防止 Windows 路径被误判为相对路径
  if (isAbsolutePath(relativePath)) {
    // 简单清洗一下斜杠，保持统一
    return relativePath.replace(/\\/g, '/')
  }
  
  const root = getContextRootPath()
  if (root) {
    const normalizedRoot = root.replace(/\\/g, '/').replace(/\/$/, '')
    const normalizedPath = relativePath.replace(/\\/g, '/').replace(/^\//, '')
    return `${normalizedRoot}/${normalizedPath}`
  }
  return relativePath
}

// ✅ 新增：专门给 <video> 和 <img> 用的 URL 生成器
// 解决 "Not allowed to load local resource" 问题
const getSafeAssetUrl = (path) => {
  const absPath = convertToAbsolutePath(path)
  if (!absPath) return ''
  
  // 如果已经是网络地址或 blob，直接返回
  if (absPath.startsWith('http') || absPath.startsWith('blob:')) return absPath
  
  // 如果已经是协议路径，直接返回
  if (absPath.startsWith('momo-asset://')) return absPath
  
  // 否则加上协议头
  return `momo-asset://${absPath}`
}

// ✅ 核心修正：获取 assets 目录路径
const getVideoAssetsDir = (videoId) => {
  const root = getContextRootPath()
  const normalizedRoot = root.replace(/\\/g, '/')
  return `${normalizedRoot}/assets/${videoId}`
}

// ----------------------------------------------------------------------
// 状态定义
// ----------------------------------------------------------------------
const defaultVideoSchema = {
  id: '', name: '', path: '', thumbnail: '', duration: 0, 
  analysis_result: null, isAnalyzed: false, analysis_config: {}
}

const defaultProjectSchema = {
  id: '', name: '', created_at: '', updated_at: '', videoList: []
}

const isDraft = ref(false)
const currentProjectPath = ref('')
const currentProject = ref(null)
const isProjectOpen = ref(false)
const projects = ref([])
const selectedVideoId = ref(null)

const selectedVideo = computed(() => {
  if (!currentProject.value || !selectedVideoId.value) return null
  return currentProject.value.videoList.find(v => v.id === selectedVideoId.value)
})

// ----------------------------------------------------------------------
// 核心功能
// ----------------------------------------------------------------------

const startDraftMode = async () => {
  isDraft.value = true
  
  // ✅ 使用正确的项目目录结构，不再创建临时目录
  let projectDir = ''
  if (isElectron()) {
    const appRoot = await getAppRootPath()
    const parentDir = appRoot ? `${appRoot.replace(/\\/g, '/')}/Projects` : (await getDocumentsPath()) + '/CraftNarrator_Projects'
    projectDir = `${parentDir}/未命名草稿_${uuidv4()}`
    // 创建项目目录
    if (window.electronAPI && window.electronAPI.createDirectory) {
      await window.electronAPI.createDirectory(projectDir)
    }
  } else {
    projectDir = '/virtual-draft/' + uuidv4()
  }
  
  currentProjectPath.value = projectDir
  currentProject.value = { ...defaultProjectSchema, id: uuidv4(), name: '未命名草稿', created_at: new Date().toISOString(), videoList: [] }
  isProjectOpen.value = true
}

const createNewProject = async () => {
  let parentDir = ''
  if (isElectron()) {
    const appRoot = await getAppRootPath()
    parentDir = appRoot ? `${appRoot.replace(/\\/g, '/')}/Projects` : (await getDocumentsPath()) + '/CraftNarrator_Projects'
  }
  if (!parentDir) { toast.error('无法定位路径'); return false }

  const projectName = await showPrompt('项目名称', '新建项目', { inputPlaceholder: '例如：解说视频01' })
  if (!projectName?.trim()) return false 

  const projectDir = `${parentDir}/${projectName.trim()}`.replace(/\\/g, '/')
  
  if (isElectron()) {
    try {
      await createDirectory(parentDir)
      if (!await createDirectory(projectDir)) {
        toast.warning('创建失败，请手动选择位置')
        if (!await selectDirectory()) return false
      }
      currentProjectPath.value = projectDir
      currentProject.value = { ...defaultProjectSchema, id: uuidv4(), name: projectName.trim(), created_at: new Date().toISOString() }
      isDraft.value = false
      await saveProject()
      isProjectOpen.value = true
      return true
    } catch (e) { toast.error('创建失败'); return false }
  } else {
    await startDraftMode(); return true
  }
}

const openProjectFromDialog = async () => {
  const projectDir = await selectDirectory()
  if (!projectDir) return false
  return await openProject(projectDir)
}

const openProject = async (pathOrId) => {
  let projectDir = pathOrId
  // 简单逻辑：如果是ID则查找，否则视为路径
  if (!pathOrId.includes('/') && !pathOrId.includes('\\')) {
    const p = projects.value.find(x => x.id === pathOrId)
    if (p) projectDir = p.path
    else return false
  }
  
  if (isElectron() && window.electronAPI) {
    try {
      const data = await window.electronAPI.readJson(`${projectDir}/project.json`)
      // 路径处理
      if (data.videoList) {
        data.videoList = data.videoList.map(v => ({ ...v, path: convertToAbsolutePath(v.path) }))
      }
      currentProject.value = data
      currentProjectPath.value = projectDir
      isDraft.value = false
      isProjectOpen.value = true
      
      // 默认选中第一个视频
      if (data.videoList.length > 0) {
        await selectVideo(data.videoList[0].id)
      }
      return true
    } catch (e) { toast.error('打开失败'); return false }
  }
  return false
}

// ✅ 核心修正：从 assets/analysis.json 加载数据
const loadVideoAnalysisData = async (video) => {
  if (!video || !video.isAnalyzed) return
  if (!isElectron()) return

  // 新路径：assets/{id}/analysis.json
  const detailPath = `${getVideoAssetsDir(video.id)}/analysis.json`
  
  try {
    const data = await window.electronAPI.readJson(detailPath)
    if (data) {
      // 恢复绝对路径
      if (data.timeline) {
        data.timeline = data.timeline.map(item => {
          if (item.img_path) item.img_path = convertToAbsolutePath(item.img_path)
          return item
        })
      }
      if (data.visual && data.visual.timeline) {
        data.visual.timeline = data.visual.timeline.map(item => {
          if (item.img_path) item.img_path = convertToAbsolutePath(item.img_path)
          return item
        })
      }
      video.analysis_result = data
      console.log('✅ 已加载详细数据:', detailPath)
    }
  } catch (error) {
    console.warn(`暂无分析数据: ${detailPath}`)
  }
}

// ✅ 核心修正：保存数据到 assets/analysis.json
const saveVideoAnalysisData = async (video) => {
  if (!video || !video.analysis_result) return
  if (!isElectron()) return
  
  const assetsDir = getVideoAssetsDir(video.id)
  const detailPath = `${assetsDir}/analysis.json`
  
  try {
    await window.electronAPI.createDirectory(assetsDir)
    // 深拷贝并转相对路径
    const safeData = JSON.parse(JSON.stringify(video.analysis_result))
    
    // 递归处理图片路径
    const processTimeline = (tl) => {
      return tl.map(item => {
        if (item.img_path) item.img_path = convertToRelativePath(item.img_path)
        return item
      })
    }
    
    if (safeData.timeline) safeData.timeline = processTimeline(safeData.timeline)
    if (safeData.visual?.timeline) safeData.visual.timeline = processTimeline(safeData.visual.timeline)

    await window.electronAPI.writeJson(detailPath, safeData)
    console.log('✅ 数据已归档:', detailPath)
  } catch (error) {
    console.error('❌ 保存失败:', error)
  }
}

const saveProject = async () => {
  if (isDraft.value || !currentProjectPath.value || !currentProject.value) return false
  currentProject.value.updated_at = new Date().toISOString()
  
  const dataToSave = JSON.parse(JSON.stringify(currentProject.value))
  dataToSave.videoList = dataToSave.videoList.map(v => {
    // 移除内存中庞大的 analysis_result，只保存基本信息
    const { analysis_result, ...rest } = v 
    rest.path = convertToRelativePath(rest.path)
    return rest
  })
  
  if (isElectron()) {
    await window.electronAPI.writeJson(`${currentProjectPath.value}/project.json`, dataToSave)
    console.log('Project Saved')
  }
  
  // 保存选中的视频分析数据到独立文件
  if (selectedVideo.value) {
    await saveVideoAnalysisData(selectedVideo.value)
  }
  
  return true
}

const saveDraftToProject = async (name, parentDir) => {
  if (!isDraft.value) return
  currentProject.value.name = name
  isDraft.value = false
  // 实际项目中这里可能涉及文件移动，目前保持原路径
  toast.success('草稿已保存') 
  return true
}

const closeProject = () => {
  currentProject.value = null
  selectedVideo.value = null
  isProjectOpen.value = false
}

const selectVideo = async (id) => {
  selectedVideoId.value = id
  if (selectedVideo.value) await loadVideoAnalysisData(selectedVideo.value)
}

// ✅ 恢复：文件名自动提取逻辑
const addVideoToProject = async (path, info = {}) => {
  if (!currentProject.value) await startDraftMode()
  
  let fileName = info.name
  // 如果没有提供名称，尝试从路径中解析
  if (!fileName && typeof path === 'string') {
    fileName = path.split(/[/\\]/).pop()
  }
  fileName = fileName || '未命名视频'

  const newVideo = {
    ...defaultVideoSchema,
    id: uuidv4(),
    name: fileName,
    path: path,
    duration: info.duration || 0
  }
  currentProject.value.videoList.push(newVideo)
  await selectVideo(newVideo.id)
  if (!isDraft.value) saveProject()
  return newVideo
}

const updateVideoDuration = async (videoId, duration) => {
  if (!currentProject.value) return
  const video = currentProject.value.videoList.find(v => v.id === videoId)
  if (video && duration > 0 && Math.abs(video.duration - duration) > 0.1) {
    video.duration = duration
    if (!isDraft.value) saveProject()
  }
}

const updateVideoAnalysisConfig = (videoId, config) => {
  if (!currentProject.value) return
  const video = currentProject.value.videoList.find(v => v.id === videoId)
  if (video) {
    video.analysis_config = { ...video.analysis_config, ...config }
    if (!isDraft.value) saveProject()
  }
}

const updateVideoAnalysisResult = async (videoId, result) => {
  if (!currentProject.value) return
  const video = currentProject.value.videoList.find(v => v.id === videoId)
  if (video) {
    video.analysis_result = result
    video.isAnalyzed = true
    if (!isDraft.value) {
      await saveVideoAnalysisData(video)
      await saveProject()
    }
  }
}

const updateProjectData = (key, value) => {
  if (currentProject.value) {
    currentProject.value[key] = value
    if (!isDraft.value) saveProject()
  }
}

const removeVideoFromProject = async (videoId) => {
  if (!currentProject.value) return
  const idx = currentProject.value.videoList.findIndex(v => v.id === videoId)
  if (idx > -1) {
    currentProject.value.videoList.splice(idx, 1)
    if (selectedVideo.value?.id === videoId) selectedVideo.value = null
    if (!isDraft.value) saveProject()
  }
}

// 恢复：清理 Blob URL (防止内存泄漏)
const cleanupBlobURLs = () => {
  if (currentProject.value && currentProject.value.videoList) {
    currentProject.value.videoList.forEach(video => {
      if (video.path && video.path.startsWith('blob:')) {
        URL.revokeObjectURL(video.path)
      }
    })
  }
}

const sortProjectsByUpdatedAt = () => {
  projects.value.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
}

const addProjectToList = (project) => {
  const existingIndex = projects.value.findIndex(p => p.id === project.id)
  if (existingIndex !== -1) {
    projects.value[existingIndex] = { ...projects.value[existingIndex], ...project }
  } else {
    projects.value.push(project)
  }
  sortProjectsByUpdatedAt()
}

const loadProjects = async () => {
  if (!isElectron()) return
  try {
    const appRoot = await getAppRootPath()
    const projectsRoot = `${appRoot.replace(/\\/g, '/')}/Projects`
    await createDirectory(projectsRoot)
    const entries = await readDirectory(projectsRoot)
    if (!entries) { projects.value = []; return }
    const validProjects = []
    for (const entry of entries) {
      if (entry.isDirectory) {
        const projectJsonPath = `${projectsRoot}/${entry.name}/project.json`
        try {
          const projectData = await window.electronAPI.readJson(projectJsonPath)
          if (projectData && projectData.id) {
            validProjects.push({ ...projectData, path: `${projectsRoot}/${entry.name}` })
          }
        } catch (e) { continue }
      }
    }
    projects.value = validProjects
    sortProjectsByUpdatedAt()
  } catch (error) { console.error('加载项目列表失败:', error) }
}

const getCurrentVideoAbsolutePath = () => selectedVideo.value ? convertToAbsolutePath(selectedVideo.value.path) : null
const getProjectRootPath = () => currentProjectPath.value

export {
  isDraft, currentProject, currentProjectPath, isProjectOpen, projects, selectedVideo, selectedVideoId,
  startDraftMode, createNewProject, openProjectFromDialog, openProject, saveProject, saveDraftToProject, closeProject,
  selectVideo, addVideoToProject, removeVideoFromProject, updateVideoDuration, updateProjectData, 
  updateVideoAnalysisConfig, updateVideoAnalysisResult,
  cleanupBlobURLs, loadProjects, addProjectToList,
  convertToAbsolutePath, convertToRelativePath, getCurrentVideoAbsolutePath, getProjectRootPath,
  getSafeAssetUrl // ✅ 导出给组件用
}