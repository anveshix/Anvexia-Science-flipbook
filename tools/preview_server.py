#!/usr/bin/env python3
"""Preview server for the Anvexia flipbook (port 8080).

Identical to `python3 -m http.server` except EVERY response carries
`Cache-Control: no-store` — a rebuilt index.html must appear on reload,
never a stale cached copy (the old server sent only Last-Modified, which
let browsers keep serving an outdated page after a rebuild).
"""
import http.server
import sys


class NoStoreHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    server = http.server.ThreadingHTTPServer(("0.0.0.0", port), NoStoreHandler)
    print(f"preview server on http://0.0.0.0:{port} (Cache-Control: no-store)", flush=True)
    server.serve_forever()
