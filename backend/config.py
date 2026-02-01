import os
import sys

# 基础目录
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# 允许的跨域源
CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "momo-asset://"  # Electron 协议
]

# 日志目录
LOG_DIR = os.path.join(BASE_DIR, "logs")
os.makedirs(LOG_DIR, exist_ok=True)

# ✅ 已彻底删除 TEMP_DIR