<template>
  <WelcomeScreen 
    v-if="!isProjectOpen" 
    @create-project="handleCreateProject" 
    @quick-start="handleQuickStart" 
    @open-project="handleOpenProject" 
  />
  
  <div v-else class="h-screen w-screen bg-gray-100 flex flex-col overflow-hidden font-sans text-gray-800"> 
    <HeaderBar 
      :isCollapsed="sidebarRef?.isCollapsed" 
      :viewMode="viewMode"
      @toggle-view="toggleViewMode"
    /> 
    
    <div class="flex-1 flex overflow-hidden relative p-4 gap-4"> 
      
      <Sidebar 
        v-if="viewMode === 'analysis'"
        ref="sidebarRef" 
        class="shrink-0 h-full" 
      /> 
      
      <main class="flex-1 flex flex-col min-w-0 bg-white shadow-sm overflow-hidden relative transition-all duration-300"
            :class="viewMode === 'analysis' ? 'rounded-xl border border-gray-100' : 'rounded-xl border border-gray-100'"> 
        
        <div v-if="viewMode === 'analysis'" class="flex flex-col h-full gap-4 p-4 bg-gray-50">
          <section 
            class="h-[60%] rounded-xl shadow-md overflow-hidden relative group transition-all duration-300 border border-gray-200" 
            :class="!selectedVideo ? 'bg-white border-2 border-dashed hover:border-indigo-400 cursor-pointer' : 'bg-black'" 
            @click="!selectedVideo && sidebarRef?.handleImportVideo()" 
            @drop.prevent="handleDrop" 
            @dragover.prevent="isDragging = true" 
            @dragleave.prevent="isDragging = false" 
          > 
            <div v-if="!selectedVideo" class="w-full h-full flex flex-col items-center justify-center pointer-events-none"> 
              <div class="w-16 h-16 mb-4 rounded-2xl bg-indigo-50 flex items-center justify-center shadow-sm"> 
                <span class="text-2xl text-indigo-500">⬆️</span> 
              </div> 
              <h3 class="text-lg font-bold text-gray-700 mb-1">点击或拖入视频</h3> 
              <p class="text-xs text-gray-400">支持 MP4, MKV, MOV 原生直读</p> 
            </div> 

            <div v-else class="w-full h-full flex items-center justify-center bg-black relative group/monitor"> 
              <div class="absolute top-4 left-4 z-20 px-3 py-1 bg-black/60 backdrop-blur rounded-full border border-white/10 text-[10px] text-white/80 font-mono opacity-0 group-hover/monitor:opacity-100 transition-opacity pointer-events-none">
                 SOURCE MONITOR
              </div>
              
              <VideoPlayer 
                ref="videoPlayerRef" 
                :videoSrc="currentVideoSrc" 
                :currentTime="currentTime" 
                @time-update="handleTimeUpdate" 
                @video-loaded="handleVideoLoaded"
              /> 
            </div> 
          </section> 

          <Storyboard 
            :currentTime="currentTime" 
            :timelineData="timelineData" 
            :fps="fps"
            @timeJump="handleTimeJump" 
          /> 
        </div>

        <ScriptEditor v-else />

      </main> 
    </div> 
    
    <SettingsDrawer /> 
  </div> 

  <div class="fixed top-4 right-4 z-[100] flex flex-col gap-3 pointer-events-none"> 
    <TransitionGroup name="toast">
      <div 
        v-for="toast in toasts" :key="toast.id" 
        class="pointer-events-auto min-w-[300px] bg-white rounded-xl shadow-xl p-4 border-l-4 transform transition-all duration-300 flex items-start gap-3" 
        :class="toast.type === 'error' ? 'border-red-500' : (toast.type === 'success' ? 'border-emerald-500' : 'border-violet-500')"
      > 
        <div class="pt-0.5">
          <span v-if="toast.type === 'success'" class="text-emerald-500 text-lg">✅</span>
          <span v-else-if="toast.type === 'error'" class="text-red-500 text-lg">❌</span>
          <span v-else class="text-violet-500 text-lg">ℹ️</span>
        </div>
        <p class="text-sm font-medium text-gray-700 leading-snug">{{ toast.message }}</p>
      </div> 
    </TransitionGroup>
  </div> 
  
  <Transition name="modal">
    <div v-if="alertState" class="fixed inset-0 z-[200] flex items-center justify-center">
      <div class="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity" @click="handleAlertCancel"></div>
      
      <div class="bg-white w-full max-w-sm rounded-2xl shadow-2xl p-6 relative z-10 transform transition-all flex flex-col gap-4">
        <div class="w-12 h-12 rounded-full flex items-center justify-center mb-[-8px]"
             :class="isDestructiveAction ? 'bg-red-50 text-red-500' : 'bg-violet-50 text-violet-500'">
          <svg v-if="isDestructiveAction" class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg>
          <svg v-else class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg>
        </div>

        <div>
          <h3 class="text-lg font-bold text-gray-900">{{ alertState.title }}</h3>
          <p class="text-sm text-gray-500 mt-1 leading-relaxed">{{ alertState.message }}</p>
        </div>

        <div v-if="alertState.type === 'prompt'"> 
          <input 
            v-model="alertState.inputValue" 
            class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-violet-200 focus:border-violet-500 outline-none transition-all text-sm text-gray-800 placeholder:text-gray-400" 
            :placeholder="alertState.inputPlaceholder"
            @keyup.enter="handleAlertConfirm"
            v-focus
          > 
        </div> 

        <div class="flex justify-end gap-3 mt-2"> 
          <button 
            v-if="alertState.showCancel" 
            @click="handleAlertCancel" 
            class="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 hover:border-gray-300 rounded-lg transition-colors focus:outline-none"
          >
            取消
          </button> 
          
          <button 
            @click="handleAlertConfirm" 
            class="px-5 py-2 text-sm font-bold text-white rounded-lg shadow-md transition-all focus:outline-none transform active:scale-95"
            :class="isDestructiveAction ? 'bg-red-500 hover:bg-red-600 shadow-red-200' : 'bg-violet-600 hover:bg-violet-700 shadow-violet-200'"
          >
            {{ alertState.confirmText || '确定' }}
          </button> 
        </div> 
      </div> 
    </div> 
  </Transition>
