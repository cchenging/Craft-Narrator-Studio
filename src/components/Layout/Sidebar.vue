<template>
  <aside 
    class="flex flex-col bg-white border border-gray-200 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all duration-300 ease-out overflow-hidden h-full z-30 relative" 
    :class="isCollapsed ? 'w-16' : 'w-72'"
  >
    <div class="shrink-0 h-14 flex items-center border-b border-gray-50 transition-all overflow-hidden" :class="isCollapsed ? 'justify-center px-0' : 'justify-between px-4'">
      <h2 v-if="!isCollapsed" class="font-bold text-gray-800 text-sm whitespace-nowrap flex items-center gap-2">
        <span class="w-2 h-2 rounded-full bg-violet-500 shadow-sm shadow-violet-200"></span>
        项目素材
      </h2>
      
      <button 
        @click="toggleSidebar" 
        class="p-2 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-100 transition-colors"
        title="折叠/展开"
      >
        <svg v-if="!isCollapsed" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        <svg v-else class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
    </div>

    <div class="flex-1 overflow-y-auto custom-scrollbar space-y-2 transition-all" :class="isCollapsed ? 'p-2' : 'p-3'"> 
      
      <button 
        @click="handleImportVideo" 
        class="w-full border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center text-gray-400 hover:border-violet-400 hover:text-violet-600 hover:bg-violet-50/50 transition-all group shrink-0"
        :class="isCollapsed ? 'p-2' : 'p-3'"
        :title="isCollapsed ? '添加视频' : ''"
      >
        <svg class="w-5 h-5 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" /></svg>
        <span v-if="!isCollapsed" class="ml-2 text-sm font-bold">导入视频</span>
      </button>

      <div 
        v-for="video in currentProject?.videoList || []" 
        :key="video.id" 
        @click="handleSelectVideo(video.id)"
        class="group relative rounded-xl cursor-pointer transition-all duration-200 border border-transparent overflow-hidden"
        :class="[
          selectedVideo?.id === video.id 
            ? 'bg-violet-50/80 border-violet-100 text-violet-800 shadow-sm' 
            : 'hover:bg-gray-50 text-gray-600'
        ]"
      >
        <div class="flex items-center transition-all" :class="isCollapsed ? 'p-1.5 justify-center' : 'p-2.5 gap-3'">
          
          <div 
            class="relative rounded-lg bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center border border-gray-200/50 shadow-inner transition-all duration-300"
            :class="isCollapsed ? 'w-8 h-8' : 'w-10 h-10'"
          >
            <img v-if="video.thumbnail" :src="video.thumbnail" class="w-full h-full object-cover" />
            <span v-else class="font-bold text-gray-400 transition-all" :class="isCollapsed ? 'text-[8px]' : 'text-[10px]'">MP4</span>
            
            <div v-if="video.isAnalyzed" class="absolute top-1 right-1 w-2 h-2 bg-emerald-500 rounded-full border border-white shadow-sm z-10" title="已分析"></div>
          </div>

          <div v-if="!isCollapsed" class="flex-1 min-w-0 flex flex-col justify-center">
            <div class="text-sm font-bold truncate leading-tight mb-0.5">{{ video.name }}</div>
            <div class="flex items-center justify-between">
              <span class="text-[10px] text-gray-400 font-mono tracking-wide">
                {{ video.duration > 0 ? formatTime(video.duration) : '--:--' }}
              </span>
            </div>
          </div>
          
          <button 
            v-if="!isCollapsed"
            @click.stop="handleRemoveVideo(video.id)"
            class="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm shadow-sm"
            title="移除"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      </div>
    </div>

    <div class="shrink-0 border-t border-gray-100 bg-white p-3 space-y-3 z-20">
      
      <div v-if="!isCollapsed" class="space-y-1.5 animate-fade-in">
        <div class="flex items-center justify-between px-0.5">
           <label class="text-[10px] font-bold text-gray-400 uppercase tracking-wider">分析风格</label>
           <button @click="openConfig" class="text-[10px] text-violet-500 hover:text-violet-700 font-medium transition-colors">配置 &gt;</button>
        </div>
        <div class="relative">
          <select
            v-model="settings.activePresetId"
            class="w-full text-xs font-medium text-gray-700 border border-gray-200 rounded-lg py-2 pl-2 pr-6 bg-gray-50 hover:bg-white focus:bg-white focus:ring-2 focus:ring-violet-100 focus:border-violet-300 outline-none transition-all appearance-none cursor-pointer"
          >
            <option v-for="preset in directorPresets" :key="preset.id" :value="preset.id">
              {{ preset.name }}
            </option>
          </select>
          <div class="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
          </div>
        </div>
      </div>

      <button 
        @click="handleButtonClick" 
        :disabled="!selectedVideo" 
        class="w-full flex items-center justify-center rounded-xl transition-all shadow-md relative overflow-hidden group border border-transparent"
        :class="[
          isCollapsed ? 'h-10 w-10 p-0 mx-auto' : 'py-3 px-4',
          !selectedVideo ? 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none' : (isAnalyzing ? 'bg-white border-red-200 text-red-500 hover:bg-red-50' : 'bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white shadow-violet-500/30 hover:shadow-violet-500/50 hover:-translate-y-0.5')
        ]"
      >
        <div v-if="isAnalyzing" class="absolute left-0 bottom-0 top-0 bg-red-100/50 transition-all duration-300 pointer-events-none" :style="{ width: progress + '%' }"></div>
        
        <div class="relative z-10 flex items-center gap-2">
          <svg v-if="isAnalyzing" class="w-4 h-4 animate-pulse shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          <svg v-else class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          
          <div v-if="!isCollapsed" class="text-xs font-bold flex flex-col items-start leading-none min-w-0">
            <span v-if="isAnalyzing">停止 ({{ Math.floor(progress) }}%)</span>
            <span v-else>{{ isVideoAnalyzed ? '重新分析' : '开始分析' }}</span>
          </div>
        </div>
      </button>

      <div v-if="!isCollapsed" class="bg-slate-100 rounded-xl py-3 px-4 border border-slate-200 flex items-center justify-between shadow-sm transition-colors hover:border-violet-200">
         <div class="flex items-center gap-2.5">
            <div class="w-2 h-2 rounded-full ring-1 ring-white shadow-sm" :class="isAnalyzing ? 'bg-emerald-500 animate-pulse' : 'bg-violet-500'"></div>
            <span class="text-xs font-bold text-slate-500">预估消耗</span>
         </div>
         <span class="text-sm font-extrabold text-slate-700 font-mono transition-all duration-300 tracking-tight">
           {{ tokenDisplay }}
         </span>
      </div>

    </div>
  </aside>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import useNative from '../../composables/useNative.js'
