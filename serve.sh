#!/usr/bin/env bash
# 本地预览（可选，直接双击 index.html 也能用）
cd "$(dirname "$0")"
PORT="${1:-8811}"
echo "http://127.0.0.1:$PORT/"
python3 -m http.server "$PORT"
