<template>
  <section class="flex-1 bg-white rounded-xl shadow-sm overflow-hidden flex flex-col relative z-20"> 
    <div class="h-12 px-6 border-b border-gray-50 flex justify-between items-center bg-white shrink-0 z-10"> 
      <h3 class="font-bold text-gray-800 text-sm flex items-center gap-2"> 
        <span class="w-2 h-2 rounded-full bg-violet-500"></span> 
        分镜列表 <span class="text-gray-400 font-normal ml-1 text-xs">({{ filteredTimeline.length }})</span> 
      </h3> 

      <div class="flex items-center gap-3"> 
        <div class="relative group"> 
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-violet-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg> 
          <input 
            type="text" 
            v-model="searchQuery" 
            placeholder="搜索画面描述 / 提示词..." 
            class="w-64 bg-gray-100 border border-gray-200 text-sm rounded-lg py-1.5 pl-9 pr-4 outline-none focus:bg-white focus:border-violet-300 focus:ring-4 focus:ring-violet-200/50 transition-all placeholder:text-gray-400" 
          /> 
        </div> 

        <div class="h-4 w-px bg-gray-200 mx-1"></div> 

        <button @click="exportToCsv" class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-violet-50 hover:text-violet-600 border border-gray-200 hover:border-violet-200 rounded-md transition-all"> 
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
          </svg> 
          导出 CSV 
        </button> 
      </div> 
    </div> 
    
    <div 
      class="flex-1 overflow-y-auto bg-gray-50/30 p-4 relative custom-scrollbar scroll-smooth" 
      ref="scrollContainer"
      @scroll="handleScroll"
    > 
      <div v-if="filteredTimeline.length === 0" class="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
        <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-3xl animate-bounce">
          🎬
        </div>
        <p class="text-sm font-medium text-gray-600">
          {{ isAnalyzing ? '正在分析视频，请稍候...' : '暂无分析数据' }}
        </p>
        <p v-if="!isAnalyzing" class="text-xs mt-2 text-gray-400">
          点击左侧 <span class="text-violet-500 font-bold">开始分析</span> 即可生成导演视角分镜
        </p>
      </div>
      
      <div 
        v-for="(item, index) in visibleItems" :key="item.uniqueId" 
        :ref="(el) => { if (el) itemRefs[index] = el }"
        @click="jumpTo(item.timestamp)" 
        class="group flex gap-4 p-3 bg-white border border-gray-100 rounded-lg hover:shadow-md hover:border-violet-200 transition-all cursor-pointer mb-3"
        :class="{'ring-2 ring-violet-500 ring-offset-2 bg-violet-50/10': isActive(item)}"
      >
        <div class="w-40 aspect-video rounded-lg overflow-hidden bg-gray-100 shrink-0 relative">
          <img :src="item.img_path || item.img" class="w-full h-full object-cover" v-if="item.img_path || item.img" loading="lazy" />
          <div v-else class="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300">
            <svg class="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M4 4h7V2H4c-1.1 0-2 .9-2 2v7h2V4zm6 9l-4 5h12l-3-4-2.03 2.71L10 13zm7-4.5c0-.83-.67-1.5-1.5-1.5S14 7.67 14 8.5s.67 1.5 1.5 1.5S17 9.33 17 8.5zM20 2h-7v2h7v7h2V4c0-1.1-.9-2-2-2zm0 18h-7v2h7c1.1 0 2-.9 2-2v-7h-2v7zM4 13H2v7c0 1.1.9 2 2 2h7v-2H4v-7z"/>
            </svg>
          </div>
          <div class="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] px-1.5 rounded backdrop-blur">
            {{ formatTimecode(item.timestamp, props.fps) }}
          </div>
        </div>

        <div class="flex-1 flex flex-col justify-between py-1">
          <div>
            <div class="flex items-center gap-2 mb-1">
              <span class="bg-violet-50 text-violet-600 text-[10px] font-bold px-1.5 rounded">镜头 #{{item.originalIndex + 1}}</span>
              <span class="text-xs text-gray-400 font-mono">{{ formatTimecode(item.timestamp, props.fps) }}</span>
              <span class="bg-purple-50 text-purple-600 text-[10px] font-bold px-1.5 rounded">时长: {{ item.duration.toFixed(1) }}s</span>
            </div>
            <p class="text-sm text-gray-800 leading-relaxed font-medium line-clamp-2">
              {{ item.description || '暂无剧情描述' }}
            </p>
          </div>
          
          <div class="mt-2 text-xs text-gray-400 bg-gray-50 p-2 rounded border border-gray-100 group-hover:bg-white transition-colors truncate font-mono">
            Prompt: {{ item.prompt || '无提示词' }}
          </div>
        </div>
      </div>

      <div v-if="hasMore" class="py-4 text-center text-xs text-gray-400">
        正在加载更多镜头...
      </div>
    </div> 
  </section>
