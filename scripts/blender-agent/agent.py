"""
DTMS Blender Agent — 로컬 Blender 연동 서버
사용자 PC에서 실행하면 브라우저가 자동 감지하여 고품질 모델을 생성합니다.

실행 방법:
  python agent.py

기본 포트: 8399
"""

import http.server
import json
import os
import subprocess
import sys
import tempfile
import shutil

PORT = 8399
BLENDER_PATHS = [
    r"C:\Program Files\Blender Foundation\Blender 5.0\blender.exe",
    r"C:\Program Files\Blender Foundation\Blender 4.2\blender.exe",
    r"C:\Program Files\Blender Foundation\Blender 4.1\blender.exe",
    r"C:\Program Files\Blender Foundation\Blender 4.0\blender.exe",
    "/usr/bin/blender",
    "/usr/local/bin/blender",
    "/Applications/Blender.app/Contents/MacOS/Blender",
]

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
GENERATE_SCRIPT = os.path.join(SCRIPT_DIR, "..", "blender", "generate_model.py")


def find_blender():
    # Check PATH first
    blender = shutil.which("blender")
    if blender:
        return blender
    for p in BLENDER_PATHS:
        if os.path.exists(p):
            return p
    return None


BLENDER = find_blender()


class AgentHandler(http.server.BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        """상태 확인 — 브라우저가 에이전트 감지에 사용"""
        self.send_response(200)
        self._cors()
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({
            "agent": "dtms-blender-agent",
            "version": "1.0.0",
            "blender": BLENDER,
            "blenderInstalled": BLENDER is not None,
            "status": "ready" if BLENDER else "no-blender",
        }).encode())

    def do_POST(self):
        """모델 생성 요청"""
        if not BLENDER:
            self._error(503, "Blender가 설치되어 있지 않습니다.")
            return

        try:
            length = int(self.headers.get("Content-Length", 0))
            body = json.loads(self.rfile.read(length))
            prompt = body.get("prompt", "")
            if not prompt:
                self._error(400, "프롬프트를 입력하세요.")
                return

            # Generate model
            with tempfile.TemporaryDirectory() as tmpdir:
                output_path = os.path.join(tmpdir, "model.glb")
                prompt_file = os.path.join(tmpdir, "prompt.txt")

                with open(prompt_file, "w", encoding="utf-8") as f:
                    f.write(prompt)

                script = os.path.abspath(GENERATE_SCRIPT)
                result = subprocess.run(
                    [BLENDER, "--background", "--factory-startup",
                     "--python", script, "--",
                     "--prompt-file", prompt_file,
                     "--output", output_path],
                    capture_output=True, text=True, timeout=60
                )

                # Parse result
                meta = None
                for line in result.stdout.split("\n"):
                    if "DTMS_RESULT:" in line:
                        meta = json.loads(line.split("DTMS_RESULT:")[1])
                        break

                if not meta or not os.path.exists(output_path):
                    self._error(500, "모델 생성 실패: " + result.stderr[:200])
                    return

                # Read GLB binary
                with open(output_path, "rb") as f:
                    glb_data = f.read()

            # Send response
            self.send_response(200)
            self._cors()
            self.send_header("Content-Type", "application/json")
            self.end_headers()

            import base64
            self.wfile.write(json.dumps({
                "success": True,
                "name": meta["name"],
                "prompt": prompt,
                "glb": base64.b64encode(glb_data).decode("ascii"),
                "size": len(glb_data),
            }).encode())

        except subprocess.TimeoutExpired:
            self._error(504, "Blender 실행 시간 초과 (60초)")
        except Exception as e:
            self._error(500, str(e))

    def _error(self, code, message):
        self.send_response(code)
        self._cors()
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({"error": message}).encode())

    def log_message(self, format, *args):
        print(f"[DTMS Agent] {args[0]}")


def main():
    if not BLENDER:
        print("⚠️  Blender를 찾을 수 없습니다.")
        print("   https://www.blender.org/download/ 에서 설치하세요.")
        print()

    print("=" * 50)
    print("  DTMS Blender Agent v1.0.0")
    print("=" * 50)
    print(f"  Blender: {BLENDER or '미설치'}")
    print(f"  포트: {PORT}")
    print(f"  상태: {'준비 완료 ✅' if BLENDER else 'Blender 필요 ❌'}")
    print()
    print("  브라우저에서 자동으로 감지됩니다.")
    print("  종료하려면 Ctrl+C를 누르세요.")
    print("=" * 50)

    server = http.server.HTTPServer(("0.0.0.0", PORT), AgentHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n에이전트 종료.")
        server.server_close()


if __name__ == "__main__":
    main()
