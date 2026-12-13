"""R08: record the real final-return lifecycle and render exact source-time frames.
No source modification, debug rig marks, synthetic frame interpolation or premature grab cut.
"""
import asyncio,bisect,json,math,os,subprocess,hashlib
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageStat
from playwright.async_api import async_playwright
from capture import INIT,ROOT,W,H,FPS,require,save_json,realtime
from capture_r05 import SCROLL
from run_r06 import selection
import shutil

# Observe the public API without changing its arguments, return values or clock.
TRACE="""()=>{if(!location.pathname.endsWith('/finale/rig/renderer.html')||window===parent)return;let api;Object.defineProperty(window,'rot67FinaleRenderer',{configurable:true,get:()=>api,set:value=>{api=value;let original;Object.defineProperty(api,'draw',{configurable:true,get:()=>original,set:fn=>{original=function(t){let begin=Date.now(),ok=fn.call(this,t);try{const p=parent;let r={t,ok,begin_wall_ms:begin,wall_ms:Date.now(),viewport:[innerWidth,innerHeight]};(p.__finaleDrawLog??=[]).push(r);if(ok&&t>=api.duration){sessionStorage.setItem('rot67-r08-trace',JSON.stringify(p.__finaleDrawLog))}}catch{}return ok}}})}})}"""
DIRECT="""async t=>{const a=window.rot67FinaleRenderer;if(!a?.ready||a.failed||!a.draw(t))throw Error(a?.error||'draw failed');const [pace,fracture,pull,strike]=await Promise.all(['stance-pacing-motion.mjs','shatter-final-model.mjs','pull-motion.mjs','three-strike-mechanics.mjs'].map(n=>import(new URL(n,location.href))));let s=pace.sourceAt(t),f=fracture.breachAt(s),arm=pull.armAt(s),lens=pull.lensAt(s,strike.cameraFor(innerWidth,innerHeight));return {playback:t,source:s,stage:f.stage,cracks:f.visible.length,released:f.removed.length,shards:f.shards.length,apertureArea:f.area,complete:f.complete,foreground:getComputedStyle(document.querySelector('#foregroundReach')).visibility,blackout:+getComputedStyle(document.querySelector('#blackout')).opacity,svgPaths:document.querySelectorAll('#overlay path').length,model:{lens:lens.position,armWrist:arm.W,armRoot:arm.root,contact:pull.CONTACT_TIME},viewport:[innerWidth,innerHeight],matte:a.matte,armMatte:a.armMatte}}"""
def read(p):return json.loads(p.read_text())
def jpeg(folder,i):return folder/f"{i:05d}.jpg"
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def difference(a,b):
    # Center crop removes live wrapper's cancel control and peripheral UI.
    crop=(64,40,W-64,H-75)
    a=a.convert("RGB").crop(crop).resize((320,169));b=b.convert("RGB").crop(crop).resize((320,169))
    return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
