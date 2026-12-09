import json,subprocess,math
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
out=Path("lens-final-captures");out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
root="http://127.0.0.1:8765/templates/_drafts/rot67/dev/contact-correction/"
reports=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  for w,h in [(320,568),(390,844),(430,932),(844,390),(1440,900)]:
   page=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1);errors=[]
   page.on("pageerror",lambda e:errors.append(str(e)));page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
   page.goto(root+"lens-final-study.html");page.wait_for_function("window.fractureStudy?.ready || window.fractureStudy?.error",timeout=60000);assert not page.evaluate("fractureStudy.error"),page.evaluate("fractureStudy.error")
   page.evaluate("fractureStudy.hideUI(true)")
   tag=f"{w}x{h}"
   def draw(t):return page.evaluate("(t)=>fractureStudy.draw(t,{marks:false})",t)
   def shot(n):f=out/f"{tag}-{n}.png";page.screenshot(path=f);return f
   old=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1);old.goto(root+"charge-study.html");old.wait_for_function("window.fractureStudy?.ready || window.fractureStudy?.error",timeout=60000);old.evaluate("fractureStudy.hideUI(true)")
   eq=[];deltas=[]
   for i,t in enumerate([0,1.2,3.59,5.985,6.25,7.15,8.05,9.85,10.5,10.85,11.48]):
    draw(t);new=shot(f"locked-{i}");old.evaluate("(t)=>fractureStudy.draw(t,{marks:false})",t);previous=out/f"{tag}-approved-{i}.png";old.screenshot(path=previous);d=ImageChops.difference(Image.open(new).convert("RGB"),Image.open(previous).convert("RGB"));eq.append(d.getbbox() is None);deltas.append({"mean":ImageStat.Stat(d).mean,"bbox":d.getbbox()})
   old.close()
   start=draw(11.48);before=page.evaluate("fractureStudy.frontPixels()")
   frames=[]
   for i in range(40):
    t=min(12.25,11.48+i*.02);f=draw(t);audit=page.evaluate("fractureStudy.crossingAudit()");pixels=page.evaluate("fractureStudy.frontPixels()")
    frames.append({"t":t,"audit":audit,"pixels":pixels,"cam":f["camera"]["position"],"scale":f["paneMagnification"]})
    if i%5==0 or i==39:shot(f"lens-{i:02}")
   final=draw(12.25);shot("near-lens");fg=page.evaluate("fractureStudy.foregroundStats()");end=fg["pixels"];audit=page.evaluate("fractureStudy.crossingAudit()")
   rewind=draw(0);empty=page.evaluate("fractureStudy.frontPixels()");replay=draw(12.25)
   margins=[x["audit"]["minMargin"]/x["scale"] for x in frames if x["audit"]["minMargin"] is not None]
   gap=min(x["cam"][2]-x["audit"]["maxZ"] for x in frames if x["audit"]["maxZ"] is not None)
   eyes=final["arm"]["eyeScreen"];eyeInFrame=all(.06*w<x<.94*w and .06*h<y<.94*h for x,y in eyes)
   palm=final["arm"]["palmScreen"];palmCentered=.28*w<palm[0]<.72*w and .30*h<palm[1]<.76*h
   eyesUnblocked=len(fg["eyeOcclusion"])==2 and max(fg["eyeOcclusion"])<.20
   passed=eyeInFrame and eyesUnblocked and palmCentered and final["arm"]["handFinish"]["roughness"]>.5 and final["arm"]["handFinish"]["clearcoat"]<.15 and all(eq) and not errors and final["frontVisible"] and before>0 and end>before*4 and end>w*h*.035 and end<w*h*.88 and audit["samples"]>0 and min(margins,default=-999)>2 and gap>.12 and final["camera"]["position"][2]>final["contactDepth"] and final["arm"]["handScale"]==1.16 and rewind["camera"]["position"][2]==19 and rewind["paneMagnification"]==1 and empty==0 and replay["arm"]["W"]==final["arm"]["W"]
   report={"viewport":[w,h],"lockedFramesIdentical":eq,"lockedDeltas":deltas,"eyes":eyes,"eyeInFrame":eyeInFrame,"foreground":fg,"palm":palm,"palmCentered":palmCentered,"beforePixels":before,"finalPixels":end,"growth":end/max(1,before),"clearancePxAtOriginalScale":min(margins,default=-999),"minLensGap":gap,"finalAudit":audit,"errors":errors,"pass":passed}
   reports.append(report);print("LENS_FINAL_REPORT "+json.dumps(report),flush=True);page.close()
  browser.close()
finally:
 server.terminate();(out/"report.json").write_text(json.dumps(reports,indent=2))
assert len(reports)==5 and all(r["pass"] for r in reports),"Final lens regression failed"
