"""R05: record the actual scroll-driven feed, with reversible biomechanical evidence."""
import asyncio,json,math,os,hashlib,subprocess
from pathlib import Path
from PIL import Image,ImageDraw
from playwright.async_api import async_playwright
from capture import INIT,ROOT,W,H,FPS,require,save_json

STATE="""()=>{const e=document.querySelector('#feed-room'),stage=e.querySelector('.feed-stage'),r=e.getBoundingClientRect(),b=e.querySelector('.huss-pose'),c=e.querySelector('.huss-camera'),l=document.querySelector('.huss-hijack'),css=getComputedStyle(e);return {scroll_y:scrollY,stage_top:r.top,length:Math.max(1,e.offsetHeight-stage.offsetHeight),feed:{...e.dataset},canvas:b.getBoundingClientRect().toJSON(),camera:c.getBoundingClientRect().toJSON(),monitor:e.querySelector('.feed-monitor').getBoundingClientRect().toJSON(),reps:[...e.querySelectorAll('[data-rep]')].map(x=>({rep:+x.dataset.rep,done:x.dataset.done,current:x.dataset.current,box:x.getBoundingClientRect().toJSON()})),variables:Object.fromEntries(['--push','--camera-scale','--camera-y','--room-scale','--rep-glow','--party'].map(k=>[k,css.getPropertyValue(k).trim()])),hijack:{active:l?.dataset.active,snapshot:!!l?.querySelector('.feed-coast-snapshot'),actors:[...l?.querySelectorAll('.encounter')||[]].map(a=>({actor:a.dataset.encounter,state:a.dataset.state})),opacity:l?.style.opacity},caption:e.querySelector('[data-huss-caption]').textContent,locked:document.documentElement.classList.contains('encounter-lock')}}"""
SCROLL="""async y=>{scrollTo({top:y,behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))}"""
async def record(page,folder,start,end,count,images=True):
    folder.mkdir(exist_ok=True,parents=True);rows=[]
    for i in range(count):
        target=start+(end-start)*i/(count-1)
        await page.evaluate(SCROLL,target)
        r=await page.evaluate(STATE);r.update({"frame_id":i,"target_scroll_y":target})
        require(abs(r["scroll_y"]-target)<=2,"Scroll target missed")
        require(not r["locked"],"Unexpected encounter lock")
        if images:await page.screenshot(path=str(folder/f"{i:05d}.jpg"),type="jpeg",quality=94)
        rows.append(r)
    save_json(folder/"frames.json",rows);return rows
def validate_pose(rows):
    for r in rows:
        f=r["feed"];p=max(0,min(1,-r["stage_top"]/r["length"]))
        exercise=max(0,min(1,(p-.26)/.62));cycle=exercise*3
        push=(.5-.5*math.cos(2*math.pi*(cycle-math.floor(cycle))))**.8
        rep=min(3,math.floor(cycle+1e-5));angle=.185*push
        shoulder=143+(77-29)*math.sin(angle)+(103-143)*math.cos(angle)
        require(f["hussRig"]=="ready","Rig not ready")
        require(abs(float(f["feedProgress"])-p)<.001,"Feed progress mismatch")
        require(abs(float(f["hussPush"])-push)<.001 and abs(float(f["hussPose"])-push)<.008,"Pose/function mismatch")
        require(int(f["hussRep"])==rep,"Rep counter mismatch")
        require(abs(float(f["hussShoulderY"])-shoulder)<.12 and float(f["hussHandY"])==148,"Joint anchor mismatch")
        require(abs(float(r["variables"]["--camera-scale"])-(1+push*.045))<.00001 and abs(float(r["variables"]["--room-scale"])-(1+push*.034))<.00001,"Shared push mapping mismatch")
        require(sum(x["done"]=="true" for x in r["reps"])==rep,"Rep badges mismatch")
        r.update({"exercise":exercise,"cycle":cycle,"expected_push":push,"expected_shoulder_y":shoulder})
