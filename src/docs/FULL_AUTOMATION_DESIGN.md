# 🚀 全自动化视频解说生成系统 (Auto-Narrator Studio) 2.0 设计书

## 1. 核心理念 (Core Concept)
从“辅助分析工具”转型为**“全自动创作者”**。
系统不仅要“看懂”视频，还要“听懂”台词，然后像导演一样“重组”素材，写出文案，最后自动配音、配乐、混音，生成最终成片。

**核心流程：**
1.  **解构 (Deconstruct)**：视频 -> 画面流 (Visual) + 台词流 (Transcript) + 纯净背景音 (Accompaniment)。
2.  **重构 (Reconstruct)**：基于用户提示词（如“悬疑风格”），将碎片重组为“场景 (Scenes)”，生成解说文案。
3.  **合成 (Synthesis)**：TTS配音 + 智能选曲 + 自动闪避混音 -> 最终视频。

---

## 2. 系统架构设计 (Architecture)

### 后端架构 (Python/FastAPI)
将单体接口拆分为**微服务流水线**：

| 模块名称 | API 路由 | 核心技术栈 | 功能描述 |
| :--- | :--- | :--- | :--- |
| **视觉引擎** (Visual Engine) | `POST /api/analyze/visual` | **OpenCV**, **HSV差分** | 智能镜头分割、关键帧提取、画面内容识别。 |
| **听觉引擎** (Audio Engine) | `POST /api/analyze/audio` | **Demucs** (人声分离), **Whisper** (ASR) | 分离人声/背景音，提取带时间戳的台词字幕。 |
| **导演大脑** (Director Core) | `POST /api/generate/script` | **LLM (GPT-4o/Gemini)** | 对齐视听时间轴，聚类分镜为场景，生成解说文案和BGM策略。 |
| **混音工坊** (Audio Lab) | `POST /api/render/mix` | **Edge-TTS**, **FFmpeg** (Side-chain) | 生成AI配音，根据情感标签匹配BGM，执行自动闪避混音。 |

### 前端架构 (Vue3 + Electron)
重构 UI，从“平铺列表”转变为“剧本工作台”。

* **数据层 (Store)**：新增 `script_data` (包含场景、文案、配乐配置)，不再只依赖 `video_timeline`。
* **组件层**：新增 `ScriptEditor.vue` 替换/升级 `Storyboard.vue`。

---

## 3. 详细功能描述与实现方案

### A. 多模态输入处理 (Input Processing)
**目标**：把视频拆解得干干净净。

* **人声/背景分离**：
    * *方案*：上传视频后，后台自动调用 `Demucs`。
    * *产物*：`vocals.wav` (纯人声) 和 `no_vocals.wav` (纯背景音)。`no_vocals` 可作为保留素材备用。
* **精准台词提取**：
    * *方案*：将 `vocals.wav` 喂给 `Whisper`。由于没有背景杂音干扰，Whisper 的准确率会极大提升。
    * *产物*：`transcript.json` (含 start, end, text)。

### B. 智能剧本生成 (Smart Scripting)
**目标**：将 1000+ 个碎镜头转化为 20-30 个有意义的“情节块”。

* **视听对齐算法**：
    * 后端将 `Visual Shots` (画面) 和 `Audio Transcript` (台词) 按时间轴合并。
* **LLM 聚类指令**：
    * Prompt: *"请将以下 500 个镜头和对应台词，根据叙事逻辑合并为 20 个关键场景。每个场景需包含：摘要、起止时间、推荐BGM情绪、以及解说文案。文案风格：{{user_style}}"*。

### C. 自动化音频工程 (Auto-Audio Engineering)
**目标**：达到专业剪辑软件的混音标准。

* **BGM 匹配**：
    * 建立本地目录 `assets/music/` (子目录：sad, happy, tense, epic)。
    * AI 输出标签 `mood: tense` -> 后端随机选取 `assets/music/tense/*.mp3`。
* **自动闪避 (Auto-Ducking)**：
    * *原理*：当 TTS 有声音时，BGM 音量压低到 20%；TTS 停止时，BGM 缓慢回升。
    * *FFmpeg 命令*：使用 `sidechaincompress` 滤镜。

