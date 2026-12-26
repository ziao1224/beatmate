import os, sys, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, "web")
OUT = os.path.join(ROOT, "app", "src", "main", "assets", "index.html")

tpl = open(os.path.join(WEB, "template.html"), encoding="utf-8").read()
css = open(os.path.join(WEB, "style.css"), encoding="utf-8").read()
js = open(os.path.join(WEB, "app.js"), encoding="utf-8").read()

assert "/*__CSS__*/" in tpl and "/*__JS__*/" in tpl
html = tpl.replace("/*__CSS__*/", css).replace("/*__JS__*/", js)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write(html)
print("built", OUT, len(html), "chars")
