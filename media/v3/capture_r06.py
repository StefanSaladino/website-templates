"""R06: real fictional-call lifecycle capture, with source-clock timing and visible controls."""
import asyncio,bisect,json,os,hashlib,subprocess
from PIL import Image,ImageDraw
from playwright.async_api import async_playwright
from capture import INIT,ROOT,W,H,FPS,require,save_json,realtime
from capture_r05 import SCROLL
STATE="""()=>{const e=document.querySelector('#john-pork'),q=s=>e.querySelector(s),box=s=>q(s)?.getBoundingClientRect().toJSON();return {wall_ms:Date.now(),source_ms:performance.now(),state:e.dataset.state,attempt:e.dataset.attempt,beat:e.dataset.beat,takeover:e.dataset.takeover,faceFrames:+(e.dataset.faceFrames||0),live:q('.pork-portrait').dataset.live,status:q('[data-pork-status]').textContent,line:q('[data-pork-line]').textContent,lineHidden:q('[data-pork-line]').hidden,timer:q('[data-pork-time]').textContent,timerHidden:q('[data-pork-time]').hidden,incomingHidden:q('.pork-incoming').hidden,connectedHidden:q('.pork-connected').hidden,endedHidden:q('.pork-ended').hidden,feedSnapshot:!!q('.pork-feed-snapshot'),ringPlaying:e.dataset.ringPlaying,ringReady:e.dataset.ringReady,boxes:{status:box('[data-pork-status]'),portrait:box('.pork-portrait'),decline:box('[data-pork-action=decline]'),answer:box('[data-pork-action=answer]'),line:box('[data-pork-line]'),timer:box('[data-pork-time]')}}}"""
OBS="""()=>{window.__porkEvents=[];let last='';const record=()=>{if(!document.querySelector('#john-pork'))return;let r=(%STATE%)(),k=JSON.stringify([r.state,r.attempt,r.beat,r.feedSnapshot]);if(k!==last){last=k;window.__porkEvents.push(r)}};const start=()=>{new MutationObserver(record).observe(document.querySelector('#john-pork'),{subtree:true,attributes:true,attributeFilter:['data-state','data-attempt','data-beat','data-takeover','hidden'],childList:true});record()};if(document.readyState==='loading')addEventListener('DOMContentLoaded',start,{once:true});else start()}""".replace("%STATE%",STATE)
def read(p):return json.loads(p.read_text())
def selected(clip,rows):
    times=[r["wall_ms"] for r in rows];rate=clip["clock_rate"]
    return [max(0,min(len(times)-1,bisect.bisect_right(times,clip["start_wall_ms"]+i*1000/(FPS*rate))-1)) for i in range(round(clip["duration"]*FPS))]
