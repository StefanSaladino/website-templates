"""R07: capture actual pond, source-video confrontation and departure, without skipping."""
import asyncio,bisect,json,os,hashlib,subprocess
from PIL import Image,ImageDraw
from playwright.async_api import async_playwright
from capture import INIT,ROOT,W,H,FPS,require,save_json,realtime
from capture_r05 import SCROLL
STATE="""()=>{const r=document.querySelector('[data-road]'),e=document.querySelector('[data-expulsion]'),p=document.querySelector('#john-pork'),v=r.querySelector('video'),c=r.querySelector('[data-road-caption]'),s=r.querySelector('.road-stage'),es=e.querySelector('.expulsion-stage'),b=e.querySelector('.expulsion-sign-object'),f=document.querySelector('[data-final-return]'),img=e.querySelector('.expulsion-photo'),world=e.querySelector('.expulsion-world');return {wall_ms:Date.now(),source_ms:performance.now(),scroll_y:scrollY,pork:p.dataset.state,road:{...r.dataset},expulsion:{...e.dataset},roadProgress:Math.max(0,Math.min(1,-r.getBoundingClientRect().top/Math.max(1,Math.min(r.offsetHeight-s.clientHeight,s.clientHeight*2.3)))),video:{time:v.currentTime,duration:Number.isFinite(v.duration)?v.duration:null,src:v.currentSrc,rate:v.playbackRate,paused:v.paused,ended:v.ended,ready:v.readyState,width:v.videoWidth,height:v.videoHeight,box:v.closest('.road-clip-frame').getBoundingClientRect().toJSON()},caption:c.textContent,captionHidden:c.hidden,confrontationHidden:r.querySelector('.road-confrontation').hidden,skipHidden:r.querySelector('[data-road-skip]').hidden,viewed:sessionStorage.getItem('rot67-road-completed'),photo:{src:img.currentSrc,fallback:!!img.dataset.fallback,width:img.naturalWidth},departure:{sign:b.getBoundingClientRect().toJSON(),fade:getComputedStyle(es).getPropertyValue('--departure-fade'),cameraX:getComputedStyle(world).getPropertyValue('--camera-x'),cameraY:getComputedStyle(world).getPropertyValue('--camera-y')},final:{text:f.textContent,visible:!f.hidden&&f.getBoundingClientRect().top<innerHeight&&f.getBoundingClientRect().bottom>0,box:f.getBoundingClientRect().toJSON()}}}"""
OBS="""()=>{window.__roadEvents=[];let prev='';const read=(%STATE%);const record=(event='state')=>{const s=read(),k=JSON.stringify([s.pork,s.road.phase,s.road.truckState,s.road.dialogue,s.expulsion.phase,s.viewed]);if(event!=='state'||k!==prev){prev=k;window.__roadEvents.push({...s,event})}};const start=()=>{const r=document.querySelector('[data-road]'),e=document.querySelector('[data-expulsion]'),p=document.querySelector('#john-pork'),v=r.querySelector('video'),m=new MutationObserver(()=>record());for(const n of [r,e,p])m.observe(n,{attributes:true,attributeFilter:['data-state','data-phase','data-truck-state','data-dialogue','data-confrontation-viewed']});for(const n of ['loadedmetadata','playing','ended','error','ratechange'])v.addEventListener(n,()=>record(n));record()};if(document.readyState==='loading')addEventListener('DOMContentLoaded',start,{once:true});else start()}""".replace("%STATE%",STATE)
def read(p):return json.loads(p.read_text())
def selected(clip,rows):
    ts=[r["wall_ms"] for r in rows];rate=clip["clock_rate"]
    return [max(0,min(len(ts)-1,bisect.bisect_right(ts,clip["start_wall_ms"]+i*1000/(FPS*rate))-1)) for i in range(round(clip["duration"]*FPS))]
