"""Optional real-browser regression check; run from the repository root.

Requires Python Playwright and Chromium (CHROMIUM_PATH may select an installed
binary). `python tests/first-screen.py after /tmp/first-screen` asserts the
layout and saves screenshots. Use `before` on the base commit for comparison.
The database is an isolated HTTP fixture; no hosted services are contacted.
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

MODE = sys.argv[1]
OUT = Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
assert MODE in ("before", "after")
SETUP = "My boss asked everyone to join a quick meeting about how to save time today."
PUNCHLINE = "It lasted the entire afternoon."
assert len((SETUP + " " + PUNCHLINE).split()) == 20
LONG_SETUP = "\n".join([
    "This is the first line of a long joke.",
    "The second line is also worth reading.",
    "The third line must be visible too.",
    "The fourth line continues the story.",
] * 4)
DB_PORT = int(os.environ.get("FIRST_SCREEN_DB_PORT", "3251"))
PORT = int(os.environ.get("FIRST_SCREEN_PORT", "3252"))
ORIGIN = f"http://127.0.0.1:{PORT}"


class Fixture(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_HEAD(self):
        self.respond(head=True)

    def do_GET(self):
        self.respond(head=False)

    def respond(self, head):
        url = urlparse(self.path)
        query = parse_qs(url.query)
        rows = []
        if url.path.endswith("joke_site_settings"):
            rows = [{"schema_version": 3}]
        elif url.path.endswith("joke_categories"):
            rows = [{"slug": "work", "name": "Work", "description": "Office life", "mark": "W"}]
        elif url.path.endswith("joke_entries"):
            slug = query.get("slug", [""])[0]
            long = "long-work" in slug or ("eq." not in slug and self.server.long)
            rows = [{
                "id": "00000000-0000-0000-0000-000000000001",
                "slug": "long-work" if long else "short-work",
                "setup": LONG_SETUP if long else SETUP,
                "punchline": PUNCHLINE,
                "category": "work", "status": "published", "locale": "en",
                "revision": 1, "word_count": 100 if long else 20,
                "length_kind": "long" if long else "quick", "tone": "office",
                "rating": 0, "vote_count": 0, "share_count": 0,
                "published_at": "2026-01-01T00:00:00.000Z",
            }]
        data = json.dumps(rows).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Range", f"0-{max(0, len(rows) - 1)}/{len(rows)}")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if not head:
            self.wfile.write(data)


def check(browser, mock, width, height, theme, slug):
    mock.long = slug == "home-long"
    is_home = slug.startswith("home")
    is_long = slug in ("long-work", "home-long")
    context = browser.new_context(
        viewport={"width": width, "height": height}, color_scheme=theme,
        reduced_motion="reduce",
    )
    try:
        page = context.new_page()
        analytics = []
        page.on("request", lambda request: analytics.append(request.url)
                if "/api/analytics" in request.url or "googletagmanager" in request.url else None)
        page.goto(ORIGIN + ("/" if is_home else "/joke/" + slug), wait_until="networkidle")
        card = page.locator(".random-card" if is_home else ".single-joke-card").first
        setup = card.locator(".reading-setup")
        setup.wait_for()
        consent = page.locator(".consent-panel")
        consent.wait_for()
        setup_box = setup.bounding_box()
        punch_box = card.locator(".reading-punchline").bounding_box()
        bar = consent.bounding_box()
        line_height = setup.evaluate("e => parseFloat(getComputedStyle(e).lineHeight)")
        end = setup_box["y"] + line_height * 3 if is_long else punch_box["y"] + punch_box["height"]
        overlap = bar["y"] < end and bar["y"] + bar["height"] > setup_box["y"]
        scroll_width = page.evaluate("document.documentElement.scrollWidth")
        print(MODE, width, height, theme, slug, "setup", round(setup_box["y"]),
              "end", round(end), "consent", round(bar["y"]), round(bar["height"]),
              "scroll", scroll_width, flush=True)
        if (width, height) in [(360, 640), (1280, 800)] and slug in ("home", "short-work"):
            # Hide only the development tooling indicator; it is absent in production.
            page.add_style_tag(content="nextjs-portal { display: none !important }")
            page.screenshot(path=str(OUT / f"{slug}-{width}x{height}-{theme}.png"), animations="disabled")
        if MODE == "after":
            assert end <= height and not overlap, (slug, width, height, end, bar)
            assert bar["y"] >= 0 and bar["y"] + bar["height"] <= height
            assert scroll_width <= width
            assert page.locator("h1").count() == 1
            assert not analytics
            for button in (card.locator(".rating-control button, .joke-actions button, .share-menu summary").all()
                           + page.locator(".another-button, .consent-choices button").all()):
                box = button.bounding_box()
                assert box["height"] >= 44 and box["width"] >= 44, box
            page.keyboard.press("Tab")
            focus = page.locator(":focus-visible").first
            assert focus.evaluate("e => getComputedStyle(e).outlineStyle !== 'none'")
    finally:
        context.close()


mock = ThreadingHTTPServer(("127.0.0.1", DB_PORT), Fixture)
mock.long = False
threading.Thread(target=mock.serve_forever, daemon=True).start()
env = {
    **os.environ,
    "NEXT_PUBLIC_SUPABASE_URL": f"http://127.0.0.1:{DB_PORT}",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY": "test-public",
    "SUPABASE_SERVICE_ROLE_KEY": "test-private",
    "JOKEZAP_APP_SECRET": "test-app-secret-at-least-thirty-two-characters",
    "NEXT_PUBLIC_SITE_URL": ORIGIN,
}
with (OUT / "server.log").open("w") as log:
    server = subprocess.Popen([
        "node", "node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1",
        "--port", str(PORT),
    ], env=env, stdout=log, stderr=log)
    try:
        for _ in range(60):
            if "Ready" in (OUT / "server.log").read_text():
                break
            if server.poll() is not None:
                raise RuntimeError("Next.js exited; see server.log")
            time.sleep(1)
        else:
            raise RuntimeError("Next.js startup timed out")
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"],
            )
            sizes = [(360, 640), (1280, 800)] if MODE == "before" else [
                (360, 640), (390, 664), (1280, 800), (320, 640),
            ]
            slugs = ["home", "short-work"] if MODE == "before" else [
                "home", "short-work", "long-work", "home-long",
            ]
            for width, height in sizes:
                for theme in ("light", "dark"):
                    for slug in slugs:
                        check(browser, mock, width, height, theme, slug)
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=15)
        mock.shutdown()
