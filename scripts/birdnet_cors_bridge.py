#!/usr/bin/env python3
"""WatchBirding <-> BirdNET-Go CORS Bridge, Phone Mic -> RTSP & Server Locale.

Espone sulla stessa porta (default 8081):
- I file statici di WatchBirding
- Proxy /api/v2/* verso BirdNET-Go locale (default http://127.0.0.1:8080) con header CORS + PNA e streaming SSE non bufferizzato
- Ingest audio microfono telefono (POST /api/phone-audio, PCM s16le 48kHz mono) -> stream RTSP via ffmpeg (rtsp://127.0.0.1:8554/phone) per BirdNET-Go
"""

from __future__ import annotations

import argparse
import collections
import http.server
import json
import os
import posixpath
import shutil
import socket
import socketserver
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import unquote, urlsplit


CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Cache-Control, Last-Event-ID, X-Sample-Rate, X-Channels",
    "Access-Control-Allow-Private-Network": "true",
}


def get_lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


class PhoneAudioRtspFeeder:
    """Riceve PCM s16le 48kHz mono dal browser (telefono) e mantiene vivo uno stream RTSP via ffmpeg."""

    SAMPLE_RATE = 48000
    BYTES_PER_SAMPLE = 2
    TICK_SEC = 0.05
    SLOT_BYTES = int(SAMPLE_RATE * BYTES_PER_SAMPLE * TICK_SEC)  # 4800 byte ogni 50 ms
    MAX_QUEUE_BYTES = SAMPLE_RATE * BYTES_PER_SAMPLE * 2         # buffer max 2 secondi

    def __init__(self, rtsp_url: str, enabled: bool = True) -> None:
        self.rtsp_url = rtsp_url
        self.enabled = enabled and bool(rtsp_url)
        self.ffmpeg_bin = shutil.which("ffmpeg")
        self._lock = threading.Lock()
        self._buf = bytearray()
        self._proc: subprocess.Popen[bytes] | None = None
        self._running = False
        self._thread: threading.Thread | None = None
        self.chunks_received = 0
        self.bytes_received = 0
        self.last_audio_ts = 0.0
        self.last_error = ""
        self._last_spawn_attempt = 0.0

    def _spawn_ffmpeg(self) -> bool:
        if not self.enabled:
            return False
        if not self.ffmpeg_bin:
            self.last_error = "ffmpeg non trovato nel PATH"
            return False
        now = time.monotonic()
        if now - self._last_spawn_attempt < 2.5:
            return False
        self._last_spawn_attempt = now
        cmd = [
            self.ffmpeg_bin,
            "-hide_banner",
            "-loglevel", "error",
            "-fflags", "+nobuffer",
            "-flags", "+low_delay",
            "-f", "s16le",
            "-ar", str(self.SAMPLE_RATE),
            "-ac", "1",
            "-i", "pipe:0",
            "-c:a", "aac",
            "-b:a", "128k",
            "-flush_packets", "1",
            "-max_delay", "0",
            "-f", "rtsp",
            "-rtsp_transport", "tcp",
            self.rtsp_url,
        ]
        try:
            self._proc = subprocess.Popen(
                cmd,
                stdin=subprocess.PIPE,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE,
            )
            self.last_error = ""
            return True
        except Exception as exc:
            self.last_error = f"Avvio ffmpeg fallito: {exc}"
            self._proc = None
            return False

    def start(self) -> None:
        if self.enabled:
            self._ensure_loop()

    def _ensure_loop(self) -> None:
        if self._running:
            return
        self._running = True
        self._thread = threading.Thread(target=self._run_loop, daemon=True)
        self._thread.start()

    def _run_loop(self) -> None:
        silence = b"\x00" * self.SLOT_BYTES
        next_tick = time.monotonic()
        while self._running:
            if not self._proc or self._proc.poll() is not None:
                if self._proc and self._proc.stderr:
                    try:
                        err = self._proc.stderr.read().decode("utf-8", "ignore").strip()
                        if err:
                            self.last_error = err.splitlines()[-1][:180]
                    except Exception:
                        pass
                self._proc = None
                if not self._spawn_ffmpeg():
                    time.sleep(0.5)
                    next_tick = time.monotonic()
                    continue

            with self._lock:
                avail = len(self._buf)
                if avail >= self.SLOT_BYTES:
                    chunk = bytes(self._buf[:self.SLOT_BYTES])
                    del self._buf[:self.SLOT_BYTES]
                elif avail > 0:
                    chunk = bytes(self._buf) + b"\x00" * (self.SLOT_BYTES - avail)
                    self._buf.clear()
                else:
                    chunk = silence

            try:
                assert self._proc is not None and self._proc.stdin is not None
                self._proc.stdin.write(chunk)
                self._proc.stdin.flush()
            except (BrokenPipeError, OSError, ValueError) as exc:
                self.last_error = f"Stream RTSP chiuso: {exc}"
                try:
                    if self._proc:
                        self._proc.kill()
                except Exception:
                    pass
                self._proc = None

            next_tick += self.TICK_SEC
            delay = next_tick - time.monotonic()
            if delay > 0:
                time.sleep(delay)
            else:
                next_tick = time.monotonic()

    def push_pcm(self, data: bytes) -> dict:
        if not data:
            return self.status()
        # Allinea a 2 byte per campione s16le
        even_len = len(data) - (len(data) % 2)
        if even_len <= 0:
            return self.status()
        with self._lock:
            self._buf.extend(data[:even_len])
            if len(self._buf) > self.MAX_QUEUE_BYTES:
                overflow = len(self._buf) - self.MAX_QUEUE_BYTES
                overflow -= overflow % 2
                del self._buf[:overflow]
            self.chunks_received += 1
            self.bytes_received += even_len
            self.last_audio_ts = time.time()
        if self.enabled:
            self._ensure_loop()
        return self.status()

    def stop_phone(self) -> dict:
        with self._lock:
            self._buf.clear()
            self.last_audio_ts = 0.0
        return self.status()

    def status(self) -> dict:
        ffmpeg_up = bool(self._proc and self._proc.poll() is None)
        phone_active = (time.time() - self.last_audio_ts) < 3.0 if self.last_audio_ts else False
        return {
            "enabled": self.enabled,
            "ffmpegAvailable": bool(self.ffmpeg_bin),
            "ffmpegRunning": ffmpeg_up,
            "rtspUrl": self.rtsp_url,
            "phoneActive": phone_active,
            "chunksReceived": self.chunks_received,
            "bytesReceived": self.bytes_received,
            "queuedBytes": len(self._buf),
            "lastError": self.last_error,
        }

    def close(self) -> None:
        self._running = False
        if self._proc:
            try:
                self._proc.kill()
                self._proc.wait(timeout=2)
            except Exception:
                pass
            self._proc = None
        if self._thread and self._thread.is_alive():
            self._thread.join(timeout=1.0)


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def handle_error(self, request, client_address) -> None:
        _, exc, _ = sys.exc_info()
        if isinstance(exc, (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, OSError)):
            return
        super().handle_error(request, client_address)


