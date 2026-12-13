"""R04: sequential, source-clock coastal capture; preserve raw frames and state evidence."""
import asyncio,bisect,json,os,time,hashlib,subprocess
from pathlib import Path
from PIL import Image,ImageDraw
from playwright.async_api import async_playwright
from capture import INIT,realtime,ROOT,W,H,FPS,require,save_json
from assembly import assemble

ACTORS=[("tralalero",0,3200,"ready"),("patapim",.25,3600,"ready"),("bombardiro",.50,4200,"aircraft")]
OBS="""() => {
 window.__coastEvents=[];window.__coastSamples=[];
 const snapshot=()=>({wall_ms:Date.now(),source_ms:performance.now(),scroll_y:scrollY,locked:document.documentElement.classList.contains('encounter-lock'),actors:[...document.querySelectorAll('#coast-layer [data-encounter]')].map(e=>{const b=e.querySelector('.encounter-character'),c=e.querySelector('.encounter-card');return {...e.dataset,disabled:b.disabled,expanded:b.getAttribute('aria-expanded'),actor_box:b.getBoundingClientRect().toJSON(),actor_opacity:getComputedStyle(b).opacity,card_box:c.getBoundingClientRect().toJSON(),card_opacity:getComputedStyle(c).opacity,card_inert:c.inert}})});
 window.__coastSnapshot=snapshot;
 let key='';const record=()=>{const v=snapshot(),k=JSON.stringify([v.locked,v.actors.map(a=>[a.state,a.completion,a.card,a.disabled])]);if(k!==key){key=k;window.__coastEvents.push(v)}};
 const init=()=>{new MutationObserver(record).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['data-state','data-card','data-completion','disabled','class']});record()};
 if(document.documentElement)init();else addEventListener('DOMContentLoaded',init,{once:true});
}"""
SCROLL="""async end=>{let y=scrollY,t=performance.now();await new Promise(r=>{function step(n){let p=Math.min(1,(n-t)/1450);scrollTo({top:y+(end-y)*p*p*(3-2*p),behavior:'instant'});if(p<1&&!document.documentElement.classList.contains('encounter-lock'))requestAnimationFrame(step);else r()}requestAnimationFrame(step)})}"""
def selected(clip,rows):
    ts=[r["wall_ms"] for r in rows];rate=clip["clock_rate"]
    return [max(0,min(len(ts)-1,bisect.bisect_right(ts,clip["start_wall_ms"]+i*1000/(FPS*rate))-1)) for i in range(round(clip["duration"]*FPS))]
