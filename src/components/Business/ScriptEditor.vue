<template>
  <div class="flex flex-col h-full bg-slate-100 relative overflow-hidden font-sans gap-2 p-2">
    
    <div class="h-14 bg-white rounded-xl border border-white/60 shadow-sm flex items-center justify-between px-4 shrink-0 z-20">
      <div class="flex items-center gap-3">
        <div class="relative group/switcher">
          <button class="flex items-center gap-2.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg hover:border-indigo-300 hover:bg-white hover:text-indigo-600 transition-all text-xs font-bold text-slate-700 shadow-sm">
            <div class="w-6 h-6 rounded bg-indigo-100 text-indigo-600 flex items-center justify-center">
               <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
            </div>
            <span class="max-w-[120px] truncate">{{ selectedVideo ? selectedVideo.name : '选择素材' }}</span>
            <svg class="w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" /></svg>
          </button>
          <div class="absolute top-full left-0 mt-2 w-64 bg-white border border-gray-100 rounded-xl shadow-xl opacity-0 invisible group-hover/switcher:opacity-100 group-hover/switcher:visible transition-all duration-200 z-50 transform origin-top-left p-1.5">
              <button 
                v-for="video in projectVideos" 
                :key="video.id"
                @click="handleSwitchVideo(video.id)"
                class="w-full text-left px-3 py-2.5 hover:bg-indigo-50 rounded-lg transition-colors flex items-center gap-3"
                :class="(selectedVideo && selectedVideo.id === video.id) ? 'bg-indigo-50/60 text-indigo-700' : 'text-gray-600'"
              >
                <div class="w-8 h-8 rounded bg-gray-200 shrink-0 overflow-hidden relative">
                   <img v-if="video.thumbnail" :src="video.thumbnail" class="w-full h-full object-cover">
                   <div v-else class="w-full h-full bg-gray-300 flex items-center justify-center text-[10px]">N/A</div>
                </div>
                <div class="flex-1 min-w-0">
                   <div class="text-xs font-bold truncate">{{ video.name }}</div>
                   <div class="text-[10px] text-gray-400 font-mono">{{ formatTime(video.duration) }}</div>
                </div>
              </button>
              <div v-if="projectVideos.length === 0" class="px-3 py-4 text-center text-xs text-gray-400">暂无素材，请先在分析页导入</div>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200/60">
        <button class="flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-white hover:shadow-sm transition-all text-xs font-bold text-slate-600 hover:text-indigo-600 group relative">
           <span class="text-indigo-500">🎭</span>
           <span>风格: {{ currentStyle }}</span>
           <div class="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-32 bg-white border border-gray-100 rounded-xl shadow-xl opacity-0 invisible group-focus-within:opacity-100 group-focus-within:visible transition-all z-50 p-1">
              <div v-for="style in ['悬疑解说', '激情燃向', '情感治愈', '幽默吐槽']" :key="style" @click="currentStyle = style" class="px-3 py-2 text-xs hover:bg-indigo-50 rounded text-center cursor-pointer text-gray-700 font-medium">{{ style }}</div>
           </div>
        </button>
        <div class="w-px h-4 bg-slate-300"></div>
        <button @click="showVoiceModal = true" class="flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-white hover:shadow-sm transition-all text-xs font-bold text-slate-600 hover:text-indigo-600">
           <span class="text-indigo-500">🎙️</span>
           <span>{{ currentVoice.name }}</span>
        </button>
        <div class="w-px h-4 bg-slate-300"></div>
        <button @click="showMusicModal = true" class="flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-white hover:shadow-sm transition-all text-xs font-bold text-slate-600 hover:text-indigo-600">
           <span class="text-amber-500">🎵</span>
           <span>配乐库</span>
        </button>
        <div class="w-px h-4 bg-slate-300"></div>
        <button @click="handleAiPolish" :disabled="isGenerating" class="flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-white hover:shadow-sm transition-all text-xs font-bold text-slate-600 hover:text-violet-600 disabled:opacity-50">
           <span v-if="!isGenerating" class="text-violet-500">✨</span>
           <svg v-else class="w-3 h-3 animate-spin text-violet-500" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
           <span>{{ isGenerating ? '生成中...' : 'AI 润色' }}</span>
        </button>
      </div>
      
      <div class="flex items-center gap-4">
        <div class="flex items-center gap-2">
           <div class="w-2 h-2 rounded-full" :class="saveStatus === 'saved' ? 'bg-emerald-400' : 'bg-amber-500 animate-pulse'"></div>
           <span class="text-[10px] font-medium transition-colors" :class="saveStatus === 'saved' ? 'text-gray-400' : 'text-amber-600'">
             {{ saveStatus === 'saved' ? '已自动保存' : '保存中...' }}
           </span>
        </div>
        <button class="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2 rounded-lg shadow-md shadow-indigo-200 hover:shadow-indigo-300 transition-all active:scale-95 flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
          导出成片
        </button>
      </div>
    </div>

    <div class="flex-1 flex overflow-hidden relative gap-2">
      <div class="w-[500px] bg-white rounded-xl border border-white/60 shadow-sm flex flex-col z-10 overflow-hidden">
        <div class="p-4 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
          <h4 class="text-xs font-extrabold text-gray-500 uppercase tracking-wider flex items-center gap-2">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            分场剧本 (SCRIPT)
          </h4>
        </div>

        <div class="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6 relative">
          
          <div v-if="scenes.length === 0" class="absolute inset-0 flex flex-col items-center justify-center bg-white z-10 p-8">
             <div class="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mb-4 text-3xl animate-bounce">🤖</div>
             <h3 class="text-sm font-bold text-gray-800 mb-1">准备生成剧本</h3>
             <p class="text-xs text-gray-400 mb-6 text-center max-w-[200px]">AI 将根据视觉分析结果，为您创作分场解说。</p>
              
             <div class="w-full max-w-[280px] bg-gray-50 p-4 rounded-xl border border-gray-100 mb-6">
                <div class="flex justify-between text-xs font-bold text-gray-700 mb-2">
                   <span>预计时长</span>
                   <span class="text-indigo-600">{{ targetDuration }} 分钟</span>
                </div>
                <input type="range" v-model.number="targetDuration" min="1" max="10" step="0.5" class="w-full accent-indigo-500 h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer mb-2" />
                <div class="flex justify-between text-[10px] text-gray-400">
                   <span>短解说 (1m)</span>
                   <span>深度拉片 (10m)</span>
                </div>
                <div class="mt-3 pt-3 border-t border-gray-200 text-center">
                   <span class="text-[10px] text-gray-500">预计生成字数：</span>
                   <span class="text-xs font-bold text-gray-800">约 {{ Math.floor(targetDuration * 240) }} 字</span>
                </div>
             </div>

             <button @click="generateScript" :disabled="isGenerating" class="w-full max-w-[280px] py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-indigo-200 transition-all active:scale-95 flex items-center justify-center gap-2">
                <svg v-if="isGenerating" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                {{ isGenerating ? '正在创作中...' : '✨ 开始生成' }}
             </button>
          </div>

          <div v-for="(scene, index) in scenes" :key="scene.id" 
               class="group relative pl-5 border-l-[3px] transition-all duration-300 hover:pl-6 cursor-pointer"
               :class="activeSceneId === scene.id ? 'border-indigo-500' : 'border-gray-200 hover:border-indigo-300'"
               @click="handleSceneClick(scene)">
            
            <div class="absolute left-[-8px] top-1 w-4 h-4 rounded-full border-[3px] border-white shadow-sm z-10 transition-all duration-300 flex items-center justify-center"
                 :class="activeSceneId === scene.id ? 'bg-indigo-500 scale-110' : 'bg-gray-300'">
            </div>

            <div class="relative group">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-extrabold text-gray-400 uppercase tracking-wider">SCENE {{ index + 1 }} · {{ scene.duration.toFixed(1) }}s</span>
              </div>

              <h3 class="text-base font-bold text-gray-800 mb-2">{{ scene.title }}</h3>
              
              <!-- 新增：视觉焦点 -->
              <div v-if="scene.visual_focus" class="flex items-center gap-1.5 mb-2 text-xs text-indigo-600 font-medium bg-indigo-50/50 px-2 py-1 rounded border border-indigo-100">
                <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 15a3 3 0 100-6 3 3 0 000 6z"/><path fill-rule="evenodd" d="M1.323 11.447C2.811 6.976 7.028 3.75 12.001 3.75c4.97 0 9.185 3.223 10.675 7.69.12.362.12.752 0 1.113-1.487 4.471-5.705 7.697-10.677 7.697-4.97 0-9.186-3.223-10.675-7.69a1.762 1.762 0 010-1.113zM17.25 12a5.25 5.25 0 11-10.5 0 5.25 5.25 0 0110.5 0z" clip-rule="evenodd"/></svg>
                视觉焦点：{{ scene.visual_focus }}
              </div>

              <div 
                contenteditable="true" 
                class="text-sm leading-7 text-gray-600 outline-none p-2 -ml-2 rounded-lg transition-colors border border-transparent focus:bg-white focus:border-indigo-100 focus:shadow-sm focus:text-gray-900"
                :class="activeSceneId === scene.id ? 'bg-indigo-50/30 text-gray-900' : 'hover:bg-gray-50'"
                @input="handleScriptInput(scene, $event)"
              >
                {{ scene.script }}
              </div>
              
              <div class="mt-3 flex items-center gap-2 flex-wrap">
                 <!-- 新增：BGM 音量建议 -->
                 <div v-if="scene.bgm_volume" class="flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                   <svg class="w-3 h-3 text-blue-500" fill="currentColor" viewBox="0 0 24 24"><path d="M14.667 0v2.001c3.732 0 6.797 3.055 6.797 6.788 0 3.732-3.065 6.788-6.797 6.788v2.001c5.518 0 10.001-4.48 10.001-10.001 0-5.52-4.483-10.001-10.001-10.001zm-10 0v2.001c3.732 0 6.797 3.055 6.797 6.788C11.464 12.945 8.4 16 4.667 16v2.001c5.518 0 10.001-4.48 10.001-10.001 0-5.52-4.483-10.001-10.001-10.001z"/><path d="M9.334 0v10h-2V0h2zm-5.333 0v10h-2V0h2z"/></svg>
                   BGM: {{ scene.bgm_volume }}
                 </div>
                 
                 <!-- 新增：配音情绪 -->
                 <div v-if="scene.voice_mood" class="flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-100">
                   <svg class="w-3 h-3 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                   情绪: {{ scene.voice_mood }}
                 </div>
                 
                 <!-- 新增：配音语速 -->
                 <div v-if="scene.voice_speed" class="flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-bold bg-green-50 text-green-700 border border-green-100">
                   <svg class="w-3 h-3 text-green-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 4V2.21c0-.45-.54-.67-.85-.35l-2.8 2.79c-.2.2-.2.51 0 .71l2.8 2.79c.31.31.85.09.85-.36V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C20.54 15.36 21 13.7 21 12c0-4.97-4.03-9-9-9zm-6 8c0-1.01.25-1.97.7-2.8L4.24 7.74C3.46 8.64 3 10.3 3 12c0 4.97 4.03 9 9 9v1.79c0 .45.54.67.85.35l2.8-2.79c.2-.2.2-.51 0-.71l-2.8-2.79c-.31-.31-.85-.09-.85.36V18c-3.31 0-6-2.69-6-6z"/></svg>
                   语速: {{ scene.voice_speed }}
                 </div>
                 
                 <!-- 原有：选择配乐按钮 -->
                 <button 
                   @click.stop="openMusicModalForScene(scene)"
                   class="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100 hover:bg-amber-100 hover:border-amber-200 transition-all group/music"
                 >
                   <svg class="w-3 h-3 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>
                   {{ scene.bgm_mood || '选择配乐' }}
                   <span class="opacity-0 group-hover/music:opacity-100 ml-1 text-amber-400">▼</span>
                 </button>
              </div>
              
              <!-- 新增：导演思路悬停显示 -->
              <div v-if="scene.reasoning" class="absolute -bottom-full left-0 right-0 mb-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-20">
                <div class="bg-gray-900 text-white text-xs p-3 rounded-lg shadow-lg border border-white/10 max-w-full">
                  <div class="flex items-start gap-2">
                    <span class="text-yellow-400 mt-0.5">💡</span>
                    <span>{{ scene.reasoning }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div v-if="scenes.length > 0" class="py-4 text-center">
            <button class="w-full py-2 border-2 border-dashed border-gray-200 rounded-lg text-xs font-bold text-gray-400 hover:border-indigo-300 hover:text-indigo-500 hover:bg-indigo-50/10 transition-all">
              + 追加一段解说
            </button>
          </div>
        </div>
      </div>

      <div class="flex-1 bg-white rounded-xl border border-white/60 shadow-sm overflow-hidden flex flex-col min-w-0 relative">
        <div class="flex-1 bg-black relative group/player">
          <div class="absolute top-4 left-4 z-20 px-3 py-1 bg-black/60 backdrop-blur rounded-full border border-white/10 text-[10px] text-white/80 font-mono opacity-0 group-hover/player:opacity-100 transition-opacity pointer-events-none">
             PREVIEW MONITOR
          </div>
          <VideoPlayer 
            ref="playerRef"
            :videoSrc="videoSrc"
            :currentTime="currentTime"
            :muted="true" 
            @time-update="onTimeUpdate"
          />
          <div v-if="isPlayingTTS" class="absolute top-4 right-4 z-20 flex items-center gap-2 bg-black/60 backdrop-blur px-3 py-1 rounded-full border border-white/10 shadow-lg animate-fade-in">
             <div class="flex gap-0.5 h-3 items-end">
                <div class="w-0.5 bg-green-400 animate-pulse h-2"></div>
                <div class="w-0.5 bg-green-400 animate-pulse h-3"></div>
                <div class="w-0.5 bg-green-400 animate-pulse h-1"></div>
             </div>
             <span class="text-[10px] text-white font-bold">正在播放: {{ currentVoice.name }}</span>
          </div>
          <div class="absolute bottom-12 left-0 right-0 text-center pointer-events-none z-20 px-12">
             <span v-if="currentSubtitle" class="inline-block bg-black/70 backdrop-blur-md text-white text-lg font-bold px-6 py-2 rounded-xl shadow-2xl border border-white/10 leading-relaxed transition-all duration-300 transform translate-y-0 opacity-100">
               {{ currentSubtitle }}
             </span>
          </div>
        </div>
      </div>
    </div>

    <div class="h-48 bg-white rounded-xl border border-white/60 shadow-sm shrink-0 flex flex-col z-30 relative overflow-hidden">
      <div class="h-9 border-b border-gray-100 flex items-center px-4 justify-between bg-gray-50/50">
        <span class="text-[10px] font-extrabold text-gray-500 uppercase tracking-widest flex items-center gap-2">
          <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
          TIMELINE
        </span>
        <div class="text-xs font-mono font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded border border-gray-200">{{ formatTime(currentTime) }}</div>
      </div>
      
      <div class="flex-1 p-3 space-y-2 overflow-hidden relative bg-white">
         <div class="h-8 bg-indigo-50 rounded border border-indigo-100 flex items-center px-3 relative overflow-hidden group shadow-sm">
            <div class="w-24 shrink-0 text-[10px] font-extrabold text-indigo-700 z-10 sticky left-0 tracking-wide">视频画面</div>
            <div class="flex-1 h-full flex opacity-80">
               <div v-for="n in 8" :key="n" class="flex-1 border-r border-white/40 bg-indigo-200/50 first:rounded-l last:rounded-r"></div>
            </div>
         </div>
         <div class="h-8 bg-purple-50 rounded border border-purple-100 flex items-center px-3 relative overflow-hidden group shadow-sm">
            <div class="w-24 shrink-0 text-[10px] font-extrabold text-purple-700 z-10 sticky left-0 tracking-wide">解说配音</div>
            <div class="absolute inset-0 flex items-center justify-center opacity-60 gap-0.5 pl-24">
               <div v-for="n in 120" :key="n" class="w-1 bg-purple-500 rounded-full transition-all duration-300" :style="{height: Math.random() * 80 + 20 + '%'}"></div>
            </div>
         </div>
         <div class="h-10 bg-amber-50 rounded border border-amber-100 flex items-center px-3 relative overflow-hidden group shadow-sm transition-all"
              :class="autoDuckingEnabled ? 'bg-amber-50' : 'bg-gray-50 opacity-80'">
            <div class="w-24 shrink-0 flex flex-col justify-center z-20 sticky left-0">
               <span class="text-[10px] font-extrabold text-amber-800 tracking-wide">背景音乐</span>
               <button @click.stop="toggleAutoDucking" class="flex items-center gap-1.5 cursor-pointer mt-0.5 hover:bg-white/50 px-1.5 py-0.5 rounded transition-colors border border-transparent hover:border-amber-200">
                  <div class="w-2.5 h-2.5 rounded-full border border-black/10 transition-colors shadow-sm" :class="autoDuckingEnabled ? 'bg-emerald-500' : 'bg-gray-300'"></div>
                  <span class="text-[8px] font-bold" :class="autoDuckingEnabled ? 'text-emerald-600' : 'text-gray-400'">闪避 {{ autoDuckingEnabled ? 'ON' : 'OFF' }}</span>
               </button>
            </div>
            <svg class="absolute inset-0 w-full h-full pointer-events-none pl-24 transition-all duration-500" :class="autoDuckingEnabled ? 'text-amber-400' : 'text-gray-300'" preserveAspectRatio="none">
               <defs><linearGradient id="bgmGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="currentColor" stop-opacity="0.4"/><stop offset="100%" stop-color="currentColor" stop-opacity="0.1"/></linearGradient></defs>
               <path v-if="autoDuckingEnabled" d="M0,0 L100,0 L120,20 L300,20 L320,0 L600,0 L620,20 L800,20 L820,0 L1200,0 V40 H0 Z" fill="url(#bgmGradient)" />
               <path v-if="autoDuckingEnabled" d="M0,5 L100,5 L120,25 L300,25 L320,5 L600,5 L620,25 L800,25 L820,5 L1200,5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
               <path v-if="!autoDuckingEnabled" d="M0,0 L1200,0 V40 H0 Z" fill="url(#bgmGradient)" />
               <path v-if="!autoDuckingEnabled" d="M0,5 L1200,5" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
         </div>
         <div class="absolute top-0 bottom-0 w-0.5 bg-red-600 z-20 pointer-events-none transition-all duration-100 ease-linear shadow-[0_0_8px_rgba(220,38,38,0.6)]" :style="{ left: (currentTime / 20) * 100 + 'px' }"> 
            <div class="w-3 h-3 bg-red-600 rounded-full absolute -top-1.5 -left-[5px] shadow-sm border-2 border-white"></div>
         </div>
      </div>
    </div>

    <Transition name="fade">
      <div v-if="showVoiceModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" @click.self="showVoiceModal = false">
        <div class="bg-white rounded-2xl shadow-2xl w-[500px] border border-gray-100 overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <h3 class="font-bold text-gray-800">选择解说配音 (Cast Voice)</h3>
            <button @click="showVoiceModal = false" class="text-gray-400 hover:text-gray-600">✕</button>
          </div>
          <div class="p-6 grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto custom-scrollbar">
            <div v-for="voice in voiceOptions" :key="voice.id" @click="selectVoice(voice)" class="flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md" :class="currentVoice.id === voice.id ? 'border-indigo-500 bg-indigo-50' : 'border-transparent bg-gray-50 hover:bg-white hover:border-gray-200'">
              <div class="w-10 h-10 rounded-full flex items-center justify-center text-lg shadow-sm" :class="currentVoice.id === voice.id ? 'bg-indigo-500 text-white' : 'bg-white text-gray-600'">{{ voice.avatar }}</div>
              <div class="flex-1"><div class="font-bold text-sm text-gray-800">{{ voice.name }}</div><div class="text-[10px] text-gray-500">{{ voice.tag }}</div></div>
              <div v-if="currentVoice.id === voice.id" class="text-indigo-600">✔</div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="fade">
      <div v-if="showMusicModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" @click.self="showMusicModal = false">
        <div class="bg-white rounded-2xl shadow-2xl w-[600px] border border-gray-100 overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <h3 class="font-bold text-gray-800">选择背景音乐</h3>
            <button @click="showMusicModal = false" class="text-gray-400 hover:text-gray-600">✕</button>
          </div>
          <div class="max-h-[400px] overflow-y-auto custom-scrollbar">
            <div v-for="music in musicOptions" :key="music.id" class="flex items-center justify-between p-4 hover:bg-gray-50 border-b border-gray-50 last:border-0 group">
              <div class="flex items-center gap-4">
                <button class="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-colors">▶</button>
                <div><div class="font-bold text-sm text-gray-800">{{ music.name }}</div><div class="text-[10px] text-gray-400">{{ music.mood }} · {{ music.duration }}</div></div>
              </div>
              <button @click="selectMusic(music)" class="px-4 py-1.5 text-xs font-bold border border-gray-200 rounded-lg hover:bg-indigo-600 hover:text-white hover:border-transparent transition-all text-gray-600">使用</button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import VideoPlayer from './VideoPlayer.vue'
import { selectedVideo, selectVideo, convertToAbsolutePath, currentProject, updateProjectData } from '../../composables/useProject.js'
import { settings, playSystemSound } from '../../composables/useSettings.js'
import { formatTime } from '../../utils/time.js'
import { toast } from '../../composables/useUI.js'

const playerRef = ref(null)
const currentTime = ref(0)
const saveStatus = ref('saved')
const isGenerating = ref(false)
let saveTimer = null

// --- 状态控制 ---
const showVoiceModal = ref(false)
const showMusicModal = ref(false)
const editingSceneMusic = ref(null)
const isPlayingTTS = ref(false)
const autoDuckingEnabled = ref(true)
const currentStyle = ref('悬疑解说')

// --- 新增：目标时长状态 ---
const targetDuration = ref(3.0) // 默认 3 分钟

// --- 数据源 (从 Project 获取) ---
const scenes = computed(() => {
  if (selectedVideo.value && selectedVideo.value.script_scenes) {
    return selectedVideo.value.script_scenes
  }
  return [] // 如果没有生成过，返回空数组，触发“一键生成”按钮
})

// --- 模拟数据 (资源库) ---
const voiceOptions = [
  { id: 'yunxi', name: '云希', avatar: '👨‍💼', tag: '男声 · 深沉 · 电影解说' },
  { id: 'xiaoxiao', name: '晓晓', avatar: '👩‍💼', tag: '女声 · 活泼 · 亲切' },
  { id: 'guangbo', name: '云扬', avatar: '🎙️', tag: '男声 · 播音腔 · 新闻' },
  { id: 'dalong', name: '大龙', avatar: '😠', tag: '男声 · 东北话 · 搞笑' },
]
const currentVoice = ref(voiceOptions[0])

const musicOptions = [
  { id: 'm1', name: 'Dark Tension', mood: '悬疑', duration: '02:30' },
  { id: 'm2', name: 'Chase Action', mood: '紧张', duration: '01:45' },
  { id: 'm3', name: 'Happy Morning', mood: '快乐', duration: '03:10' },
  { id: 'm4', name: 'Epic Battle', mood: '史诗', duration: '04:00' },
  { id: 'm5', name: 'Sad Memories', mood: '悲伤', duration: '02:15' },
]

const activeSceneId = ref(null)
const videoSrc = computed(() => selectedVideo.value ? convertToAbsolutePath(selectedVideo.value.path) : '')

const projectVideos = computed(() => {
  if (currentProject.value && Array.isArray(currentProject.value.videoList)) {
    return currentProject.value.videoList
  }
  return []
})

// --- 交互逻辑 ---

const handleSwitchVideo = async (videoId) => { await selectVideo(videoId) }

const currentSubtitle = computed(() => {
  const scene = scenes.value.find(s => currentTime.value >= s.start_time && currentTime.value < s.end_time)
  return scene ? scene.script : ''
})

const handleSceneClick = (scene) => {
  activeSceneId.value = scene.id
  playerRef.value?.seek(scene.start_time)
}

const onTimeUpdate = (time) => {
  currentTime.value = time
  const scene = scenes.value.find(s => time >= s.start_time && time < s.end_time)
  if (scene) activeSceneId.value = scene.id
}

const handleScriptInput = (scene, event) => {
  scene.script = event.target.innerText
  saveToProject()
}

// ✅ 核心：保存数据到 Project
const saveToProject = () => {
  saveStatus.value = 'saving'
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    if (selectedVideo.value) {
      selectedVideo.value.script_scenes = scenes.value
      // 触发持久化保存 (Project.json)
      updateProjectData('updated_at', new Date().toISOString()) 
      saveStatus.value = 'saved'
    }
  }, 1000)
}

