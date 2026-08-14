import subprocess
import time
import json
import urllib.request

# Start Chrome in headless remote debugging mode
chrome_cmd = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    "--headless=new",
    "--disable-gpu",
    "--remote-debugging-port=9222",
    "--allow-file-access-from-files",
    r"file:///C:/game/index.html"
]

proc = subprocess.Popen(chrome_cmd)
time.sleep(2)

try:
    # Query targets
    req = urllib.request.urlopen("http://localhost:9222/json")
    targets = json.loads(req.read().decode('utf-8'))
    print("Found targets:", len(targets))
    for t in targets:
        print(f"Title: {t.get('title')}, URL: {t.get('url')}")
finally:
    proc.terminate()
