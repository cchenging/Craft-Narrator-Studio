import { ref, reactive } from 'vue'
import { settings, focusOptions } from './useSettings.js' 
import { toast } from './useUI.js'
import { 
  currentProject, 
  currentProjectPath, 
  convertToAbsolutePath, 
  updateVideoAnalysisResult 
} from './useProject.js'

// 状态管理
const isAnalyzing = ref(false)
const progress = ref(0) // 总进度
const statusMessage = ref('准备就绪')
const analysisResult = reactive({ fps: 0, frames: [] })

// ✅ 新增：详细步骤状态
const analysisSteps = reactive({
  audio: 'pending',   // pending | processing | done | error
  transcript: 'pending',
  visual: 'pending',
  saving: 'pending'
})

// UI 显示用的估算值
const estimatedTokens = ref(0)
const samplingInterval = ref(2.0)

// 控制器引用
let abortController = null

// 重置状态
const resetSteps = () => {
  analysisSteps.audio = 'pending'
  analysisSteps.transcript = 'pending' // 实际上音频服务同时返回台词和BGM
  analysisSteps.visual = 'pending'
  analysisSteps.saving = 'pending'
}

const jumpToTimestamp = (frameIndex, fps) => frameIndex / fps

const processImagePath = (imagePath) => {
  if (!imagePath) return ''
  if (imagePath.startsWith('blob:') || imagePath.startsWith('http') || imagePath.startsWith('momo-asset://')) return imagePath
  const absolute = convertToAbsolutePath(imagePath)
  if (absolute.includes(':/')) return `momo-asset://${absolute}`
  return imagePath
}

const JSON_OUTPUT_INSTRUCTION = `
【OUTPUT FORMAT】
Return a JSON object with a "timeline" array.
1. **LANGUAGE REQUIREMENT: PLEASE RESPOND IN CHINESE (简体中文).** All descriptions must be in Chinese.
2. Each item MUST correspond to one input frame in order.
Structure:
{
  "timeline": [
    {
      "timestamp": <number>,
      "description": "<YOUR ANALYSIS HERE based on the Focus Areas above>",
      "prompt": "<Visual prompt>"
    }
  ]
}
`

// Token 估算算法
const calculateEstimate = (duration) => {
  if (!duration) {
    estimatedTokens.value = 0
    return
  }
  const TARGET_AVG_SHOT_LEN = 3.5 
  const MIN_FRAMES = 10
  let estimatedFrames = Math.max(MIN_FRAMES, Math.ceil(duration / TARGET_AVG_SHOT_LEN))
  if (estimatedFrames > 80) estimatedFrames = 80
  samplingInterval.value = (duration / estimatedFrames).toFixed(1)
  const IMG_TOKEN_AVG = 1000 
  const BASE_TEXT_TOKENS = 2500 
  const total = (estimatedFrames * IMG_TOKEN_AVG) + BASE_TEXT_TOKENS
  estimatedTokens.value = total > 1000 ? `${(total / 1000).toFixed(1)}k` : total
}

const cancelAnalysis = () => {
  if (abortController) {
    abortController.abort()
    abortController = null
  }
  isAnalyzing.value = false
  statusMessage.value = '已停止'
  toast.info('分析已手动停止')
}

const checkBackendHealth = async (baseUrl) => {
  try {
    const controller = new AbortController()
    const id = setTimeout(() => controller.abort(), 3000)
    const response = await fetch(`${baseUrl}/`, { 
      method: 'GET',
      signal: controller.signal 
    })
    clearTimeout(id)
    return response.ok
  } catch (e) {
    return false
  }
}

