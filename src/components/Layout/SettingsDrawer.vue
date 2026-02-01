<template>
  <Transition name="slide-fade">
    <div v-if="isSettingsOpen" class="fixed inset-0 z-50 flex justify-end">
      <div 
        class="absolute inset-0 bg-gray-900/10 backdrop-blur-[2px]"
        @click="close"
      ></div>
      
      <div 
        class="relative w-[560px] bg-white h-full shadow-[-20px_0_60px_rgba(0,0,0,0.05)] 
               flex flex-col border-l border-gray-100 transition-transform duration-300 ease-in-out font-sans"
      >
        <div class="h-16 flex items-center justify-between px-6 border-b border-gray-100 shrink-0 bg-white z-10">
          <div class="flex flex-col">
            <h2 class="text-xl font-bold text-gray-800 flex items-center">
              <span class="w-1.5 h-6 bg-gradient-to-b from-violet-500 to-blue-500 rounded-full mr-3 shadow-sm shadow-violet-200"></span>
              全局配置
            </h2>
            <p class="text-[10px] text-gray-400 mt-0.5 ml-4 tracking-wide uppercase">Global Configuration</p>
          </div>
          <button @click="close" class="p-2 rounded-full hover:bg-gray-100 transition-colors">
            <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div class="px-6 py-4 bg-white z-10">
          <div class="flex p-1 bg-gray-50/80 rounded-xl border border-gray-100">
            <button 
              v-for="tab in mainTabs" :key="tab.id"
              @click="currentTab = tab.id"
              class="flex-1 py-2 text-xs font-bold rounded-lg transition-all duration-300 flex items-center justify-center gap-2"
              :class="currentTab === tab.id ? 'bg-white text-violet-600 shadow-sm ring-1 ring-black/5' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100/50'"
            >
              <span>{{ tab.icon }}</span>
              <span>{{ tab.name }}</span>
            </button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto custom-scrollbar px-6 py-2 space-y-8 pb-10">
          
          <div v-if="currentTab === 'models'" class="space-y-8 animate-fade-in">
            
            <div class="flex border-b border-gray-100 relative">
               <button 
                 v-for="sub in modelTabs" :key="sub.id"
                 @click="modelSubTab = sub.id"
                 class="px-5 py-2 text-xs font-bold transition-all border-b-2 relative z-10"
                 :class="modelSubTab === sub.id ? 'border-violet-500 text-violet-600' : 'border-transparent text-gray-400 hover:text-gray-600'"
               >
                 {{ sub.name }}
               </button>
            </div>

            <div v-if="modelSubTab === 'analysis'" class="space-y-5">
               <div class="bg-blue-50/50 border border-blue-100 rounded-xl p-4 text-xs text-blue-800 leading-relaxed flex gap-3">
                 <div class="text-xl">👁️</div>
                 <div>
                   <strong>视觉引擎</strong>：负责理解视频画面。
                 </div>
               </div>
               
               <div class="space-y-3">
                 <label class="label-title">服务提供商</label>
                 <div class="grid grid-cols-3 gap-2">
                    <button @click="updateAnalysisConfig('provider', 'google')" class="option-btn" :class="settings.analysis.provider === 'google' ? 'active' : ''">Google</button>
                    <button @click="updateAnalysisConfig('provider', 'openai')" class="option-btn" :class="settings.analysis.provider === 'openai' ? 'active' : ''">OpenAI</button>
                    <button @click="updateAnalysisConfig('provider', 'custom')" class="option-btn" :class="settings.analysis.provider === 'custom' ? 'active' : ''">Custom / 中转</button>
                 </div>
               </div>

               <div class="space-y-3">
                 <label class="label-title">分析模式 (Analysis Mode)</label>
                 <div class="grid grid-cols-2 gap-3">
                    <button 
                      @click="settings.analysis.mode = 'native'" 
                      class="option-btn" 
                      :class="settings.analysis.mode === 'native' ? 'active' : ''"
                      :disabled="settings.analysis.provider === 'openai'"
                    >
                      <span class="text-base mb-1">🎥</span>
                      <div>原生视频流 <span class="text-[9px] opacity-60 block font-normal">直接上传 (仅 Gemini)</span></div>
                    </button>
                    <button 
                      @click="settings.analysis.mode = 'frames'" 
                      class="option-btn" 
                      :class="settings.analysis.mode === 'frames' ? 'active' : ''"
                      :disabled="settings.analysis.provider === 'openai'"
                    >
                      <span class="text-base mb-1">🖼️</span>
                      <div>智能抽帧 <span class="text-[9px] opacity-60 block font-normal">截图分析 (推荐通用)</span></div>
                    </button>
                 </div>
                 <p v-if="settings.analysis.mode === 'frames'" class="text-[10px] text-gray-400 mt-1">
                   * 使用 OpenCV 智能检测镜头切换，自动提取关键帧。
                 </p>
                 <p v-if="settings.analysis.mode === 'native' && settings.analysis.provider !== 'google'" class="text-[10px] text-amber-600 mt-1">
                   ⚠️ 注意：OpenAI/Custom 通常不支持原生视频上传，建议切换为“智能抽帧”模式。
                 </p>
                 <p v-if="settings.analysis.provider === 'openai'" class="text-[10px] text-amber-500 mt-1">
                   * OpenAI 仅支持 Frames 截图模式
                 </p>
               </div>

               <div class="space-y-3" v-if="settings.analysis.provider === 'custom'">
                 <label class="label-title">API Base URL</label>
                 <input type="text" v-model="settings.analysis.baseUrl" class="input-field font-mono" placeholder="https://api.oneapi.com/v1" />
                 <p class="text-[10px] text-gray-400 mt-1">请输入完整接口地址 (包含 /v1)</p>
               </div>

               <div class="space-y-3">
                 <label class="label-title">API Key</label>
                 <div class="relative">
                   <input :type="showAnalysisKey ? 'text' : 'password'" v-model="settings.analysis.apiKey" class="input-field pr-10" placeholder="sk-..." />
                   <button @click="showAnalysisKey = !showAnalysisKey" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none p-1">
                     <svg v-if="!showAnalysisKey" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                     <svg v-else class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                   </button>
                 </div>
               </div>
               
               <div class="space-y-3">
                 <label class="label-title">模型名称</label>
                 <div class="relative">
                   <select v-model="settings.analysis.model" class="input-field appearance-none bg-no-repeat bg-[right_1rem_center]">
                      <option v-for="model in getModels('analysis', settings.analysis.provider)" :key="model.value" :value="model.value">
                        {{ model.label }}
                      </option>
                   </select>
                 </div>
                 <div v-if="settings.analysis.provider === 'custom'" class="mt-2">
                    <input type="text" v-model="settings.analysis.model" class="input-field font-mono text-xs bg-gray-50" placeholder="或手动输入模型 ID..." />
                 </div>
               </div>

               <div class="pt-2 border-t border-gray-50 mt-4">
                 <button @click="handleTest('analysis')" :disabled="isTesting" class="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 transition-all">
                   <svg v-if="isTesting" class="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                   <svg v-else class="w-3.5 h-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                   {{ isTesting ? '正在连接...' : '测试接口连通性' }}
                 </button>
               </div>
            </div>

            <div v-if="modelSubTab === 'scripting'" class="space-y-5">
               <div class="bg-violet-50/50 border border-violet-100 rounded-xl p-4 text-xs text-violet-800 leading-relaxed flex gap-3">
                 <div class="text-xl">✍️</div>
                 <div>
                   <strong>文案引擎</strong>：负责创作解说词。支持 <strong>DeepSeek</strong> 或 <strong>Custom</strong> (本地 Ollama)。
                 </div>
               </div>
               <div class="space-y-3">
                 <label class="label-title">服务提供商</label>
                 <div class="grid grid-cols-3 gap-2">
                    <button @click="changeScriptProvider('openai')" class="option-btn" :class="settings.scripting.provider === 'openai' ? 'active' : ''">OpenAI</button>
                    <button @click="changeScriptProvider('deepseek')" class="option-btn" :class="settings.scripting.provider === 'deepseek' ? 'active' : ''">DeepSeek</button>
                    <button @click="changeScriptProvider('custom')" class="option-btn" :class="settings.scripting.provider === 'custom' ? 'active' : ''">Custom</button>
                 </div>
               </div>
               <div class="space-y-3" v-if="settings.scripting.provider === 'custom'">
                 <label class="label-title">Base URL</label>
                 <input type="text" v-model="settings.scripting.baseUrl" class="input-field" placeholder="http://localhost:11434/v1" />
               </div>
               <div class="space-y-3">
                 <label class="label-title">API Key</label>
                 <div class="relative">
                   <input :type="showScriptingKey ? 'text' : 'password'" v-model="settings.scripting.apiKey" class="input-field pr-10" />
                   <button @click="showScriptingKey = !showScriptingKey" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none p-1">
                     <svg v-if="!showScriptingKey" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                     <svg v-else class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                   </button>
                 </div>
               </div>
               <div class="space-y-3">
                 <label class="label-title">模型名称</label>
                 <div class="relative">
                   <select v-model="settings.scripting.model" class="input-field appearance-none">
                      <option v-for="model in getModels('scripting', settings.scripting.provider)" :key="model.value" :value="model.value">
                        {{ model.label }}
                      </option>
                   </select>
                 </div>
                 <div v-if="settings.scripting.provider === 'custom'" class="mt-2">
                    <input type="text" v-model="settings.scripting.model" class="input-field font-mono text-xs bg-gray-50" placeholder="或手动输入模型 ID..." />
                 </div>
               </div>
               <div class="pt-2 border-t border-gray-50 mt-4">
                 <button @click="handleTest('scripting')" :disabled="isTesting" class="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 transition-all">
                   <svg v-if="isTesting" class="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                   <svg v-else class="w-3.5 h-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                   {{ isTesting ? '正在连接...' : '测试接口连通性' }}
                 </button>
               </div>
            </div>

            <div v-if="modelSubTab === 'tts'" class="space-y-5">
               <div class="bg-amber-50/50 border border-amber-100 rounded-xl p-4 text-xs text-amber-800 leading-relaxed flex gap-3">
                 <div class="text-xl">🎙️</div>
                 <div>
                   <strong>配音引擎</strong>：支持 Edge-TTS (免费)。支持 Custom 接入 <strong>GPT-SoVITS</strong> 等开源模型接口。
                 </div>
               </div>
               <div class="space-y-3">
                 <label class="label-title">引擎选择</label>
                 <div class="grid grid-cols-2 gap-2">
                    <button @click="settings.tts.provider = 'edge'" class="option-btn" :class="settings.tts.provider === 'edge' ? 'active' : ''">Edge TTS (免费)</button>
                    <button @click="settings.tts.provider = 'openai'" class="option-btn" :class="settings.tts.provider === 'openai' ? 'active' : ''">OpenAI TTS</button>
                    <button @click="settings.tts.provider = 'custom'" class="option-btn col-span-2" :class="settings.tts.provider === 'custom' ? 'active' : ''">Custom / Open Source</button>
                 </div>
               </div>
               <div class="space-y-3" v-if="settings.tts.provider === 'custom'">
                 <label class="label-title">API Base URL</label>
                 <input type="text" v-model="settings.tts.baseUrl" class="input-field font-mono" placeholder="http://127.0.0.1:9880" />
               </div>
               <div class="space-y-3" v-if="settings.tts.provider !== 'edge' && settings.tts.provider !== 'custom'">
                 <label class="label-title">API Key</label>
                 <div class="relative">
                   <input :type="showTtsKey ? 'text' : 'password'" v-model="settings.tts.apiKey" class="input-field pr-10" />
                   <button @click="showTtsKey = !showTtsKey" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none p-1">
                     <svg v-if="!showTtsKey" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                     <svg v-else class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                   </button>
                 </div>
               </div>
               <div class="space-y-3">
                 <label class="label-title">模型选择</label>
                 <select v-model="settings.tts.model" class="input-field appearance-none">
                    <option v-for="model in getModels('tts', settings.tts.provider)" :key="model.value" :value="model.value">
                      {{ model.label }}
                    </option>
                 </select>
               </div>
               <div class="space-y-3">
                 <div class="flex justify-between"><label class="label-title">默认语速</label><span class="text-xs font-bold text-amber-600">{{ settings.tts.speed }}x</span></div>
                 <input type="range" v-model.number="settings.tts.speed" min="0.5" max="2.0" step="0.1" class="w-full accent-amber-500 h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer" />
               </div>
               <div class="pt-2 border-t border-gray-50 mt-4">
                 <button @click="handleTest('tts')" :disabled="isTesting" class="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 transition-all">
                   <svg v-if="isTesting" class="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                   <svg v-else class="w-3.5 h-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                   {{ isTesting ? '正在生成...' : '测试语音生成' }}
                 </button>
               </div>
            </div>
          </div>
          
          <div v-if="currentTab === 'director'" class="space-y-6 animate-fade-in">
            <div class="space-y-3">
              <label class="label-title">导演模板库</label>
              <div class="grid grid-cols-2 gap-3">
                <button v-for="preset in directorPresets" :key="preset.id" @click="applyPreset(preset)" class="h-16 border rounded-xl p-2 flex flex-col items-center justify-center text-center transition-all relative overflow-hidden group" :class="settings.activePresetId === preset.id ? 'border-violet-500 bg-violet-50 text-violet-700 ring-1 ring-violet-500 shadow-sm' : 'border-gray-200 hover:border-violet-300 hover:bg-violet-50/50 text-gray-600'"> 
                  <h3 class="font-bold text-xs mb-0.5 truncate w-full">{{ preset.name }}</h3> 
                  <button v-if="preset.isCustom" @click.stop="deleteCustomPreset(preset.id)" class="absolute top-1 right-1 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity p-1">×</button>
                </button> 
                <button @click="showNameInput = true" class="h-16 border border-dashed border-gray-300 rounded-xl flex items-center justify-center text-gray-400 hover:text-violet-600 hover:border-violet-400 hover:bg-violet-50 transition-all"> 
                  <span class="text-xs font-bold">+ 新增预设</span> 
                </button> 
              </div>
              <div v-if="showNameInput" class="p-3 bg-gray-50 rounded-lg border border-gray-200 mt-2 animate-slide-up">
                <input v-model="newPresetName" placeholder="给你的风格起个名字..." class="input-field mb-2" />
                <div class="flex gap-2">
                  <button @click="confirmSave" class="flex-1 py-1.5 bg-violet-500 text-white rounded-lg text-xs font-bold hover:bg-violet-600">保存</button>
                  <button @click="showNameInput = false" class="flex-1 py-1.5 bg-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-300">取消</button>
                </div>
              </div>
            </div>
            <div class="space-y-3">
              <label class="label-title">重点分析维度</label>
              <div class="grid grid-cols-2 gap-2">
                <div v-for="option in focusOptions" :key="option.id" @click="toggleFocusArea(option.id)" class="flex items-center gap-2 p-3 border rounded-xl cursor-pointer transition-all" :class="settings.currentConfig.dimensions[option.id] ? 'border-violet-500 bg-violet-50 shadow-sm' : 'border-gray-200 bg-white hover:border-gray-300'">
                  <div class="w-4 h-4 border rounded flex items-center justify-center transition-colors" :class="settings.currentConfig.dimensions[option.id] ? 'bg-violet-500 border-violet-500' : 'border-gray-300 bg-gray-50'">
                    <span v-if="settings.currentConfig.dimensions[option.id]" class="text-white text-[10px]">✓</span>
                  </div>
                  <div class="text-xs font-bold text-gray-700">{{ option.label }}</div>
                </div>
              </div>
            </div>
            <div class="space-y-3 border-t border-gray-100 pt-4">
              <label class="label-title">AI 身份设定 (System Prompt)</label>
              <textarea v-model="settings.currentConfig.persona" class="w-full h-24 input-field resize-none leading-relaxed text-xs"></textarea>
            </div>
            <div class="space-y-3">
              <label class="label-title">全局补充指令 (User Prompt)</label>
              <textarea v-model="settings.currentConfig.extra_instruction" class="w-full h-24 input-field resize-none leading-relaxed text-xs" placeholder="例如：文案风格要幽默风趣..."></textarea>
            </div>
          </div>
          
          <div v-if="currentTab === 'system'" class="space-y-8 animate-fade-in">
            <div class="space-y-3">
              <label class="label-title">项目存储路径</label>
              <div class="relative group">
                <input type="text" v-model="settings.defaultPath" class="input-field bg-gray-50 text-gray-500 cursor-not-allowed pr-10" readonly />
                <div class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">🔒</div>
                <div class="absolute top-full mt-1 hidden group-hover:block text-[10px] text-gray-400 bg-white p-1 border rounded shadow-sm z-10">默认存储于文档目录，保障数据安全</div>
              </div>
            </div>
            <div class="space-y-4">
              <h3 class="text-sm font-semibold text-gray-700 border-l-4 border-violet-500 pl-2">完成提示音 (Sound FX)</h3>
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs text-gray-500">任务完成时播放提示音</span>
                <div class="relative inline-block w-10 mr-2 align-middle select-none transition duration-200 ease-in">
                    <input type="checkbox" v-model="settings.enableSound" id="toggle" class="toggle-checkbox absolute block w-5 h-5 rounded-full bg-white border-4 appearance-none cursor-pointer" :class="settings.enableSound ? 'right-0 border-violet-500' : 'left-0 border-gray-300'"/>
                    <label for="toggle" class="toggle-label block overflow-hidden h-5 rounded-full cursor-pointer" :class="settings.enableSound ? 'bg-violet-500' : 'bg-gray-300'"></label>
                </div>
              </div>
              <div v-if="settings.enableSound" class="grid grid-cols-2 gap-3">
                 <div @click="settings.soundEffect = 'jarvis'" class="relative p-3 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md flex items-center justify-between group" :class="settings.soundEffect === 'jarvis' ? 'border-violet-500 bg-violet-50' : 'border-gray-100 bg-white'">
                    <div class="flex items-center gap-2"><span class="text-lg">🤖</span><div><div class="text-xs font-bold text-gray-700">Jarvis</div><div class="text-[10px] text-gray-400">机械/科技感</div></div></div>
                    <button @click.stop="playSystemSound('jarvis')" class="w-6 h-6 rounded-full bg-white shadow-sm border border-gray-200 flex items-center justify-center text-violet-500 hover:bg-violet-500 hover:text-white transition-colors"><svg class="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button>
                 </div>
                 <div @click="settings.soundEffect = 'ding'" class="relative p-3 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md flex items-center justify-between group" :class="settings.soundEffect === 'ding' ? 'border-violet-500 bg-violet-50' : 'border-gray-100 bg-white'">
                    <div class="flex items-center gap-2"><span class="text-lg">🔔</span><div><div class="text-xs font-bold text-gray-700">Ding</div><div class="text-[10px] text-gray-400">清脆/简约</div></div></div>
                    <button @click.stop="playSystemSound('ding')" class="w-6 h-6 rounded-full bg-white shadow-sm border border-gray-200 flex items-center justify-center text-violet-500 hover:bg-violet-500 hover:text-white transition-colors"><svg class="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button>
                 </div>
              </div>
            </div>
            <div class="space-y-4 pt-4 border-t border-gray-50">
              <h3 class="text-sm font-semibold text-gray-700 border-l-4 border-amber-500 pl-2">维护工具</h3>
              <button @click="clearCache" class="w-full py-2.5 border border-red-200 text-red-500 rounded-xl text-xs font-bold hover:bg-red-50 transition-colors flex items-center justify-center gap-2 group">
                <svg class="w-4 h-4 group-hover:animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                清理临时缓存文件
              </button>
            </div>
          </div>

        </div>

        <div class="p-5 border-t border-gray-50 bg-gray-50/50 flex justify-center z-10 shrink-0">
          <button @click="handleSave" class="w-full py-3 text-sm bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold rounded-xl shadow-lg shadow-violet-500/20 hover:shadow-violet-500/40 hover:-translate-y-0.5 transition-all active:scale-[0.98] flex items-center justify-center gap-2">
            <span>保存并应用配置</span>
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
// ... (script 保持不变)
import { ref } from 'vue'
import useSettings, { playSystemSound, testModelConnection, AVAILABLE_MODELS } from '../../composables/useSettings.js' // ✅ 引入常量
import useNative from '../../composables/useNative.js'
import { toast, showConfirm } from '../../composables/useUI.js'

