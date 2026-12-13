import asyncio, os, subprocess, time, math, textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.async_api import async_playwright
OUT=Path("rot67-media"); OUT.mkdir(exist_ok=True)
W,H=1280,720
FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
BOLD="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
MONO="/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
def ff(*args): subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",*map(str,args)],check=True)
def frame_overlay(src,dst,title,body,rect,num):
    im=Image.open(src).convert("RGBA")
    dim=Image.new("RGBA",im.size,(0,0,0,75)); im=Image.alpha_composite(im,dim)
    d=ImageDraw.Draw(im); x,y,w,h=rect
    original=Image.open(src).convert("RGBA")
    im.paste(original.crop((x,y,x+w,y+h)),(x,y));d=ImageDraw.Draw(im)
    gold=(240,205,131,255); white=(245,245,245,255)
    d.rectangle((x,y,x+w,y+h),outline=gold,width=2)
    for X,Y,S,T in [(x,y,1,1),(x+w,y,-1,1),(x,y+h,1,-1),(x+w,y+h,-1,-1)]:
        d.line((X,Y,X+S*17,Y),fill=gold,width=4);d.line((X,Y,X,Y+T*17),fill=gold,width=4)
    # unobtrusive technical lower third, kept clear of browser content above
    d.rounded_rectangle((44,528,1236,680),radius=8,fill=(13,15,19,245),outline=(100,101,103,255),width=1)
    d.text((68,542),"BOOMER AUTOMATION  /  ROT67  /  ENGINEERING REVIEW  %02d"%num,font=ImageFont.truetype(MONO,15),fill=gold)
    d.text((68,571),title,font=ImageFont.truetype(BOLD,28),fill=white)
    font=ImageFont.truetype(FONT,21)
    for k,line in enumerate(textwrap.wrap(body,width=96)[:3]): d.text((68,605+23*k),line,font=font,fill=(218,223,229,255))
    im.convert("RGB").save(dst)