const analyzeVideo = async (filePath) => {
  if (!filePath) { toast.error('无效的视频路径'); return false }
  
  // 1. 校验配置完整性
  if (!settings.analysis.apiKey) {
    toast.error('请先在设置中配置 API Key'); return false
  }

  isAnalyzing.value = true
  progress.value = 5
  statusMessage.value = '正在初始化...'
  resetSteps()
  
  try {
    // 准备参数
    const projectDir = convertToAbsolutePath(currentProjectPath.value)
    const baseUrl = settings.backendUrl || 'http://127.0.0.1:8000'
    const targetVideo = currentProject.value?.videoList.find(v => v.path === filePath)
    
    if (!targetVideo) throw new Error('未在项目中找到该视频')
    if (!projectDir) throw new Error('无法获取项目路径')

    // 构造 Prompt
    let systemPrompt = settings.currentConfig.persona || '你是一个专业的电影导演和视觉分析师。'
    let userPrompt = settings.currentConfig.extra_instruction || ''
    
    const activeDimensions = Object.entries(settings.currentConfig.dimensions)
      .filter(([_, isActive]) => isActive).map(([key]) => key)

    if (activeDimensions.length > 0) {
      const specificInstructions = activeDimensions.map(key => {
          const option = focusOptions.find(opt => opt.id === key)
          return option ? `### ${option.label}\n${option.prompt_instruction}` : ''
        }).filter(Boolean).join('\n\n')
      
      userPrompt = `${userPrompt}\n\n=== 核心分析任务 ===\n请严格分析以下维度:\n\n${specificInstructions}\n==================`
    } else {
      userPrompt = `${userPrompt}\n\n请从导演视角对画面进行综合分析。`
    }

    systemPrompt = `${systemPrompt}\n${JSON_OUTPUT_INSTRUCTION}`

    const commonHeaders = { 'Content-Type': 'application/json' }
    const visualBody = JSON.stringify({
      video_path: convertToAbsolutePath(filePath),
      project_dir: projectDir,
      video_id: targetVideo.id,
      ai_config: { 
        ...settings.analysis, 
        maxTokens: 4096 
      },
      options: { 
        ai_prompt: { 
          system_prompt: systemPrompt, 
          user_prompt: userPrompt 
        }
      }
    })
    const audioBody = JSON.stringify({
      video_path: convertToAbsolutePath(filePath),
      video_id: targetVideo.id,
      project_dir: projectDir
    })

    // --- 并发执行，但分别监听状态 ---
    
    // 1. 启动视觉分析
    analysisSteps.visual = 'processing'
    const visualPromise = fetch(`${baseUrl}/api/analyze`, { 
      method: 'POST', 
      headers: commonHeaders, 
      body: visualBody 
    })
      .then(async res => {
        const data = await res.json()
        if (!res.ok || !data.success) throw new Error(data.error || '视觉分析失败')
        analysisSteps.visual = 'done'
        progress.value += 50
        return data.data
      })
      .catch(err => {
        analysisSteps.visual = 'error'
        throw err
      })

    // 2. 启动音频分析
    analysisSteps.audio = 'processing'
    analysisSteps.transcript = 'processing'
    const audioPromise = fetch(`${baseUrl}/api/audio/analyze`, { 
      method: 'POST', 
      headers: commonHeaders, 
      body: audioBody 
    })
      .then(async res => {
        const data = await res.json()
        // 音频分析允许部分失败(兜底)，所以不 throw，只 log
        if (!res.ok || !data.success) {
            console.warn('Audio analysis warning:', data.error)
            analysisSteps.audio = 'error'
            return { data: {} } 
        }
        analysisSteps.audio = 'done'
        analysisSteps.transcript = 'done'
        progress.value += 40
        return data.data
      })
      .catch(err => {
        analysisSteps.audio = 'error'
        console.error(err)
        return {} // 即使音频挂了，视觉成功也行
      })

    // 等待所有结果
    const [visualResult, audioResult] = await Promise.all([visualPromise, audioPromise])

    // 3. 保存结果
    analysisSteps.saving = 'processing'
    statusMessage.value = '正在归档数据...'
    
    // 构造复合对象
    const finalResult = {
      // 兼容旧组件：直接暴露 timeline 到根
      timeline: visualResult.timeline || [], 
      // 新组件专用：完整结构
      visual: visualResult,
      audio: audioResult || { transcript: [], bgm_analysis: {} }
    }

    // 补全图片路径
    if (finalResult.timeline) {
      finalResult.timeline.forEach(item => {
        item.img_path = item.img_path || item.image_path
        if (!item.description) item.description = "..."
      })
    }

    await updateVideoAnalysisResult(targetVideo.id, finalResult)
    analysisSteps.saving = 'done'
    progress.value = 100
    
    toast.success(`分析完成！生成 ${finalResult.timeline.length} 个视觉分镜，提取 ${audioResult?.transcript?.length || 0} 条台词`)
    return true

  } catch (error) {
    console.error('[Analysis Error]', error)
    toast.error(`分析中断: ${error.message}`)
    return false
  } finally {
    isAnalyzing.value = false
    statusMessage.value = '准备就绪'
  }
}

export { 
  isAnalyzing, 
  progress, 
  statusMessage, 
  analysisResult, 
  analysisSteps, 
  analyzeVideo, 
  cancelAnalysis, 
  jumpToTimestamp, 
  processImagePath,
  estimatedTokens,
  samplingInterval,
  calculateEstimate
}
export default function useAnalysis() { 
  return { 
    isAnalyzing, 
    progress, 
    statusMessage, 
    analysisResult, 
    analysisSteps, 
    analyzeVideo, 
    cancelAnalysis, 
    jumpToTimestamp, 
    processImagePath,
    estimatedTokens,
    samplingInterval,
    calculateEstimate
  } 
}