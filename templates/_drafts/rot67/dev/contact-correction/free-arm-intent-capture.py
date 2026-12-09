import json,math,subprocess
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
out=Path("free-arm-intent-captures");out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
root="http://127.0.0.1:8765/templates/_drafts/rot67/dev/contact-correction/"
def diff(a,b):return ImageChops.difference(Image.open(a).convert("RGB"),Image.open(b).convert("RGB"))
reports=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  for w,h in [(320,568),(390,844),(430,932),(844,390),(1440,900)]:
   page=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1);errors=[]
   page.on("pageerror",lambda e:errors.append(str(e)));page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
   page.goto(root+"free-arm-intent-study.html",wait_until="load");page.wait_for_function("window.fractureStudy?.ready || window.fractureStudy?.error",timeout=60000);assert not page.evaluate("fractureStudy.error"),page.evaluate("fractureStudy.error")
   page.evaluate("fractureStudy.hideUI(true)")
   tag=f"{w}x{h}"
   def draw(t):return page.evaluate("(t)=>fractureStudy.draw(t,{marks:false})",t)
   def shot(n):f=out/f"{tag}-{n}.png";page.screenshot(path=f);return f
   old=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1);old.goto(root+"shatter-final-study.html");old.wait_for_function("window.fractureStudy?.ready || window.fractureStudy?.error",timeout=45000);old.evaluate("fractureStudy.hideUI(true)")
   eq=[];lockedDeltas=[]
   for i,t in enumerate([0,1.2,3.59,5.985,6.25,7.15]):
    draw(t);new=shot(f"locked-{i}");old.evaluate("(t)=>fractureStudy.draw(t,{marks:false})",t);previous=out/f"{tag}-approved-{i}.png";old.screenshot(path=previous);d=diff(new,previous);eq.append(d.getbbox() is None);lockedDeltas.append({"mean":ImageStat.Stat(d).mean,"bbox":d.getbbox()})
   old.close()
   poses=[];paths=[]
   for i,t in enumerate([7.15,7.35,7.68,8.05,8.35,8.67,9.07,9.50,9.85]):
    info=draw(t);poses.append(info);paths.append(shot(f"raise-{i}"))
   final=poses[-1];delta=max(ImageStat.Stat(diff(paths[2],paths[-1])).mean)
   rewind=draw(0);replay=draw(9.85)
   passed=all(eq) and not errors and final["armMatte"]["protectedChanges"]==0 and final["arm"]["forwardPalm"]>.65 and final["arm"]["palmNormal"][0]<-.25 and 72<final["arm"]["elbowAngle"]<100 and final["arm"]["projected"]["wristInward"]>2 and final["arm"]["E"][1]<final["arm"]["S"][1]-.30 and final["arm"]["projected"]["elbowOutside"]>8 and final["arm"]["projected"]["lowerLength"]>10 and poses[3]["arm"]["opening"]==0 and poses[3]["arm"]["projected"]["elbowOutside"]>5 and final["arm"]["handScale"]==1.16 and final["arm"]["components"]==1 and final["arm"]["opening"]==1 and final["arm"]["blend"]==1 and all(x["arm"]["meshDepth"]<x["contactDepth"] for x in poses) and all(x["matte"]["protectedChanges"]==0 for x in poses) and all(x["damage"]["hole"] for x in poses) and delta>.08 and rewind["arm"]["blend"]==0 and replay["arm"]["W"]==final["arm"]["W"]
   report={"viewport":[w,h],"lockedFramesIdentical":eq,"lockedDeltas":lockedDeltas,"finalArm":{k:v for k,v in final["arm"].items() if k!="fingers"},"maxDepth":max(x["arm"]["meshDepth"] for x in poses),"poseDelta":delta,"errors":errors,"pass":passed}
   reports.append(report);print("FREE_ARM_INTENT_REPORT "+json.dumps(report),flush=True);page.close()
  browser.close()
finally:
 server.terminate();(out/"report.json").write_text(json.dumps(reports,indent=2))
assert len(reports)==5 and all(r["pass"] for r in reports),"Final intent regression failed"
