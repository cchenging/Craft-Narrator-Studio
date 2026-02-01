<template>
  <div class="flex flex-col h-full bg-white relative overflow-hidden font-sans">
    
    <div class="h-12 border-b border-gray-100 flex items-center justify-between px-4 shrink-0 bg-gray-50/50 z-20">
      <div class="flex items-center gap-3">
        <div class="relative group/switcher">
          <button class="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded-lg hover:border-indigo-300 hover:text-indigo-600 transition-all text-xs font-bold text-gray-700 shadow-sm">
            <svg class="w-3.5 h-3.5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
            <span class="max-w-[150px] truncate">{{ selectedVideo?.name || '选择素材' }}</span>
            <svg class="w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" /></svg>
          </button>

          <div class="absolute top-full left-0 mt-1 w-60 bg-white border border-gray-200 rounded-xl shadow-xl opacity-0 invisible group-hover/switcher:opacity-100 group-hover/switcher:visible transition-all duration-200 z-50 transform origin-top-left">
            <div class="p-1">
              <button 
                v-for="video in currentProject?.videoList || []" 
                :key="video.id"
                @click="handleSwitchVideo(video.id)"
                class="w-full text-left px-3 py-2 hover:bg-indigo-50 rounded-lg transition-colors flex items-center gap-2"
                :class="selectedVideo?.id === video.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600'"
              >
                <div class="w-6 h-6 rounded bg-gray-200 shrink-0 overflow-hidden">
                   <img v-if="video.thumbnail" :src="video.thumbnail" class="w-full h-full object-cover">
                </div>
                <span class="text-xs font-medium truncate flex-1">{{ video.name }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="h-4 w-px bg-gray-200"></div>

        <button class="text-xs font-medium text-gray-600 hover:text-indigo-600 flex items-center gap-1 px-2 py-1 rounded hover:bg-white transition-colors">
          ✨ 智能润色
        </button>
        <button class="text-xs font-medium text-gray-600 hover:text-indigo-600 flex items-center gap-1 px-2 py-1 rounded hover:bg-white transition-colors">
          🎵 匹配配乐
        </button>
      </div>
      
      <div class="flex items-center gap-3">
        <span class="text-[10px] font-medium transition-colors" :class="saveStatus === 'saved' ? 'text-gray-300' : 'text-indigo-500'">
          {{ saveStatus === 'saved' ? '所有更改已保存' : '正在保存...' }}
        </span>
        
        <button class="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-1.5 rounded-lg shadow-md shadow-indigo-200 transition-all active:scale-95 flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
          导出
        </button>
      </div>
    </div>

    <div class="flex-1 flex overflow-hidden">
      
      <div class="w-[500px] bg-white border-r border-gray-200 flex flex-col z-10">
        <div class="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6">
          <div v-for="(scene, index) in localScenes" :key="scene.id" 
               class="group relative pl-5 border-l-[3px] transition-all duration-300 hover:pl-6 cursor-pointer"
               :class="activeSceneId === scene.id ? 'border-indigo-500' : 'border-gray-100 hover:border-indigo-200'"
               @click="handleSceneClick(scene)">
            
            <div class="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-4"
                 :class="activeSceneId === scene.id ? 'ring-1 ring-indigo-500 border-indigo-500' : ''">
              
              <div class="flex justify-between items-center mb-2">
                <span class="text-xs font-bold text-gray-400">SCENE {{ index + 1 }}</span>
                <span class="text-[10px] text-gray-400 font-mono">{{ scene.duration }}s</span>
              </div>
              
              <h3 class="text-sm font-bold text-gray-800 mb-2">{{ scene.title }}</h3>
              
              <div 
                contenteditable="true" 
                class="text-sm leading-relaxed text-gray-600 outline-none p-1 rounded hover:bg-gray-50 focus:bg-white focus:text-gray-900 transition-colors"
                @input="handleScriptInput(scene, $event)"
              >
                {{ scene.script }}
              </div>

              <div class="mt-3 pt-3 border-t border-gray-50 flex items-center gap-2">
                 <span class="text-[10px] px-2 py-0.5 bg-amber-50 text-amber-600 rounded border border-amber-100 font-medium flex items-center gap-1">
                   🎵 {{ scene.bgm }}
                 </span>
              </div>
            </div>
          </div>
          
          <div class="py-4 text-center">
            <button class="text-xs text-gray-400 hover:text-indigo-500 border border-dashed border-gray-300 hover:border-indigo-400 px-4 py-2 rounded-full transition-all">
              + 添加新段落
            </button>
          </div>
        </div>
      </div>

      <div class="flex-1 bg-black flex flex-col min-w-0 relative">
        <VideoPlayer 
          ref="playerRef"
          :videoSrc="videoSrc"
          :currentTime="currentTime"
          @time-update="onTimeUpdate"
        />
        
        <div class="absolute bottom-10 left-0 right-0 text-center pointer-events-none px-8">
           <span v-if="currentSubtitle" class="inline-block bg-black/60 backdrop-blur text-white text-base font-medium px-4 py-1.5 rounded-lg shadow-lg">
             {{ currentSubtitle }}
           </span>
        </div>
      </div>

    </div>

    <div class="h-40 bg-white border-t border-gray-200 shrink-0 flex flex-col z-30">
      <div class="h-8 border-b border-gray-100 flex items-center px-4 justify-between bg-gray-50">
        <span class="text-[10px] font-bold text-gray-400 uppercase">TIMELINE</span>
        <span class="text-[10px] font-mono text-gray-400">{{ formatTime(currentTime) }}</span>
      </div>
      <div class="flex-1 p-3 space-y-2 overflow-hidden relative">
         <div class="h-6 bg-indigo-50 rounded border border-indigo-100 flex items-center px-2 text-[9px] text-indigo-400 font-bold">VIDEO TRACK</div>
         <div class="h-6 bg-purple-50 rounded border border-purple-100 flex items-center px-2 text-[9px] text-purple-400 font-bold">VOICE TRACK</div>
         <div class="h-8 bg-amber-50 rounded border border-amber-100 flex items-center px-2 text-[9px] text-amber-400 font-bold relative overflow-hidden">
            <span class="z-10">MUSIC (AUTO-DUCKING)</span>
            <svg class="absolute inset-0 w-full h-full text-amber-300 opacity-50" preserveAspectRatio="none">
               <path d="M0,10 L100,10 L110,25 L200,25 L210,10 L1000,10" fill="none" stroke="currentColor" stroke-width="2"/>
            </svg>
         </div>
         
         <div class="absolute top-0 bottom-0 w-px bg-red-500 left-[20%] pointer-events-none z-20">
            <div class="w-2 h-2 bg-red-500 rounded-full -ml-1 -mt-1"></div>
         </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import VideoPlayer from './VideoPlayer.vue'
import { selectedVideo, selectVideo, convertToAbsolutePath, updateVideoAnalysisConfig } from '../../composables/useProject.js'
import { formatTime } from '../../utils/time.js'

const playerRef = ref(null)
const currentTime = ref(0)
const saveStatus = ref('saved')
let saveTimer = null

// Mock 数据
const localScenes = ref([
  { id: 1, title: '开场', duration: 5, startTime: 0, bgm: 'Suspense.mp3', script: '故事开始于一个风雨交加的夜晚...' },
  { id: 2, title: '发展', duration: 8, startTime: 5, bgm: 'Action.mp3', script: '他突然发现，一切都不简单。' },
  { id: 3, title: '高潮', duration: 10, startTime: 13, bgm: 'Epic.mp3', script: '最终的决战一触即发！' }
])

const activeSceneId = ref(1)

const videoSrc = computed(() => selectedVideo.value ? convertToAbsolutePath(selectedVideo.value.path) : '')

// 切换视频逻辑
const handleSwitchVideo = async (videoId) => {
  await selectVideo(videoId)
}

const currentSubtitle = computed(() => {
  const scene = localScenes.value.find(s => currentTime.value >= s.startTime && currentTime.value < s.startTime + s.duration)
  return scene ? scene.script : ''
})

const handleSceneClick = (scene) => {
  activeSceneId.value = scene.id
  playerRef.value?.seek(scene.startTime)
}

const onTimeUpdate = (time) => {
  currentTime.value = time
  const scene = localScenes.value.find(s => time >= s.startTime && time < s.startTime + s.duration)
  if (scene) activeSceneId.value = scene.id
}

const handleScriptInput = (scene, event) => {
  scene.script = event.target.innerText
  saveStatus.value = 'saving'
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    // 模拟保存
    saveStatus.value = 'saved'
  }, 1000)
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 2px; }
</style>