def encode(folder,target):
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate",str(FPS),"-i",str(folder/"%05d.jpg"),"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v","-map","1:a","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-crf","18","-c:a","aac","-shortest","-movflags","+faststart",str(target)],check=True)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(target),"-f","null","-"],check=True)
async def main():
    ROOT.mkdir(exist_ok=True,parents=True)
    model=read(Path(os.environ["ROT67_MODEL_QA"]))
    existing=Path(os.environ["ROT67_R08_EXISTING"])
    old=read(existing/"finale-capture.json")
    require(old["source_revision"]==os.environ["ROT67_REVISION"] and old["reset"]["overlay_removed"],"Prior capture provenance mismatch")
    revision=os.environ["ROT67_REVISION"]
    require(model["passed"] and model["sourceRevision"]==revision,"Pinned source model gate failed")
    duration=model["duration"];require(abs(duration-13.78)<1e-8,"Wrong finale duration")
    errors=[];failures=[];info={"source_revision":revision,"viewport":[W,H],"fps":FPS,"duration":duration,"audio":"silent visual proof; source synthesized score validated separately","capture_policy":"actual button and reset, separate exact-frame public renderer, no synthetic pixels"}
    live=ROOT/"live";det=ROOT/"deterministic";live.mkdir(exist_ok=True)
    shutil.copytree(existing/"deterministic",det)
    rows=read(det/"frames.json")
    require(len(rows)==math.ceil(duration*FPS),"Existing deterministic sequence incomplete")
    require(all(jpeg(det,i).is_file() and r["frame_id"]==i and abs(r["playback"]-i/FPS)<1e-8 for i,r in enumerate(rows)),"Invalid deterministic frame sequence")
    async with async_playwright() as p:
        browser=await p.chromium.launch(args=["--no-sandbox","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        ctx=await browser.new_context(viewport={"width":W,"height":H},device_scale_factor=1,reduced_motion="no-preference")
        await ctx.add_init_script("("+INIT+")()");await ctx.add_init_script("("+TRACE+")()")
        page=await ctx.new_page()
        page.on("pageerror",lambda e:errors.append(str(e)));page.on("requestfailed",lambda r:failures.append({"url":r.url,"error":r.failure}))
        try:
            url=os.environ["ROT67_URL"];response=await page.goto(url,wait_until="load",timeout=45000);require(response and response.ok,"Pinned page unavailable")
            await page.evaluate("document.fonts.ready")
            await page.wait_for_function("""()=>document.querySelector('#awakening-stage')?.dataset.firstFrame==='true'&&!document.querySelector('[data-final-return]').hidden""",timeout=45000)
            await page.evaluate("""()=>{sessionStorage.removeItem('rot67-r08-trace');sessionStorage.removeItem('rot67-final-return')}""")
            # Independent scene capture starts at the real exit prompt, as permitted by the roadmap.
            await page.evaluate("""()=>document.querySelector('[data-final-exit]').scrollIntoView({block:'start',behavior:'instant'})""")
            button=page.locator('[data-final-return]');await button.wait_for(state="visible")
            require(await button.is_enabled(),"Final prompt disabled")
            await page.screenshot(path=str(ROOT/"final-prompt.jpg"),type="jpeg",quality=94)
            nav=[];page.on("framenavigated",lambda f:nav.append(f.url) if f==page.main_frame else None)
            cdp=await ctx.new_cdp_session(page)
            async def play():
                await button.focus();await button.press("Enter")
                await page.wait_for_function("""()=>{let f=document.querySelector('.rot67-cinematic-overlay iframe');return !!f&&f.contentWindow?.rot67FinaleRenderer?.ready}""",timeout=45000)
                info["live_iframe"]=await page.locator('.rot67-cinematic-overlay iframe').evaluate("e=>e.getBoundingClientRect().toJSON()")
                await page.wait_for_function("""()=>{try{return !!sessionStorage.getItem('rot67-r08-trace')}catch{return false}}""",timeout=310000)
                await page.wait_for_function("""()=>!document.querySelector('.rot67-cinematic-overlay')&&scrollY<10&&!!document.querySelector('[data-final-return]')""",timeout=35000)
                await page.wait_for_timeout(1600)
            info["live_clip"]=await realtime(page,cdp,live,play,"finale-live",rate=.0625)
            trace=await page.evaluate("JSON.parse(sessionStorage.getItem('rot67-r08-trace')||'[]')")
            save_json(ROOT/"live-draw-trace.json",trace)
            require(trace and all(x["ok"] for x in trace) and abs(trace[-1]["t"]-duration)<1e-8,"Live wrapper did not finish")
            require(trace[0]["t"]==0 and all(a["t"]<=b["t"] for a,b in zip(trace,trace[1:])),"Live clock invalid")
            require(len(trace)>200 and len(nav)>=1 and not await page.locator('.rot67-cinematic-overlay').count(),"No real reset")
            require(all(x["viewport"]==[W,H] for x in trace),"Live renderer viewport mismatch")
            info["reset"]={"navigation":nav,"scroll_y":await page.evaluate("scrollY"),"overlay_removed":True,"draw_calls":len(trace)}
            await page.screenshot(path=str(ROOT/"reset-proof.jpg"),type="jpeg",quality=94)
            await page.close()
            require(not errors,"Runtime errors "+str(errors))
        finally:
            info.update({"errors":errors,"request_failures":failures});save_json(ROOT/"finale-capture.json",info)
            await ctx.close();await browser.close()
    # Slower reference is for equivalence only; reuse the original exact renderer pixels.
    # Compare a phase window, not an arbitrary nominal instant. Each candidate must be
    # associated with a real draw interval, with <= 0.08 source seconds of compositor lag.
    lr=read(live/"frames.json");trace=read(ROOT/"live-draw-trace.json");comparisons=[]
    windows=[("first-fracture",1.45,2.25),("second-fracture",3.88,4.85),("breach",6.25,7.05),("approach",10.05,11.25),("reach",11.65,12.40)]
    def roi(f):return Image.open(f).convert("RGB").crop((320,45,960,690)).resize((160,160))
    for label,lo,hi in windows:
        candidates=[]
        for r in trace:
            if not lo<=r["t"]<=hi:continue
            k=min(len(rows)-1,round(r["t"]*FPS));di=roi(jpeg(det,k))
            for j,l in enumerate(lr):
                # Actual draw's begin/end window, with limited compositor delivery delay.
                lag=l["wall_ms"]-r["wall_ms"]
                if l["wall_ms"]<r["begin_wall_ms"] or lag>1280:continue
                score=sum(ImageStat.Stat(ImageChops.difference(di,roi(jpeg(live,j)))).mean)/3
                candidates.append((score,k,j,lag,r["t"],r["begin_wall_ms"],r["wall_ms"]))
        require(candidates,"No timestamp-associated frames for "+label)
        score,k,j,lag,t,begin,end=min(candidates)
        comparisons.append({"label":label,"playback":t,"exact_frame":k,"live_frame":j,"mean_roi_rgb_error":score,"wall_offset_ms":lag,"draw_begin_ms":begin,"draw_end_ms":end,"normalized_lag_ms":max(0,lag)*.0625})
        Image.open(jpeg(det,k)).save(ROOT/f"compare-{label}.jpg",quality=94)
        Image.open(jpeg(live,j)).save(ROOT/f"live-{label}.jpg",quality=94)
    info["comparison"]=comparisons;save_json(ROOT/"finale-capture.json",info)
    require(all(x["mean_roi_rgb_error"]<=8 for x in comparisons),"Phase visual equivalence failed")
    require(rows[-1]["blackout"]>.999 and any(s["foreground"]=="visible" and 11.1<s["playback"]<12.44 for s in rows),"Missing reach or blackout")
    labels=[("initial-fracture",1.48),("cumulative-fracture",3.92),("breach",6.28),("approach",10.10),("reach",12.03),("contact",12.47),("pull",12.98),("blackout",13.45)]
    items=[];sheet=Image.new("RGB",(1280,1560),(10,13,18));d=ImageDraw.Draw(sheet)
    for i,(label,t) in enumerate(labels):
        n=min(range(len(rows)),key=lambda j:abs(rows[j]["playback"]-t));r=rows[n];f=jpeg(det,n);im=Image.open(f).convert("RGB");im.thumbnail((640,360));x=(i%2)*640;y=(i//2)*390
        sheet.paste(im,(x,y+30));d.text((x+8,y+8),f"{label} / {n} / {r['playback']:.3f}s",fill="white")
        items.append({"label":label,"frame":n,"sha256":hashfile(f),"state":r})
    sheet.save(ROOT/"finale-contact.jpg",quality=94)
    qa={"passed":True,"source_revision":revision,"frames":len(rows),"duration":duration,"live_draw_calls":len(trace),"reset":info["reset"],"comparison":comparisons,"candidates":items,"grab_playback":12.44,"deterministic_origin_run":49143034309,"visual_approval":"pending mandatory explicit review"}
    save_json(ROOT/"finale-qa.json",qa)
    encode(det,ROOT/"ROT67-R08-Finale-Clean.mp4")
    lp=ROOT/"live-playback";lp.mkdir(exist_ok=True)
    for i,k in enumerate(selection(info["live_clip"],lr)):os.link(jpeg(live,k),jpeg(lp,i))
    encode(lp,ROOT/"ROT67-R08-Live-Reset-Proof.mp4")
if __name__=="__main__":asyncio.run(main())