import useAnalysis from '../../composables/useAnalysis.js'
import useSettings, { settings, directorPresets } from '../../composables/useSettings.js'
import {
  currentProject,
  selectedVideo,
  selectVideo,
  removeVideoFromProject,
  addVideoToProject
} from '../../composables/useProject.js'
import { formatTime } from '../../utils/time.js'
import { showConfirm } from '../../composables/useUI.js'

const isCollapsed = ref(false)
const { selectFile, isElectron } = useNative()
const { setSettingsOpen } = useSettings()

const { 
  analyzeVideo, 
  cancelAnalysis, 
  isAnalyzing, 
  progress, 
  estimatedTokens,
  calculateEstimate
} = useAnalysis()

const toggleSidebar = () => { isCollapsed.value = !isCollapsed.value }
const handleSelectVideo = async (id) => { await selectVideo(id) }

const openConfig = () => setSettingsOpen(true)

const handleImportVideo = async () => {
  const fileData = await selectFile()
  if (fileData) {
    const path = isElectron() ? fileData : fileData.path
    const name = isElectron() ? path.split(/[/\\]/).pop() : fileData.name
    await addVideoToProject(path, { name })
  }
}

// 强制监听视频对象，更新 Token
watch(() => selectedVideo.value, (newVal) => {
  if (newVal) {
    calculateEstimate(newVal.duration || 0)
  } else {
    calculateEstimate(0)
  }
}, { immediate: true, deep: true })

const tokenDisplay = computed(() => {
  if (!selectedVideo.value) return '-'
  const val = estimatedTokens.value
  return `~${val} Tokens`
})

const handleRemoveVideo = async (id) => {
  const confirmed = await showConfirm('确定要移除这个视频吗？\n已生成的分析数据也会被删除。', '移除视频')
  if (confirmed) await removeVideoFromProject(id)
}

const handleButtonClick = () => {
  if (isAnalyzing.value) {
    handleStopAnalysis()
  } else {
    if (selectedVideo.value) {
       analyzeVideo(selectedVideo.value.path)
    }
  }
}

const handleStopAnalysis = async () => {
  const confirmed = await showConfirm('确定要停止分析吗？', '停止')
  if (confirmed) cancelAnalysis()
}

const isVideoAnalyzed = computed(() => {
  return selectedVideo.value && selectedVideo.value.isAnalyzed
})

defineExpose({ isCollapsed, handleSelectVideo, handleImportVideo })
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 2px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
</style>