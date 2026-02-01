<template>
  <div class="h-screen w-screen bg-gradient-to-br from-violet-50 via-blue-50 to-indigo-50 flex flex-col overflow-hidden font-sans selection:bg-violet-100 relative perspective-1000 isolation-isolate animate-gradient-flow">
    
    <div class="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-violet-400/20 rounded-full blur-[100px] pointer-events-none blob-float-1 z-0"></div>
    <div class="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] bg-blue-400/10 rounded-full blur-[80px] pointer-events-none blob-float-2 z-0"></div>

    <div class="shrink-0 z-10 relative pt-12 pb-4 px-8">
      <div class="max-w-4xl mx-auto px-8">
        
          <div class="flex flex-row items-stretch justify-center mb-8 gap-5">
            <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 flex items-center justify-center shadow-lg shadow-violet-500/30 ring-2 ring-white transform hover:scale-105 transition-transform duration-500 cursor-default shrink-0">
              <span class="text-3xl font-bold text-white tracking-tighter drop-shadow-md pt-0.5" style="font-family: 'PingFang SC', sans-serif;">魔</span>
            </div>

            <div class="flex flex-col justify-between py-0.5 h-16">
              <h1 class="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-violet-600 via-indigo-500 to-blue-600 tracking-tight drop-shadow-sm leading-none mt-[-2px]">
                魔王漫食堂
              </h1>
              <div class="flex items-center gap-2">
                <span class="h-px w-6 bg-gray-300"></span>
                <p class="text-xs text-gray-500 font-bold tracking-[0.2em] uppercase leading-none mb-[-1px]">
                  智能导演视角分析平台
                </p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-6">
          
          <button 
            @click="$emit('create-project')"
            class="group relative h-28 bg-white rounded-2xl border border-white/60 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-350 ease-in-out overflow-hidden text-left transform-gpu backface-hidden isolation-isolate will-change-transform"
          >
            <div class="absolute inset-0 rounded-2xl bg-gradient-to-br from-white via-white to-violet-50 opacity-100 group-hover:opacity-0 transition-opacity duration-350 ease-in-out z-0"></div>
            <div class="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity duration-350 ease-in-out z-1"></div>
            
            <div class="relative z-10 p-5 flex flex-col justify-center h-full">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-xl bg-violet-50 group-hover:bg-white/20 backdrop-blur-sm flex items-center justify-center transition-all duration-350 ease-in-out shadow-sm shrink-0">
                  <span class="text-xl font-bold text-violet-600 group-hover:text-white transition-colors duration-350 ease-in-out">新</span>
                </div>
                <div>
                  <h3 class="text-lg font-bold text-gray-800 group-hover:text-white transition-colors duration-350 ease-in-out">新建项目</h3>
                </div>
              </div>
            </div>
          </button>

          <button 
            @click="$emit('quick-start')"
            class="group relative h-28 bg-white rounded-2xl border border-white/60 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-350 ease-in-out overflow-hidden text-left transform-gpu backface-hidden isolation-isolate will-change-transform"
          >
            <div class="absolute inset-0 rounded-2xl bg-gradient-to-br from-white via-white to-blue-50 opacity-100 group-hover:opacity-0 transition-opacity duration-350 ease-in-out z-0"></div>
            <div class="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity duration-350 ease-in-out z-1"></div>
            
            <div class="relative z-10 p-5 flex flex-col justify-center h-full">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-xl bg-blue-50 group-hover:bg-white/20 backdrop-blur-sm flex items-center justify-center transition-all duration-350 ease-in-out shadow-sm shrink-0">
                  <span class="text-xl font-bold text-blue-600 group-hover:text-white transition-colors duration-350 ease-in-out">快</span>
                </div>
                <div>
                  <h3 class="text-lg font-bold text-gray-800 group-hover:text-white transition-colors duration-350 ease-in-out">快速体验</h3>
                </div>
              </div>
            </div>
          </button>

          <button 
            @click="$emit('open-project')"
            class="group relative h-28 bg-white rounded-2xl border border-white/60 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-350 ease-in-out overflow-hidden text-left transform-gpu backface-hidden isolation-isolate will-change-transform"
          >
            <div class="absolute inset-0 rounded-2xl bg-gradient-to-br from-white via-white to-amber-50 opacity-100 group-hover:opacity-0 transition-opacity duration-350 ease-in-out z-0"></div>
            <div class="absolute inset-0 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 opacity-0 group-hover:opacity-100 transition-opacity duration-350 ease-in-out z-1"></div>
            
            <div class="relative z-10 p-5 flex flex-col justify-center h-full">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-xl bg-amber-50 group-hover:bg-white/20 backdrop-blur-sm flex items-center justify-center transition-all duration-350 ease-in-out shadow-sm shrink-0">
                  <span class="text-xl font-bold text-amber-600 group-hover:text-white transition-colors duration-350 ease-in-out">开</span>
                </div>
                <div>
                  <h3 class="text-lg font-bold text-gray-800 group-hover:text-white transition-colors duration-350 ease-in-out">打开项目</h3>
                </div>
              </div>
            </div>
          </button>

        </div>
      </div>
    </div>

    <div class="flex-1 overflow-hidden relative z-10 pb-6">
      <div class="max-w-4xl mx-auto px-8 h-full flex flex-col">
        
        <div class="flex items-center justify-between mb-3 shrink-0">
          <h2 class="text-sm font-extrabold text-gray-700 uppercase tracking-widest flex items-center gap-3">
            <span class="w-2 h-2 rounded-full bg-violet-500 shadow-[0_0_10px_rgba(139,92,246,0.5)]"></span>
            最近项目
          </h2>
          
          <div class="relative group">
            <svg class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-violet-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input 
              v-model="searchQuery" 
              type="text" 
              placeholder="搜索项目..." 
              class="w-56 bg-white border border-gray-200 rounded-lg pl-9 pr-3 py-1.5 text-xs font-medium focus:ring-2 focus:ring-violet-100 focus:border-violet-400 outline-none transition-all placeholder:text-gray-400 hover:shadow-sm"
            >
          </div>
        </div>

        <div class="flex-1 bg-white/80 backdrop-blur-md rounded-2xl border border-white/60 shadow-[0_4px_20px_rgb(0,0,0,0.03)] overflow-hidden flex flex-col relative ring-1 ring-gray-100/50">
          
          <div class="flex items-center px-4 py-3 border-b border-gray-100 bg-gray-50/50 text-xs font-bold text-gray-600 shrink-0 select-none">
            <div class="w-11 shrink-0"></div> 
            <div class="flex-1">项目名称</div>
            <div class="w-5/12 hidden md:block pl-2">存储路径</div>
            <div class="w-32 text-right">最近修改</div>
          </div>

          <div class="flex-1 overflow-y-auto custom-scrollbar p-1.5">
            <div v-if="filteredProjects.length === 0" class="h-full flex flex-col items-center justify-center text-gray-400/60">
              <div class="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-2 shadow-inner">
                <span class="text-xl grayscale opacity-30">📁</span>
              </div>
              <p class="text-xs font-medium">暂无历史项目</p>
            </div>

            <div 
              v-for="project in filteredProjects" 
              :key="project.id"
              @click="openProject(project.id)"
              class="group flex items-center px-4 py-2.5 rounded-xl hover:bg-white hover:shadow-md hover:shadow-violet-100/30 cursor-pointer transition-all duration-200 border border-transparent hover:border-violet-100/50 relative overflow-hidden mb-1"
            >
              <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-gray-100 to-gray-200 text-gray-600 font-bold flex items-center justify-center mr-3 shadow-inner group-hover:from-violet-500 group-hover:to-blue-600 group-hover:text-white transition-all duration-300 shrink-0 text-xs">
                {{ project.name ? project.name.charAt(0) : '无' }}
              </div>
              <div class="flex-1 min-w-0 pr-4">
                <h3 class="text-sm font-bold text-gray-800 group-hover:text-violet-700 truncate mb-0 transition-colors">
                  {{ project.name }}
                </h3>
              </div>
              <div class="w-5/12 hidden md:block pr-4 pl-2">
                 <p class="text-xs text-gray-500 truncate group-hover:text-gray-700 transition-colors opacity-80" :title="project.path">
                   {{ project.path }}
                 </p>
              </div>
              <div class="w-32 text-right">
                <span class="text-xs text-gray-400 bg-gray-100 group-hover:bg-violet-50 group-hover:text-violet-600 px-2 py-1 rounded-md transition-colors">
                  {{ formatTime(project.updated_at) }}
                </span>
              </div>
            </div>
          </div>
        </div>
        
        <div class="mt-3 text-center">
           <p class="text-[10px] text-gray-300 font-bold tracking-widest cursor-default hover:text-gray-400 transition-colors">Designed for Creators · v1.0.4 (Check Update)</p>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { projects, loadProjects, openProject } from '../../composables/useProject.js'

