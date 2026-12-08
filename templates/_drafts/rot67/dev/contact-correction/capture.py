import json, math, os, subprocess, time
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
out=Path("contact-captures");out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
url="http://127.0.0.1:8765/templates/_drafts/rot67/dev/contact-correction/"
report=[]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        for w,h in [(320,568),(390,844),(430,932),(844,390),(1440,900)]:
            page=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1)
            errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(url,wait_until="load");page.wait_for_function("window.contactStudy?.ready || window.contactStudy?.error")
            assert not page.evaluate("window.contactStudy.error"),page.evaluate("window.contactStudy.error")
            page.evaluate("contactStudy.hideUI(true)")
            tag=f"{w}x{h}"
            info=page.evaluate("contactStudy.draw(2.03,{legacy:false,marks:false})")
            page.screenshot(path=out/f"{tag}-corrected.png")
            page.evaluate("contactStudy.hideProp(true)");page.screenshot(path=out/f"{tag}-no-prop.png")
            page.evaluate("contactStudy.hideProp(false);contactStudy.draw(2.03,{legacy:true,marks:false})")
            page.screenshot(path=out/f"{tag}-legacy.png")
            page.evaluate("contactStudy.draw(2.03,{legacy:false,marks:true})")
            page.screenshot(path=out/f"{tag}-contact-guides.png")
            for i,t in enumerate([1.94,1.97,2.00,2.03,2.075,2.10,2.14]):
                page.evaluate("(t)=>contactStudy.draw(t,{legacy:false,marks:false})",t)
                if (w,h)==(390,844):page.screenshot(path=out/f"{tag}-sequence-{i}.png")
            def nearest_delta(a,b,xy):
                im=ImageChops.difference(Image.open(a).convert("RGB"),Image.open(b).convert("RGB"))
                x,y=xy; points=[]
                for j in range(max(0,int(y)-12),min(h,int(y)+13)):
                    for i in range(max(0,int(x)-12),min(w,int(x)+13)):
                        if max(im.getpixel((i,j)))>15:points.append(math.hypot(i+.5-x,j+.5-y))
                return min(points) if points else None
            info["paintedPixelDistance"]=nearest_delta(out/f"{tag}-corrected.png",out/f"{tag}-no-prop.png",info["target"])
            info["legacyPaintedPixelDistance"]=nearest_delta(out/f"{tag}-legacy.png",out/f"{tag}-no-prop.png",info["target"])
            info["pageErrors"]=errors
            info["pass"]=info["error"]<=max(3,.005*min(w,h)) and info["paintedPixelDistance"] is not None and info["paintedPixelDistance"]<=max(3,.005*min(w,h)) and not errors
            report.append(info);print("CONTACT_REPORT "+json.dumps(info),flush=True)
            page.close()
        browser.close()
finally:
    server.terminate()
    (out/"report.json").write_text(json.dumps(report,indent=2))
assert len(report)==5 and all(x["pass"] for x in report), "Contact gate engineering check failed"
