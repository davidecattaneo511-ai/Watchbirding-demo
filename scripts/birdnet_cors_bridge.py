#!/usr/bin/env python3
"""WatchBirding <-> BirdNET-Go CORS Bridge & Server Locale.

Espone sulla stessa porta (default 8081):
- I file statici di WatchBirding (apribili da PC e da iPhone in Wi-Fi via HTTP senza Mixed Content)
- Il proxy /api/* verso BirdNET-Go locale (default http://127.0.0.1:8080) con header CORS + PNA e streaming SSE non bufferizzato.
"""

from __future__ import annotations

import argparse
import http.server
import os
import posixpath
import socket
import socketserver
import sys
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import unquote, urlsplit


CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Cache-Control, Last-Event-ID",
    "Access-Control-Allow-Private-Network": "true",
}


def get_lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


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

    def translate_path(self, path: str) -> str:
        clean_path = unquote(urlsplit(path).path)
        clean_path = posixpath.normpath(clean_path)
        parts = [p for p in clean_path.split("/") if p and p not in (".", "..")]
        target = Path(self.web_root)
        for part in parts:
            target = target / part
        return str(target)

    def _send_cors_headers(self) -> None:
        for k, v in CORS_HEADERS.items():
            self.send_header(k, v)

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
        if self.path.startswith("/api/"):
            self._proxy_request("GET")
            return
        super().do_GET()

    def do_POST(self) -> None:
        if self.path.startswith("/api/"):
            self._proxy_request("POST")
            return
        self.send_error(405, "Method Not Allowed")

    def log_message(self, fmt: str, *args) -> None:
        # Log compatto per chiamate API e errori
        if args and (str(args[0]).startswith(("GET /api/", "POST /api/")) or (len(args) > 1 and str(args[1]).startswith(("4", "5")))):
            super().log_message(fmt, *args)


def main() -> int:
    parser = argparse.ArgumentParser(description="Bridge CORS locale + server WatchBirding per BirdNET-Go")
    parser.add_argument("--host", default="0.0.0.0", help="Indirizzo di ascolto (default: 0.0.0.0)")
    parser.add_argument("--port", type=int, default=8081, help="Porta locale del bridge (default: 8081)")
    parser.add_argument("--birdnet", default="http://127.0.0.1:8080", help="URL BirdNET-Go upstream (default: http://127.0.0.1:8080)")
    parser.add_argument("--web-root", default=str(Path(__file__).resolve().parent.parent), help="Cartella WatchBirding da servire")
    args = parser.parse_args()

    BirdNetBridgeHandler.birdnet_upstream = args.birdnet.rstrip("/")
    BirdNetBridgeHandler.web_root = os.path.abspath(args.web_root)

    lan_ip = get_lan_ip()
    server = ThreadingHTTPServer((args.host, args.port), BirdNetBridgeHandler)
    print("=" * 64)
    print("  WatchBirding <-> BirdNET-Go Bridge ATTIVO")
    print("=" * 64)
    print(f"  Upstream BirdNET-Go : {BirdNetBridgeHandler.birdnet_upstream}")
    print(f"  App + Bridge su PC  : http://127.0.0.1:{args.port}")
    print(f"  App + Bridge iPhone : http://{lan_ip}:{args.port}  (stesso Wi-Fi)")
    print(f"  URL da incollare in WatchBirding -> Impostazioni -> BirdNET-Go:")
    print(f"    - Da PC     : http://127.0.0.1:{args.port}")
    print(f"    - Da iPhone : http://{lan_ip}:{args.port}")
    print("  Premi CTRL+C per fermare.")
    print("=" * 64)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nBridge chiuso.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
