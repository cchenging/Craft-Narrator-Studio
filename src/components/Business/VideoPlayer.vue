<template>
  <div 
    class="w-full h-full flex items-center justify-center bg-black relative group overflow-hidden rounded-xl"
    @mousemove="showControls"
    @mouseleave="hideControls"
  >
    <div v-if="isLoading" class="absolute inset-0 flex items-center justify-center z-20 bg-black/20 backdrop-blur-[2px]">
      <div class="relative">
        <div class="w-10 h-10 border-4 border-violet-500/30 border-t-violet-500 rounded-full animate-spin"></div>
      </div>
    </div>

    <div v-if="props.videoSrc" class="relative w-full h-full">
      <video
        ref="videoRef"
        class="w-full h-full object-contain"
        @click="togglePlay"
        @dblclick="toggleFullScreen"
        @loadedmetadata="onMetadataLoaded"
        @loadeddata="onVideoLoaded"
        @waiting="isLoading = true"
        @canplay="isLoading = false"
        @timeupdate="onTimeUpdate"
        @play="onPlay"
        @pause="onPause"
        @ended="onEnded"
        @error="onVideoError"
      >
        <source :src="safeVideoSrc" :key="safeVideoSrc" />
        您的浏览器不支持视频播放。
      </video>

      <div 
        v-if="!isPlaying && !isLoading"
        class="absolute inset-0 flex items-center justify-center pointer-events-none"
      >
        <div class="w-16 h-16 rounded-full bg-black/40 backdrop-blur-sm border border-white/10 flex items-center justify-center shadow-2xl scale-100 opacity-100 transition-all duration-300">
          <svg class="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z"/>
          </svg>
        </div>
      </div>
      
      <div 
        class="absolute bottom-4 left-4 right-4 transition-all duration-500 ease-out z-30"
        :class="isControlsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'"
      >
        <div class="backdrop-blur-xl bg-black/60 border border-white/10 rounded-xl px-4 py-3 flex items-center gap-4 shadow-2xl">
          <button 
            class="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors text-white/90 hover:text-white"
            @click="togglePlay"
          >
            <svg v-if="isPlaying" class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
            <svg v-else class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          </button>
          
          <div class="text-xs font-medium font-mono text-white/70 min-w-[100px]">
            <span class="text-violet-400">{{ formatTime(currentTime) }}</span>
            <span class="mx-1 text-white/20">/</span>
            <span>{{ formatTime(videoInfo.duration) }}</span>
          </div>

          <div class="flex-1 relative h-8 flex items-center cursor-pointer group/progress" @click="seek">
            <div class="absolute inset-x-0 h-1 bg-white/10 rounded-full overflow-hidden group-hover/progress:h-1.5 transition-all">
              <div 
                class="absolute left-0 top-0 h-full bg-gradient-to-r from-violet-600 to-blue-500"
                :style="{ width: `${progressPercentage}%` }"
              ></div>
            </div>
            <div 
              class="absolute h-3 w-3 bg-white rounded-full shadow-lg opacity-0 group-hover/progress:opacity-100 transition-opacity transform -translate-x-1.5 pointer-events-none"
              :style="{ left: `${progressPercentage}%` }"
            ></div>
          </div>
          
          <button class="px-2 py-1 rounded-md text-xs font-bold text-white/70 hover:text-white hover:bg-white/10 transition-all min-w-[36px]" @click="togglePlaybackRate">{{ playbackRate }}x</button>
          <button class="p-1.5 text-white/50 hover:text-white transition-colors" @click="toggleFullScreen">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 4l-5-5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"></path></svg>
          </button>
        </div>
      </div>
    </div>

    <div v-else class="text-white/30 flex flex-col items-center">
      <div class="mb-2 text-4xl">🎬</div>
      <div class="text-sm">等待视频载入...</div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, computed, onUnmounted, onMounted } from 'vue'
import { getSafeAssetUrl } from '../../composables/useProject.js'
import { formatTime } from '../../utils/time.js'

const videoRef = ref(null)
const videoInfo = reactive({ duration: 0, width: 0, height: 0 })

const isPlaying = ref(false)
const isLoading = ref(false)
const currentTime = ref(0)
const playbackRate = ref(1.0)
const progressPercentage = ref(0)
const isControlsVisible = ref(true)
let controlsTimer = null

const props = defineProps({
  currentTime: { type: Number, default: 0 },
  videoSrc: { type: String, default: '' }
})