async def main():
    ROOT.mkdir(exist_ok=True,parents=True);errors=[];failures=[];samples=[];info={"source_revision":os.environ["ROT67_REVISION"],"audio":"silent internal review; source confrontation reuse rights not cleared","viewport":[W,H],"rate_policy":"capture-only .25x JS/CSS clock and media playback rate"}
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
            await page.evaluate("""async()=>{await Promise.all([...document.querySelectorAll('#coast-layer img,#john-pork .pork-portrait img,.road-picture img')].map(i=>i.decode()))}""")
            g=await page.evaluate("""()=>{let s=document.querySelector('#awakening-stage'),r=s.closest('.campaign-runway'),e=document.querySelector('#feed-room'),p=document.querySelector('#john-pork');return {coast:r.getBoundingClientRect().top+scrollY+(+s.dataset.storyDistance)+(+s.dataset.coastDistance),encounter:+s.dataset.encounterDistance,feed:e.getBoundingClientRect().top+scrollY,length:e.offsetHeight-e.querySelector('.feed-stage').offsetHeight,pork:p.getBoundingClientRect().top+scrollY,vh:innerHeight}}""");info["geometry"]=g
            for actor,fraction in (("tralalero",0),("patapim",.25),("bombardiro",.5)):
                sel=f'#coast-layer [data-encounter="{actor}"]';await page.evaluate(SCROLL,g["coast"]+g["encounter"]*fraction+3)
                await page.wait_for_function("(s)=>document.querySelector(s)?.dataset.state==='settled'&&!document.documentElement.classList.contains('encounter-lock')",arg=sel,timeout=20000)
            await page.evaluate(SCROLL,g["feed"]+.89*g["length"])
            await page.evaluate(SCROLL,g["pork"]-g["vh"]*.90)
            await page.wait_for_function("""()=>document.querySelector('#john-pork').dataset.state==='incoming'""",timeout=12000)
            await page.locator('#john-pork [data-pork-action="decline"]').click()
            await page.wait_for_function("""()=>{let d=document.querySelector('#john-pork').dataset;return d.state==='incoming'&&d.attempt==='2'}""",timeout=12000)
            cdp=await ctx.new_cdp_session(page);folder=ROOT/"road";folder.mkdir(exist_ok=True)
            async def score():
                async def poll():
                    while True:
                        samples.append(await page.evaluate(STATE));await asyncio.sleep(.075)
                task=asyncio.create_task(poll())
                try:
                    # Begin the recording before answer so the automatic post-call timer is
                    # scheduled under the same capture-only clock. Trim pre-road footage in edit.
                    await page.evaluate("""()=>{const v=document.querySelector('[data-road] video');v.defaultPlaybackRate=.25;v.playbackRate=.25}""")
                    # Native accessible keyboard activation avoids the overlapping footer hitbox.
                    answer=page.locator('#john-pork [data-pork-action="answer"]')
                    require(await answer.is_visible() and await answer.is_enabled(),"Answer control unavailable")
                    await answer.focus()
                    require(await answer.evaluate('e=>document.activeElement===e'),"Answer focus failed")
                    await answer.press('Enter',timeout=12000)
                    await page.wait_for_function("()=>document.querySelector('#john-pork').dataset.state==='connected'",timeout=10000)
                    info['call_activation']='native keyboard Enter on focused Answer button'
                    await page.wait_for_function("""()=>document.querySelector('[data-road]').dataset.phase==='calm'""",timeout=65000)
                    await page.wait_for_timeout(3800)
                    geom=await page.evaluate("""()=>{let r=document.querySelector('[data-road]'),s=r.querySelector('.road-stage');return {top:r.getBoundingClientRect().top+scrollY,span:Math.max(1,Math.min(r.offsetHeight-s.clientHeight,s.clientHeight*2.3))}}""")
                    info["road_geometry"]=geom
                    await page.evaluate(SCROLL,geom["top"]+.22*geom["span"])
                    await page.wait_for_function("""()=>document.querySelector('[data-road]').dataset.truckState==='approaching'""",timeout=10000)
                    await page.wait_for_function("""()=>document.querySelector('[data-road]').dataset.truckState==='parked'""",timeout=15000)
                    await page.wait_for_timeout(2400)
                    await page.evaluate(SCROLL,geom["top"]+.96*geom["span"])
                    await page.wait_for_function("""()=>{const r=document.querySelector('[data-road]'),v=r.querySelector('video');return r.dataset.dialogue==='playing'||(!r.querySelector('[data-road-play]').hidden&&r.dataset.dialogue==='ready')}""",timeout=18000)
                    if await page.locator('[data-road]').get_attribute('data-dialogue')=='ready':
                        await page.locator('[data-road-play]').click(timeout=10000)
                    await page.wait_for_function("""()=>{let v=document.querySelector('[data-road] video');return !v.paused&&v.currentTime>0&&v.playbackRate===.25}""",timeout=18000)
                    # Genuine media completion, no seeking or skip.
                    await page.wait_for_function("""()=>sessionStorage.getItem('rot67-road-completed')==='1'""",timeout=110000)
                    await page.wait_for_function("""()=>{let e=document.querySelector('[data-expulsion]');return e.dataset.phase==='sign'&&Math.abs(e.getBoundingClientRect().top)<3}""",timeout=15000)
                    await page.wait_for_timeout(2300)
                    ex=await page.evaluate("""()=>{let e=document.querySelector('[data-expulsion]'),s=e.querySelector('.expulsion-stage'),f=document.querySelector('[data-final-exit]');return {top:e.getBoundingClientRect().top+scrollY,span:e.offsetHeight-s.clientHeight,final:f.getBoundingClientRect().top+scrollY}}""")
                    info["expulsion_geometry"]=ex
                    # Native scroll follows the source camera. Use eased movement to retain every phase.
                    await page.evaluate("""async ([start,end])=>{let t=performance.now();await new Promise(r=>{function step(n){let q=Math.min(1,(n-t)/4500);scrollTo({top:start+(end-start)*q*q*(3-2*q),behavior:'instant'});if(q<1)requestAnimationFrame(step);else r()}requestAnimationFrame(step)})}""",[ex["top"],ex["top"]+ex["span"]])
                    await page.wait_for_function("""()=>document.querySelector('[data-expulsion]').dataset.phase==='dark'""",timeout=10000)
                    await page.evaluate(SCROLL,ex["final"])
                    await page.wait_for_function("""()=>{let b=document.querySelector('[data-final-return]');return !b.hidden&&b.getBoundingClientRect().top<innerHeight&&b.getBoundingClientRect().bottom>0}""",timeout=10000)
                    await page.wait_for_timeout(3000)
                finally:
                    task.cancel();await asyncio.gather(task,return_exceptions=True);save_json(folder/"samples.json",samples)
            info["clip"]=await realtime(page,cdp,folder,score,"road")
            require(not errors,"Page errors: "+str(errors))
            unexpected=[f for f in failures if f["url"].startswith(url) and not(f.get("error")=="net::ERR_ABORTED" and f["url"].split("?")[0].endswith(("/assets/road-confrontation.webm","/assets/road-confrontation.mp4")))]
            require(not unexpected,"Unexpected local asset failure "+str(unexpected))
        finally:
            events=await page.evaluate("window.__roadEvents||[]");save_json(ROOT/"road-events.json",events)
            info.update({"page_errors":errors,"request_failures":failures});save_json(ROOT/"road-capture.json",info);await ctx.close();await browser.close()
    def first(test,label):
        r=next((s for s in events if test(s)),None);require(r is not None,"Missing event: "+label);return r
    cut=first(lambda s:s["road"].get("phase")=="cut","cut")
    black=first(lambda s:s["road"].get("phase")=="black","black")
    air=first(lambda s:s["road"].get("phase")=="air","air")
    reveal=first(lambda s:s["road"].get("phase")=="reveal","reveal")
    calm=first(lambda s:s["road"].get("phase")=="calm","calm")
    approach=first(lambda s:s["road"].get("truckState")=="approaching","approach")
    parked=first(lambda s:s["road"].get("truckState")=="parked","parked")
    play=first(lambda s:s["event"]=="playing" and s["road"].get("phase")=="calm","playing")
    end=first(lambda s:s["event"]=="ended" and s["video"]["ended"],"natural video end")
    swing=first(lambda s:s["expulsion"].get("phase")=="swing","swing")
    phases=[cut,black,air,reveal,calm,approach,parked,play,end,swing]
    require(all(a["source_ms"]<=b["source_ms"] for a,b in zip(phases,phases[1:])),"Phase order mismatch")
    require(abs(calm["source_ms"]-cut["source_ms"]-2350)<250,"Pond timing mismatch")
    require(abs(parked["source_ms"]-approach["source_ms"]-1250)<250,"Approach timing mismatch")
    require(max(int(s["road"].get("rippleFrames",0)) for s in samples)>10,"Missing ripple animation")
    playing=[s for s in samples if not s["confrontationHidden"] and s["road"].get("dialogue")=="playing" and not s["video"]["paused"]]
    require(playing and all(abs(s["video"]["rate"]-.25)<.001 for s in playing),"Media capture rate mismatch")
    require(max(s["video"]["time"] for s in playing)>13 and end["video"]["duration"] and end["video"]["time"]>=end["video"]["duration"]-.1,"Confrontation truncated")
    require(all(s["skipHidden"] for s in playing),"Premature skip unlocked")
    require(all(any(s["expulsion"].get("phase")==phase and s["source_ms"]>swing["source_ms"] for s in samples) for phase in ("sign","redirect","departing","fading","dark")),"Incomplete departure")
    require(samples[-1]["final"]["visible"] and "Trespass again" in samples[-1]["final"]["text"],"Final prompt missing")
    require(not samples[-1]["photo"]["fallback"] and samples[-1]["photo"]["width"]>0,"External departure photograph unavailable; do not substitute pond")
    rows=read(folder/"frames.json");clip=info["clip"];sel=selected(clip,rows)
    start=next(i for i,k in enumerate(sel) if rows[k]["wall_ms"]>=cut["wall_ms"])
    # Candidates remain exact frames from source; no synthesized vehicle imagery.
    groups=[("pond",[s for s in samples if s["road"].get("phase")=="calm" and s["road"].get("truckState")=="waiting" and s["confrontationHidden"]]),("approach",[s for s in samples if s["road"].get("truckState")=="approaching" and .45<float(s["road"].get("truckProgress",0))<.8]),("confrontation",[s for s in playing if 1.0<s["video"]["time"]<2.1 and not s["captionHidden"]]),("caption",[s for s in playing if 10.7<s["video"]["time"]<11.9 and not s["captionHidden"]]),("sign",[s for s in samples if s["expulsion"].get("phase")=="sign" and s["source_ms"]>swing["source_ms"]+700]),("departure",[s for s in samples if s["expulsion"].get("phase")=="departing" and .5<float(s["expulsion"].get("departureProgress",0))<.72]),("return",[s for s in samples if s["final"]["visible"]])]
    items=[];sheet=Image.new("RGB",(1280,390*((len(groups)+1)//2)),(12,15,18));d=ImageDraw.Draw(sheet)
    for i,(label,group) in enumerate(groups):
        require(group,"No candidate "+label);target=group[len(group)//2];playidx=min(range(start,len(sel)),key=lambda j:abs(rows[sel[j]]["wall_ms"]-target["wall_ms"]));raw=sel[playidx];stamp=rows[raw]["wall_ms"];state=min(samples,key=lambda s:abs(s["wall_ms"]-stamp))
        f=folder/f"{raw:05d}.jpg";im=Image.open(f).convert("RGB");im.thumbnail((640,360));x=(i%2)*640;y=(i//2)*390;sheet.paste(im,(x,y+30));d.text((x+8,y+8),label+" / "+str(raw),fill="white")
        items.append({"label":label,"raw_frame":raw,"playback_frame":playidx,"sha256":hashlib.sha256(f.read_bytes()).hexdigest(),"state":state,"state_offset_source_ms":abs(state["wall_ms"]-stamp)*clip["clock_rate"]})
    sheet.save(ROOT/"road-contact.jpg",quality=93)
    save_json(ROOT/"road-qa.json",{"passed":True,"source_revision":info["source_revision"],"trim_start":start,"pond_ms":calm["source_ms"]-cut["source_ms"],"approach_ms":parked["source_ms"]-approach["source_ms"],"media_duration":end["video"]["duration"],"media_src":end["video"]["src"],"candidates":items,"visual_approval":"pending","audio":"silent; rights pending"})
    frames=ROOT/"playback";frames.mkdir(exist_ok=True)
    for i,k in enumerate(sel[start:]):os.link(folder/f"{k:05d}.jpg",frames/f"{i:05d}.jpg")
    target=ROOT/"ROT67-R07-Road-Clean.mp4"
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate",str(FPS),"-i",str(frames/"%05d.jpg"),"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v","-map","1:a","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-crf","19","-c:a","aac","-shortest","-movflags","+faststart",str(target)],check=True)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(target),"-f","null","-"],check=True)
if __name__=="__main__":asyncio.run(main())
