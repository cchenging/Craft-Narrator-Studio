import os
import sys
import asyncio
import librosa
import numpy as np
import torch
import shutil
import json
from pathlib import Path
from loguru import logger

# 懒加载
whisper_model = None

class AudioService:
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        logger.info(f"AudioService running on: {self.device.upper()}")
        
    async def process_audio(self, video_path: str, video_id: str, project_dir: str) -> dict:
        if not shutil.which("ffmpeg"):
            raise RuntimeError("未检测到 FFmpeg！")

        # 1. 路径构建: Project/assets/{id}/audio
        base_dir = os.path.dirname(project_dir) if project_dir.endswith('.json') else project_dir
        assets_dir = os.path.join(os.path.abspath(base_dir), "assets", video_id)
        audio_output_dir = os.path.join(assets_dir, "audio")
        os.makedirs(audio_output_dir, exist_ok=True)
        
        logger.info(f"📂 音频将保存至: {audio_output_dir}")
        
        try:
            # 2. 分离
            stems = await self._separate_audio(video_path, audio_output_dir)
            
            # 3. 识别
            source_for_stt = stems['vocals'] if os.path.exists(stems['vocals']) else video_path
            transcript = await self._transcribe(source_for_stt)
            
            # ✅ 强制保存台词文件
            self._save_transcript_files(transcript, audio_output_dir)
            
            # 4. 分析 BGM
            bgm_info = {"bpm": 0, "mood_tag": "Unknown"}
            if os.path.exists(stems['no_vocals']):
                bgm_info = await self._analyze_bgm(stems['no_vocals'])
            
            # 直接返回数据，让前端去写analysis.json
            return {
                "transcript": transcript,
                "bgm_analysis": bgm_info,
                "audio_paths": stems
            }
        except Exception as e:
            logger.exception("Audio processing error")
            return {"transcript": [], "bgm_analysis": {}, "audio_paths": {}}

    def _save_transcript_files(self, transcript: list, output_dir: str):
        try:
            json_path = os.path.join(output_dir, "transcript.json")
            txt_path = os.path.join(output_dir, "transcript.txt")
            with open(json_path, 'w', encoding='utf-8') as f:
                json.dump(transcript, f, ensure_ascii=False, indent=2)
            with open(txt_path, 'w', encoding='utf-8') as f:
                for item in transcript:
                    f.write(f"[{item['start']}s - {item['end']}s] {item['text']}\n")
            logger.info(f"✅ 台词已保存: {json_path}")
        except Exception as e:
            logger.error(f"❌ 台词保存失败: {e}")

    async def _separate_audio(self, video_path: str, output_dir: str) -> dict:
        # 确保路径是绝对路径
        abs_video_path = os.path.abspath(video_path)
        abs_output_dir = os.path.abspath(output_dir)

        cmd = [
            sys.executable, "-m", "demucs", 
            "-n", "htdemucs", 
            "--two-stems", "vocals", 
            "-o", abs_output_dir, 
            "--filename", "{track}/{stem}.{ext}", 
            "-d", self.device, 
            abs_video_path
        ]
        
        proc = await asyncio.create_subprocess_exec(*cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
        stdout, stderr = await proc.communicate()
        
        # Demucs 默认创建 htdemucs/{video_name} 子文件夹
        video_name = Path(video_path).stem
        target_dir = os.path.join(abs_output_dir, "htdemucs", video_name)
        
        return {
            "vocals": os.path.join(target_dir, "vocals.wav"),
            "no_vocals": os.path.join(target_dir, "no_vocals.wav")
        }

    async def _transcribe(self, audio_path: str) -> list:
        if not os.path.exists(audio_path): return []
        global whisper_model
        if whisper_model is None:
            from faster_whisper import WhisperModel
            whisper_model = WhisperModel("small", device=self.device, compute_type="int8" if self.device=="cpu" else "float16")
        
        segments, _ = await asyncio.to_thread(whisper_model.transcribe, audio_path, beam_size=1)
        return [{"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()} for s in segments]

    async def _analyze_bgm(self, audio_path: str) -> dict:
        def run():
            try:
                y, sr = librosa.load(audio_path, duration=30, sr=22050)
                tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
                return {"bpm": round(float(tempo), 1), "mood_tag": "Analyzed"}
            except: return {}
        return await asyncio.to_thread(run)

audio_service = AudioService()