defineEmits(['create-project', 'quick-start', 'open-project'])

const searchQuery = ref('')

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const h = String(date.getHours()).padStart(2, '0')
  const min = String(date.getMinutes()).padStart(2, '0')
  if (y === new Date().getFullYear()) {
    return `${m}-${d} ${h}:${min}`
  }
  return `${y}-${m}-${d}`
}

const filteredProjects = computed(() => {
  if (!searchQuery.value) return projects.value
  const query = searchQuery.value.toLowerCase()
  return projects.value.filter(p => 
    (p.name && p.name.toLowerCase().includes(query)) ||
    (p.path && p.path.toLowerCase().includes(query))
  )
})

onMounted(() => {
  loadProjects()
})
</script>

<style scoped>
/* 自定义滚动条 */
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 4px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #CBD5E1; }

/* 流动渐变背景动画 */
@keyframes gradient-flow {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

/* 背景blob流动动画定义 */
@keyframes float1 {
  0% { transform: translate(0, 0) scale(1); opacity: 0.6; }
  33% { transform: translate(30px, -50px) scale(1.1); opacity: 0.8; }
  66% { transform: translate(-20px, 20px) scale(0.9); opacity: 0.7; }
  100% { transform: translate(0, 0) scale(1); opacity: 0.6; }
}

@keyframes float2 {
  0% { transform: translate(0, 0) scale(1); opacity: 0.5; }
  33% { transform: translate(-30px, 40px) scale(1.05); opacity: 0.7; }
  66% { transform: translate(20px, -30px) scale(0.95); opacity: 0.6; }
  100% { transform: translate(0, 0) scale(1); opacity: 0.5; }
}

.blob-float-1 {
  animation: float1 20s ease-in-out infinite;
}

.blob-float-2 {
  animation: float2 25s ease-in-out infinite;
}

/* 渐变流动动画类 */
.animate-gradient-flow {
  background-size: 200% 200%;
  animation: gradient-flow 15s ease infinite;
}

/* 核心修复：Safari/Chrome 圆角闪烁的工具类 */
.backface-hidden {
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.perspective-1000 {
  perspective: 1000px;
}
/* 新增：创建新的层叠上下文 */
.isolation-isolate {
  isolation: isolate;
}
/* 新增：提示浏览器该元素会变形，提前优化 */
.will-change-transform {
  will-change: transform;
}
</style>