</template> 

<script setup> 
import { ref, computed, onMounted, onBeforeUnmount } from 'vue' 
import useUI from './composables/useUI.js' 
import HeaderBar from './components/Layout/HeaderBar.vue' 
import Sidebar from './components/Layout/Sidebar.vue' 
import Storyboard from './components/Business/Storyboard.vue' 
import VideoPlayer from './components/Business/VideoPlayer.vue' 
import ScriptEditor from './components/Business/ScriptEditor.vue'
import SettingsDrawer from './components/Layout/SettingsDrawer.vue' 
import WelcomeScreen from './components/Layout/WelcomeScreen.vue' 
import useNative from './composables/useNative.js' 
import { settings } from './composables/useSettings.js'

import { 
  isProjectOpen, 
  currentProject, 
  startDraftMode, 
  createNewProject,
  openProjectFromDialog,
  selectedVideo, 
  addVideoToProject, 
  updateVideoDuration,
  cleanupBlobURLs,
  getSafeAssetUrl // ✅ 引入这个正确的函数
} from './composables/useProject.js' 

const { isElectron } = useNative() 
const { toasts, alertState, handleAlertConfirm, handleAlertCancel } = useUI() 

const sidebarRef = ref(null)
const videoPlayerRef = ref(null)
const isDragging = ref(false)
const currentTime = ref(0)

const viewMode = ref('analysis') 

const toggleViewMode = () => {
  viewMode.value = viewMode.value === 'analysis' ? 'script' : 'analysis'
}

const isDestructiveAction = computed(() => {
  if (!alertState.value) return false
  const title = alertState.value.title || ''
  const msg = alertState.value.message || ''
  return /删除|覆盖|移除|清空|Destroy|Delete|Remove/i.test(title + msg)
})

const vFocus = { mounted: (el) => el.focus() }

// ✅ 核心修复：使用 getSafeAssetUrl
// 之前的报错是因为这里用了 convertToAbsolutePath 但没有导入
// 现在统一使用 getSafeAssetUrl，它会自动处理绝对路径和协议
const currentVideoSrc = computed(() => {
  if (!selectedVideo.value) return ''
  return getSafeAssetUrl(selectedVideo.value.path)
})

const timelineData = computed(() => {
  if (!selectedVideo.value || !selectedVideo.value.analysis_result) return []
  const result = selectedVideo.value.analysis_result
  if (result.visual && result.visual.timeline) return result.visual.timeline
  if (Array.isArray(result)) return result
  if (result.timeline) return result.timeline
  return []
})

const fps = computed(() => {
  if (!selectedVideo.value || !selectedVideo.value.analysis_result) return 24 
  const result = selectedVideo.value.analysis_result
  return result.fps || 24 
})

const handleTimeUpdate = (time) => { currentTime.value = time } 
const handleTimeJump = (timestamp) => { 
  currentTime.value = timestamp 
  videoPlayerRef.value?.seek(timestamp) 
} 

const handleVideoLoaded = ({ duration }) => {
  if (selectedVideo.value) {
    updateVideoDuration(selectedVideo.value.id, duration)
  }
}

const handleQuickStart = async () => { await startDraftMode() } 
const handleCreateProject = async () => { await createNewProject(settings.defaultPath) }
const handleOpenProject = async () => { await openProjectFromDialog() }

const handleDrop = async (event) => { 
  isDragging.value = false 
  const files = event.dataTransfer.files 
  if (files.length > 0) { 
    const file = files[0] 
    const isVideo = /\.(mp4|mov|avi|mkv|flv|wmv)$/i.test(file.name) 
    if (isVideo) { 
      const videoPath = isElectron() ? file.path : URL.createObjectURL(file) 
      await addVideoToProject(videoPath, { name: file.name, size: file.size }) 
    } 
  } 
} 

onMounted(() => { 
  if (isElectron() && window.electronAPI && window.electronAPI.on && window.electronAPI.confirmClose) { 
    window.electronAPI.on('window:close-request', () => { 
      window.electronAPI.confirmClose() 
    }) 
  } 
}) 

onBeforeUnmount(() => { cleanupBlobURLs() }) 
</script>

<style scoped>
.toast-enter-active, .toast-leave-active { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(30px); }
.modal-enter-active, .modal-leave-active { transition: opacity 0.2s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-active .transform, .modal-leave-active .transform { transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
.modal-enter-from .transform, .modal-leave-to .transform { transform: scale(0.95) translateY(10px); }
</style>