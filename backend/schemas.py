from pydantic import BaseModel, Field
from typing import Optional, Literal, Dict, Any, List

# --- 子配置模型 ---
class AnalysisConfig(BaseModel):
    provider: Literal['google', 'openai', 'custom']
    mode: Literal['native', 'frames'] = 'native'
    api_key: Optional[str] = Field(None, alias="apiKey")
    base_url: Optional[str] = Field(None, alias="baseUrl")
    model: str
    max_tokens: int = Field(4096, alias="maxTokens")

class ScriptingConfig(BaseModel):
    provider: Literal['openai', 'deepseek', 'anthropic', 'custom']
    api_key: Optional[str] = Field(None, alias="apiKey")
    base_url: Optional[str] = Field(None, alias="baseUrl")
    model: str
    temperature: float = 0.7
    max_tokens: int = Field(4000, alias="maxTokens")

class TTSConfig(BaseModel):
    provider: Literal['edge', 'openai', 'custom']
    api_key: Optional[str] = Field(None, alias="apiKey")
    base_url: Optional[str] = Field(None, alias="baseUrl")
    voice: str
    model: Optional[str] = None
    speed: float = 1.0

# --- 请求体模型 ---
class AnalyzeRequest(BaseModel):
    video_path: str
    project_dir: str
    video_id: str
    ai_config: AnalysisConfig 
    options: Dict[str, Any] = {}

# ✅ 新增：音频分析请求
class AudioAnalyzeRequest(BaseModel):
    video_path: str
    video_id: str
    project_dir: str  # ✅ 新增：必须传入项目目录，用于保存音频文件

class PolishScriptRequest(BaseModel):
    text: str
    instruction: str
    config: ScriptingConfig

class TTSRequest(BaseModel):
    text: str
    config: TTSConfig
    output_path: Optional[str] = None

class ConnectionCheckRequest(BaseModel):
    module: Literal['analysis', 'scripting', 'tts']
    config: Dict[str, Any]

class GenerateScriptRequest(BaseModel):
    video_id: str
    timeline: List[Dict[str, Any]]
    # ✅ 新增多模态字段 (上一轮沟通加的)
    visual_timeline: Optional[List[Dict[str, Any]]] = None
    audio_transcript: Optional[List[Dict[str, Any]]] = None
    bgm_info: Optional[Dict[str, Any]] = None
    config: ScriptingConfig
    custom_prompt: Optional[str] = None
    target_duration: Optional[float] = 3.0

# --- 响应模型 ---
class SceneItem(BaseModel):
    id: str
    title: str
    duration: float
    start_time: float
    end_time: float
    script: str
    # 导演元数据
    voice_mood: Optional[str] = "neutral"
    voice_speed: Optional[float] = 1.0
    bgm_volume: Optional[str] = "normal"
    visual_focus: Optional[str] = ""
    reasoning: Optional[str] = ""

class ScriptResponse(BaseModel):
    success: bool
    scenes: List[SceneItem]