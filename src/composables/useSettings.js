import { ref, reactive, watch, computed } from 'vue'
import { encrypt, decrypt } from '../utils/security.js'
import { currentProject } from './useProject.js'
import { getAppRootPath, getDocumentsPath, readFile, writeFile, createDirectory } from './useNative.js'
import { toast } from './useUI.js'

// --- 0. 预设模型列表 (新增) ---
const AVAILABLE_MODELS = {
  analysis: {
    google: [
      { value: 'gemini-1.5-flash-latest', label: 'Gemini 1.5 Flash (推荐 · 极速)' },
      { value: 'gemini-1.5-pro-latest', label: 'Gemini 1.5 Pro (强力 · 深度)' },
      { value: 'gemini-pro-vision', label: 'Gemini Pro Vision (旧版)' }
    ],
    openai: [
      { value: 'gpt-4o', label: 'GPT-4o (推荐 · 全能)' },
      { value: 'gpt-4-turbo', label: 'GPT-4 Turbo (高性价比)' },
      { value: 'gpt-4-vision-preview', label: 'GPT-4 Vision (旧版)' }
    ],
    // ✅ 新增：Custom 模式下的常用模型 (兼容 OneAPI/中转)
    custom: [
      { value: 'gpt-4o', label: 'GPT-4o (OpenAI)' },
      { value: 'claude-3-5-sonnet-20240620', label: 'Claude 3.5 Sonnet (Anthropic)' },
      { value: 'gemini-1.5-pro-latest', label: 'Gemini 1.5 Pro (Google)' },
      { value: 'deepseek-chat', label: 'DeepSeek V3 (DeepSeek)' },
      { value: 'llava-v1.6-vicuna-7b', label: 'LLaVA (本地/Ollama)' }
    ]
  },
  scripting: {
    openai: [
      { value: 'gpt-4o', label: 'GPT-4o (推荐)' },
      { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
      { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo (省钱)' }
    ],
    deepseek: [
      { value: 'deepseek-chat', label: 'DeepSeek Chat V3 (推荐)' },
      { value: 'deepseek-coder', label: 'DeepSeek Coder V2' }
    ],
    anthropic: [
      { value: 'claude-3-5-sonnet-20240620', label: 'Claude 3.5 Sonnet (强力)' },
      { value: 'claude-3-opus-20240229', label: 'Claude 3 Opus' }
    ],
    // ✅ 新增：Custom 脚本模型
    custom: [
      { value: 'gpt-4o', label: 'GPT-4o (通用)' },
      { value: 'claude-3-5-sonnet-20240620', label: 'Claude 3.5 Sonnet (最强文笔)' },
      { value: 'deepseek-chat', label: 'DeepSeek V3 (高性价比)' },
      { value: 'qwen-turbo', label: 'Qwen Turbo (通义千问)' }
    ]
  },
  tts: {
    openai: [
      { value: 'tts-1', label: 'TTS-1 (标准)' },
      { value: 'tts-1-hd', label: 'TTS-1 HD (高清)' }
    ],
    // Custom TTS 通常不需要模型名，或者由 URL 决定，这里留空或给通用值
    custom: [
      { value: 'default', label: '默认模型' }
    ]
  }
}

// --- 1. 音效资源 ---
const playSystemSound = (type = 'jarvis') => {
  if (!settings.enableSound) return
  const AudioContext = window.AudioContext || window.webkitAudioContext
  if (!AudioContext) return
  const ctx = new AudioContext()

  if (type === 'jarvis') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(800, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(2000, ctx.currentTime + 0.15)
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.2)
  } else {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1200, ctx.currentTime)
    gain.gain.setValueAtTime(0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.5)
  }
}

