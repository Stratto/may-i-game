"""Draws the shipped art from the crest sources: python3 make.py (writes art/crest-*.webp and public/icon-*.png)."""
import io, os, re
from PIL import Image
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(H, "../../../.."))
src = open(os.path.join(H, "combo.py")).read(); html = re.search(r"H='''(.*?)'''", src, re.S).group(1)
html = re.sub(r"document\.body\.insertAdjacentHTML.*?</script>", "</script>", html, flags=re.S)
html = html.replace("background:#0B5866", "background:transparent").replace("logo-appicon.png", "icon-512-before.png")
page_file = os.path.join(H, "_make.html"); open(page_file, "w").write(html)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={"width": 900, "height": 800}); g.goto("file://" + page_file.replace(" ", "%20")); g.wait_for_timeout(800)
    def draw(js, w, h):
        g.evaluate("(a) => { document.body.querySelectorAll('.out').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'out'; d.style.cssText = 'position:absolute;left:0;top:0'; d.innerHTML = eval(a); document.body.append(d); }", js)
        g.evaluate("document.fonts.ready"); g.wait_for_timeout(1500)
        return Image.open(io.BytesIO(g.screenshot(clip={"x": 0, "y": 0, "width": w, "height": h}, omit_background=True)))
    crest = lambda k: "`<svg viewBox=\"0 0 640 643\" width=640 style=\"margin:0\">${V['%s']}</svg>`" % k
    for k, name in (("split", "crest-both"), ("rum", "crest-rummy")):
        draw(crest(k), 640, 643).save(os.path.join(ROOT, "art", name + ".webp"), quality=86, method=6)
    icon = draw("ic.replace('width=200','width=512').replace('border-radius:44px','margin:0')", 512, 512).convert("RGB")
os.remove(page_file)
for n, f in ((512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")): icon.resize((n, n), Image.LANCZOS).save(os.path.join(ROOT, "public", f), optimize=True)
