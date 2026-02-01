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
const progress = ref(0)
// ✅ 新增：详细状态文案
const statusMessage = ref('准备就绪')
const analysisResult = reactive({ fps: 0, frames: [] })

// 控制器引用
let abortController = null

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

// ✅ 新增：取消分析功能
const cancelAnalysis = () => {
  if (abortController) {
    abortController.abort()
    abortController = null
  }
  isAnalyzing.value = false
  statusMessage.value = '已停止'
  toast.info('分析已手动停止')
}

// ✅ 新增：后端健康检查
const checkBackendHealth = async (baseUrl) => {
  try {
    const controller = new AbortController()
    const id = setTimeout(() => controller.abort(), 3000) // 3秒超时
    
    // 访问根路径 / 进行测试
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
  
  // 1. 初始化状态
  isAnalyzing.value = true
  progress.value = 0
  statusMessage.value = '正在初始化...'
  let progressInterval = null // ✅ 局部变量，防止 ReferenceError
  
  try {
    const targetVideo = currentProject.value?.videoList.find(v => v.path === filePath)
    if (!targetVideo) throw new Error('未在项目中找到该视频')

    // 2. 检查后端
    let baseUrl = settings.backendUrl || 'http://127.0.0.1:8000'
    if (baseUrl.endsWith('/')) baseUrl = baseUrl.slice(0, -1)
    
    console.log('[Analysis] Checking backend health...')
    statusMessage.value = '正在连接 AI 引擎...'
    const isBackendUp = await checkBackendHealth(baseUrl)
    if (!isBackendUp) throw new Error('无法连接后端，请运行 python backend/app.py')

    // 3. 启动进度条 (模拟) - 优化进度条逻辑：增加动态安抚文案
    let messageTick = 0
    progressInterval = setInterval(() => {
      // 1. 快速阶段 (0-30%)：抽帧
      if (progress.value < 30) {
        progress.value += 5
        statusMessage.value = '正在提取视频关键帧...'
      } 
      // 2. 匀速阶段 (30-85%)：AI 思考中
      else if (progress.value < 85) {
        progress.value += 1
        statusMessage.value = `AI 正在深度分析画面 (${Math.floor(progress.value)}%)...`
      } 
      // 3. 龟速/等待阶段 (85-99%)：生成 JSON 结果
      else if (progress.value < 99) {
        progress.value += 0.1 // 走得很慢，但也还在走，给用户希望
        
        // 🚨 关键：轮播提示语，让用户知道后台还活着
        const waitingMessages = [
          '正在梳理剧情逻辑...',
          '正在生成导演视角解说...',
          '正在封装 JSON 数据...',
          '内容较多，请耐心等待...',
          '正在进行最后的校对...'
        ]
        // 每 4 次 tick (约2秒) 换一句话
        if (messageTick++ % 4 === 0) {
          const msgIndex = Math.floor((messageTick / 4) % waitingMessages.length)
          statusMessage.value = waitingMessages[msgIndex]
        }
      }
    }, 500)

    // 4. 准备请求数据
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

    const requestBody = {
      video_path: convertToAbsolutePath(filePath),
      project_dir: currentProjectPath.value,
      video_id: targetVideo.id,
      
      ai_config: {
        provider: settings.provider,
        api_key: settings.apiKey,
        base_url: settings.baseUrl,
        model: settings.model,
        max_tokens: settings.maxTokens,
        temperature: settings.temperature,
        response_format: { type: "json_object" } 
      },
      options: {
        interval_seconds: 2.0,
        ai_prompt: { system_prompt: systemPrompt, user_prompt: userPrompt }
      }
    }
    
    // 5. 发起请求
    console.log('[Analysis] Sending request...')
    statusMessage.value = '正在发送请求...' // 发送瞬间更新状态
    abortController = new AbortController()
    // 使用设置里的超时时间，默认 20分钟
    const timeoutVal = settings.apiTimeout || 1200000 
    const timeoutId = setTimeout(() => abortController.abort(), timeoutVal) 

    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
      signal: abortController.signal
    })
    
    clearTimeout(timeoutId)
    
    if (!response.ok) {
      const errText = await response.text()
      throw new Error(`后端错误 (${response.status}): ${errText}`)
    }

    console.log('[Analysis] Response received, parsing JSON...')
    statusMessage.value = '正在解析结果...'
    const json = await response.json()
    
    if (!json.success && json.status !== 'success') {
      throw new Error(json.error || '分析失败')
    }
    
    const result = json.data || json.result
    if (!result || !result.timeline) throw new Error('数据格式错误: 缺少 timeline')

    result.timeline.forEach(item => {
      item.img_path = item.img_path || item.image_path
      if (!item.description) item.description = "..."
    })

    // ✅ 关键修复：先显示 100%，再进行耗时的保存操作
    if (progressInterval) clearInterval(progressInterval)
    progress.value = 100
    statusMessage.value = '正在保存数据...'
    
    // 给 UI 一点时间渲染 100%
    await new Promise(r => setTimeout(r, 100))

    if (targetVideo) {
      console.log('[Analysis] Saving results...')
      // 这里如果出错，会抛出异常进入 catch，但此时进度条已经是 100% 了
      await updateVideoAnalysisResult(targetVideo.id, result)
      toast.success(`分析完成！生成 ${result.timeline.length} 个分镜`)
    }
    
    return true
    
  } catch (error) {
    if (progressInterval) clearInterval(progressInterval)
    
    if (error.name === 'AbortError') {
      if (isAnalyzing.value) {
          toast.error('分析超时')
          statusMessage.value = '分析超时'
      }
    } else {
      console.error('[Analysis Error]', error)
      toast.error(`分析失败: ${error.message}`)
      statusMessage.value = '发生错误'
    }
    return false
  } finally {
    if (progressInterval) clearInterval(progressInterval)
    abortController = null
    // 延迟关闭，让用户看清“完成”状态
    setTimeout(() => { 
        isAnalyzing.value = false 
        statusMessage.value = '准备就绪'
    }, 1500)
  }
}

export { 
  isAnalyzing, 
  progress, 
  statusMessage, // ✅ 导出详细状态文案
  analysisResult, 
  analyzeVideo, 
  cancelAnalysis, // ✅ 导出取消函数
  jumpToTimestamp, 
  processImagePath 
}
export default function useAnalysis() { 
  return { 
    isAnalyzing, 
    progress, 
    statusMessage, // ✅ 导出详细状态文案
    analysisResult, 
    analyzeVideo, 
    cancelAnalysis, 
    jumpToTimestamp, 
    processImagePath 
  } 
}