// ✅ 真正的网络测试逻辑
const testModelConnection = async (moduleName) => {
  const config = settings[moduleName]
  
  // 基础校验
  if (config.provider !== 'edge' && !config.apiKey && !config.baseUrl) {
    toast.error(`${moduleName} 配置不完整 (缺少 Key 或 URL)`)
    return false
  }

  // 获取后端地址
  let backend = settings.backendUrl || 'http://127.0.0.1:8000'
  if (backend.endsWith('/')) backend = backend.slice(0, -1)

  try {
    const startTime = performance.now()
    
    // 发起真实 POST 请求
    const response = await fetch(`${backend}/api/check_connection`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        module: moduleName,
        config: config // 直接把当前的前端配置对象传过去
      })
    })

    const data = await response.json()
    const endTime = performance.now()
    const latency = Math.round(endTime - startTime)

    if (data.success) {
      toast.success(`[${moduleName.toUpperCase()}] 连接成功 (延迟: ${latency}ms)`)
      playSystemSound('ding')
      return true
    } else {
      throw new Error(data.error || '未知错误')
    }
  } catch (error) {
    console.error('Connection test failed:', error)
    
    let msg = error.message
    if (msg.includes('Failed to fetch')) {
      msg = '无法连接到本地后端服务，请检查 Python 是否启动'
    }
    
    toast.error(`测试失败: ${msg}`)
    return false
  }
}

// ----------------------------------------------------------------------
// 2. 导演预设
// ----------------------------------------------------------------------
const builtInPresets = [
  {
    id: 'movie_reccap',
    name: '🍿 影视解说 (Storyteller)',
    description: '生成连贯的电影解说文案，注重剧情起伏和悬念。',
    persona: `你是一位拥有百万粉丝的电影解说博主。你的任务是根据提供的一系列关键帧，创作一段引人入胜的电影解说文案。
    
    【核心要求】：
    1. **不要**像机器人一样逐个描述图片。
    2. **要**将画面串联成一个完整的故事，使用流畅的口语化表达。
    3. **要**精准识别关键冲突、反转和情感高潮。
    4. 每一段解说词都要对应特定的时间点，方便我后期配音。`,
    dimensions: { 
      plot_hook: true, character_emotion: true, suspense: true, visual_style: false 
    }
  },
  {
    id: 'visual_analysis',
    name: '🎬 导演拉片 (Director)',
    description: '硬核分析：景别、运镜、构图、站位与光影线条。',
    persona: '你是一位资深电影摄影指导（DP）和分镜师。请忽略剧情流水账，专注于画面的**视觉构成**和**镜头语言**。请像拉片一样，拆解每一个镜头的技术参数。',
    dimensions: { 
      plot_hook: false, character_emotion: false, suspense: false, visual_style: true 
    }
  }
]

const customPresets = computed(() => {
  if (!currentProject.value || !currentProject.value.custom_presets) {
    return []
  }
  return currentProject.value.custom_presets.map(preset => ({
    ...preset,
    isCustom: true
  }))
})

const directorPresets = computed(() => {
  return [...builtInPresets, ...customPresets.value]
})

const focusOptions = [
  { 
    id: 'plot_hook', 
    label: '黄金三秒', 
    description: '开头设置悬念，吸引观众停留',
    prompt_instruction: '【黄金开场】：如果这是开篇，请设计一个强有力的悬念或冲突，抓住观众的注意力（例如：“这个男人叫小帅...”）。'
  },
  { 
    id: 'character_emotion', 
    label: '情感共鸣', 
    description: '解读人物内心，引发观众共情',
    prompt_instruction: '【情感解读】：不要只看动作，要分析角色的微表情和心理活动，替观众说出心里的潜台词。'
  },
  { 
    id: 'suspense', 
    label: '悬念设钩', 
    description: '在转折处留下悬念',
    prompt_instruction: '【悬念设计】：在剧情转折处，使用疑问句或倒装句留下扣子，勾引观众继续往下看。'
  },
  { 
    id: 'visual_style', 
    label: '视听技术', 
    description: '分析景别、运镜、站位与构图',
    prompt_instruction: `【视听语言深度拆解】：请严格按照以下 5 个维度详细描述画面：景别、运镜、构图、调度、光影。`
  }
]

// 3. 全局设置状态
const defaultAnalysisConfig = {
  provider: 'google',
  mode: 'native', 
  apiKey: '',
  baseUrl: 'https://generativelanguage.googleapis.com',
  model: 'gemini-1.5-flash-latest',
  maxTokens: 4096
}

const defaultScriptingConfig = {
  provider: 'openai',
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o',
  temperature: 0.7,
  maxTokens: 4000
}

const defaultTtsConfig = {
  provider: 'edge',
  voice: 'zh-CN-YunxiNeural',
  apiKey: '',
  baseUrl: 'http://127.0.0.1:9880', 
  model: 'default',
  speed: 1.0
}