def evidence(info):
    events=json.loads((ROOT/"coast-events.json").read_text());checks=[];review=[]
    for idx,(name,fraction,duration,rig) in enumerate(ACTORS):
        clip=next(c for c in info["clips"] if c["id"]==name);folder=ROOT/name
        rows=json.loads((folder/"frames.json").read_text());samples=json.loads((folder/"samples.json").read_text())
        ev=[(e,e["actors"][idx]) for e in events if len(e["actors"])==3]
        enter=next((e for e,a in ev if a["state"]=="entering"),None);done=next((e for e,a in ev if a["state"]=="settled"),None)
        require(enter and done,name+" missing state evidence")
        require(any(a["state"]=="loading" for e,a in ev),name+" loading missing")
        a=done["actors"][idx];require(a.get("completion")=="complete" and a.get("rig")==rig and a.get("card")=="open" and not a["disabled"],name+" invalid completion")
        require(all(x["state"]=="settled" for x in enter["actors"][:idx]),name+" prior actor not settled")
        require(enter["locked"] and not done["locked"],name+" lock mismatch")
        actual=float(a["elapsed"]);require(abs(actual-duration)<450,name+" wrong source duration")
        require(abs(enter["scroll_y"]-(info["base"]+info["length"]*fraction))<=3,name+" wrong trigger")
        active=[r["wall_ms"] for r in rows if enter["wall_ms"]<=r["wall_ms"]<=done["wall_ms"]]
        seconds=(done["wall_ms"]-enter["wall_ms"])*clip["clock_rate"]/1000
        gaps=[(b-a)*clip["clock_rate"]/1000 for a,b in zip(active,active[1:])]
        require(abs(seconds-duration/1000)<.45 and len(active)/seconds>=24 and max(gaps,default=99)<.18,name+" insufficient capture cadence")
        indices=selected(clip,rows)
        require(len(set(indices))/len(indices)>=.70,name+" too many duplicate playback samples")
        require(clip["start_wall_ms"]<enter["wall_ms"] and clip["end_wall_ms"]>done["wall_ms"],name+" truncated arrival")
        candidates=[]
        for phase,target in [("arrival-early",enter["wall_ms"]+(done["wall_ms"]-enter["wall_ms"])*.35),("arrival-late",enter["wall_ms"]+(done["wall_ms"]-enter["wall_ms"])*.68),("settled-card",done["wall_ms"]+1800)]:
            play=min(range(len(indices)),key=lambda i:abs(rows[indices[i]]["wall_ms"]-target));raw=indices[play];stamp=rows[raw]["wall_ms"]
            state=min(samples,key=lambda e:abs(e["wall_ms"]-stamp));actor=state["actors"][idx]
            f=folder/f"{raw:05d}.jpg";im=Image.open(f).convert("RGB");im.thumbnail((640,360))
            candidates.append({"phase":phase,"raw_frame":raw,"playback_frame":play,"sha256":hashlib.sha256(f.read_bytes()).hexdigest(),"state_sample_offset_ms":abs(state["wall_ms"]-stamp)*clip["clock_rate"],"actor":actor})
            review.append((name+" / "+phase+" / frame "+str(raw),im))
        checks.append({"actor":name,"fraction":fraction,"source_duration_ms":actual,"source_seconds":seconds,"source_cadence":len(active)/seconds,"max_source_gap":max(gaps),"distinct_playback_ratio":len(set(indices))/len(indices),"completion":a,"candidates":candidates})
    sheet=Image.new("RGB",(1280,390*((len(review)+1)//2)),(12,14,18));d=ImageDraw.Draw(sheet)
    for i,(label,im) in enumerate(review):
        x=(i%2)*640;y=(i//2)*390;d.text((x+8,y+7),label,fill="white");sheet.paste(im,(x,y+30))
    sheet.save(ROOT/"coastal-contact.jpg",quality=91)
    save_json(ROOT/"coastal-qa.json",{"passed":True,"source_revision":info["source_revision"],"actors":checks,"visual_approval":"pending","audio":"silent review"})
async def main():
    ROOT.mkdir(exist_ok=True,parents=True);errors=[];failures=[];clips=[]
    revision=os.environ["ROT67_REVISION"];url=os.environ["ROT67_URL"]
    info={"source_revision":revision,"capture_url":url,"viewport":[W,H],"source_mode":"pinned local checkout","clock_rate":.25,"clips":clips}
    async with async_playwright() as p:
        browser=await p.chromium.launch(args=["--no-sandbox","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        ctx=await browser.new_context(viewport={"width":W,"height":H},device_scale_factor=1,reduced_motion="no-preference")
        await ctx.add_init_script("("+INIT+")()");await ctx.add_init_script("("+OBS+")()")
        page=await ctx.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("requestfailed",lambda r:failures.append({"url":r.url,"error":r.failure}))
        page.on("response",lambda r:failures.append({"url":r.url,"status":r.status}) if r.status>=400 else None)
        info["browser_version"]=browser.version
        try:
            response=await page.goto(url,wait_until="load",timeout=45000);require(response and response.ok,"Source unavailable")
            await page.evaluate("document.fonts.ready")
            await page.wait_for_function("""()=>document.querySelector('#awakening-stage')?.dataset.firstFrame==='true'&&document.documentElement.classList.contains('encounter-ready')""",timeout=45000)
            require(await page.evaluate("sessionStorage.getItem('rot67-sound')==='off'"),"Silent preference not retained")
            await page.evaluate("""async()=>{await Promise.all([...document.querySelectorAll('#coast-layer img')].map(i=>i.decode()))}""")
            g=await page.evaluate("""()=>{let s=document.querySelector('#awakening-stage'),r=s.closest('.campaign-runway');return {top:r.getBoundingClientRect().top+scrollY,story:+s.dataset.storyDistance,coast:+s.dataset.coastDistance,length:+s.dataset.encounterDistance}}""")
            base=g["top"]+g["story"]+g["coast"];info.update({"base":base,"length":g["length"]})
            await page.evaluate("y=>scrollTo({top:y,behavior:'instant'})",base-.20*g["coast"])
            await page.wait_for_function("""()=>Number(document.querySelector('#awakening-stage')?.dataset.coastProgress)>.78""",timeout=10000)
            cdp=await ctx.new_cdp_session(page)
            for idx,(name,fraction,duration,rig) in enumerate(ACTORS):
                selector=f'#coast-layer [data-encounter="{name}"]'
                require(await page.locator(selector).get_attribute("data-state")=="waiting",name+" prematurely triggered")
                folder=ROOT/name;folder.mkdir(exist_ok=True);samples=[]
                async def action():
                    async def poll():
                        while True:
                            samples.append(await page.evaluate("window.__coastSnapshot()"));await asyncio.sleep(.075)
                    task=asyncio.create_task(poll())
                    try:
                        await page.evaluate(SCROLL,base+g["length"]*fraction+3)
                        await page.wait_for_function("(s)=>document.querySelector(s)?.dataset.state==='entering'",arg=selector,timeout=26000)
                        await page.wait_for_function("(s)=>document.querySelector(s)?.dataset.state==='settled'&&!document.documentElement.classList.contains('encounter-lock')",arg=selector,timeout=30000)
                        await page.wait_for_timeout(3400)
                    finally:
                        task.cancel();await asyncio.gather(task,return_exceptions=True)
                        save_json(folder/"samples.json",samples)
                clips.append(await realtime(page,cdp,folder,action,name))
                require(await page.locator(selector).get_attribute("data-completion")=="complete",name+" not normally complete")
            require(not errors,"Runtime errors: "+str(errors))
            unexpected=[f for f in failures if f["url"].startswith(url) and not(f.get("error")=="net::ERR_ABORTED" and f["url"].split("?")[0].endswith("/assets/road-confrontation.webm"))]
            require(not unexpected,"Asset errors: "+str(unexpected))
        finally:
            save_json(ROOT/"coast-events.json",await page.evaluate("window.__coastEvents||[]"))
            info.update({"page_errors":errors,"request_failures":failures});save_json(ROOT/"coastal-capture.json",info)
            await ctx.close();await browser.close()
    evidence(info)
    target=assemble(info)
    target.rename(ROOT/"ROT67-R04-Coastal-Clean.mp4")
if __name__=="__main__":asyncio.run(main())
