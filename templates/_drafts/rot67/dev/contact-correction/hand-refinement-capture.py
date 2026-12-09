import json,subprocess,math
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
out=Path("hand-refinement-captures");out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
url="http://127.0.0.1:8765/templates/_drafts/rot67/dev/contact-correction/hand-refinement-study.html"
reports=[]
def diff(a,b):return ImageChops.difference(Image.open(a).convert("RGB"),Image.open(b).convert("RGB"))
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  for w,h in [(320,568),(390,844),(430,932),(844,390),(1440,900)]:
   page=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1);errors=[]
   page.on("pageerror",lambda e:errors.append(str(e)));page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
   page.goto(url,wait_until="load");page.wait_for_function("window.handStudy?.ready || window.handStudy?.error",timeout=45000)
   assert not page.evaluate("handStudy.error"),page.evaluate("handStudy.error")
   tag=f"{w}x{h}";page.screenshot(path=out/f"{tag}-reference.png");page.evaluate("handStudy.hideUI(true)")
   data=[];images=[];material=page.evaluate("handStudy.materialInfo()")
   for name in ["rest","open","grip"]:
    info=page.evaluate("(n)=>handStudy.pose(n)",name);data.append(info)
    for angle in [0,45,90,180]:
     page.evaluate("(a)=>handStudy.view(a)",angle);path=out/f"{tag}-{name}-{angle}.png";page.screenshot(path=path)
     if angle==0:images.append(path)
   page.evaluate("handStudy.pose('open');handStudy.view(0);handStudy.hideHand(true)")
   empty=out/f"{tag}-empty.png";page.screenshot(path=empty);page.evaluate("handStudy.hideHand(false)")
   boxes=[diff(x,empty).getbbox() for x in images];deltas=[max(ImageStat.Stat(diff(images[i],images[i+1])).mean) for i in range(2)]
   all_inside=all(b and b[0]>1 and b[1]>1 and b[2]<w-1 and b[3]<h-1 for b in boxes)
   passed=material["type"]=="MeshPhysicalMaterial" and material["environment"] and material["sampleCount"]>0 and material["clearcoat"]>0 and material["bumpScale"]>0 and all(x["components"]==1 and x["finite"] and x["vertices"]>1000 and len(x["digits"])==5 for x in data) and all_inside and min(deltas)>.12 and not errors
   report={"viewport":[w,h],"material":material,"poses":[{k:v for k,v in x.items() if k!="digits"} for x in data],"visibleBoxes":boxes,"poseDeltas":deltas,"errors":errors,"pass":passed}
   reports.append(report);print("HAND_REFINEMENT_REPORT "+json.dumps(report),flush=True);page.close()
  browser.close()
finally:
 server.terminate();(out/"report.json").write_text(json.dumps(reports,indent=2))
assert len(reports)==5 and all(r["pass"] for r in reports),"Hand refinement regression failed"