const settings = reactive({
  analysis: { ...defaultAnalysisConfig },
  scripting: { ...defaultScriptingConfig },
  tts: { ...defaultTtsConfig },
  backendUrl: 'http://127.0.0.1:8000',
  apiTimeout: 1200000,
  activePresetId: 'movie_reccap',
  currentConfig: {
    persona: builtInPresets[0].persona,
    dimensions: { ...builtInPresets[0].dimensions },
    extra_instruction: '文案风格要幽默风趣，接地气。'
  },
  defaultPath: '',
  enableSound: true,
  soundEffect: 'jarvis'
})

const isSettingsOpen = ref(false)
const setSettingsOpen = (value) => isSettingsOpen.value = value

const getConfigFile = async () => {
  const appRoot = await getAppRootPath()
  if (!appRoot) return null
  const rootPath = appRoot.replace(/\\/g, '/')
  const configDir = `${rootPath}/config`
  await createDirectory(configDir)
  return `${configDir}/settings.json`
}

const saveSettings = async () => {
  try {
    const filePath = await getConfigFile()
    if (!filePath) return false
    
    const secureSettings = JSON.parse(JSON.stringify(settings))
    if (secureSettings.analysis.apiKey) secureSettings.analysis.apiKey = encrypt(secureSettings.analysis.apiKey)
    if (secureSettings.scripting.apiKey) secureSettings.scripting.apiKey = encrypt(secureSettings.scripting.apiKey)
    if (secureSettings.tts.apiKey) secureSettings.tts.apiKey = encrypt(secureSettings.tts.apiKey)

    await writeFile(filePath, JSON.stringify(secureSettings, null, 2))
    return true
  } catch (error) {
    console.error('保存配置失败:', error)
    return false
  }
}

const loadSettings = async () => {
  try {
    const filePath = await getConfigFile()
    let loadedConfig = {}
    let fileExists = false
    
    if (filePath) {
      const content = await readFile(filePath)
      if (content) {
        try {
          loadedConfig = JSON.parse(content)
          fileExists = true
        } catch (e) {}
      }
    }

    let targetPath = loadedConfig.defaultPath
    if (!targetPath) {
      const appRoot = await getAppRootPath()
      if (appRoot) {
        const rootPath = appRoot.replace(/\\/g, '/')
        targetPath = `${rootPath}/Projects`
        await createDirectory(targetPath)
      } else {
        const docPath = await getDocumentsPath()
        targetPath = `${docPath}/CraftNarrator_Projects`
      }
    } else {
      await createDirectory(targetPath)
    }

    if (loadedConfig.analysis) settings.analysis = { ...defaultAnalysisConfig, ...loadedConfig.analysis }
    if (loadedConfig.analysis?.apiKey) settings.analysis.apiKey = decrypt(loadedConfig.analysis.apiKey)

    if (loadedConfig.scripting) settings.scripting = { ...defaultScriptingConfig, ...loadedConfig.scripting }
    if (loadedConfig.scripting?.apiKey) settings.scripting.apiKey = decrypt(loadedConfig.scripting.apiKey)

    if (loadedConfig.tts) settings.tts = { ...defaultTtsConfig, ...loadedConfig.tts }
    if (loadedConfig.tts?.apiKey) settings.tts.apiKey = decrypt(loadedConfig.tts.apiKey)

    if (loadedConfig.provider && !loadedConfig.scripting) {
       settings.scripting.provider = loadedConfig.provider
       settings.scripting.apiKey = decrypt(loadedConfig.apiKey)
       settings.scripting.baseUrl = loadedConfig.baseUrl
       settings.scripting.model = loadedConfig.model
    }

    settings.backendUrl = loadedConfig.backendUrl || 'http://127.0.0.1:8000'
    settings.apiTimeout = loadedConfig.apiTimeout || 1200000
    settings.defaultPath = targetPath
    settings.enableSound = loadedConfig.enableSound !== undefined ? loadedConfig.enableSound : true
    settings.soundEffect = loadedConfig.soundEffect || 'jarvis'

    if (!fileExists) await saveSettings()
  } catch (error) {
    console.error('加载设置失败:', error)
  }
}

const getActivePreset = () => {
  if (currentProject.value && currentProject.value.custom_presets) {
    const customPreset = currentProject.value.custom_presets.find(preset => preset.id === settings.activePresetId)
    if (customPreset) return customPreset
  }
  return builtInPresets.find(preset => preset.id === settings.activePresetId) || builtInPresets[0]
}