---

## 4. 页面展现设计 (UI/UX)

建议新增一个主界面 **“智能编导台 (Script Workbench)”**，布局如下：

### 布局结构 (三栏式)

1.  **左侧：文案与配音 (The Script)**
    * **形态**：类似 Notion 的文档编辑器。
    * **内容**：按场景分块显示的解说词。
    * **交互**：用户可以直接修改文案。每段文案旁有一个“试听”按钮（调用 TTS 预览）。
    * **标记**：文案中高亮显示 `[音效: 爆炸]` 或 `[BGM: 悬疑]` 标签。

2.  **中间：可视化证据链 (The Visuals)**
    * **形态**：卡片流。
    * **内容**：当前文案对应的“场景摘要图” + “台词原文”。
    * **折叠逻辑**：默认只显示场景封面。点击“展开”可查看该场景下包含的几十个原始分镜（用于核对画面）。

3.  **底部：时间轴轨道 (The Timeline)**
    * **形态**：多轨道波形图。
    * **轨道 1 (Video)**：视频缩略图条。
    * **轨道 2 (Voice)**：TTS 生成的配音波形。
    * **轨道 3 (Music)**：背景音乐波形（显示音量自动化曲线，直观看到闪避效果）。

---

## 5. 给 Trae (AI 编程助手) 的执行指令

您可以直接复制以下 Prompt 发送给 Trae，让它开始干活：

```markdown
# Role: 全栈开发专家 (Vue3 + Python/FastAPI + FFmpeg)

# Goal
将当前的 "视频分镜分析工具" 升级为 "全自动化视频解说生成系统"。
重点是引入音频分析、剧本生成和自动混音功能。

# Task List

## Phase 1: Backend Infrastructure (Python)
1. **安装依赖**: 添加 `openai-whisper`, `demucs`, `edge-tts`, `moviepy` 到 requirements.txt。
2. **音频处理接口**:
   - 创建 `services/audio_service.py`。
   - 实现 `separate_audio(video_path)`: 使用 Demucs 分离人声和背景音。
   - 实现 `transcribe_audio(audio_path)`: 使用 Whisper 提取带时间戳的字幕。
3. **导演逻辑接口**:
   - 更新 `app.py`，新增 `/api/generate/script`。
   - 逻辑：接收视觉分镜 + 字幕 -> 调用 LLM 进行场景聚类 -> 生成解说文案 + BGM 建议。
4. **混音渲染接口**:
   - 新增 `/api/render/mix`。
   - 逻辑：接收最终脚本 -> 生成 TTS 音频 -> 使用 FFmpeg `sidechaincompress` 将 TTS 和 BGM 混合 -> 输出最终视频。

## Phase 2: Frontend Data Structure (Vue3)
1. **Store 升级**: 在 `useProject.js` 中增加 `script_data` 状态，用于存储 AI 生成的场景化脚本。
2. **类型定义**:
   type Scene = {
     id: string,
     time_range: [start, end],
     summary: string,     // 场景摘要
     script: string,      // 解说文案
     mood: string,        // 情绪标签 (用于选BGM)
     visual_refs: [],     // 关联的原始分镜ID列表
     transcript_refs: []  // 关联的台词片段
   }

## Phase 3: UI Implementation
1. **新建组件**: `src/components/Business/ScriptEditor.vue`。
   - 左侧：文案编辑区 (支持实时修改)。
   - 右侧：关联画面展示 (显示该场景对应的关键帧)。
   - 底部：简单的音频轨道预览 (TTS + BGM)。
2. **交互逻辑**:
   - 点击文案段落 -> 视频播放器跳转到对应时间。
   - 点击 "生成配音" -> 调用后端生成音频预览。
   - 点击 "导出成片" -> 调用后端 FFmpeg 渲染。

## Constraints
- 保持原有的 `smart_extract_shots` 逻辑，视觉分析作为基础数据。
- 所有的耗时操作（音频分离、渲染）必须支持异步任务状态查询，前端需显示具体进度条。
- 确保文件路径处理兼容 Windows/Mac (使用 pathlib 或 os.path)。