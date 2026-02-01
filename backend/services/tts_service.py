import os
import uuid
import tempfile
import edge_tts
from openai import AsyncOpenAI
from backend.schemas import TTSConfig
from loguru import logger
from typing import Dict, Any

# 基础目录
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

class TTSService:
    """TTS服务类，负责对接Edge-TTS和OpenAI TTS服务"""
    
    async def check_connection(self, config_dict: Dict[str, Any]) -> bool:
        """
        检查TTS服务连接是否正常 (使用系统临时文件，不污染项目目录)
        """
        provider = config_dict.get('provider')
        try:
            # 使用系统临时目录，操作系统会自动清理
            with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tmp:
                test_path = tmp.name
            
            logger.info(f"TTS Connection Test Path: {test_path}")

            if provider == 'edge':
                communicate = edge_tts.Communicate("Connection test", "en-US-AriaNeural")
                await communicate.save(test_path)
            
            elif provider == 'openai':
                api_key = config_dict.get('apiKey') or config_dict.get('api_key')
                base_url = config_dict.get('baseUrl') or config_dict.get('base_url')
                client = AsyncOpenAI(api_key=api_key, base_url=base_url)
                await client.audio.speech.create(
                    model="tts-1", voice="alloy", input="Hi"
                )
            
            elif provider == 'custom':
                import httpx
                base_url = config_dict.get('baseUrl') or config_dict.get('base_url')
                async with httpx.AsyncClient() as client:
                    await client.get(base_url, timeout=5.0)
            
            # 测试完成后立即清理
            if os.path.exists(test_path):
                os.remove(test_path)
                
            return True
        except Exception as e:
            logger.warning(f"TTS connection check failed: {e}")
            # 尝试清理
            if 'test_path' in locals() and os.path.exists(test_path):
                os.remove(test_path)
            raise e
    
    async def generate(self, text: str, config: TTSConfig, output_path: str) -> str:
        """
        生成语音并保存到指定路径
        
        Args:
            text: 文本
            config: 配置
            output_path: 绝对路径 (必须由调用方指定，服务层不乱猜)
            
        Returns:
            生成的音频文件的绝对路径
        """
        if not output_path:
            raise ValueError("TTS generate requires a valid output_path")

        # 确保父目录存在
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        
        if config.provider == "edge":
            await self._edge_tts(text, config.voice, config.speed, output_path)
        elif config.provider == "openai":
            await self._openai_tts(text, config, output_path)
        elif config.provider == "custom":
            await self._custom_tts(text, config, output_path)
        else:
            raise ValueError(f"Unknown TTS provider: {config.provider}")
            
        return output_path
    
    async def _edge_tts(self, text: str, voice: str, speed: float, output_path: str):
        """
        使用Edge-TTS生成语音
        
        Args:
            text: 文本内容
            voice: 语音名称
            speed: 语速 (0.5-2.0)
            output_path: 输出文件路径
        """
        # 处理语速格式: edge-tts 接受 "+10%" 或 "-10%"
        rate_str = "+0%"
        if speed != 1.0:
            percentage = int((speed - 1.0) * 100)
            sign = "+" if percentage >= 0 else ""
            rate_str = f"{sign}{percentage}%"
            
        communicate = edge_tts.Communicate(text, voice, rate=rate_str)
        await communicate.save(output_path)
        logger.info(f"Edge-TTS generated: {output_path}")
    
    async def _openai_tts(self, text: str, config: TTSConfig, output_path: str):
        """
        使用OpenAI TTS生成语音
        
        Args:
            text: 文本内容
            config: TTS配置
            output_path: 输出文件路径
        """
        client = AsyncOpenAI(api_key=config.api_key, base_url=config.base_url)
        response = await client.audio.speech.create(
            model="tts-1",
            voice=config.voice, # alloy, echo, fable, onyx, nova, shimmer
            input=text,
            speed=config.speed
        )
        response.stream_to_file(output_path)
        logger.info(f"OpenAI TTS generated: {output_path}")
    
    async def _custom_tts(self, text: str, config: TTSConfig, output_path: str):
        """
        使用自定义TTS服务生成语音
        
        Args:
            text: 文本内容
            config: TTS配置
            output_path: 输出文件路径
        """
        # 兼容 GPT-SoVITS 的简单 GET 请求
        import httpx
        base_url = config.base_url.rstrip('/')
        # 假设是 GPT-SoVITS 默认接口格式
        params = {
            "text": text,
            "text_language": "zh"
        }
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"{base_url}", params=params, timeout=30.0)
            if resp.status_code == 200:
                with open(output_path, "wb") as f:
                    f.write(resp.content)
            else:
                raise ValueError(f"Custom TTS Error: {resp.status_code}")
        logger.info(f"Custom TTS generated: {output_path}")
    
    async def get_available_voices(self) -> dict:
        """
        获取可用的语音列表
        
        Returns:
            可用语音列表
        """
        voices = await edge_tts.list_voices()
        return {
            "voices": voices,
            "total": len(voices)
        }

# 单例导出
tts_service = TTSService()