class BirdNetBridgeHandler(http.server.SimpleHTTPRequestHandler):
    birdnet_upstream = "http://127.0.0.1:8080"
    web_root = str(Path(__file__).resolve().parent.parent)
    xc_audio_dir = r"D:\Download\BirdNET-Go\xc_audio"
    audio_feeder: PhoneAudioRtspFeeder | None = None

    def translate_path(self, path: str) -> str:
        clean_path = unquote(urlsplit(path).path)
        clean_path = posixpath.normpath(clean_path)
        parts = [p for p in clean_path.split("/") if p and p not in (".", "..")]
        if parts and parts[0] == "xc_audio" and self.xc_audio_dir:
            target = Path(self.xc_audio_dir)
            for part in parts[1:]:
                target = target / part
            return str(target)
        target = Path(self.web_root)
        for part in parts:
            target = target / part
        return str(target)

    def _send_cors_headers(self) -> None:
        for k, v in CORS_HEADERS.items():
            self.send_header(k, v)

    def _send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self) -> None:
        self._send_cors_headers()
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.end_headers()

    def _proxy_request(self, method: str = "GET") -> None:
        target_url = f"{self.birdnet_upstream.rstrip('/')}{self.path}"
        content_len = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(content_len) if content_len > 0 else None

        req_headers = {}
        for h in ("Accept", "Content-Type", "Last-Event-ID"):
            if self.headers.get(h):
                req_headers[h] = self.headers.get(h)
        if self.path.endswith("/stream") and "Accept" not in req_headers:
            req_headers["Accept"] = "text/event-stream"

        req = urllib.request.Request(target_url, data=body, headers=req_headers, method=method)
        is_sse = "/stream" in self.path or "text/event-stream" in (req_headers.get("Accept") or "")
        timeout_sec = None if is_sse else 12

        try:
            with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                self.send_response(resp.status)
                ct = resp.headers.get("Content-Type") or ("text/event-stream; charset=utf-8" if is_sse else "application/json")
                self.send_header("Content-Type", ct)
                if is_sse or "text/event-stream" in ct.lower():
                    self.send_header("X-Accel-Buffering", "no")
                    self.send_header("Connection", "keep-alive")
                self.end_headers()

                if is_sse or "text/event-stream" in ct.lower():
                    while True:
                        line = resp.readline()
                        if not line:
                            break
                        self.wfile.write(line)
                        self.wfile.flush()
                else:
                    while True:
                        chunk = resp.read(16384)
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            return
        except urllib.error.HTTPError as exc:
            err_body = exc.read() or b"{}"
            self.send_response(exc.code)
            self.send_header("Content-Type", exc.headers.get("Content-Type") or "application/json")
            self.end_headers()
            try:
                self.wfile.write(err_body)
            except OSError:
                pass
        except Exception as exc:
            msg = f'{{"error":"BirdNET-Go non raggiungibile su {self.birdnet_upstream}","detail":"{exc}"}}'.encode("utf-8")
            self.send_response(502)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            try:
                self.wfile.write(msg)
            except OSError:
                pass

    def do_GET(self) -> None:
        clean_path = urlsplit(self.path).path
        if clean_path == "/api/phone-audio/status":
            st = self.audio_feeder.status() if self.audio_feeder else {"enabled": False}
            self._send_json(200, st)
            return
        if clean_path.startswith("/api/"):
            self._proxy_request("GET")
            return
        super().do_GET()

    def do_POST(self) -> None:
        clean_path = urlsplit(self.path).path
        if clean_path == "/api/phone-audio":
            content_len = int(self.headers.get("Content-Length") or 0)
            body = self.rfile.read(content_len) if content_len > 0 else b""
            if not self.audio_feeder:
                self._send_json(503, {"error": "Audio feeder non inizializzato"})
                return
            st = self.audio_feeder.push_pcm(body)
            self._send_json(200, {"ok": True, **st})
            return
        if clean_path == "/api/phone-audio/stop":
            content_len = int(self.headers.get("Content-Length") or 0)
            if content_len > 0:
                self.rfile.read(content_len)
            st = self.audio_feeder.stop_phone() if self.audio_feeder else {"enabled": False}
            self._send_json(200, {"ok": True, **st})
            return
        if clean_path.startswith("/api/"):
            self._proxy_request("POST")
            return
        self.send_error(405, "Method Not Allowed")

    def log_message(self, fmt: str, *args) -> None:
        if args and (
            str(args[0]).startswith(("GET /api/v2", "POST /api/v2"))
            or (len(args) > 1 and str(args[1]).startswith(("4", "5")))
        ):
            super().log_message(fmt, *args)