async def main():
    ROOT.mkdir(exist_ok=True,parents=True);errors=[];failures=[];samples=[];actions=[];info={"source_revision":os.environ["ROT67_REVISION"],"audio":"muted review; ringtone asset and audible behavior require sound pass","viewport":[W,H]}
    async with async_playwright() as p:
        browser=await p.chromium.launch(args=["--no-sandbox","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        ctx=await browser.new_context(viewport={"width":W,"height":H},device_scale_factor=1,reduced_motion="no-preference")
        await ctx.add_init_script("("+INIT+")()");await ctx.add_init_script("("+OBS+")()")
        page=await ctx.new_page();page.on("pageerror",lambda e:errors.append(str(e)));page.on("requestfailed",lambda r:failures.append({"url":r.url,"error":r.failure}));page.on("response",lambda r:failures.append({"url":r.url,"status":r.status}) if r.status>=400 else None)
        try:
            url=os.environ["ROT67_URL"];response=await page.goto(url,wait_until="load",timeout=45000);require(response and response.ok,"Page unavailable")
            await page.evaluate("document.fonts.ready")
            await page.wait_for_function("""()=>document.querySelector('#awakening-stage')?.dataset.firstFrame==='true'&&document.querySelector('#feed-room')?.dataset.hussRig==='ready'&&document.documentElement.classList.contains('encounter-ready')""",timeout=45000)
            require(await page.evaluate("sessionStorage.getItem('rot67-sound')==='off'"),"Silent preference reset")
            await page.evaluate("""async()=>{await Promise.all([...document.querySelectorAll('#coast-layer img,#john-pork .pork-portrait img')].map(i=>i.decode()))}""")
            g=await page.evaluate("""()=>{let s=document.querySelector('#awakening-stage'),r=s.closest('.campaign-runway'),e=document.querySelector('#feed-room'),p=document.querySelector('#john-pork');return {coast:r.getBoundingClientRect().top+scrollY+(+s.dataset.storyDistance)+(+s.dataset.coastDistance),encounter:+s.dataset.encounterDistance,feed:e.getBoundingClientRect().top+scrollY,length:e.offsetHeight-e.querySelector('.feed-stage').offsetHeight,pork:p.getBoundingClientRect().top+scrollY,vh:innerHeight}}""")
            info["geometry"]=g
            for actor,fraction in (("tralalero",0),("patapim",.25),("bombardiro",.5)):
                sel=f'#coast-layer [data-encounter="{actor}"]';await page.evaluate(SCROLL,g["coast"]+g["encounter"]*fraction+3)
                await page.wait_for_function("(s)=>document.querySelector(s)?.dataset.state==='settled'&&!document.documentElement.classList.contains('encounter-lock')",arg=sel,timeout=20000)
            await page.evaluate(SCROLL,g["feed"]+.89*g["length"])
            require(await page.locator("#feed-room").get_attribute("data-huss-rep")=="3","Huss ending not established")
            require(await page.locator("#john-pork").get_attribute("data-state")=="waiting","Call triggered before recording")
            cdp=await ctx.new_cdp_session(page);folder=ROOT/"call";folder.mkdir(exist_ok=True)
            async def wait_state(state,attempt=None):
                await page.wait_for_function("""([s,a])=>{let d=document.querySelector('#john-pork').dataset;return d.state===s&&(a===null||+d.attempt===a)}""",arg=[state,attempt],timeout=35000)
            async def click(action):
                actions.append({"action":action,"before":await page.evaluate(STATE)})
                await page.locator('#john-pork [data-pork-action="'+action+'"]').click(timeout=12000)
            async def call():
                async def poll():
                    while True:
                        samples.append(await page.evaluate(STATE));await asyncio.sleep(.07)
                task=asyncio.create_task(poll())
                try:
                    # Cross the real takeover threshold with normal scroll; do not dispatch site events.
                    await page.evaluate("""async end=>{let y=scrollY,t=performance.now();await new Promise(r=>{function step(n){let p=Math.min(1,(n-t)/900);scrollTo({top:y+(end-y)*p*p*(3-2*p),behavior:'instant'});if(p<1)requestAnimationFrame(step);else r()}requestAnimationFrame(step)})}""",g["pork"]-g["vh"]*.90)
                    await wait_state("incoming",1);await page.wait_for_timeout(3600)
                    await click("decline");await wait_state("missed",1)
                    await wait_state("incoming",2);await page.wait_for_timeout(3200)
                    await click("answer");await wait_state("connected",2)
                    await wait_state("ended",2);await page.wait_for_timeout(3200)
                finally:
                    task.cancel();await asyncio.gather(task,return_exceptions=True);save_json(folder/"samples.json",samples)
            info["clip"]=await realtime(page,cdp,folder,call,"call")
            require(not errors,"Runtime errors "+str(errors))
            unexpected=[f for f in failures if f["url"].startswith(url) and not(f.get("error")=="net::ERR_ABORTED" and f["url"].split("?")[0].endswith("/assets/road-confrontation.webm"))]
            require(not unexpected,"Unexpected asset failures "+str(unexpected))
        finally:
            events=await page.evaluate("window.__porkEvents||[]");save_json(ROOT/"pork-events.json",events);save_json(ROOT/"pork-actions.json",actions)
            info.update({"page_errors":errors,"request_failures":failures});save_json(ROOT/"pork-capture.json",info);await ctx.close();await browser.close()
    def first(state,attempt=None,beat=None):
        return next(e for e in events if e["state"]==state and (attempt is None or e["attempt"]==str(attempt)) and (beat is None or e["beat"]==beat))
    phases=[first("shutdown"),first("incoming",1),first("missed",1,"callback"),first("incoming",2),first("connected",2),first("connected",2,"answered"),first("connected",2,"warning"),first("connected",2,"cut"),first("ended",2,"disconnected")]
    require(all(a["source_ms"]<=b["source_ms"] for a,b in zip(phases,phases[1:])),"Wrong call sequence")
    require(phases[0]["feedSnapshot"] and phases[0]["takeover"]=="true","Missing feed handoff")
    callback=phases[3]["source_ms"]-phases[2]["source_ms"];duration=phases[-1]["source_ms"]-phases[4]["source_ms"]
    require(abs(callback-2200)<250 and abs(duration-7400)<300,"Call timing mismatch")
    require([x["action"] for x in actions]==["decline","answer"],"Wrong interaction path")
    require(max(s["faceFrames"] for s in samples)>30,"Live portrait not rendered")
    rows=read(folder/"frames.json");clip=info["clip"];sel=selected(clip,rows)
    # Select actual playback frames nearest stable phase snapshots.
    choices=[("shutdown",phases[0],.35),("incoming",phases[1],.65),("missed",phases[2],.65),("callback",phases[3],.55),("answered",phases[5],.6),("warning",phases[6],.65),("ended",phases[-1],.45)]
    items=[];sheet=Image.new("RGB",(1280,390*((len(choices)+1)//2)),(12,15,18));d=ImageDraw.Draw(sheet)
    for i,(label,event,offset) in enumerate(choices):
        target=event["wall_ms"]+offset*1000/clip["clock_rate"];play=min(range(len(sel)),key=lambda j:abs(rows[sel[j]]["wall_ms"]-target));raw=sel[play]
        stamp=rows[raw]["wall_ms"];s=min(samples,key=lambda s:abs(s["wall_ms"]-stamp))
        require(s["state"]==event["state"] and s["attempt"]==event["attempt"],"Candidate state mismatch "+label)
        f=folder/f"{raw:05d}.jpg";im=Image.open(f).convert("RGB");im.thumbnail((640,360));x=(i%2)*640;y=(i//2)*390
        sheet.paste(im,(x,y+30));d.text((x+8,y+8),label+" / "+str(raw),fill="white")
        items.append({"label":label,"raw_frame":raw,"playback_frame":play,"sha256":hashlib.sha256(f.read_bytes()).hexdigest(),"state":s,"state_offset_source_ms":abs(s["wall_ms"]-stamp)*clip["clock_rate"]})
    sheet.save(ROOT/"pork-contact.jpg",quality=93)
    save_json(ROOT/"pork-qa.json",{"passed":True,"source_revision":info["source_revision"],"callback_ms":callback,"connected_ms":duration,"face_frames":max(s["faceFrames"] for s in samples),"candidates":items,"audio":"silent review; ring not validated","visual_approval":"pending"})
    frames=ROOT/"playback";frames.mkdir(exist_ok=True)
    for i,k in enumerate(sel):os.link(folder/f"{k:05d}.jpg",frames/f"{i:05d}.jpg")
    target=ROOT/"ROT67-R06-John-Pork-Clean.mp4"
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate",str(FPS),"-i",str(frames/"%05d.jpg"),"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v","-map","1:a","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-crf","19","-c:a","aac","-shortest","-movflags","+faststart",str(target)],check=True)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(target),"-f","null","-"],check=True)
if __name__=="__main__":asyncio.run(main())
