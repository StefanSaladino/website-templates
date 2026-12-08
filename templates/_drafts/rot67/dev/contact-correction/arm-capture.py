import json,math,subprocess
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw
from playwright.sync_api import sync_playwright
out=Path("arm-captures");out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
url="http://127.0.0.1:8765/templates/_drafts/rot67/dev/contact-correction/arm-study.html"
reports=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True)
  for w,h in [(320,568),(390,844),(430,932),(844,390),(1440,900)]:
   page=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1)
   errs=[];page.on("pageerror",lambda e:errs.append(str(e)))
   page.goto(url,wait_until="load");page.wait_for_function("window.contactStudy?.ready || window.contactStudy?.error")
   assert not page.evaluate("window.contactStudy.error"),page.evaluate("window.contactStudy.error")
   page.evaluate("contactStudy.hideUI(true)")
   tag=f"{w}x{h}"
   info=page.evaluate("contactStudy.draw(1.20,{marks:false})")
   page.screenshot(path=out/f"{tag}-contact.png")
   page.evaluate("contactStudy.hideProp(true)");page.screenshot(path=out/f"{tag}-no-prop.png")
   page.evaluate("contactStudy.hideProp(false)")
   diff=ImageChops.difference(Image.open(out/f"{tag}-contact.png").convert("RGB"),Image.open(out/f"{tag}-no-prop.png").convert("RGB"))
   x,y=info["target"];distances=[math.hypot(i+.5-x,j+.5-y) for j in range(max(0,int(y)-12),min(h,int(y)+13)) for i in range(max(0,int(x)-12),min(w,int(x)+13)) if max(diff.getpixel((i,j)))>15]
   info["paintedPixelDistance"]=min(distances) if distances else None
   det=[page.evaluate("(t)=>contactStudy.draw(t,{marks:false})",i/100)["minDet"] for i in range(181)]
   info["minDetAllFrames"]=min(det);info["pageErrors"]=errs
   info["pass"]=info["error"]<=3 and info["paintedPixelDistance"] is not None and info["paintedPixelDistance"]<=3 and min(det)>.10 and not errs
   reports.append(info);print("ARM_REPORT "+json.dumps(info),flush=True)
   if (w,h)==(390,844):
    shots=[]
    for i,t in enumerate([0,.42,.82,1.05,1.15,1.20,1.35,1.80]):
     page.evaluate("(t)=>contactStudy.draw(t,{marks:false})",t);path=out/f"sequence-{i}.png";page.screenshot(path=path);shots.append((t,path))
    sheet=Image.new("RGB",(4*234,2*526),(13,18,23));d=ImageDraw.Draw(sheet)
    for i,(t,path) in enumerate(shots):
     x=(i%4)*234;y=(i//4)*526;im=Image.open(path).convert("RGB").resize((234,506));sheet.paste(im,(x,y));d.text((x+5,y+508),f"{t:.2f}s",fill="white")
    sheet.save(out/"contact-sheet.jpg",quality=83)
   page.close()
  browser.close()
finally:
 server.terminate();(out/"report.json").write_text(json.dumps(reports,indent=2))
assert len(reports)==5 and all(x["pass"] for x in reports),"engineering gate failed"
