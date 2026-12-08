import json,math,subprocess,base64
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw
from playwright.sync_api import sync_playwright
out=Path("depth-captures");out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
url="http://127.0.0.1:8765/templates/_drafts/rot67/dev/contact-correction/depth-study.html"
reports=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  for w,h in [(320,568),(390,844),(430,932),(844,390),(1440,900)]:
   page=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1)
   errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
   page.goto(url,wait_until="load");page.wait_for_function("window.depthStudy?.ready || window.depthStudy?.error",timeout=30000)
   assert not page.evaluate("depthStudy.error"),page.evaluate("depthStudy.error")
   page.evaluate("depthStudy.hideUI(true)")
   tag=f"{w}x{h}";info=page.evaluate("depthStudy.draw(1.2,{marks:false})")
   page.screenshot(path=out/f"{tag}-contact.png")
   page.evaluate("depthStudy.hideProp(true)");page.screenshot(path=out/f"{tag}-no-bat.png");page.evaluate("depthStudy.hideProp(false)")
   im=ImageChops.difference(Image.open(out/f"{tag}-contact.png").convert("RGB"),Image.open(out/f"{tag}-no-bat.png").convert("RGB"))
   x,y=info["target"];d=[math.hypot(i+.5-x,j+.5-y) for j in range(max(0,int(y)-12),min(h,int(y)+13)) for i in range(max(0,int(x)-12),min(w,int(x)+13)) if max(im.getpixel((i,j)))>15]
   info["paintedPixelDistance"]=min(d) if d else None
   info["maxPenetration"]=max(page.evaluate("(t)=>depthStudy.draw(t,{marks:false}).depth",i*2.08/104)-info["contactDepth"] for i in range(105))
   info["errors"]=errors;info["pass"]=info["error"]<=3 and info["paintedPixelDistance"] is not None and info["paintedPixelDistance"]<=3 and info["maxPenetration"]<1e-5 and not errors
   reports.append(info);print("DEPTH_REPORT "+json.dumps(info),flush=True)
   if (w,h)==(390,844):
    sheet=Image.new("RGB",(4*195,2*440),(12,16,20));label=ImageDraw.Draw(sheet)
    for i,t in enumerate([0,.35,.77,1.09,1.16,1.20,1.54,2.08]):
     page.evaluate("(t)=>depthStudy.draw(t,{marks:false})",t);path=out/f"pose-{i}.png";page.screenshot(path=path);x0=i%4*195;y0=i//4*440;sheet.paste(Image.open(path).convert("RGB").resize((195,422)),(x0,y0));label.text((x0+4,y0+423),f"{t:.2f}s",fill="white")
    sheet.save(out/"contact-sheet.jpg",quality=70)
   page.close()
  browser.close()
finally:
 server.terminate();(out/"report.json").write_text(json.dumps(reports,indent=2))
 if (out/"contact-sheet.jpg").exists():print("CONTACT_SHEET_BASE64 "+base64.b64encode((out/"contact-sheet.jpg").read_bytes()).decode(),flush=True)
assert len(reports)==5 and all(x["pass"] for x in reports),"Engineering gate failed"
