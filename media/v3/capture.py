"""R01 clean desktop capture. Run only against a pinned, read-only HTTP checkout."""
import asyncio, base64, json, math, os, time
from pathlib import Path
from playwright.async_api import async_playwright

ROOT=Path(os.environ.get("ROT67_OUT","rot67-r01"))
W,H=1280,720
FPS=30
SELECTOR="#awakening-stage"
ACTOR='#coast-layer [data-encounter="tralalero"]'
STATE="""() => {const e=document.querySelector('#awakening-stage'), a=document.querySelector('#coast-layer [data-encounter="tralalero"]');return {wall_ms:Date.now(),scroll_y:scrollY,stage:e?{...e.dataset}:{},actor:a?{...a.dataset}:{},locked:document.documentElement.classList.contains('encounter-lock'),viewport:[innerWidth,innerHeight],actor_box:a?.getBoundingClientRect()?.toJSON()??null}}"""
INIT="""() => {
 window.__rot67CaptureLog=[];let old='';
 // Silent internal review: avoid synchronous startup audio callbacks and record preference.
 try{sessionStorage.setItem('rot67-audio-recovery','2');sessionStorage.setItem('rot67-sound','off')}catch{}
 const nativeNow=performance.now.bind(performance),nativeRAF=window.requestAnimationFrame.bind(window),nativeTimeout=window.setTimeout.bind(window),nativeInterval=window.setInterval.bind(window);
 let rate=1,wall0=nativeNow(),source0=wall0;
 const clock=()=>source0+(nativeNow()-wall0)*rate;
 window.__rot67SetRate=r=>{source0=clock();wall0=nativeNow();rate=r;return {rate,source0,wall0}};
 Object.defineProperty(performance,'now',{value:clock,configurable:true});
 window.requestAnimationFrame=cb=>nativeRAF(()=>cb(clock()));
 window.setTimeout=(cb,ms=0,...args)=>nativeTimeout(cb,Number(ms)/rate,...args);
 window.setInterval=(cb,ms=0,...args)=>nativeInterval(cb,Number(ms)/rate,...args);
 const record=()=>{const e=document.querySelector('#awakening-stage'),a=document.querySelector('#coast-layer [data-encounter="tralalero"]');if(!e||!a)return;
 const state={wall_ms:Date.now(),scroll_y:scrollY,journey:e.dataset.journey,coast:e.dataset.coastProgress,crossing:e.dataset.crossing,lift6:e.dataset.lift6,lift7:e.dataset.lift7,actor:{...a.dataset},locked:document.documentElement.classList.contains('encounter-lock')};
 const key=JSON.stringify([state.actor.state,state.actor.completion,state.locked]);if(key!==old){old=key;window.__rot67CaptureLog.push(state)}};
 const observe=()=>{new MutationObserver(record).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['data-state','data-completion','class']});record()};
 if(document.documentElement)observe();else window.addEventListener('DOMContentLoaded',observe,{once:true});
}"""
def save_json(path,obj): path.write_text(json.dumps(obj,indent=2)+"\n")
def eased(t): return t*t*(3-2*t)
def require(ok,msg):
    if not ok: raise RuntimeError(msg)

async def sample_scroll(page,folder,start,end,seconds,kind):
    folder.mkdir(parents=True,exist_ok=True); rows=[]
    count=round(seconds*FPS)
    for i in range(count):
        fraction=i/max(1,count-1); target=start+(end-start)*eased(fraction)
        await page.evaluate("""async y=>{scrollTo({top:y,behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}""",target)
        row=await page.evaluate(STATE); st=row["stage"]
        require(st.get("renderer")=="webgl","WebGL lost during "+kind)
        require(abs(row["scroll_y"]-target)<=3,"Scroll target missed during "+kind)
        require(not row["locked"],"Unexpected encounter lock during "+kind)
        row.update({"frame_id":i,"source_time":i/FPS,"target_scroll_y":target,"capture_mode":"stepped"})
        await page.screenshot(path=str(folder/f"{i:05d}.jpg"),type="jpeg",quality=94,animations="allow")
        rows.append(row)
    save_json(folder/"frames.json",rows)
    require(len({round(float(x["stage"].get("cameraZ",0)),2) for x in rows})>3 or kind=="coast","No camera change during "+kind)
    return {"id":kind,"mode":"stepped","folder":str(folder),"frames":count,"duration":count/FPS,"start":start,"end":end}

