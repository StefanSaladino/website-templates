import json,math,subprocess
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw
from playwright.sync_api import sync_playwright
out=Path("glass-material-captures");out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
url="http://127.0.0.1:8765/templates/_drafts/rot67/dev/contact-correction/glass-material-study.html"
events=[1.2,3.59,5.985];duration=7.15;reports=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  for w,h in [(320,568),(390,844),(430,932),(844,390),(1440,900)]:
   page=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1)
   errors=[];page.on("pageerror",lambda e:errors.append(str(e)));page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
   page.goto(url,wait_until="load");page.wait_for_function("window.glassStudy?.ready || window.glassStudy?.error",timeout=30000)
   assert not page.evaluate("glassStudy.error"),page.evaluate("glassStudy.error")
   page.evaluate("glassStudy.hideUI(true)")
   tag=f"{w}x{h}";hits=[]
   # With the rig hidden, the optical contribution must remain identical at every frame.
   page.evaluate("glassStudy.hideRig(true);glassStudy.setGlass(true);glassStudy.draw(0,{marks:false})")
   pane0=out/f"{tag}-pane-0.png";page.screenshot(path=pane0)
   page.evaluate("glassStudy.draw(5.985,{marks:false})");pane1=out/f"{tag}-pane-1.png";page.screenshot(path=pane1)
   static=ImageChops.difference(Image.open(pane0).convert("RGB"),Image.open(pane1).convert("RGB")).getbbox() is None
   page.evaluate("glassStudy.setGlass(false)");off=out/f"{tag}-pane-off.png";page.screenshot(path=off)
   optical=ImageChops.difference(Image.open(pane0).convert("RGB"),Image.open(off).convert("RGB"))
   means=__import__("PIL.ImageStat",fromlist=["Stat"]).Stat(optical).mean
   page.evaluate("glassStudy.hideRig(false);glassStudy.draw(0,{marks:false})")
   page.screenshot(path=out/f"{tag}-rig-off.png")
   page.evaluate("glassStudy.setGlass(true)");page.screenshot(path=out/f"{tag}-rig-on.png")
   for i,t in enumerate(events):
    info=page.evaluate("(t)=>glassStudy.draw(t,{marks:false})",t);file=out/f"{tag}-hit-{i+1}.png";page.screenshot(path=file)
    page.evaluate("glassStudy.hideProp(true)");hidden=out/f"{tag}-hidden-{i+1}.png";page.screenshot(path=hidden);page.evaluate("glassStudy.hideProp(false)")
    im=ImageChops.difference(Image.open(file).convert("RGB"),Image.open(hidden).convert("RGB"))
    x,y=info["target"];d=[math.hypot(j+.5-x,k+.5-y) for k in range(max(0,int(y)-12),min(h,int(y)+13)) for j in range(max(0,int(x)-12),min(w,int(x)+13)) if max(im.getpixel((j,k)))>15]
    info["paintedPixelDistance"]=min(d) if d else None;hits.append(info)
    if (w,h)==(390,844):
     for j,offset in enumerate([-.12,-.075,-.033,0,.075,.12,.18]):
      page.evaluate("(t)=>glassStudy.draw(t,{marks:false})",t+offset);page.screenshot(path=out/f"hit-{i+1}-pose-{j}.png")
   if (w,h)==(390,844):
    for i,t in enumerate([0,.35,.77,1.20,1.54,2.58,3.59,4.96,5.985,7.15]):
     page.evaluate("(t)=>glassStudy.draw(t,{marks:false})",t);page.screenshot(path=out/f"cleanup-pose-{i}.png")
   target=hits[0]["target"];pen=max(page.evaluate("(t)=>glassStudy.draw(t,{marks:false}).depth",i*duration/260)-hits[0]["contactDepth"] for i in range(261))
   passed=all(hh["error"]<=3 and hh["paintedPixelDistance"] is not None and hh["paintedPixelDistance"]<=3 and math.dist(hh["target"],target)<.001 for hh in hits) and static and max(means)>1 and pen<1e-5 and all(hh["matte"]["protectedChanges"]==0 for hh in hits) and not errors
   report={"viewport":[w,h],"paneStatic":static,"meanOpticalDelta":means,"hits":hits,"maxPenetration":pen,"errors":errors,"pass":passed};reports.append(report);print("GLASS_REPORT "+json.dumps(report),flush=True)
   page.close()
  browser.close()
finally:
 server.terminate();(out/"report.json").write_text(json.dumps(reports,indent=2))
assert len(reports)==5 and all(x["pass"] for x in reports),"Intact pane regression failed"