def main() -> int:
    parser = argparse.ArgumentParser(description="Bridge CORS locale + ingest microfono telefono RTSP per BirdNET-Go")
    parser.add_argument("--host", default="0.0.0.0", help="Indirizzo di ascolto (default: 0.0.0.0)")
    parser.add_argument("--port", type=int, default=8081, help="Porta locale del bridge (default: 8081)")
    parser.add_argument("--birdnet", default="http://127.0.0.1:8080", help="URL BirdNET-Go upstream (default: http://127.0.0.1:8080)")
    parser.add_argument("--rtsp", default="rtsp://127.0.0.1:8554/phone", help="URL RTSP verso MediaMTX per microfono telefono")
    parser.add_argument("--no-rtsp", action="store_true", help="Disabilita invio stream RTSP verso ffmpeg")
    parser.add_argument("--web-root", default=str(Path(__file__).resolve().parent.parent), help="Cartella WatchBirding da servire")
    parser.add_argument("--xc-dir", default=r"D:\Download\BirdNET-Go\xc_audio", help="Cartella locale MP3 Xeno-Canto servita su /xc_audio/")
    args = parser.parse_args()

    BirdNetBridgeHandler.birdnet_upstream = args.birdnet.rstrip("/")
    BirdNetBridgeHandler.web_root = os.path.abspath(args.web_root)
    BirdNetBridgeHandler.xc_audio_dir = args.xc_dir
    feeder = PhoneAudioRtspFeeder(args.rtsp, enabled=not args.no_rtsp)
    feeder.start()
    BirdNetBridgeHandler.audio_feeder = feeder

    lan_ip = get_lan_ip()
    server = ThreadingHTTPServer((args.host, args.port), BirdNetBridgeHandler)
    print("=" * 68)
    print("  WatchBirding <-> BirdNET-Go Bridge + Mic Telefono ATTIVO")
    print("=" * 68)
    print(f"  Upstream BirdNET-Go : {BirdNetBridgeHandler.birdnet_upstream}")
    print(f"  Stream RTSP Telefono: {args.rtsp} ({'ffmpeg OK' if feeder.ffmpeg_bin else 'ffmpeg assente'})")
    print(f"  App + Bridge su PC  : http://127.0.0.1:{args.port}")
    print(f"  App + Bridge Wi-Fi  : http://{lan_ip}:{args.port}")
    print("  Per usare il microfono di iPhone usa l'URL HTTPS di avvia_tunnel_https.bat!")
    print("  Premi CTRL+C per fermare.")
    print("=" * 68)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nBridge chiuso.")
    finally:
        feeder.close()
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
