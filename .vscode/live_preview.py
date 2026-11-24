"""Dependency-free local preview server with automatic browser refresh."""

from __future__ import annotations

import html
import os
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, unquote

ROOT = Path(__file__).resolve().parent.parent
IGNORED = {".git", ".vscode", "__pycache__"}
PAGES = sorted(p for p in ROOT.rglob("index.html") if not any(x in IGNORED for x in p.relative_to(ROOT).parts))
# Serve only top-level folders that contain a website entry point.
SITE_ROOTS = {p.relative_to(ROOT).parts[0] for p in PAGES if len(p.relative_to(ROOT).parts) > 1}
CHANGED = threading.Event()


def site_files():
    files = []
    for site in SITE_ROOTS:
        base = ROOT / site
        for folder, dirs, names in os.walk(base):
            dirs[:] = [d for d in dirs if d not in IGNORED]
            for name in names:
                path = Path(folder, name)
                try:
                    info = path.stat()
                    files.append((str(path.relative_to(ROOT)), info.st_mtime_ns, info.st_size))
                except OSError:
                    continue
    return tuple(sorted(files))


def watch_files():
    old = site_files()
    while True:
        time.sleep(0.5)
        new = site_files()
        if new != old:
            old = new
            CHANGED.set()


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path == "/__events__":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "keep-alive")
            self.end_headers()
            try:
                while True:
                    if CHANGED.wait(15):
                        CHANGED.clear()
                        self.wfile.write(b"data: changed\n\n")
                    else:
                        self.wfile.write(b": keepalive\n\n")
                    self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError):
                pass
            return
        if self.path in ("/", "/index.html"):
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(self.dashboard().encode())
            return
        relative = unquote(self.path.split("?", 1)[0]).lstrip("/").split("/")
        if not relative or relative[0] not in SITE_ROOTS:
            self.send_error(404)
            return
        return super().do_GET()

    def dashboard(self):
        links = []
        for page in PAGES:
            relative = page.relative_to(ROOT).as_posix()
            url = "/" + "/".join(quote(part) for part in relative.split("/"))
            label = relative.removesuffix("/index.html") or "Workspace root"
            links.append(f'<li><a href="{url}">{html.escape(label)}</a></li>')
        return """<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Website previews</title><style>body{font:16px system-ui;max-width:760px;margin:4rem auto;padding:0 1rem;color:#202124}li{margin:1rem 0}a{color:#1769aa}</style></head>
<body><h1>Website previews</h1><p>Choose a site. Open previews refresh when you save a change.</p><ul>""" + "".join(links) + """</ul><script>new EventSource('/__events__').onmessage=()=>location.reload()</script></body></html>"""

    def copyfile(self, source, outputfile):
        if self.path.lower().split("?", 1)[0].endswith((".html", ".htm")):
            content = source.read()
            script = b"<script>new EventSource('/__events__').onmessage=()=>location.reload()</script>"
            marker = b"</body>"
            lowered = content.lower()
            if marker in lowered:
                at = lowered.rfind(marker)
                content = content[:at] + script + content[at:]
            else:
                content += script
            outputfile.write(content)
        else:
            super().copyfile(source, outputfile)


if __name__ == "__main__":
    threading.Thread(target=watch_files, daemon=True).start()
    server = ThreadingHTTPServer(("127.0.0.1", 8000), PreviewHandler)
    print("Live previews: http://localhost:8000 (Ctrl+C to stop)", flush=True)
    server.serve_forever()
