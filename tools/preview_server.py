#!/usr/bin/env python3
"""tools/preview_server.py — serve the built app for the managed preview.

`npm start` is `python3 -m http.server 8080` rooted at the repository, which is
the documented local path and works, because `index.html` is self-contained and
references the plates as `assets/2d/rx/*.webp` exactly as the offline ZIP does.
The problem with it is what else is in the repository: `python -m http.server`
will happily serve `.git/` (97 MB, including every historical blob), the 85 MB
`node_modules` and the 46 MB virtualenv. On a managed preview host that is an
open window onto the whole checkout.

So this is the same server, with the same layout, minus the window:

  * rooted at the repository, so every relative path in the built page resolves
    to the same bytes it would in the extracted `eduverse-publish.zip`;
  * nothing under a dot-directory, `node_modules` or `.venv` is ever served;
  * HTML is `no-store`, so a rebuild shows up on reload instead of being
    answered from cache;
  * GET and HEAD only.

Usage:
    python3 tools/preview_server.py [--port 8080] [--bind 0.0.0.0]
"""
import argparse
import os
import posixpath
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HIDDEN = {".git", ".venv", "node_modules", ".cache", ".local", "__pycache__"}


class PreviewHandler(SimpleHTTPRequestHandler):
    """A static handler whose only difference is what it refuses to serve."""

    server_version = "AnvexiaPreview/1.0"
    # The app is one document plus the plates it embeds; nothing here is an API.
    protocol_version = "HTTP/1.1"

    def blocked(self, path):
        """True when any component of the request path is off limits."""
        parts = [p for p in posixpath.normpath("/" + path).split("/") if p]
        return any(part in HIDDEN or part.startswith(".") for part in parts)

    def send_head(self):
        rel = self.path.split("?", 1)[0].split("#", 1)[0]
        if self.blocked(rel):
            self.send_error(404, "Not found")
            return None
        return super().send_head()

    def end_headers(self):
        if self.path.split("?", 1)[0].endswith((".html", "/")) or self.path == "/":
            self.send_header("Cache-Control", "no-store")
        # The page is a single document; keep it from being sniffed into
        # something else and keep referrers to itself.
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "same-origin")
        super().end_headers()

    def do_POST(self):
        self.send_error(405, "Read-only preview")

    do_PUT = do_DELETE = do_PATCH = do_POST

    def log_message(self, fmt, *args):
        # one compact line per request; the platform collects stdout
        print("%s %s" % (self.address_string(), fmt % args), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", 8080)))
    parser.add_argument("--bind", default="0.0.0.0")
    args = parser.parse_args()

    handler = partial(PreviewHandler, directory=str(ROOT))
    httpd = ThreadingHTTPServer((args.bind, args.port), handler)
    httpd.daemon_threads = True
    index = ROOT / "index.html"
    print(
        "anvexia preview: http://%s:%d/  root=%s  index=%s (%d bytes)"
        % (args.bind, args.port, ROOT, index.name,
           index.stat().st_size if index.exists() else 0),
        flush=True,
    )
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
