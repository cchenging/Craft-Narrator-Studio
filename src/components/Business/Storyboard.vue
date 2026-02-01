<template>
  <section class="flex-1 bg-white rounded-xl shadow-sm overflow-hidden flex flex-col relative z-20"> 
    <div class="h-12 px-6 border-b border-gray-50 flex justify-between items-center bg-white shrink-0 z-10"> 
      <h3 class="font-bold text-gray-800 text-sm flex items-center gap-2"> 
        <span class="w-2 h-2 rounded-full bg-violet-500"></span> 
        全维分析列表 <span class="text-gray-400 font-normal ml-1 text-xs">({{ filteredTimeline.length }} 镜头)</span> 
      </h3> 

      <div class="flex items-center gap-3"> 
        <div class="relative group"> 
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-violet-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg> 
          <input type="text" v-model="searchQuery" placeholder="搜画面 / 台词 / 音效..." class="w-64 bg-gray-100 border border-gray-200 text-sm rounded-lg py-1.5 pl-9 pr-4 outline-none focus:bg-white focus:border-violet-300 focus:ring-4 focus:ring-violet-200/50 transition-all placeholder:text-gray-400" /> 
        </div> 
        <div class="h-4 w-px bg-gray-200 mx-1"></div> 
        <button @click="exportToCsv" class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-violet-50 hover:text-violet-600 border border-gray-200 hover:border-violet-200 rounded-md transition-all"> 
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg> 导出数据 
        </button> 
      </div> 
    </div> 
    
    <div 
      class="flex-1 overflow-y-auto bg-gray-50/50 p-4 relative custom-scrollbar scroll-smooth" 
      ref="scrollContainer"
      @scroll="handleScroll"
    > 
      <div v-if="filteredTimeline.length === 0" class="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
        
        <div v-if="isAnalyzing" class="w-64 bg-white p-6 rounded-xl shadow-lg border border-indigo-50">
          <h3 class="text-indigo-600 font-bold text-center mb-4 flex items-center justify-center gap-2">
            <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
            AI 全维分析中...
          </h3>
          
          <div class="space-y-3 text-sm">
            <div class="flex items-center justify-between">
              <span class="text-gray-600">1. 音轨分离与提取</span>
              <StatusIcon :status="analysisSteps.audio" />
            </div>
            <div class="flex items-center justify-between">
              <span class="text-gray-600">2. 台词与情绪识别</span>
              <StatusIcon :status="analysisSteps.transcript" />
            </div>
            <div class="flex items-center justify-between">
              <span class="text-gray-600">3. 视觉分镜详解</span>
              <StatusIcon :status="analysisSteps.visual" />
            </div>
            <div class="flex items-center justify-between">
              <span class="text-gray-600">4. 资源本地归档</span>
              <StatusIcon :status="analysisSteps.saving" />
            </div>
          </div>
        </div>

        <div v-else class="text-center">
          <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-3xl mx-auto animate-bounce">🎬</div>
          <p class="text-sm font-medium text-gray-600">暂无分析数据</p>
          <p class="text-xs text-gray-400 mt-2">请配置 API 后点击 "开始 AI 分析"</p>
        </div>
      </div>
      
      <div 
        v-for="(item, index) in visibleItems" :key="item.uniqueId" 
        :ref="(el) => { if (el) itemRefs[index] = el }"
        @click="jumpTo(item.timestamp)" 
        class="group flex gap-4 p-4 bg-white border border-gray-100 rounded-xl hover:shadow-lg hover:border-violet-200 transition-all cursor-pointer mb-3 relative overflow-hidden"
        :class="{'ring-2 ring-violet-500 ring-offset-2 z-10': isActive(item)}"
      >
        <div class="absolute left-0 top-0 bottom-0 w-1 bg-gray-100 group-hover:bg-violet-300 transition-colors" :class="isActive(item) ? 'bg-violet-500' : ''"></div>

        <div class="w-48 aspect-video rounded-lg overflow-hidden bg-gray-100 shrink-0 relative shadow-sm group-hover:shadow-md transition-all">
          <img 
            :src="getImgSrc(item.img_path || item.img)" 
            class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
            v-if="item.img_path || item.img" 
            loading="lazy" 
            @error="(e) => { e.target.style.display='none'; e.target.nextElementSibling.style.display='flex' }"
          />
          <div class="w-full h-full flex flex-col items-center justify-center bg-gray-200 text-gray-400 absolute inset-0" :style="{ display: (item.img_path || item.img) ? 'none' : 'flex' }">
            <svg class="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M4 4h7V2H4c-1.1 0-2 .9-2 2v7h2V4zm6 9l-4 5h12l-3-4-2.03 2.71L10 13zm7-4.5c0-.83-.67-1.5-1.5-1.5S14 7.67 14 8.5s.67 1.5 1.5 1.5S17 9.33 17 8.5zM20 2h-7v2h7v7h2V4c0-1.1-.9-2-2-2zm0 18h-7v2h7c1.1 0 2-.9 2-2v-7h-2v7zM4 13H2v7c0 1.1.9 2 2 2h7v-2H4v-7z"/></svg>
            <span class="text-[10px] mt-1">NO IMAGE</span>
          </div>
          
          <div class="absolute bottom-1 right-1 bg-black/70 backdrop-blur-md text-white text-[10px] px-1.5 py-0.5 rounded font-mono shadow-sm">
            {{ formatTimecode(item.timestamp, props.fps) }}
          </div>
          <div class="absolute top-1 left-1 bg-white/90 text-gray-700 text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm border border-gray-100">
            #{{item.originalIndex + 1}}
          </div>
        </div>

        <div class="flex-1 flex flex-col gap-3">
          
          <div class="flex items-start gap-2">
            <div class="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center text-blue-500" title="视觉画面">
              <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
            </div>
            <div class="flex-1">
              <p class="text-sm text-gray-800 font-medium leading-snug">{{ item.description || '正在分析画面内容...' }}</p>
              <div class="mt-1 flex flex-wrap gap-1">
                <span v-for="(tag, i) in (item.tags || [])" :key="i" class="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded border border-gray-200">
                  {{ tag }}
                </span>
              </div>
            </div>
          </div>

          <div class="h-px w-full bg-gray-50"></div>

          <div class="flex items-start gap-2 group/audio">
            <div class="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 cursor-pointer hover:bg-orange-100 transition-colors" title="点击播放此句台词" @click.stop="playAudioSegment(item)">
              <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
            </div>
            <div class="flex-1 relative">
              <div 
                contenteditable="true" 
                class="text-xs text-gray-600 bg-orange-50/50 p-2 rounded border border-orange-100/50 hover:bg-white hover:border-orange-200 hover:shadow-sm transition-all outline-none focus:ring-2 focus:ring-orange-200 focus:bg-white cursor-text leading-relaxed"
                @blur="handleTranscriptUpdate(item, $event)"
                @click.stop
              >
                {{ item.transcript || '（此段无台词）' }}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2">
             <div class="shrink-0 w-5 h-5 rounded-full bg-purple-50 flex items-center justify-center text-purple-500" title="BGM/音效">
               <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>
             </div>
             <div class="flex gap-2">
                <div v-if="item.mood && item.mood !== 'Unknown'" class="flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 border border-purple-100 text-[10px] text-purple-600 font-medium cursor-pointer hover:bg-purple-100 transition-colors">
                   <span>🎵 {{ item.mood }}</span>
                </div>
                <div v-if="item.bpm > 0" class="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-50 border border-gray-100 text-[10px] text-gray-500 font-medium">
                   <span>🥁 BPM {{ item.bpm }}</span>
                </div>
             </div>
          </div>

        </div>
      </div>

      <div v-if="hasMore" class="py-6 text-center">
        <span class="inline-flex items-center gap-2 text-xs text-gray-400 bg-gray-100 px-3 py-1.5 rounded-full">
          <svg class="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
          正在加载更多镜头...
        </span>
      </div>
    </div> 
  </section>