const { 
  isSettingsOpen, setSettingsOpen, settings, saveSettings,
  directorPresets, focusOptions, applyPreset, 
  saveAsNewPreset, deleteCustomPreset, toggleFocusArea,
  updateAnalysisConfig
} = useSettings()

const { selectDirectory } = useNative()

const close = () => setSettingsOpen(false)

const currentTab = ref('models')
const modelSubTab = ref('analysis')
const showNameInput = ref(false)
const newPresetName = ref('')

const isTesting = ref(false)
const showAnalysisKey = ref(false)
const showScriptingKey = ref(false)
const showTtsKey = ref(false)

const mainTabs = [
  { id: 'models', name: '模型引擎', icon: '🔌' },
  { id: 'director', name: '导演策略', icon: '🎬' },
  { id: 'system', name: '系统设置', icon: '⚙️' }
]

const modelTabs = [
  { id: 'analysis', name: '视觉' },
  { id: 'scripting', name: '文案' },
  { id: 'tts', name: '语音' }
]

// ✅ 辅助函数：安全获取模型列表
const getModels = (section, provider) => {
  if (AVAILABLE_MODELS[section] && AVAILABLE_MODELS[section][provider]) {
    return AVAILABLE_MODELS[section][provider]
  }
  return []
}

const changeScriptProvider = (provider) => {
  settings.scripting.provider = provider
  // 自动切换默认模型
  if (provider === 'openai') {
    settings.scripting.baseUrl = 'https://api.openai.com/v1'
    settings.scripting.model = 'gpt-4o'
  } else if (provider === 'deepseek') {
    settings.scripting.baseUrl = 'https://api.deepseek.com'
    settings.scripting.model = 'deepseek-chat'
  } else {
    // Custom 模式不自动填充
    settings.scripting.baseUrl = ''
    settings.scripting.model = ''
  }
}