// ✅ 核心：调用后端生成剧本
const generateScript = async () => {
  if (!selectedVideo.value || !selectedVideo.value.analysis_result) {
    toast.error('请先在分析页面完成视频分析')
    return
  }
  
  isGenerating.value = true
  toast.info(`AI 正在构思 ${targetDuration.value} 分钟的剧本...`)
  
  try {
    const backend = settings.backendUrl || 'http://127.0.0.1:8000'
    const response = await fetch(`${backend}/api/script/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        video_id: selectedVideo.value.id,
        // ✅ 传入多模态数据
        visual_timeline: selectedVideo.value.analysis_result.visual.timeline,
        audio_transcript: selectedVideo.value.analysis_result.audio.transcript,
        bgm_info: selectedVideo.value.analysis_result.audio.bgm_analysis,
        config: settings.scripting, // 传入文案模型配置
        custom_prompt: `风格要求：${currentStyle.value}。${settings.currentConfig.extra_instruction}`,
        target_duration: targetDuration // ✅ 传参
      })
    })
    
    const json = await response.json()
    if (json.success && json.data) {
      selectedVideo.value.script_scenes = json.data
      saveToProject()
      playSystemSound('ding')
      toast.success('剧本生成完成！')
    } else {
      throw new Error(json.error || '生成失败')
    }
  } catch (e) {
    console.error(e)
    toast.error(`生成失败: ${e.message}`)
  } finally {
    isGenerating.value = false
  }
}

// ✅ AI 润色 (单句/全局)
const handleAiPolish = () => {
  if (activeSceneId.value) {
    toast.info('正在润色当前选中段落...')
    // TODO: 调用 /api/polish 接口润色单句
  } else {
    generateScript() // 如果没选中，默认重新生成全篇? 或者弹窗询问
  }
}

const selectVoice = (voice) => {
  currentVoice.value = voice
  showVoiceModal.value = false
  toast.success(`已切换配音为：${voice.name}`)
}

const openMusicModalForScene = (scene) => {
  editingSceneMusic.value = scene
  showMusicModal.value = true
}

const selectMusic = (music) => {
  if (editingSceneMusic.value) {
    editingSceneMusic.value.bgm_mood = music.name // 更新数据模型
    saveToProject()
    toast.success(`场景配乐已更新为: ${music.name}`)
  }
  showMusicModal.value = false
  editingSceneMusic.value = null
}

const toggleAutoDucking = () => {
  autoDuckingEnabled.value = !autoDuckingEnabled.value
  toast.info(autoDuckingEnabled.value ? '自动闪避已开启' : '自动闪避已关闭')
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 5px; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>