</template>

<script setup>
import { ref, computed, watch, nextTick, onBeforeUpdate, h } from 'vue' 
import { selectedVideo, convertToAbsolutePath, getSafeAssetUrl } from '../../composables/useProject.js' 
import { formatTimecode } from '../../utils/time.js' 
import { toast } from '../../composables/useUI.js'
import { isAnalyzing, analysisSteps } from '../../composables/useAnalysis.js' // ✅ 引入状态

// ✅ 简单的状态图标组件 (内联定义即可)
const StatusIcon = (props) => {
  const s = props.status
  if (s === 'pending') return h('span', { class: 'text-gray-300 text-xs' }, '等待')
  if (s === 'processing') return h('span', { class: 'text-indigo-500 text-xs animate-pulse' }, '处理中...')
  if (s === 'done') return h('span', { class: 'text-green-500 text-xs' }, '✔ 完成')
  if (s === 'error') return h('span', { class: 'text-red-500 text-xs' }, '✘ 失败')
  return null
}

const props = defineProps({
  currentTime: { type: Number, default: 0 },
  timelineData: { type: Array, default: () => [] },
  fps: { type: Number, default: 24 }
})

const emit = defineEmits(['timeJump'])

const searchQuery = ref('')
const scrollContainer = ref(null)
const itemRefs = ref([])

onBeforeUpdate(() => {
  itemRefs.value = []
})

const PAGE_SIZE = 20
const displayCount = ref(PAGE_SIZE)

// --- 1. 获取基础数据 ---
const frames = computed(() => {
  if (!selectedVideo.value || !selectedVideo.value.analysis_result) return []
  const result = selectedVideo.value.analysis_result
  
  // 优先读取新的 visual.timeline 结构
  if (result.visual && Array.isArray(result.visual.timeline)) {
    return result.visual.timeline
  }
  // 兼容旧结构
  if (Array.isArray(result.timeline)) {
    return result.timeline
  }
  return []
})

