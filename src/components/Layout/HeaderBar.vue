<template>
  <header 
    class="h-14 border-b border-gray-100 bg-white/95 backdrop-blur-md z-50 relative flex items-center justify-between px-4 transition-all duration-300"
    style="-webkit-app-region: drag"
  >
    <div class="flex items-center gap-4 overflow-hidden">
      <button 
        @click="handleGoHome" 
        class="p-2 -ml-2 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors"
        style="-webkit-app-region: no-drag"
        title="返回首页"
      >
        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
      </button>

      <div class="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
        <span class="text-lg font-bold text-white pt-0.5">魔</span>
      </div>

      <div class="h-4 w-px bg-gray-200 mx-1"></div>

      <div 
        @click="openRenameModal"
        class="group flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-all cursor-pointer"
        style="-webkit-app-region: no-drag"
        title="点击重命名"
      >
        <h1 class="text-sm font-bold text-gray-800 truncate max-w-[200px] group-hover:text-indigo-600 transition-colors">
          {{ currentProject ? currentProject.name : '未加载项目' }}
        </h1>
        <span v-if="isDraft" class="px-1.5 py-0.5 rounded text-[10px] bg-amber-100 text-amber-600 font-medium">草稿</span>
        
        <svg v-else class="w-3.5 h-3.5 text-gray-300 group-hover:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
      </div>
      
      <div v-if="!isDraft" class="flex items-center gap-1.5 ml-2 px-2 py-1 bg-gray-50 rounded-md border border-gray-100 transition-opacity duration-500">
         <div class="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
         <span class="text-[10px] text-gray-400 font-medium">自动保存开启</span>
      </div>
    </div>
    
    <div class="flex items-center gap-3" style="-webkit-app-region: no-drag">
      
      <button 
        @click="$emit('toggle-view')" 
        class="h-9 px-4 rounded-lg text-xs font-bold transition-all duration-300 flex items-center gap-2 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:scale-95"
        :class="viewMode === 'analysis' 
          ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-fuchsia-500/20' 
          : 'bg-white text-gray-600 border border-gray-200 hover:border-indigo-300 hover:text-indigo-600'"
      >
        <span v-if="viewMode === 'analysis'" class="flex items-center gap-1">
          <span>进入编导台</span>
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
        </span>
        <span v-else class="flex items-center gap-1">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M11 17l-5-5m0 0l5-5m-5 5h12" /></svg>
          <span>返回素材库</span>
        </span>
      </button>
      
      <div class="h-4 w-px bg-gray-200"></div>

      <button 
        @click="openSettings" 
        class="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
      </button>
    </div>

    <Transition name="pop">
      <div v-if="showSaveModal" class="fixed inset-0 z-[100] flex items-center justify-center bg-black/20 backdrop-blur-sm" style="-webkit-app-region: no-drag">
        <div class="bg-white rounded-xl shadow-2xl w-[380px] border border-white/60 overflow-hidden transform transition-all">
          <div class="px-6 py-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
            <h3 class="text-sm font-bold text-gray-800 flex items-center gap-2">
              <span class="w-1.5 h-4 bg-indigo-500 rounded-full"></span>
              {{ isExiting ? '保存并退出' : '重命名项目' }}
            </h3>
            <button @click="showSaveModal = false" class="text-gray-400 hover:text-gray-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
          </div>
          
          <div class="p-6 space-y-4">
            <div v-if="isExiting" class="p-3 bg-amber-50 border border-amber-100 rounded-lg flex gap-3 mb-2">
               <div class="text-amber-500 mt-0.5"><svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg></div>
               <div class="text-xs text-amber-800 leading-relaxed">
                 当前是<strong>临时草稿</strong>，退出后所有数据（分镜、方案、配音）都将丢失。建议保存为正式项目。
               </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-gray-500 mb-1.5 ml-1">项目名称</label>
              <input ref="nameInputRef" v-model="saveForm.name" type="text" placeholder="给项目起个名字..." class="w-full px-4 py-2.5 bg-white border-2 border-indigo-100 rounded-lg text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none font-medium text-gray-800" @keyup.enter="handleModalConfirm" />
            </div>
            
            <button @click="handleModalConfirm" class="w-full py-2.5 text-sm font-bold text-white bg-indigo-600 rounded-lg shadow-md shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all flex items-center justify-center gap-2">
              <span>{{ isExiting ? '保存并安全退出' : '确认修改' }}</span>
            </button>
            
            <div v-if="isExiting" class="pt-2 text-center">
               <button @click="forceExit" class="text-xs text-gray-400 hover:text-red-500 underline transition-colors">
                 不保存，直接丢弃并退出
               </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </header>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import useSettings from '../../composables/useSettings.js'
import { toast, showConfirm } from '../../composables/useUI.js'
import { isDraft, currentProject, saveProject, saveDraftToProject, updateProjectData, closeProject } from '../../composables/useProject.js'

const props = defineProps({
  isCollapsed: { type: Boolean, default: false },
  viewMode: { type: String, default: 'analysis' }
})

defineEmits(['toggle-view'])

const { setSettingsOpen, settings } = useSettings()
const showSaveModal = ref(false)
const isExiting = ref(false)
const nameInputRef = ref(null)
const saveForm = reactive({ name: '' })

const handleGoHome = async () => {
  if (!isDraft.value) {
    if (currentProject.value) {
      await saveProject()
      toast.success('项目已自动保存')
    }
    const confirmed = await showConfirm('确定要返回首页吗？', '返回首页')
    if (confirmed) closeProject()
    return
  }

  isExiting.value = true
  saveForm.name = currentProject.value?.name || '新项目'
  showSaveModal.value = true
  nextTick(() => nameInputRef.value?.focus())
}

const openSettings = () => setSettingsOpen(true)

const openRenameModal = () => {
  isExiting.value = false
  saveForm.name = currentProject.value?.name || '新项目'
  showSaveModal.value = true
  nextTick(() => nameInputRef.value?.focus())
}

const handleModalConfirm = async () => {
  if (!saveForm.name.trim()) {
    toast.warning('请输入项目名称')
    return
  }
  
  try {
    if (isDraft.value) {
      await saveDraftToProject(saveForm.name.trim(), settings.defaultPath || '默认路径')
      toast.success(`项目 "${saveForm.name}" 保存成功！`)
    } else {
      updateProjectData('name', saveForm.name.trim())
      toast.success('重命名成功')
    }
    showSaveModal.value = false
    if (isExiting.value) closeProject()
  } catch (error) {
    console.error('操作失败:', error)
    toast.error(`保存失败: ${error.message}`)
  }
}

const forceExit = async () => {
  const confirmed = await showConfirm('此操作将永久删除当前草稿，无法恢复。\n确定要丢弃吗？', '丢弃草稿', true)
  if (confirmed) {
    showSaveModal.value = false
    closeProject()
  }
}
</script>

<style scoped>
.pop-enter-active, .pop-leave-active { transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1); }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: scale(0.95); }
</style>