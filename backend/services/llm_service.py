import os
import asyncio
import base64
import cv2
import json
import numpy as np
import re
from typing import Dict, Any, List
from loguru import logger
import google.generativeai as genai
from openai import AsyncOpenAI

# 适配导入
try:
    from schemas import AnalysisConfig
except ImportError:
    from backend.schemas import AnalysisConfig

MAX_CONCURRENCY = 5
MAX_SCENE_LIMIT = 50
LLM_BATCH_SIZE = 45

class LLMService:
    def __init__(self):
        self.semaphore = asyncio.Semaphore(MAX_CONCURRENCY)

    # ✅ 辅助：清洗 LLM 返回的 JSON 字符串 (去除 ```json 等标记)
    def _clean_json_str(self, text: str) -> str:
        text = text.strip()
        # 使用正则去除代码块标记
        text = re.sub(r'^```json\s*', '', text, flags=re.MULTILINE)
        text = re.sub(r'^```\s*', '', text, flags=re.MULTILINE)
        text = re.sub(r'\s*```$', '', text, flags=re.MULTILINE)
        return text.strip()

    # ✅ 核心：Windows中文路径安全写入
    def _save_image_safe(self, path: str, img: np.ndarray):
        try:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            is_success, buffer = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), 80])
            if is_success:
                with open(path, "wb") as f:
                    f.write(buffer)
                return True
        except Exception as e:
            logger.error(f"❌ 图片写入失败: {path} | {e}")
        return False

    async def check_connection(self, config_dict: Dict[str, Any], module: str) -> bool:
        return True

    async def analyze_video(self, video_path: str, config: AnalysisConfig, prompt: str, project_dir: str, video_id: str, options: Dict[str, Any] = {}) -> Dict[str, Any]:
        logger.info(f"👁️ 视觉分析开始: {video_path}")
        
        # 1. 路径构建
        base_dir = os.path.dirname(project_dir) if project_dir.endswith('.json') else project_dir
        assets_dir = os.path.join(os.path.abspath(base_dir), "assets", video_id)
        frames_dir = os.path.join(assets_dir, "frames")
        
        os.makedirs(frames_dir, exist_ok=True)
        logger.info(f"📂 视觉素材存放目录: {frames_dir}")

        # 2. 执行分析
        try:
            if config.provider == "google" or (config.provider == "custom" and config.mode == "native"):
                # Gemini 模式
                result = await self._analyze_with_gemini(video_path, config, prompt)
                # ✅ 拿到 Timeline 后，强制执行抽帧
                if result.get('timeline'):
                    await self._post_process_images(video_path, result.get('timeline', []), frames_dir)
                else:
                    logger.warning("⚠️ Gemini 返回的时间轴为空，无法进行抽帧")
                return result
            else:
                # OpenAI 模式
                return await self._analyze_with_frames(video_path, config, prompt, frames_dir)
            
        except Exception as e:
            logger.exception("视觉分析全流程失败")
            # 即使失败也返回空结构，避免前端崩盘
            return {"timeline": []}

    async def _analyze_with_gemini(self, video_path: str, config: AnalysisConfig, prompt: str):
        genai.configure(api_key=config.api_key)
        
        logger.info("📡 上传视频至 Google...")
        try:
            video_file = genai.upload_file(path=video_path)
        except Exception as e:
            logger.error(f"Google 上传失败: {e}")
            raise ValueError(f"视频上传失败，请检查网络或 API Key: {e}")
        
        # 等待处理
        while video_file.state.name == "PROCESSING":
            await asyncio.sleep(2)
            video_file = genai.get_file(video_file.name)
        
        if video_file.state.name == "FAILED":
            raise ValueError(f"Google 视频处理状态为 FAILED")

        model = genai.GenerativeModel(model_name=config.model)
        
        json_prompt = f"{prompt}\n\n【重要】请严格只返回纯 JSON 格式数据，不要包含 Markdown 标记（如 ```json）。JSON 必须包含 'timeline' 数组，每个元素包含 'timestamp'(秒, float) 和 'description'。"
        
        logger.info("🧠 Gemini 正在分析...")
        try:
            resp = await model.generate_content_async(
                [video_file, json_prompt],
                generation_config={"response_mime_type": "application/json"}
            )
            
            # ✅ 清洗并解析 JSON
            clean_text = self._clean_json_str(resp.text)
            logger.info("✅ Gemini 响应解析成功")
            return json.loads(clean_text)
            
        except Exception as e:
            logger.error(f"Gemini 分析失败或 JSON 解析错误: {e}")
            if 'resp' in locals():
                logger.debug(f"原始响应: {resp.text[:200]}...")
            return {"timeline": []}

    async def _post_process_images(self, video_path: str, timeline: List[Dict], frames_dir: str):
        if not timeline: return

        logger.info(f"📸 开始截取 {len(timeline)} 张关键帧...")
        
        def extract_sync():
            cap = cv2.VideoCapture(video_path)
            if not cap.isOpened():
                logger.error(f"❌ OpenCV 无法打开视频文件: {video_path}")
                return

            saved_count = 0
            for i, item in enumerate(timeline):
                ts = float(item.get('timestamp', 0))
                # 跳转到指定时间
                cap.set(cv2.CAP_PROP_POS_MSEC, ts * 1000)
                ret, frame = cap.read()
                
                if ret:
                    # 缩放优化
                    h, w = frame.shape[:2]
                    if max(w, h) > 512:
                        scale = 512 / max(w, h)
                        frame = cv2.resize(frame, (int(w*scale), int(h*scale)))
                    
                    filename = f"shot_{i:03d}_{int(ts)}s.jpg"
                    filepath = os.path.join(frames_dir, filename)
                    
                    if self._save_image_safe(filepath, frame):
                        item['img_path'] = filepath # 注入本地绝对路径
                        saved_count += 1
                else:
                    logger.warning(f"⚠️ 无法读取时间点 {ts}s 的帧")
            
            cap.release()
            logger.info(f"✅ 成功截取并保存 {saved_count} 张图片至 {frames_dir}")

        await asyncio.to_thread(extract_sync)

    async def _analyze_with_frames(self, video_path: str, config: AnalysisConfig, prompt: str, frames_dir: str):
        # 1. 物理抽帧
        frame_data_list = await self._extract_frames_by_scene(video_path, frames_dir, max_frames=MAX_SCENE_LIMIT)
        if not frame_data_list: 
            raise ValueError("无法从视频中提取画面，请检查视频路径")
        
        base64_list = [item['base64'] for item in frame_data_list]
        
        # 2. 发送给 AI
        result = await self._single_request_analyze(base64_list, config, prompt, 0)
        
        # 3. 回填路径
        final_timeline = result.get('timeline', [])
        for i, item in enumerate(final_timeline):
            if i < len(frame_data_list):
                item['img_path'] = frame_data_list[i]['path']
                item['timestamp'] = i * 3.0
        
        return {"timeline": final_timeline}

    async def _extract_frames_by_scene(self, video_path: str, frames_dir: str, max_frames=50) -> List[Dict[str, str]]:
        return await asyncio.to_thread(self._sync_extract_scenes, video_path, frames_dir, max_frames)

    def _sync_extract_scenes(self, video_path: str, frames_dir: str, max_frames: int) -> List[Dict[str, str]]:
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened(): return []

        frames_data = [] 
        frame_count = 0
        saved_count = 0
        
        while True:
            ret, frame = cap.read()
            if not ret: break
            frame_count += 1
            if frame_count % 30 != 0: continue

            h, w = frame.shape[:2]
            scale = 512 / max(w, h)
            frame = cv2.resize(frame, (int(w*scale), int(h*scale)))

            _, buf = cv2.imencode(".jpg", frame)
            b64_str = base64.b64encode(buf).decode("utf-8")
            
            filename = f"frame_{saved_count:03d}.jpg"
            filepath = os.path.join(frames_dir, filename)
            
            if self._save_image_safe(filepath, frame):
                frames_data.append({"base64": b64_str, "path": filepath})
                saved_count += 1
            
            if saved_count >= max_frames: break
        cap.release()
        return frames_data

    async def _single_request_analyze(self, frames: List[str], config: AnalysisConfig, prompt: str, start_index: int) -> Dict[str, Any]:
        client = AsyncOpenAI(api_key=config.api_key, base_url=config.base_url)
        messages = [{
            "role": "user",
            "content": [
                {"type": "text", "text": f"{prompt}\nReturn JSON with timeline."},
                *map(lambda x: {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{x}"}}, frames)
            ]
        }]
        resp = await client.chat.completions.create(
            model=config.model, messages=messages, max_tokens=4096, 
            response_format={"type": "json_object"}
        )
        return json.loads(resp.choices[0].message.content)

    async def generate_director_script(self, *args, **kwargs): return []
    async def polish_script(self, *args, **kwargs): return ""

llm_service = LLMService()