// 获取音频数据
const audioResult = computed(() => {
  if (!selectedVideo.value?.analysis_result?.audio) return null
  return selectedVideo.value.analysis_result.audio
})

// --- 2. 关键：图片路径处理 (momo-asset 协议) ---
const getImgSrc = (path) => {
  if (!path) return ''
  // 已经是 web 路径
  if (path.startsWith('http') || path.startsWith('blob:') || path.startsWith('data:')) return path
  // 已经是协议路径
  if (path.startsWith('momo-asset://')) return path
  
  // 确保转为绝对路径
  const absPath = convertToAbsolutePath(path)
  
  // 加上协议头，让 Electron 主进程去拦截加载
  return `momo-asset://${absPath}`
}

// --- 3. 数据融合逻辑 (Visual + Audio) ---
const localTimeline = computed(() => {
  const data = frames.value.length > 0 ? frames.value : (props.timelineData || [])
  const transcripts = audioResult.value?.transcript || []
  const bgmInfo = audioResult.value?.bgm_analysis || {}

  return data.map((item, idx) => {
    // 估算时长：下一帧时间 - 当前帧时间，最后一帧默认 2 秒
    const nextItem = data[idx + 1]
    const duration = nextItem ? (nextItem.timestamp - item.timestamp) : 2.0
    const endTime = item.timestamp + duration

    // 匹配台词：台词的开始时间落在分镜的时间窗口内 (放宽 1.5s 容差)
    const matchedTranscript = transcripts.find(t => 
      t.start >= (item.timestamp - 1.5) && t.start < (endTime + 1.0)
    )

    return { 
      ...item, 
      originalIndex: idx, 
      uniqueId: `${idx}_${item.timestamp}`, 
      duration,
      // 填入匹配到的台词
      transcript: matchedTranscript ? matchedTranscript.text : "", 
      // 填入全局 BGM 分析结果
      mood: bgmInfo.mood_tag || "",
      bpm: bgmInfo.bpm || 0,
      sfx: item.sfx || null,
      // 确保路径存在
      img_path: item.img_path || item.image_path
    }
  })
})

const filteredTimeline = computed(() => {
  if (!searchQuery.value) return localTimeline.value
  const query = searchQuery.value.toLowerCase()
  return localTimeline.value.filter(item => 
    (item.description && item.description.toLowerCase().includes(query)) || 
    (item.transcript && item.transcript.toLowerCase().includes(query))
  )
})

const visibleItems = computed(() => {
  return filteredTimeline.value.slice(0, displayCount.value)
})

const hasMore = computed(() => {
  return displayCount.value < filteredTimeline.value.length
})

const handleScroll = (e) => {
  const { scrollTop, scrollHeight, clientHeight } = e.target
  if (scrollHeight - scrollTop - clientHeight < 100) {
    if (hasMore.value) {
      displayCount.value += PAGE_SIZE
    }
  }
}

watch([() => props.timelineData, searchQuery, frames], () => {
  displayCount.value = PAGE_SIZE
  if (scrollContainer.value) scrollContainer.value.scrollTop = 0
})

const jumpTo = (timestamp) => {
  if (typeof timestamp === 'number' && !isNaN(timestamp)) {
    emit('timeJump', timestamp)
  }
}

const playAudioSegment = (item) => {
  jumpTo(item.timestamp)
  if (item.transcript) {
    toast.info(`正在试听台词...`)
  } else {
    toast.info('此段无台词')
  }
}

const handleTranscriptUpdate = (item, event) => {
  const newText = event.target.innerText
  console.log(`[修正] 镜头#${item.originalIndex + 1} 台词更新为: ${newText}`)
  // TODO: 调用 saveVideoAnalysisData 保存修改
}

const isActive = (item) => {
  return props.currentTime >= item.timestamp && props.currentTime < (item.timestamp + Math.max(item.duration, 0.5))
}

watch(() => props.currentTime, (newTime) => {
  const targetIndex = filteredTimeline.value.findIndex(item => 
    newTime >= item.timestamp && newTime < (item.timestamp + Math.max(item.duration, 0.5))
  )
  
  if (targetIndex !== -1) {
    if (targetIndex >= displayCount.value) {
      displayCount.value = targetIndex + PAGE_SIZE
    }
    nextTick(() => {
      const el = itemRefs.value[targetIndex]
      if (el && scrollContainer.value) {
        const container = scrollContainer.value
        const elTop = el.offsetTop
        const elHeight = el.offsetHeight
        const containerTop = container.scrollTop
        const containerHeight = container.clientHeight
        
        if (elTop < containerTop || elTop + elHeight > containerTop + containerHeight) {
           el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }
    })
  }
})

const exportToCsv = () => {
  if (localTimeline.value.length === 0) return
  const headers = ['时间戳', '画面描述', '台词', '情绪']
  const rows = localTimeline.value.map(item => [
    item.timestamp,
    item.description || '',
    item.transcript || '',
    item.mood || ''
  ])
  const csvContent = [headers.join(','), ...rows.map(row => row.map(cell => `"${cell}"`).join(','))].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', `视听分析表_${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
</style>