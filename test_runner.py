import subprocess
import time
import json
import urllib.request
import sys
import websocket

chrome_cmd = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    "--headless=new",
    "--disable-gpu",
    "--remote-debugging-port=9222",
    "--remote-allow-origins=*",
    "--allow-file-access-from-files",
    r"file:///C:/game/index.html"
]

proc = subprocess.Popen(chrome_cmd)
time.sleep(2.5)

def run_tests():
    req = urllib.request.urlopen("http://localhost:9222/json")
    targets = json.loads(req.read().decode('utf-8'))
    page_target = None
    for t in targets:
        if "index.html" in t.get("url", ""):
            page_target = t
            break

    if not page_target:
        print("FAIL: Could not find page target")
        return False

    ws_url = page_target["webSocketDebuggerUrl"]
    ws = websocket.create_connection(ws_url)
    msg_id = 0

    def cdp_eval(expression):
        nonlocal msg_id
        msg_id += 1
        payload = {
            "id": msg_id,
            "method": "Runtime.evaluate",
            "params": {
                "expression": expression,
                "returnByValue": True,
                "awaitPromise": True
            }
        }
        ws.send(json.dumps(payload))
        while True:
            resp = json.loads(ws.recv())
            if resp.get("id") == msg_id:
                if "error" in resp:
                    print("CDP Error:", resp["error"])
                    return None
                return resp["result"].get("result", {}).get("value")

    print("\n--- COMPREHENSIVE VERIFICATION SUITE ---")

    # 1. Test Modal Open & Close Functionality (Header '✕' and Footer 'Close' buttons)
    print("\n[TEST 1] Modal Open and Close Button Tests")
    
    # 1A: Open locations modal
    cdp_eval("document.getElementById('btn-locations').click();")
    is_open = cdp_eval("document.getElementById('locations-modal').classList.contains('open')")
    print(f"  Locations Modal Opened: {is_open}")
    assert is_open is True

    # 1B: Close via header cross button
    cdp_eval("document.getElementById('close-locations-btn').click();")
    is_closed = not cdp_eval("document.getElementById('locations-modal').classList.contains('open')")
    print(f"  Locations Modal Closed via Header Cross: {is_closed}")
    assert is_closed is True

    # 1C: Open stats modal and close via footer close button
    cdp_eval("document.getElementById('btn-stats').click();")
    stats_open = cdp_eval("document.getElementById('stats-modal').classList.contains('open')")
    print(f"  Stats Modal Opened: {stats_open}")
    assert stats_open is True

    cdp_eval("document.getElementById('footer-close-stats-btn').click();")
    stats_closed = not cdp_eval("document.getElementById('stats-modal').classList.contains('open')")
    print(f"  Stats Modal Closed via Footer Button: {stats_closed}")
    assert stats_closed is True

    # 2. Test Seattle Sky & Background Lighting
    print("\n[TEST 2] Seattle Daylight Sky & Background Mountain Lighting")
    cdp_eval("window.game.switchLocation('SEATTLE');")
    seattle_sky = cdp_eval("window.game.courtEnv.currentLocation.skyGradient[0]")
    seattle_amb = cdp_eval("window.game.courtEnv.currentLocation.ambientIntensity")
    seattle_has_south_rainier = cdp_eval("window.game.courtEnv.cityGroup.children.some(c => c.position.z < -30)")
    print(f"  Seattle Sky Top: {seattle_sky} (bright daylight), Ambient Intensity: {seattle_amb}, South Rainier/Lodges: {seattle_has_south_rainier}")
    assert seattle_sky == '#0284c7'
    assert seattle_amb >= 1.2
    assert seattle_has_south_rainier is True

    # 3. Test Real 3D Spectator People on the Stands (All 4 Venues)
    print("\n[TEST 3] 3D Spectator People on Stands in All Venues")
    venues = ['NEW_YORK', 'LOS_ANGELES', 'SEATTLE', 'DALLAS']
    for v in venues:
        cdp_eval(f"window.game.switchLocation('{v}')")
        total_objects = cdp_eval("window.game.courtEnv.cityGroup.children.length")
        # Find person groups (groups with head + torso + arms)
        spectators_count = cdp_eval("window.game.courtEnv.cityGroup.children.filter(c => c.type === 'Group' && c.children.length >= 3).length")
        print(f"  Venue {v:12s}: Total Meshes = {total_objects}, 3D Spectator People = {spectators_count}")
        assert spectators_count >= 400
        assert total_objects >= 450

    # 4. Test Racquet Net Strings & Texture
    print("\n[TEST 4] Racquet Net Strings Verification")
    racket_children = cdp_eval("window.game.player.charMesh.racketGroup.children.length")
    has_string_mesh = cdp_eval("window.game.player.charMesh.racketGroup.children.some(c => c.material && c.material.map)")
    print(f"  Player Racquet Meshes: {racket_children}, Has Net String Texture: {has_string_mesh}")
    assert racket_children >= 4
    assert has_string_mesh is True

    # 5. Test 360° Free Look Orbit Camera
    print("\n[TEST 5] 360° Free Look Orbit Navigation")
    cdp_eval("document.getElementById('btn-freelook').click();")
    cam_mode = cdp_eval("window.game.cameraCtrl.mode")
    print(f"  Free Look Mode Active: {cam_mode == 'FREE_LOOK'}")
    assert cam_mode == 'FREE_LOOK'

    # Rotate 180 degrees to look at South Grandstand & Background
    cdp_eval("window.game.cameraCtrl.freeLookYaw = Math.PI; window.game.cameraCtrl.freeLookPitch = 0.2;")
    for _ in range(12):
        cdp_eval("window.game.cameraCtrl.update(0.05, window.game.player, window.game.ai, window.game.ball);")
    cam_z = cdp_eval("window.game.camera.position.z")
    print(f"  Orbit Camera Looking South: Camera Z = {cam_z:.2f}")
    assert cam_z > 15.0

    # 6. Test Chair Umpire, Ball Kids & Line Judges
    print("\n[TEST 6] Chair Umpire, 6 Ball Kids & Line Judges Verification")
    has_umpire_tower = cdp_eval("window.game.courtEnv.courtGroup.children.some(c => c.position.x <= -6.8 && Math.abs(c.position.z) < 0.5 && c.children && c.children.length >= 10)")
    ball_kids_count = cdp_eval("window.game.courtEnv.courtGroup.children.filter(c => c.type === 'Group' && (Math.abs(c.position.z) > 14 || Math.abs(c.position.z) == 1.2)).length")
    line_judges_count = cdp_eval("window.game.courtEnv.courtGroup.children.filter(c => c.type === 'Group' && (Math.abs(c.position.z) == 6.4 || Math.abs(c.position.z) == 16.2)).length")
    total_court_props = cdp_eval("window.game.courtEnv.courtGroup.children.length")
    print(f"  Chair Umpire Tower Present: {has_umpire_tower}")
    print(f"  Ball Kids On Court: {ball_kids_count} (2 Net + 4 Baseline)")
    print(f"  Line Judges On Court: {line_judges_count} (2 Service + 2 Baseline)")
    print(f"  Total Court Group Objects: {total_court_props}")
    assert has_umpire_tower is True
    assert ball_kids_count >= 6
    assert line_judges_count >= 4

    ws.close()
    print("\n[SUCCESS] ALL TEST DIRECTIVES FULLY VERIFIED AND 100% OPERATIONAL!\n")
    return True

try:
    success = run_tests()
finally:
    proc.terminate()

sys.exit(0 if success else 1)