async def realtime(page,cdp,folder,action,kind,rate=.25):
    folder.mkdir(parents=True,exist_ok=True); rows=[]; tasks=set()
    async def ack(event):
        await cdp.send("Page.screencastFrameAck",{"sessionId":event["sessionId"]})
    def onframe(event):
        task=asyncio.create_task(ack(event));tasks.add(task);task.add_done_callback(tasks.discard)
        timestamp=event["metadata"].get("timestamp")
        if timestamp is None:return
        i=len(rows); (folder/f"{i:05d}.jpg").write_bytes(base64.b64decode(event["data"]))
        rows.append({"frame_id":i,"wall_ms":timestamp*1000})
    await cdp.send("Animation.enable")
    await cdp.send("Animation.setPlaybackRate",{"playbackRate":rate})
    await page.evaluate("r=>window.__rot67SetRate(r)",rate)
    cdp.on("Page.screencastFrame",onframe)
    await cdp.send("Page.startScreencast",{"format":"jpeg","quality":91,"maxWidth":W,"maxHeight":H,"everyNthFrame":1})
    start=time.time()*1000
    try: await action()
    finally:
        end=time.time()*1000
        await cdp.send("Page.stopScreencast")
        cdp.remove_listener("Page.screencastFrame",onframe)
        if tasks:await asyncio.gather(*tasks,return_exceptions=True)
        save_json(folder/"frames.json",rows)
        await page.evaluate("()=>window.__rot67SetRate(1)")
        await cdp.send("Animation.setPlaybackRate",{"playbackRate":1})
    require(len(rows)>5,"No meaningful realtime frames: "+kind)
    # CDP can deliver adjacent compositor frames slightly out of timestamp order.
    # Preserve the arrival-order map; reject substantial clock reversals.
    reversals=[{"delivery_index":i,"backward_ms":rows[i-1]["wall_ms"]-rows[i]["wall_ms"]} for i in range(1,len(rows)) if rows[i]["wall_ms"]<rows[i-1]["wall_ms"]]
    if reversals:
        require(len(reversals)<=max(2,len(rows)//50) and max(x["backward_ms"] for x in reversals)<=20,"Substantial nonmonotonic screencast timestamps")
        ordered=sorted(rows,key=lambda r:(r["wall_ms"],r["frame_id"]))
        for row in rows:
            old=row["frame_id"]; (folder/f"{old:05d}.jpg").rename(folder/f"delivery-{old:05d}.jpg")
        for i,row in enumerate(ordered):
            old=row["frame_id"];row["delivery_frame_id"]=old;row["frame_id"]=i
            (folder/f"delivery-{old:05d}.jpg").rename(folder/f"{i:05d}.jpg")
        rows=ordered
        save_json(folder/"frames.json",rows)
    save_json(folder/"timestamp-order.json",{"reordered":bool(reversals),"reversals":reversals,"policy":"stable sort; at most 20ms adjacent reversal, at most 2% of frames; no new pixels"})
    return {"id":kind,"mode":"realtime","folder":str(folder),"frames":len(rows),"start_wall_ms":start,"end_wall_ms":end,"duration":(end-start)/1000*rate,"clock_rate":rate,"reference_run":49051745551}

async def capture(manifest,url,revision):
    ROOT.mkdir(exist_ok=True,parents=True); clips=[]; errors=[]; failures=[]
    require(revision==manifest["source"]["revision"],"Source revision mismatch")
    async with async_playwright() as p:
        browser=await p.chromium.launch(args=["--no-sandbox","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        ctx=await browser.new_context(viewport={"width":W,"height":H},device_scale_factor=1,reduced_motion="no-preference")
        await ctx.add_init_script("("+INIT+")()")
        page=await ctx.new_page()
        page.on("pageerror",lambda e:errors.append({"message":str(e),"stack":getattr(e,"stack",None)}))
        page.on("requestfailed",lambda req:failures.append({"url":req.url,"error":req.failure}))
        page.on("response",lambda r:failures.append({"url":r.url,"status":r.status}) if r.status>=400 else None)
        info={"source_revision":revision,"capture_url":url,"browser_version":browser.version,"viewport":[W,H],"target_fps":FPS,"audio":"silent review only; muted in capture session","timed_capture":"capture-only 0.25x JS clock + native CSS playback rate; retain prior unmodified real-time reference","source_mode":"pinned local checkout"}
        try:
            response=await page.goto(url,wait_until="load",timeout=45000)
            require(response is not None and response.ok,"Pinned page unavailable")
            await page.evaluate("document.fonts.ready")
            require(await page.evaluate("sessionStorage.getItem('rot67-sound') === 'off'"),"Silent capture preference was reset")
            await page.wait_for_function("""()=>{let e=document.querySelector('#awakening-stage');return e?.dataset.renderer==='webgl'&&e.dataset.firstFrame==='true'&&Number(e.dataset.storyDistance)>0}""",timeout=45000)
            await page.evaluate("""async()=>{let imgs=[...document.querySelectorAll('#coast-layer img')];await Promise.allSettled(imgs.map(i=>i.decode()))}""")
            geom=await page.evaluate("""()=>{let s=document.querySelector('#awakening-stage'),r=s.closest('.campaign-runway');return {base:r.getBoundingClientRect().top+scrollY,story:+s.dataset.storyDistance,coast:+s.dataset.coastDistance}}""")
            info["geometry"]=geom
            b,d,c=geom["base"],geom["story"],geom["coast"]
            clips.append(await sample_scroll(page,ROOT/"studio",b,b+.755*d,6,"studio"))
            clips.append(await sample_scroll(page,ROOT/"pupil",b+.755*d,b+.99*d,3,"pupil"))
            cdp=await ctx.new_cdp_session(page)
            lifts=[]
            async def exhibition():
                t=time.monotonic()
                while time.monotonic()-t<20.8:
                    st=await page.evaluate(STATE);lifts.append(st);await asyncio.sleep(.10)
            clips.append(await realtime(page,cdp,ROOT/"exhibition",exhibition,"exhibition"))
            save_json(ROOT/"exhibition-state.json",lifts)
            require(all(x["stage"].get("crossing")=="exhibition" for x in lifts),"Wrong exhibition state")
            clips.append(await sample_scroll(page,ROOT/"coast",b+.99*d,b+d+.80*c,3,"coast"))
            async def entrance():
                await page.evaluate("""async ([end])=>{let y=scrollY,t=performance.now();await new Promise(r=>{function step(n){let p=Math.min(1,(n-t)/1600);scrollTo({top:y+(end-y)*p*p*(3-2*p),behavior:'instant'});if(p<1&&!document.documentElement.classList.contains('encounter-lock'))requestAnimationFrame(step);else r()}requestAnimationFrame(step)})}""",[b+d+c+3])
                await page.wait_for_function("""()=>document.querySelector('#coast-layer [data-encounter="tralalero"]')?.dataset.state==='entering'""",timeout=24000)
                await page.wait_for_function("""()=>{let a=document.querySelector('#coast-layer [data-encounter="tralalero"]');return a?.dataset.state==='settled'&&!document.documentElement.classList.contains('encounter-lock')}""",timeout=24000)
                await page.wait_for_timeout(2600)
            clips.append(await realtime(page,cdp,ROOT/"entrance",entrance,"entrance"))
            state=await page.evaluate(STATE)
            require(state["actor"].get("completion")=="complete","Entrance did not complete normally: "+str(state["actor"]))
            info["final_state"]=state
            info["capture_complete"]=True
        except Exception as exc:
            info["capture_complete"]=False;info["error"]=str(exc)
            try: await page.screenshot(path=str(ROOT/"diagnostic.jpg"),type="jpeg")
            except Exception:pass
            raise
        finally:
            try: save_json(ROOT/"events.json",await page.evaluate("window.__rot67CaptureLog||[]"))
            except Exception:pass
            info.update({"clips":clips,"page_errors":errors,"request_failures":failures})
            save_json(ROOT/"capture.json",info)
            await ctx.close();await browser.close()
    return info
