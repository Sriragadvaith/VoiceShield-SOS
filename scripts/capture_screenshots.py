import os
import sys
import time
import subprocess
import http.server
import socketserver
import threading

PORT = 5174
DIST_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dist"))
SCREENSHOTS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "screenshots"))
os.makedirs(SCREENSHOTS_DIR, exist_ok=True)

class SPAHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIST_DIR, **kwargs)

    def do_GET(self):
        # Serve index.html for SPA client-side routes
        path = self.translate_path(self.path)
        if not os.path.exists(path) or os.path.isdir(path):
            self.path = "/index.html"
        return super().do_GET()

def start_server():
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), SPAHandler) as httpd:
        print(f"Serving at port {PORT}")
        httpd.serve_forever()

server_thread = threading.Thread(target=start_server, daemon=True)
server_thread.start()
time.sleep(1)

CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
if not os.path.exists(CHROME_PATH):
    CHROME_PATH = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

VIEWPORTS = [
    ("mobile_375px", 375, 812),
    ("tablet_768px", 768, 1024),
    ("desktop_1440px", 1440, 900),
]

for name, w, h in VIEWPORTS:
    # 1. Light Mode (default)
    light_out = os.path.join(SCREENSHOTS_DIR, f"{name}_light.png")
    cmd_light = [
        CHROME_PATH,
        "--headless=new",
        "--disable-gpu",
        f"--window-size={w},{h}",
        f"--screenshot={light_out}",
        f"http://localhost:{PORT}/",
    ]
    print(f"Capturing Light Mode: {name} ({w}x{h})...")
    subprocess.run(cmd_light, check=True)

    # 2. Dark Mode (with dark preference flag)
    dark_out = os.path.join(SCREENSHOTS_DIR, f"{name}_dark.png")
    cmd_dark = [
        CHROME_PATH,
        "--headless=new",
        "--disable-gpu",
        "--blink-settings=forceDarkModeEnabled=true",
        f"--window-size={w},{h}",
        f"--screenshot={dark_out}",
        f"http://localhost:{PORT}/",
    ]
    print(f"Capturing Dark Mode: {name} ({w}x{h})...")
    subprocess.run(cmd_dark, check=True)

# Also capture the user dashboard with the SOS button
for name, w, h in [("dashboard_375px", 375, 812), ("dashboard_1440px", 1440, 900)]:
    dash_out = os.path.join(SCREENSHOTS_DIR, f"{name}_light.png")
    cmd = [
        CHROME_PATH,
        "--headless=new",
        "--disable-gpu",
        f"--window-size={w},{h}",
        f"--screenshot={dash_out}",
        f"http://localhost:{PORT}/dashboard",
    ]
    subprocess.run(cmd, check=True)

print("Screenshots capture completed successfully!")
