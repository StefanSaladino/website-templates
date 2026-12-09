import json,math,subprocess
from pathlib import Path
from PIL import Image,ImageChops,ImageStat,ImageDraw
from playwright.sync_api import sync_playwright
out=Path("shatter-final-captures");out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
root="http://127.0.0.1:8765/templates/_drafts/rot67/dev/contact-correction/"
events=[1.2,3.59,5.985];reports=[]
def delta(a,b):return ImageChops.difference(Image.open(a).convert("RGB"),Image.open(b).convert("RGB"))
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  for w,h in [(320,568),(390,844),(430,932),(844,390),(1440,900)]:
   page=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1)
   errors=[];page.on("pageerror",lambda e:errors.append(str(e)));page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
   page.goto(root+"shatter-final-study.html",wait_until="load");page.wait_for_function("window.fractureStudy?.ready || window.fractureStudy?.error",timeout=30000)
   assert not page.evaluate("fractureStudy.error"),page.evaluate("fractureStudy.error")
   page.evaluate("fractureStudy.hideUI(true)")
   tag=f"{w}x{h}"
   def draw(t):return page.evaluate("(t)=>fractureStudy.draw(t,{marks:false})",t)
   def shot(n):f=out/f"{tag}-{n}.png";page.screenshot(path=f);return f
   # Verify approved first two impacts pixel-for-pixel, including original glass material and rig.
   old=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1)
   old.goto(root+"organic-fracture-study.html");old.wait_for_function("window.fractureStudy?.ready || window.fractureStudy?.error")
   assert not old.evaluate("fractureStudy.error")
   old.evaluate("fractureStudy.hideUI(true)")
   equal=[]
   for i,t in enumerate([0,1.45,3.95,5.984]):
    draw(t);new=shot(f"before-{i}");old.evaluate("(t)=>fractureStudy.draw(t,{marks:false})",t)
    previous=out/f"{tag}-approved-{i}.png";old.screenshot(path=previous);equal.append(delta(new,previous).getbbox() is None)
   old.close()
   hits=[]
   for i,t in enumerate(events):
    f=draw(t);im=shot(f"hit-{i+1}");page.evaluate("fractureStudy.hideProp(true)");hidden=shot(f"hidden-{i+1}");page.evaluate("fractureStudy.hideProp(false)")
    diff=delta(im,hidden);x,y=f["target"];d=[math.hypot(j+.5-x,k+.5-y) for k in range(max(0,int(y)-12),min(h,int(y)+13)) for j in range(max(0,int(x)-12),min(w,int(x)+13)) if max(diff.getpixel((j,k)))>15]
    f["pixelDistance"]=min(d) if d else None;hits.append(f)
   before=draw(5.984);first=draw(5.985);early=draw(6.02);mid=draw(6.075);moving=draw(6.13);shot("shards")
   optics=[]
   for i,t in enumerate([5.952,5.984,5.985,6.005,6.035,6.075,6.13,6.25,6.45,6.55,6.65,6.75,7.15]):
    info=draw(t);optics.append(info["damage"]["fragmentOptics"]);shot(f"break-{i:02}")
   draw(6.25);optOn=shot("moving-optics-on");page.evaluate("fractureStudy.setOptics(false)");optOff=shot("moving-optics-off");page.evaluate("fractureStudy.setOptics(true)");opticalDelta=max(ImageStat.Stat(delta(optOn,optOff)).mean)
   peakMag=max(o["maxMagnification"] for o in optics);peakGlint=max(o["peakGlint"] for o in optics);nearCount=max(o["near"] for o in optics)
   final=draw(7.15);glass=shot("settled")
   # The interior must be optically identical to no pane at all, while the exterior remains visibly damaged.
   page.evaluate("fractureStudy.setGlass(false)");clear=shot("no-glass");page.evaluate("fractureStudy.setGlass(true)")
   d=delta(glass,clear);x,y=final["target"];radius=.10*min(w,h);crop=d.crop((int(x-radius),int(y-radius),int(x+radius),int(y+radius)))
   interior=ImageStat.Stat(crop).mean;exterior=ImageStat.Stat(d).mean
   rewind=draw(0);replay=draw(7.15)
   passed=peakMag>1.55 and peakGlint>.6 and nearCount>0 and opticalDelta>.02 and all(equal) and not before["damage"]["hole"] and first["damage"]["hole"] and first["damage"]["area"]<early["damage"]["area"]<mid["damage"]["area"]<moving["damage"]["area"] and moving["damage"]["complete"] and moving["damage"]["shards"]>0 and final["damage"]["hole"] and final["damage"]["shards"]==0 and replay["damage"]["boundary"]==final["damage"]["boundary"] and not rewind["damage"]["hole"] and rewind["damage"]["count"]==0 and max(interior)<=.15 and max(exterior)>.3 and not errors and all(f["error"]<=3 and f["pixelDistance"] is not None and f["pixelDistance"]<=3 and f["matte"]["protectedChanges"]==0 for f in hits)
   report={"viewport":[w,h],"peakMagnification":peakMag,"peakGlint":peakGlint,"nearCount":nearCount,"opticalDelta":opticalDelta,"approvedFramesIdentical":equal,"interiorDelta":interior,"exteriorDelta":exterior,"apertureProgress":[f["damage"]["area"] for f in [first,early,mid,moving]],"movingShards":moving["damage"]["shards"],"settledShards":final["damage"]["shards"],"holeAtThird":first["damage"]["hole"],"hits":hits,"errors":errors,"pass":passed}
   reports.append(report);print("FINAL_SHATTER_REPORT "+json.dumps(report),flush=True);page.close()
  browser.close()
finally:
 server.terminate();(out/"report.json").write_text(json.dumps(reports,indent=2))
assert len(reports)==5 and all(x["pass"] for x in reports),"Final shatter regression failed"