const blobUrlRef = ref(null)
const cleanupBlobUrl = () => {
  if (blobUrlRef.value && blobUrlRef.value.startsWith('blob:')) {
    URL.revokeObjectURL(blobUrlRef.value)
    blobUrlRef.value = null
  }
}

const safeVideoSrc = computed(() => {
  const safeUrl = getSafeAssetUrl(props.videoSrc)
  if (safeUrl && safeUrl.startsWith('blob:')) {
    if (blobUrlRef.value && blobUrlRef.value !== safeUrl) cleanupBlobUrl()
    blobUrlRef.value = safeUrl
  }
  return safeUrl
})

const emit = defineEmits(['time-update', 'video-loaded'])

const showControls = () => {
  isControlsVisible.value = true
  if (controlsTimer) clearTimeout(controlsTimer)
  if (isPlaying.value) {
    controlsTimer = setTimeout(() => { isControlsVisible.value = false }, 3000)
  }
}
const hideControls = () => { if (isPlaying.value) isControlsVisible.value = false }

// ✅ 核心修复：更可靠的时长获取逻辑
const tryEmitDuration = () => {
  if (videoRef.value && videoRef.value.duration && !isNaN(videoRef.value.duration)) {
    const duration = videoRef.value.duration
    if (duration > 0 && videoInfo.duration !== duration) {
      videoInfo.duration = duration
      console.log('VideoPlayer: Duration detected:', duration)
      emit('video-loaded', { duration: duration })
    }
  }
}

const onMetadataLoaded = () => {
  isLoading.value = false
  tryEmitDuration()
}

const onVideoLoaded = () => {
  isLoading.value = false
  tryEmitDuration()
}

// 兜底检查：防止事件未触发
onMounted(() => {
  setTimeout(tryEmitDuration, 500)
  setTimeout(tryEmitDuration, 1500)
})

const togglePlay = () => {
  if (!videoRef.value) return
  if (isPlaying.value) videoRef.value.pause()
  else videoRef.value.play()
}

const onPlay = () => { isPlaying.value = true; showControls() }
const onPause = () => { isPlaying.value = false; isControlsVisible.value = true; if (controlsTimer) clearTimeout(controlsTimer) }
const onEnded = () => { isPlaying.value = false; isControlsVisible.value = true }
const onVideoError = (e) => { console.error('播放错误', e); isLoading.value = false }

const onTimeUpdate = () => {
  if (!videoRef.value) return
  currentTime.value = videoRef.value.currentTime
  updateProgressPercentage()
  emit('time-update', currentTime.value)
}

const updateProgressPercentage = () => {
  if (videoInfo.duration > 0) {
    progressPercentage.value = (currentTime.value / videoInfo.duration) * 100
  }
}

const seek = (event) => {
  if (!videoRef.value || videoInfo.duration === 0) return
  const rect = event.currentTarget.getBoundingClientRect()
  const clickX = event.clientX - rect.left
  const percentage = Math.max(0, Math.min(1, clickX / rect.width))
  const newTime = percentage * videoInfo.duration
  videoRef.value.currentTime = newTime
}

const togglePlaybackRate = () => {
  const rates = [1.0, 1.5, 2.0, 0.5]
  const nextIndex = (rates.indexOf(playbackRate.value) + 1) % rates.length
  playbackRate.value = rates[nextIndex]
  if (videoRef.value) videoRef.value.playbackRate = playbackRate.value
}

const toggleFullScreen = () => {
  if (!videoRef.value) return
  if (!document.fullscreenElement) {
    videoRef.value.requestFullscreen().catch(err => console.warn('全屏失败:', err))
  } else {
    document.exitFullscreen()
  }
}

watch(() => props.currentTime, (newTime) => {
  if (videoRef.value && Math.abs(newTime - currentTime.value) > 0.5) {
    videoRef.value.currentTime = newTime
  }
})

watch(() => props.videoSrc, (newSrc, oldSrc) => {
  if (newSrc !== oldSrc) {
    isLoading.value = true
    isPlaying.value = false
    currentTime.value = 0
    progressPercentage.value = 0
    videoInfo.duration = 0 // 重置时长
    if (videoRef.value) videoRef.value.load()
  }
})

onUnmounted(() => cleanupBlobUrl())

const seekMethod = (time) => { if (videoRef.value) videoRef.value.currentTime = time }
defineExpose({ seek: seekMethod })
</script>