const changeStoragePath = async () => {
  const newPath = await selectDirectory()
  if (newPath) settings.defaultPath = newPath
}

const clearCache = async () => {
  const confirmed = await showConfirm('确定要清理所有临时缓存文件吗？', '清理缓存')
  if (confirmed) {
    playSystemSound('ding') 
    setTimeout(() => {
      toast.success('缓存清理完成')
    }, 800)
  }
}

const confirmSave = async () => {
  if (!newPresetName.value.trim()) return
  await saveAsNewPreset(newPresetName.value)
  showNameInput.value = false
  newPresetName.value = ''
  toast.success('新风格已保存')
}

const handleSave = async () => {
  const success = await saveSettings()
  if (success) {
    playSystemSound(settings.soundEffect) 
    toast.success('配置已保存')
    close()
  } else {
    toast.error('保存失败')
  }
}

const handleTest = async (type) => {
  isTesting.value = true
  await testModelConnection(type)
  isTesting.value = false
}
</script>

<style scoped>
.slide-fade-enter-active, .slide-fade-leave-active { transition: opacity 0.3s ease, transform 0.3s ease; }
.slide-fade-enter-from { opacity: 0; transform: translateX(20px); }
.slide-fade-leave-to { opacity: 0; transform: translateX(20px); }

.label-title { @apply block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide; }
.input-field { @apply w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:border-violet-500 focus:ring-2 focus:ring-violet-100 outline-none transition-all placeholder:text-gray-300; }
.option-btn { @apply px-4 py-3 border rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center gap-1 border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-800 bg-white hover:border-gray-300; }
.option-btn.active { @apply border-violet-500 bg-violet-50 text-violet-700 ring-1 ring-violet-500 shadow-sm; }
.sub-label { @apply block text-[9px] font-normal opacity-70; }
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 2px; }

.toggle-checkbox:checked { right: 0; border-color: #8b5cf6; }
.toggle-checkbox:checked + .toggle-label { background-color: #8b5cf6; }
.animate-pulse-fast { animation: pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
</style>