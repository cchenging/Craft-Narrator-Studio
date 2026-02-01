import os
import uvicorn
import tempfile
import uuid
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
# 适配导入
try:
    from config import CORS_ORIGINS
    from schemas import *
    from services.llm_service import llm_service
    from services.tts_service import tts_service
    from services.audio_service import audio_service
except ImportError:
    from backend.config import CORS_ORIGINS
    from backend.schemas import *
    from backend.services.llm_service import llm_service
    from backend.services.tts_service import tts_service
    from backend.services.audio_service import audio_service

from loguru import logger

app = FastAPI(title="Craft Narrator Engine", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 挂载静态文件目录，用于访问生成的资源
from fastapi.staticfiles import StaticFiles
import os
assets_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")
os.makedirs(assets_dir, exist_ok=True)
app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

@app.get("/")
async def root():
    return {"status": "running", "service": "Craft Narrator Engine"}

# --- 🔌 路径清洗逻辑 ---
def clean_path(path: str) -> str:
    """
    清洗前端传来的路径，移除 file:// 前缀，处理 Windows 斜杠
    """
    import sys
    if not path: return ""
    
    # 1. 移除 file:// 协议头
    if path.startswith("file:///"):
        path = path[8:]
    elif path.startswith("file://"):
        path = path[7:]
        
    # 2. Windows 兼容: 如果路径是 /C:/Users... 这种形式，去掉开头的 /
    if sys.platform == "win32" and path.startswith("/") and ":" in path:
        path = path[1:]
        
    # 3. 统一分隔符
    path = path.replace("/", os.sep).replace("\\", os.sep)
    
    # 4. 绝对路径转换
    return os.path.abspath(path)

# --- 1. 连接测试 ---
@app.post("/api/check_connection")
async def check_connection(req: ConnectionCheckRequest):
    logger.info(f"收到连接测试: {req.module}")
    try:
        if req.module in ['analysis', 'scripting']:
            await llm_service.check_connection(req.config, req.module)
        elif req.module == 'tts':
            await tts_service.check_connection(req.config)
        else:
            return {"success": False, "error": "Unknown module"}
        return {"success": True, "message": "Connection verified"}
    except Exception as e:
        logger.error(f"Connection Check Failed: {e}")
        return {"success": False, "error": str(e)}

# --- 2. 视觉分析 ---
@app.post("/api/analyze")
async def analyze_video(req: AnalyzeRequest):
    # ✅ 路径清洗
    real_video_path = clean_path(req.video_path)
    real_project_dir = clean_path(req.project_dir)
    
    # 如果项目路径是 .json 文件，取父目录
    if real_project_dir.endswith(".json"):
        real_project_dir = os.path.dirname(real_project_dir)

    logger.info(f"🚀 [Visual] 视频: {real_video_path}")
    logger.info(f"📂 [Visual] 项目根目录: {real_project_dir}")

    if not os.path.exists(real_project_dir):
        return {"success": False, "error": f"项目路径不存在: {real_project_dir}"}

    try:
        full_prompt = f"{req.options.get('ai_prompt', {}).get('system_prompt', '')}\n\n{req.options.get('ai_prompt', {}).get('user_prompt', '')}"
        result = await llm_service.analyze_video(
            video_path=real_video_path,
            config=req.ai_config,
            prompt=full_prompt,
            project_dir=real_project_dir,
            video_id=req.video_id,
            options=req.options
        )
        return {"success": True, "data": result}
    except Exception as e:
        logger.exception("Analysis Error")
        return {"success": False, "error": str(e)}

# --- 3. 音频分析 ---
@app.post("/api/audio/analyze")
async def analyze_audio(req: AudioAnalyzeRequest):
    # ✅ 路径清洗
    real_video_path = clean_path(req.video_path)
    real_project_dir = clean_path(req.project_dir)
    
    if real_project_dir.endswith(".json"):
        real_project_dir = os.path.dirname(real_project_dir)

    logger.info(f"🚀 [Audio] 视频: {real_video_path}")
    logger.info(f"📂 [Audio] 项目根目录: {real_project_dir}")

    if not os.path.exists(real_project_dir):
        return {"success": False, "error": f"项目路径不存在: {real_project_dir}"}

    try:
        result = await audio_service.process_audio(real_video_path, req.video_id, real_project_dir)
        return {"success": True, "data": result}
    except Exception as e:
        logger.exception("Audio Error")
        return {"success": False, "error": str(e)}

# --- 4. 剧本生成 (导演模式) ---
@app.post("/api/script/generate")
async def generate_script(req: GenerateScriptRequest):
    try:
        scenes = await llm_service.generate_director_script(
            req.visual_timeline or req.timeline, req.audio_transcript, req.bgm_info, req.config, req.custom_prompt, req.target_duration
        )
        return {"success": True, "data": scenes}
    except Exception as e: return {"success": False, "error": str(e)}

# --- 5. 润色与配音 ---
@app.post("/api/polish")
async def polish_script(req: PolishScriptRequest):
    try:
        return {"success": True, "data": await llm_service.polish_script(req.text, req.instruction, req.config)}
    except Exception as e: return {"success": False, "error": str(e)}

@app.post("/api/tts")
async def generate_speech(req: TTSRequest):
    try:
        # 1. 确定保存路径
        if req.output_path:
            # 如果是项目内生成 (如 "生成配音" 按钮)，使用前端传来的路径
            target_path = clean_path(req.output_path)
        else:
            # 如果是试听 (如 Settings 里的测试)，使用系统临时文件
            # Windows: C:\Users\xxx\AppData\Local\Temp\tts_preview_xxx.mp3
            # Linux/Mac: /tmp/tts_preview_xxx.mp3
            temp_dir = tempfile.gettempdir()
            filename = f"tts_preview_{uuid.uuid4().hex}.mp3"
            target_path = os.path.join(temp_dir, filename)
            logger.info(f"🔊 生成试听音频: {target_path}")

        # 2. 调用服务生成
        final_path = await tts_service.generate(req.text, req.config, target_path)
        
        # 3. 返回绝对路径 (前端 momo-asset:// 会处理它)
        return {"success": True, "url": final_path}
        
    except Exception as e:
        logger.error(f"TTS Failed: {e}")
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    logger.info(f"🚀 服务启动中... 端口: 8000")
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)