async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch(args=["--no-sandbox","--autoplay-policy=no-user-gesture-required","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        ctx=await browser.new_context(viewport={"width":W,"height":H},device_scale_factor=1,record_video_dir=str(OUT/"raw"),record_video_size={"width":W,"height":H})
        page=await ctx.new_page(); epoch=time.monotonic(); shots=[]
        local="http://127.0.0.1:8765/templates/_drafts/rot67/"
        url=os.getenv("ROT67_URL", "https://stefansaladino.github.io/website-templates/templates/_drafts/rot67/")
        try:
            response=await page.goto(url,wait_until="domcontentloaded",timeout=25000)
            if not response or not response.ok or not await page.locator(".hero-runway").count(): raise RuntimeError("Deployment unavailable")
        except Exception:
            await page.goto(local,wait_until="domcontentloaded")
            print("Using checked-out main draft via local HTTP")
        print("Capture URL:",page.url)
        await page.wait_for_timeout(2200)
        try: await page.wait_for_function("document.querySelector('#awakening-stage')?.dataset.firstFrame==='true'",timeout=12000)
        except: print("WebGL readiness timeout")
        active_seq=None
        async def position(sel,f=0):
            return await page.evaluate("""([s,f])=>{let e=document.querySelector(s);return e?e.getBoundingClientRect().top+scrollY+Math.max(0,e.offsetHeight-innerHeight)*f:scrollY}""",[sel,f])
        async def go(y,ms=2200,offline=False):
            nonlocal active_seq
            start=await page.evaluate("scrollY")
            if offline and abs(start-y)>5:
                folder=OUT/("sequence-%02d"%len(shots));folder.mkdir(exist_ok=True)
                for i in range(60):
                    t=i/59;q=t*t*(3-2*t)
                    await page.evaluate("""async y=>{window.scrollTo({top:y,behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}""",start+(y-start)*q)
                    await page.screenshot(path=str(folder/("%04d.jpg"%i)),type="jpeg",quality=91)
                    if await page.locator("html").evaluate("e=>e.classList.contains('encounter-lock')"):break
                active_seq=folder
            else:
                await page.evaluate("""async ([y,ms])=>{let start=scrollY,t=performance.now();await new Promise(resolve=>{function go(now){let p=Math.min(1,(now-t)/ms);window.scrollTo({top:start+(y-start)*(p*p*(3-2*p)),behavior:'instant'});if(p<1)requestAnimationFrame(go);else resolve()}requestAnimationFrame(go)})}""",[y,ms])
        async def scroll(sel,f=0,ms=2200,offline=False): await go(await position(sel,f),ms,offline)
        async def stage_target(j=0,c=0,e=0):
            return await page.evaluate("""([j,c,e])=>{let s=document.querySelector('#awakening-stage'),r=s.closest('.campaign-runway');return r.getBoundingClientRect().top+scrollY+Number(s.dataset.storyDistance||r.offsetHeight-innerHeight)*j+Number(s.dataset.coastDistance||0)*c+Number(s.dataset.encounterDistance||0)*e}""",[j,c,e])
        async def shot(notes,action,wait=400,live=3.5):
            nonlocal active_seq
            active_seq=None;start=time.monotonic()-epoch
            try: await action()
            except Exception as e: print("Action warning",notes[0][0],str(e))
            await page.wait_for_timeout(wait)
            path=OUT/("frame-%02d.png"%(len(shots)+1));await page.screenshot(path=str(path))
            end=time.monotonic()-epoch
            shots.append((start,end,path,notes,active_seq,live))
            print("Captured",notes[0][0],await page.evaluate("scrollY"))
        async def hero():
            await page.mouse.click(25,110);await go(await stage_target(.18),offline=True)
        async def crossing(): await go(await stage_target(.96),offline=True);await page.wait_for_timeout(800)
        async def arrival(name,fraction):
            await go(await stage_target(1,1,fraction),2300)
            try: await page.wait_for_function("""name=>[...document.querySelectorAll('[data-encounter]')].some(e=>e.dataset.encounter===name&&e.dataset.state==='settled'&&e.getBoundingClientRect().width>0)""",arg=name,timeout=12000)
            except: print("Encounter did not settle",name)
        async def tralalero(): await arrival("tralalero",.012)
        async def patapim(): await arrival("patapim",.27)
        async def bombardiro(): await arrival("bombardiro",.53)
        async def feed():
            await scroll("[data-feed]",.12,2300);await page.wait_for_timeout(4500)
            await scroll("[data-feed]",.56,offline=True)
        async def pork():
            await scroll("[data-pork]",0,2300)
            try: await page.wait_for_selector('[data-pork][data-state="incoming"]',timeout=12000)
            except: print("Incoming call not confirmed")
        async def road():
            try: await page.locator('[data-pork-action="answer"]').filter(visible=True).first.click(timeout=3000)
            except: pass
            await page.wait_for_timeout(9500);await scroll("[data-road]",.58,2600);await page.wait_for_timeout(2100)
        async def dialogue():
            await scroll("[data-road]",.98,2300)
            try: await page.wait_for_selector('[data-road][data-dialogue="playing"]',timeout=8500)
            except:
                try: await page.locator("[data-road-play]").filter(visible=True).click(timeout=2000)
                except: pass
            await page.wait_for_timeout(2400)
        async def exit_scene():
            await page.wait_for_timeout(13500);await scroll("[data-expulsion]",.02,1800)
        async def finale():
            await scroll("[data-final-exit]",0,1800);await page.locator("[data-final-return]").click(timeout=5000);await page.wait_for_timeout(4300)
        def n(t,b,r=(350,65,600,450)):return (t,b,r)
        await shot([
          n("WebGL photographic studio","Three.js combines a perspective camera, shader-based background and a layered subject. The subject is Tung Tung Tung Sahur.",(240,65,800,450)),
          n("Camera choreography","Normalized scroll progress drives eased keyframes for camera depth, lateral drift and lighting. The wooden man remains the focal point."),
          n("Render scheduling","Intersection visibility and requestAnimationFrame control when the studio renders. We are not wasting GPU cycles on unattended Sahur.")],hero)
        await shot([
          n("Optical crossing","Projected eye coordinates, blackout and hall arrival are tracked independently as the camera crosses into the exhibition.",(250,65,780,450)),
          n("Dual-channel numeral actuation","Independent lift values animate the 6 and 7 in alternation. This is a two-channel system for a two-number problem.")],crossing)
        await shot([
          n("Hydrodynamic arrival protocol","A visible-scene trigger starts a 3.2-second wall-clock entrance; scroll position is temporarily held until completion.",(120,80,1040,430)),
          n("Marine footwear lifecycle","Waiting, loading, entering and settled states determine when the character can be inspected. The shark is now operational.",(100,90,1050,420))],tralalero,250,4.0)
        await shot([
          n("Sequential woodland deployment","Patapim enters at 25% of the coastal encounter runway, only after the preceding actor has settled.",(100,85,1080,425)),
          n("Bounded animation lock","animationend releases the entrance; a watchdog provides recovery if completion is missed. No indefinite Patapim deadlocks.",(100,85,1080,425))],patapim,250,4.3)
        await shot([
          n("Airborne asset integration","Bombardiro enters at 50% of the encounter runway using its dedicated aircraft animation, with a 4.2-second score.",(100,85,1080,425)),
          n("Interactive cast state","The character card becomes interactive only once the arrival settles; replay and accessible controls are retained.",(100,85,1080,425))],bombardiro,250,4.8)
        await shot([
          n("Reversible exercise kinematics","Normalized exercise progress is multiplied by three. The integer part tracks completed repetitions; the fractional part drives the current push-up."),
          n("Cosine-based load cycle","The motion curve is (0.5 - 0.5 cos(2 pi phase)) raised to 0.8. A mathematical solution to the problem of doing push-ups."),
          n("Synchronized exertion feedback","The same push value drives the character rig, camera scale, room motion and rep indicators. Everyone else is out partying.",(250,70,800,440))],feed)
        await shot([
          n("Finite-state porcine telecommunications","The call controller switches between incoming, connected, missed and ended states. Visibility and UI controls follow the current state.",(400,65,480,450)),
          n("Ringtone and callback scheduling","A decoded Marimba audio buffer handles ringing. Declining the first call schedules another attempt after 2.2 seconds.",(400,65,480,450)),
          n("Procedural call performance","The connected call updates facial motion and dialogue using a timed animation loop. No actual pig is contacted.",(400,65,480,450))],pork)
        await shot([
          n("Cinematic environment handoff","A timed cut, blackout, reveal and calm state transition moves the visitor from the call to the pond.",(150,75,980,440)),
          n("Procedural vehicle approach","Truck progress is calculated from the scroll runway. An audio engine uses oscillators, filtered noise and gain envelopes.",(160,95,960,415)),
          n("Environmental simulation","Canvas ripple frames and synthesized ambience continue while the pond is active. The website has a property owner.",(150,75,980,440))],road)
        await shot([
          n("Confrontation media arbitration","Video format selection, playback promises and recovery controls handle the scripted confrontation across browsers.",(150,65,980,450)),
          n("Timed dialogue lookup","The video currentTime is compared against explicit caption intervals. The accusation concerns unauthorized scrolling.",(150,65,980,450))],dialogue)
        await shot([
          n("Controlled visitor expulsion","A timed swing hands off to scroll-linked turn, departure and fade states. The visitor is formally asked to leave.",(150,75,980,440)),
          n("Non-blocking departure","The exit sequence preserves native navigation rather than introducing an indefinite input trap. Trespassing remains optional.",(150,75,980,440))],exit_scene)
        await shot([
          n("Audio-clock-driven breach","A dedicated renderer advances from the audio context clock, falling back to performance.now when muted.",(220,65,840,450)),
          n("Deterministic terminal sequence","The renderer receives elapsed time for each frame; input is isolated during the breach and released during cleanup.",(220,65,840,450)),
          n("Session recovery","Renderer disposal, audio cleanup and a session flag restore the opening after the sequence. The visitor has been physically repossessed.",(220,65,840,450))],finale,350,5.0)
        video=page.video;await ctx.close();raw=await video.path();await browser.close()
    parts=[]
    def solid_card(name,lines,secs):
        im=Image.new("RGB",(W,H),(13,15,19));d=ImageDraw.Draw(im)
        d.text((70,70),"BOOMER AUTOMATION  /  INTERNAL ENGINEERING REVIEW",font=ImageFont.truetype(MONO,19),fill=(240,205,131))
        for i,(txt,size) in enumerate(lines):d.text((70,250+i*90),txt,font=ImageFont.truetype(BOLD,size),fill=(246,246,246))
        img=OUT/(name+".png");im.save(img);f=OUT/(name+".mp4")
        ff("-loop","1","-i",img,"-t",secs,"-r","24","-c:v","libx264","-pix_fmt","yuv420p","-preset","fast","-crf","20",f);parts.append(f)
    solid_card("intro",[("ROT / 67",80),("An engineering case study.",48)],2.5)
    for i,(start,end,path,notes,seq,live) in enumerate(shots,1):
        f=OUT/("motion-%02d.mp4"%i)
        if seq and len(list(seq.glob("*.jpg")))>1:
            ff("-framerate","24","-i",seq/"%04d.jpg","-an","-vf","scale=1280:720,setsar=1","-r","24","-c:v","libx264","-pix_fmt","yuv420p","-preset","fast","-crf","19",f)
        else:
            length=min(live,max(.8,end-start))
            ff("-ss",max(0,end-length-.2),"-i",raw,"-t",length,"-an","-vf","fps=24,scale=1280:720,setsar=1","-c:v","libx264","-pix_fmt","yuv420p","-preset","fast","-crf","19",f)
        parts.append(f)
        for j,(title,body,rect) in enumerate(notes,1):
            overlay=OUT/("annotated-%02d-%02d.jpg"%(i,j));frame_overlay(path,overlay,title,body,rect,i*10+j)
            f=OUT/("hold-%02d-%02d.mp4"%(i,j))
            seconds=max(3.8,min(6.2,len(body.split())/3.8+0.8))
            ff("-loop","1","-i",overlay,"-t",seconds,"-r","24","-c:v","libx264","-pix_fmt","yuv420p","-preset","fast","-crf","19",f);parts.append(f)
    solid_card("outro",[("While they were out partying btw.",50),("boomerautomation.com",38)],3)
    listing=OUT/"concat.txt";listing.write_text("\n".join("file '"+str(x.resolve())+"'" for x in parts))
    ff("-f","concat","-safe","0","-i",listing,"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v:0","-map","1:a:0","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r","24","-preset","fast","-crf","20","-c:a","aac","-b:a","96k","-shortest","-movflags","+faststart",OUT/"Boomer-ROT67-Engineering-Documentary.mp4")
asyncio.run(main())
