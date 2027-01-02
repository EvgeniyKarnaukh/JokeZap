"""Optional Chromium screenshots and retry test against next start.

Run after the environment-free build:
CHROMIUM_PATH=/path/to/chromium python tests/route-status-browser.py /tmp/route-status
No application dependencies or hosted services are required.
"""
import json
import os
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
PORT = int(os.environ.get("ROUTE_BROWSER_PORT", "3289"))
ORIGIN = f"http://127.0.0.1:{PORT}"


class Fixture(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        query = parse_qs(urlparse(self.path).query)
        rows = []
        if not self.server.fail and self.path.startswith("/rest/v1/joke_entries"):
            if query.get("slug", ["eq.recovery-joke"])[0] == "eq.recovery-joke":
                rows = [{"id": "test", "slug": "recovery-joke", "setup": "Recovered fixture.", "punchline": "All good.",
                         "category": "work", "locale": "en", "status": "published", "rating": 0, "vote_count": 0}]
        data = json.dumps(rows).encode()
        self.send_response(503 if self.server.fail else 200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


db = ThreadingHTTPServer(("127.0.0.1", 0), Fixture)
db.fail = False
threading.Thread(target=db.serve_forever, daemon=True).start()
env = {**os.environ, "NEXT_PUBLIC_SUPABASE_URL": f"http://127.0.0.1:{db.server_port}",
       "NEXT_PUBLIC_SUPABASE_ANON_KEY": "test-public"}
env.pop("SUPABASE_SERVICE_ROLE_KEY", None)
env.pop("JOKEZAP_APP_SECRET", None)
with (OUT / "server.log").open("w") as log:
    app = subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", str(PORT)],
                           env=env, stdout=log, stderr=log)
    try:
        for _ in range(100):
            if "Ready" in (OUT / "server.log").read_text():
                break
            if app.poll() is not None:
                raise RuntimeError("Server exited")
            time.sleep(.1)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
            for width, height in ((360, 640), (1280, 800)):
                for theme in ("light", "dark"):
                    for status, path, title in ((404, "/joke/missing-joke", "We lost the punchline."),
                                                (503, "/joke/recovery-joke", "That wasn’t part of the joke.")):
                        db.fail = status == 503
                        ctx = browser.new_context(viewport={"width": width, "height": height}, color_scheme=theme)
                        page = ctx.new_page()
                        response = page.goto(ORIGIN + path, wait_until="networkidle")
                        assert response.status == status
                        assert page.get_by_role("heading", name=title).is_visible()
                        assert page.evaluate("document.documentElement.scrollWidth") == width
                        assert page.evaluate("localStorage.getItem('jokezap-analytics-consent')") is None
                        page.screenshot(path=OUT / f"{status}-{width}x{height}-{theme}.png")
                        if status == 503:
                            db.fail = False
                            with page.expect_navigation() as navigation:
                                page.get_by_role("link", name="Try again").click()
                            assert navigation.value.status == 200
                            assert page.url == ORIGIN + path
                            page.get_by_text("Recovered fixture.", exact=True).first.wait_for(state="visible", timeout=10000)
                        print(status, width, height, theme, "passed")
                        ctx.close()
            browser.close()
    finally:
        app.terminate()
        app.wait(timeout=10)
        db.shutdown()
        db.server_close()