</template>

<script setup>
import { ref, computed, watch, nextTick, onBeforeUpdate } from 'vue' 
import { isAnalyzing } from '../../composables/useAnalysis.js' 
import { formatTimecode } from '../../utils/time.js' 

const props = defineProps({
  currentTime: { type: Number, default: 0 },
  timelineData: { type: Array, default: () => [] },
  fps: { type: Number, default: 24 }
})

const emit = defineEmits(['timeJump'])

const searchQuery = ref('')
const scrollContainer = ref(null)
// 存储所有列表项的 DOM 引用
const itemRefs = ref([])

// 确保在更新前重置 refs，防止内存泄漏
onBeforeUpdate(() => {
  itemRefs.value = []
})

const PAGE_SIZE = 20
const displayCount = ref(PAGE_SIZE)

// 基础数据处理
const localTimeline = computed(() => {
  if (isAnalyzing.value) return []
  const data = props.timelineData || []
  return data.map((item, idx) => {
    const nextItem = data[idx + 1]
    const duration = nextItem ? (nextItem.timestamp - item.timestamp) : 0
    return { 
      ...item, 
      originalIndex: idx, 
      uniqueId: `${idx}_${item.timestamp}`, 
      duration 
    }
  })
})

const filteredTimeline = computed(() => {
  if (!searchQuery.value) return localTimeline.value
  const query = searchQuery.value.toLowerCase()
  return localTimeline.value.filter(item => 
    (item.description && item.description.toLowerCase().includes(query)) || 
    (item.prompt && item.prompt.toLowerCase().includes(query))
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

watch([() => props.timelineData, searchQuery], () => {
  displayCount.value = PAGE_SIZE
  if (scrollContainer.value) scrollContainer.value.scrollTop = 0
})

const jumpTo = (timestamp) => {
  if (typeof timestamp === 'number' && !isNaN(timestamp)) {
    emit('timeJump', timestamp)
  }
}

const isActive = (item) => {
  return props.currentTime >= item.timestamp && props.currentTime < (item.timestamp + item.duration)
}

// 自动滚动核心逻辑
watch(() => props.currentTime, (newTime) => {
  const targetIndex = filteredTimeline.value.findIndex(item => 
    newTime >= item.timestamp && newTime < (item.timestamp + item.duration)
  )
  
  if (targetIndex !== -1) {
    // 1. 如果目标超出了当前加载范围，加载更多
    if (targetIndex >= displayCount.value) {
      displayCount.value = targetIndex + PAGE_SIZE
    }

    // 2. 滚动到指定位置
    nextTick(() => {
      const el = itemRefs.value[targetIndex]
      if (el) {
        el.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center' // 尽量滚到中间，体验更好
        })
      }
    })
  }
})

const exportToCsv = () => {
  if (localTimeline.value.length === 0) return
  
  const headers = ['时间戳(秒)', '描述', '提示词']
  const rows = localTimeline.value.map(item => [
    item.timestamp,
    item.description || '',
    item.prompt || ''
  ])
  
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n')
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', `分镜列表_${new Date().toISOString().slice(0, 10)}.csv`)
  link.style.visibility = 'hidden'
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