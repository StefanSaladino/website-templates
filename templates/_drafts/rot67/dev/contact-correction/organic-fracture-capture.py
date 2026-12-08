import json,math,subprocess
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
out=Path("organic-fracture-captures");out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
url="http://127.0.0.1:8765/templates/_drafts/rot67/dev/contact-correction/organic-fracture-study.html"
events=[1.2,3.59,5.985];reports=[]
def delta(a,b):return ImageChops.difference(Image.open(a).convert("RGB"),Image.open(b).convert("RGB"))
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  for w,h in [(320,568),(390,844),(430,932),(844,390),(1440,900)]:
   page=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1)
   errors=[];page.on("pageerror",lambda e:errors.append(str(e)));page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
   page.goto(url,wait_until="load");page.wait_for_function("window.fractureStudy?.ready || window.fractureStudy?.error",timeout=30000)
   assert not page.evaluate("fractureStudy.error"),page.evaluate("fractureStudy.error")
   page.evaluate("fractureStudy.hideUI(true);fractureStudy.hideRig(true);fractureStudy.setDamage(false)")
   tag=f"{w}x{h}"
   def draw(t):return page.evaluate("(t)=>fractureStudy.draw(t,{marks:false})",t)
   def shot(n):f=out/f"{tag}-{n}.png";page.screenshot(path=f);return f
   draw(0);intact=shot("intact");draw(7.15);static=delta(intact,shot("static")).getbbox() is None
   page.evaluate("fractureStudy.setDamage(true)");draw(1.19);preclear=delta(intact,shot("pre")).getbbox() is None
   stages=[];counts=[];faces=[];ids=[]
   for i,t in enumerate([1.45,3.9,6.3]):
    f=draw(t);stages.append(f["damage"]["stage"]);counts.append(f["damage"]["count"]);faces.append(f["damage"]["facets"]);ids.append(set(f["damage"]["ids"]));shot(f"pane-damage-{i+1}")
   page.evaluate("fractureStudy.hideRig(false)");draw(3.9);on=shot("optics-on");page.evaluate("fractureStudy.setOptics(false)");off=shot("optics-off")
   optical=max(ImageStat.Stat(delta(on,off)).mean);page.evaluate("fractureStudy.setOptics(true)")
   hits=[]
   for i,t in enumerate(events):
    f=draw(t);img=shot(f"hit-{i+1}");page.evaluate("fractureStudy.hideProp(true)");hidden=shot(f"hidden-{i+1}");page.evaluate("fractureStudy.hideProp(false)")
    def near(a,b):
     im=delta(a,b);x,y=f["target"];d=[math.hypot(j+.5-x,k+.5-y) for k in range(max(0,int(y)-12),min(h,int(y)+13)) for j in range(max(0,int(x)-12),min(w,int(x)+13)) if max(im.getpixel((j,k)))>15];return min(d) if d else None
    f["damagedContactPixelDistance"]=near(img,hidden)
    page.evaluate("fractureStudy.setDamage(false)");clean=shot(f"clean-hit-{i+1}");page.evaluate("fractureStudy.hideProp(true)");cleanHidden=shot(f"clean-hidden-{i+1}");page.evaluate("fractureStudy.hideProp(false);fractureStudy.setDamage(true)")
    f["cleanContactPixelDistance"]=near(clean,cleanHidden);hits.append(f)
    if (w,h)==(390,844):
     for j,dt in enumerate([-.033,0,.033,.08,.16,.32]):draw(t+dt);shot(f"hit-{i+1}-pose-{j}")
   draw(7.15);shot("final");rewind=draw(0)["damage"]["count"]==0
   passed=static and preclear and stages==[1,2,3] and counts[0]<counts[1]<counts[2] and faces[0]<faces[1]<faces[2] and ids[0]<ids[1]<ids[2] and optical>.005 and rewind and not errors and all(f["error"]<=3 and f["cleanContactPixelDistance"] is not None and f["cleanContactPixelDistance"]<=3 and f["damagedContactPixelDistance"] is not None and f["damagedContactPixelDistance"]<=3 and math.dist(f["damage"]["center"],f["target"])<.001 and not f["damage"]["hole"] and f["matte"]["protectedChanges"]==0 for f in hits)
   report={"viewport":[w,h],"static":static,"preclear":preclear,"counts":counts,"facets":faces,"optical":optical,"rewind":rewind,"hits":hits,"errors":errors,"pass":passed}
   reports.append(report);print("ORGANIC_REPORT "+json.dumps(report),flush=True);page.close()
  browser.close()
finally:
 server.terminate();(out/"report.json").write_text(json.dumps(reports,indent=2))
assert len(reports)==5 and all(x["pass"] for x in reports),"Organic fracture regression failed"