def contact(bridge,exercise):
    shots=[]
    for phase in ("coast","interference","static","release"):
        candidates=[r for r in bridge if r["feed"].get("hijack")==phase]
        require(candidates,"Missing hijack phase "+phase)
        r=candidates[len(candidates)//2];shots.append(("bridge",phase,r))
    for label,target in [("top",0),("rep-1-bottom",.5),("rep-1-complete",1),("rep-2-bottom",1.5),("rep-2-complete",2),("rep-3-bottom",2.5),("all-three",3)]:
        r=min(exercise,key=lambda x:abs(x["cycle"]-target));shots.append(("exercise",label,r))
    sheet=Image.new("RGB",(1280,390*((len(shots)+1)//2)),(10,13,18));d=ImageDraw.Draw(sheet);items=[]
    for i,(folder,label,r) in enumerate(shots):
        f=ROOT/folder/f"{r['frame_id']:05d}.jpg";im=Image.open(f).convert("RGB");im.thumbnail((640,360));x=(i%2)*640;y=(i//2)*390
        sheet.paste(im,(x,y+30));d.text((x+8,y+8),f"{label} / {r['frame_id']}",fill="white")
        items.append({"folder":folder,"label":label,"frame":r["frame_id"],"sha256":hashlib.sha256(f.read_bytes()).hexdigest(),"state":r})
    sheet.save(ROOT/"huss-contact.jpg",quality=92);return items
async def main():
    ROOT.mkdir(exist_ok=True,parents=True);errors=[];failures=[];info={"source_revision":os.environ["ROT67_REVISION"],"viewport":[W,H],"audio":"muted for editorial capture; narration text visible, audio clearance pending"}
    async with async_playwright() as p:
        browser=await p.chromium.launch(args=["--no-sandbox","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        ctx=await browser.new_context(viewport={"width":W,"height":H},device_scale_factor=1,reduced_motion="no-preference")
        await ctx.add_init_script("("+INIT+")()");page=await ctx.new_page()
        page.on("pageerror",lambda e:errors.append(str(e)));page.on("requestfailed",lambda r:failures.append({"url":r.url,"error":r.failure}))
        page.on("response",lambda r:failures.append({"url":r.url,"status":r.status}) if r.status>=400 else None)
        try:
            url=os.environ["ROT67_URL"];response=await page.goto(url,wait_until="load",timeout=45000);require(response and response.ok,"Page unavailable")
            await page.evaluate("document.fonts.ready")
            await page.wait_for_function("""()=>document.querySelector('#awakening-stage')?.dataset.firstFrame==='true'&&document.querySelector('#feed-room')?.dataset.hussRig==='ready'&&document.documentElement.classList.contains('encounter-ready')""",timeout=45000)
            require(await page.evaluate("sessionStorage.getItem('rot67-sound')==='off'"),"Silent capture preference reset")
            await page.evaluate("""async()=>{await Promise.all([...document.querySelectorAll('#coast-layer img')].map(i=>i.decode()))}""")
            g=await page.evaluate("""()=>{let s=document.querySelector('#awakening-stage'),r=s.closest('.campaign-runway'),e=document.querySelector('#feed-room');return {coast:r.getBoundingClientRect().top+scrollY+(+s.dataset.storyDistance)+(+s.dataset.coastDistance),encounter:+s.dataset.encounterDistance,feed:e.getBoundingClientRect().top+scrollY,length:e.offsetHeight-e.querySelector('.feed-stage').offsetHeight,vh:e.querySelector('.feed-stage').clientHeight}}""")
            info["geometry"]=g;info["coastal_completion"]=[]
            # Establish legitimate prior state without bypassing the site's entrance lifecycle.
            for actor,fraction in (("tralalero",0),("patapim",.25),("bombardiro",.50)):
                sel=f'#coast-layer [data-encounter="{actor}"]'
                await page.evaluate(SCROLL,g["coast"]+g["encounter"]*fraction+3)
                await page.wait_for_function("(s)=>document.querySelector(s)?.dataset.state==='settled'&&!document.documentElement.classList.contains('encounter-lock')",arg=sel,timeout=20000)
                state=await page.locator(sel).evaluate("e=>({...e.dataset})")
                require(state["completion"]=="complete",actor+" failed normal completion");info["coastal_completion"].append(state)
            # Record the true transition at the actual section boundary, followed by all three repetitions.
            bridge=await record(page,ROOT/"bridge",g["feed"]-g["vh"],g["feed"]+.26*g["length"],120)
            exercise=await record(page,ROOT/"exercise",g["feed"]+.26*g["length"],g["feed"]+.89*g["length"],210)
            reverse=await record(page,ROOT/"reverse",g["feed"]+.89*g["length"],g["feed"]+.26*g["length"],64,False)
            validate_pose(exercise);validate_pose(reverse)
            require([int(exercise[0]["feed"]["hussRep"]),int(exercise[-1]["feed"]["hussRep"])]==[0,3],"Three reps incomplete")
            require([int(reverse[0]["feed"]["hussRep"]),int(reverse[-1]["feed"]["hussRep"])]==[3,0],"Reverse scroll incomplete")
            for i in range(3):
                group=[r for r in exercise if i<=r["cycle"]<i+1]
                require(max(r["expected_push"] for r in group)>.99 and min(r["expected_push"] for r in group)<.02,"Missing full rep "+str(i+1))
            phases=[r["feed"].get("hijack") for r in bridge]
            require(all(x in phases for x in ("coast","interference","static","release","inactive")),"Incomplete takeover")
            for phase in ("coast","interference","static","release"):
                require(all(r["hijack"]["snapshot"] and len(r["hijack"]["actors"])==3 and all(a["state"]=="settled" for a in r["hijack"]["actors"]) for r in bridge if r["feed"].get("hijack")==phase),"Coast snapshot lost actors")
            require(not errors,"Page errors: "+str(errors))
            unexpected=[f for f in failures if f["url"].startswith(url) and not(f.get("error")=="net::ERR_ABORTED" and f["url"].split("?")[0].endswith("/assets/road-confrontation.webm"))]
            require(not unexpected,"Unexpected asset failures: "+str(unexpected))
            save_json(ROOT/"exercise"/"frames.json",exercise);save_json(ROOT/"reverse"/"frames.json",reverse)
            candidates=contact(bridge,exercise)
            save_json(ROOT/"huss-qa.json",{"passed":True,"source_revision":info["source_revision"],"forward_reps":3,"reverse_reps":0,"hand_y":148,"source_angle_max_radians":.185,"formula":"((1-cos(2*pi*phase))/2)^0.8","candidates":candidates,"visual_approval":"pending","audio":"silent"})
        finally:
            info.update({"page_errors":errors,"request_failures":failures});save_json(ROOT/"huss-capture.json",info)
            await ctx.close();await browser.close()
    # Preview clean motion, not an annotation render.
    target=ROOT/"ROT67-R05-Huss-Clean.mp4"
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate",str(FPS),"-i",str(ROOT/"bridge"/"%05d.jpg"),"-framerate",str(FPS),"-i",str(ROOT/"exercise"/"%05d.jpg"),"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-filter_complex","[0:v][1:v]concat=n=2:v=1:a=0[v]","-map","[v]","-map","2:a","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-crf","19","-c:a","aac","-shortest","-movflags","+faststart",str(target)],check=True)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(target),"-f","null","-"],check=True)
if __name__=="__main__":asyncio.run(main())
