import subprocess, re, time, sys, os

ADB = r"D:\android-dev\sdk\platform-tools\adb.exe"
OUT = r"D:\beatmate\tools\shots"

def sh(*args, timeout=90):
    return subprocess.run([ADB, "shell", *args], capture_output=True, timeout=timeout).stdout.decode("utf-8", "ignore")

def dump():
    sh("uiautomator", "dump", "/sdcard/ui.xml")
    x = sh("cat", "/sdcard/ui.xml")
    nodes = []
    for m in re.finditer(r"<node[^>]*>", x):
        tag = m.group(0)
        t = re.search(r'text="([^"]*)"', tag)
        d = re.search(r'content-desc="([^"]*)"', tag)
        b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', tag)
        if b:
            txt = (t.group(1) if t else "") or (d.group(1) if d else "")
            nodes.append({"text": txt, "b": tuple(map(int, b.groups()))})
    return nodes

def texts():
    return [n["text"] for n in dump() if n["text"]]

def find(text, exact=True):
    for n in dump():
        if (n["text"] == text) if exact else (text in n["text"]):
            x1, y1, x2, y2 = n["b"]
            return ((x1 + x2) // 2, (y1 + y2) // 2), n
    return None, None

def tap(text, exact=True, wait=0.8):
    p, n = find(text, exact)
    if not p:
        print("NOT FOUND:", text, "| have:", [t for t in texts() if t][:25])
        return False
    sh("input", "tap", str(p[0]), str(p[1]))
    time.sleep(wait)
    return True

def tap_xy(x, y, wait=0.8):
    sh("input", "tap", str(x), str(y)); time.sleep(wait)

def key(code, wait=0.8):
    sh("input", "keyevent", str(code)); time.sleep(wait)

def shot(name):
    png = subprocess.run([ADB, "exec-out", "screencap", "-p"], capture_output=True, timeout=60).stdout
    p = os.path.join(OUT, name)
    open(p, "wb").write(png)
    jpg = p[:-4] + ".jpg"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", p, "-vf", "scale=420:-1", "-q:v", "3", jpg])
    return jpg

def show(title):
    print("== " + title + " ==")
    print(" | ".join([t for t in texts() if t][:40]))