const applyPreset = (preset) => {
  settings.activePresetId = preset.id
  settings.currentConfig.persona = preset.persona
  settings.currentConfig.dimensions = { ...preset.dimensions }
  settings.currentConfig.extra_instruction = preset.extra_instruction || ''
}

const isConfigModified = () => {
  const active = getActivePreset()
  return (
    settings.currentConfig.persona !== active.persona ||
    JSON.stringify(settings.currentConfig.dimensions) !== JSON.stringify(active.dimensions) ||
    settings.currentConfig.extra_instruction !== (active.extra_instruction || '')
  )
}

const saveAsNewPreset = async (name, description = '') => {
  if (!currentProject.value) return false
  const newPreset = {
    id: `custom_${Date.now()}`,
    name: name,
    description: description,
    persona: settings.currentConfig.persona,
    dimensions: { ...settings.currentConfig.dimensions },
    extra_instruction: settings.currentConfig.extra_instruction
  }
  if (!currentProject.value.custom_presets) {
    currentProject.value.custom_presets = []
  }
  currentProject.value.custom_presets.push(newPreset)
  settings.activePresetId = newPreset.id
  const { saveProject } = await import('./useProject.js')
  if (currentProject.value.id) await saveProject()
  return true
}

const deleteCustomPreset = async (presetId) => {
  if (!currentProject.value?.custom_presets) return false
  const index = currentProject.value.custom_presets.findIndex(p => p.id === presetId)
  if (index !== -1) {
    const deletedId = currentProject.value.custom_presets[index].id
    currentProject.value.custom_presets.splice(index, 1)
    if (settings.activePresetId === deletedId) {
      settings.activePresetId = builtInPresets[0].id
      applyPreset(builtInPresets[0])
    }
    const { saveProject } = await import('./useProject.js')
    if (currentProject.value.id) await saveProject()
    return true
  }
  return false
}

const toggleFocusArea = (focusId) => {
  settings.currentConfig.dimensions[focusId] = !settings.currentConfig.dimensions[focusId]
}

// --- 核心修复：智能更新配置 ---
const updateAnalysisConfig = (key, value) => {
  settings.analysis[key] = value
  
  if (key === 'provider') {
    if (value === 'openai') {
      settings.analysis.mode = 'frames'
      settings.analysis.baseUrl = 'https://api.openai.com/v1'
      settings.analysis.model = 'gpt-4o'
    } else if (value === 'google') {
      settings.analysis.mode = 'native'
      settings.analysis.baseUrl = 'https://generativelanguage.googleapis.com'
      settings.analysis.model = 'gemini-1.5-flash-latest'
    } else if (value === 'custom') {
      settings.analysis.mode = 'frames' 
      settings.analysis.baseUrl = ''
      // Custom 模式不要强制覆盖 model，保留用户之前的输入，或者给个默认值
      if (!settings.analysis.model) settings.analysis.model = 'gpt-4o'
    }
  }
}

// --- 新增：重置默认设置 ---
const resetDefaults = () => {
  Object.assign(settings.analysis, {
    provider: 'google',
    mode: 'native',
    apiKey: '',
    baseUrl: '',
    model: 'gemini-1.5-flash',
    maxTokens: 4096,
    temperature: 0.7
  })
  settings.backendUrl = 'http://127.0.0.1:8000'
  settings.apiTimeout = 1200000
}

watch(() => settings, () => {
  if (window._saveTimeout) clearTimeout(window._saveTimeout)
  window._saveTimeout = setTimeout(() => saveSettings(), 1000)
}, { deep: true })

loadSettings()

export default function useSettings() {
  return {
    settings, isSettingsOpen, setSettingsOpen, saveSettings, loadSettings,
    builtInPresets, directorPresets, focusOptions,
    getActivePreset, applyPreset, isConfigModified,
    saveAsNewPreset, deleteCustomPreset, toggleFocusArea,
    playSystemSound, testModelConnection, AVAILABLE_MODELS,
    updateAnalysisConfig, resetDefaults // ✅ 导出新增方法
  }
}

export { settings, directorPresets, focusOptions, playSystemSound, testModelConnection, AVAILABLE_MODELS, updateAnalysisConfig, resetDefaults }