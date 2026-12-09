import json,subprocess,math
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
out=Path("charge-captures");out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
root="http://127.0.0.1:8765/templates/_drafts/rot67/dev/contact-correction/"
reports=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  for w,h in [(320,568),(390,844),(430,932),(844,390),(1440,900)]:
   page=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1);errors=[]
   page.on("pageerror",lambda e:errors.append(str(e)));page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
   page.goto(root+"charge-study.html");page.wait_for_function("window.fractureStudy?.ready || window.fractureStudy?.error",timeout=60000);assert not page.evaluate("fractureStudy.error"),page.evaluate("fractureStudy.error")
   page.evaluate("fractureStudy.hideUI(true)")
   tag=f"{w}x{h}"
   def draw(t):return page.evaluate("(t)=>fractureStudy.draw(t,{marks:false})",t)
   def shot(n):f=out/f"{tag}-{n}.png";page.screenshot(path=f);return f
   old=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1);old.goto(root+"free-arm-intent-study.html");old.wait_for_function("window.fractureStudy?.ready || window.fractureStudy?.error",timeout=60000);old.evaluate("fractureStudy.hideUI(true)")
   eq=[];deltas=[]
   for i,t in enumerate([0,1.2,3.59,5.985,6.25,7.15,8.05,9.85]):
    draw(t);new=shot(f"locked-{i}");old.evaluate("(t)=>fractureStudy.draw(t,{marks:false})",t);previous=out/f"{tag}-approved-{i}.png";old.screenshot(path=previous);d=ImageChops.difference(Image.open(new).convert("RGB"),Image.open(previous).convert("RGB"));eq.append(d.getbbox() is None);deltas.append({"mean":ImageStat.Stat(d).mean,"bbox":d.getbbox()})
   old.close()
   crossing=[];first=None;stride=[]
   for i in range(82):
    t=9.85+i*.02;f=draw(t);stride.append(f['arm'])
    if i%10==0 or i==81:shot(f"reach-{i:02}")
    if f["frontVisible"]:
     if first is None:first=t;shot("first-crossing")
     audit=page.evaluate("fractureStudy.crossingAudit()");crossing.append({"t":t,**audit})
   final=draw(11.48);shot("settled");pixels=page.evaluate("fractureStudy.frontPixels()");audit=page.evaluate("fractureStudy.crossingAudit()")
   rewind=draw(0);empty=page.evaluate("fractureStudy.frontPixels()");replay=draw(11.48)
   minmargin=min((x["minMargin"] for x in crossing if x["minMargin"] is not None),default=-999)
   passed=max(x['lean'] for x in stride)>.13 and max(x['feet'][0]['lift'] for x in stride)>.35 and max(x['feet'][1]['lift'] for x in stride)>.35 and all(eq) and not errors and first is not None and first>9.85 and final["frontVisible"] and pixels>50 and audit["samples"]>0 and audit["maxZ"]>final["contactDepth"]+.25 and minmargin>2 and not rewind["frontVisible"] and empty==0 and replay["arm"]["W"]==final["arm"]["W"] and final["damage"]["hole"] and final["matte"]["protectedChanges"]==0
   report={"viewport":[w,h],"lockedFramesIdentical":eq,"lockedDeltas":deltas,"firstCross":first,"minEdgeClearancePx":minmargin,"frontPixels":pixels,"finalAudit":audit,"wrist":final["arm"]["W"],"errors":errors,"pass":passed}
   reports.append(report);print("CHARGE_REPORT "+json.dumps(report),flush=True);page.close()
  browser.close()
finally:
 server.terminate();(out/"report.json").write_text(json.dumps(reports,indent=2))
assert len(reports)==5 and all(r["pass"] for r in reports),"Charge regression failed"
