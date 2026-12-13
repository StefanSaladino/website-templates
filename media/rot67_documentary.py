import asyncio, os, subprocess, time, math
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
    d.text((68,571),title,font=ImageFont.truetype(BOLD,30),fill=white)
    d.text((68,614),body,font=ImageFont.truetype(FONT,20),fill=(218,223,229,255))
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
        async def scroll(selector,fraction=0,ms=1400):
            await page.evaluate("""async ([sel,f,ms])=>{let e=document.querySelector(sel);if(!e)return;let y=e.getBoundingClientRect().top+scrollY+Math.max(0,e.offsetHeight-innerHeight)*f;let start=scrollY,t=performance.now();await new Promise(resolve=>{function go(now){let p=Math.min(1,(now-t)/ms);window.scrollTo(0,start+(y-start)*(p*p*(3-2*p)));if(p<1)requestAnimationFrame(go);else resolve()}requestAnimationFrame(go)})}""",[selector,fraction,ms])
        async def shot(title,body,rect,action,wait=700,freeze=3.7):
            start=time.monotonic()-epoch
            try: await action()
            except Exception as e: print("Action warning",title,str(e))
            await page.wait_for_timeout(wait)
            path=OUT/("frame-%02d.png"%(len(shots)+1)); await page.screenshot(path=str(path))
            end=time.monotonic()-epoch
            shots.append((start,end,path,title,body,rect,freeze))
        async def hero(): await page.mouse.click(25,110);await scroll(".hero-runway",.06,900)
        async def crossing(): await scroll(".hero-runway",.53,2100)
        async def coast(): await scroll(".hero-runway",.91,2000)
        async def feed(): await scroll("[data-feed]",.53,1800)
        async def pork(): await scroll("[data-pork]",0,1500);await page.wait_for_timeout(1800)
        async def road():
            try: await page.locator('[data-pork-action="answer"]').filter(visible=True).first.click(timeout=2000)
            except: pass
            await page.wait_for_timeout(8000);await scroll("[data-road]",.45,1800);await page.wait_for_timeout(2500)
        async def exit_scene(): await scroll("[data-expulsion]",.02,1300)
        async def finale():
            await scroll("[data-final-exit]",0,1500)
            await page.locator("[data-final-return]").click(timeout=5000)
            await page.wait_for_timeout(3700)
        await shot("Real-time wooden subject rendering","WebGL camera, depth and lighting. The subject is a wooden man with a bat.",(430,70,670,450),hero,900)
        await shot("Six / Seven spatial transition","Scroll progress is mapped to camera position. The numerical payload is 6 / 7.",(390,75,630,435),crossing,650)
        await shot("Coastal encounter orchestration","Independent character entrances and animated environment layers. Marine footwear is present.",(125,115,1030,395),coast,1000)
        await shot("Reversible exercise kinematics","Three push-up repetitions are driven by scroll progress. Everyone else is out partying.",(420,80,470,435),feed,650)
        await shot("Finite-state porcine telecommunications","Incoming, answered, missed and callback states. No actual pig is called.",(420,65,450,440),pork,550)
        await shot("Unauthorized navigation enforcement","A cinematic vehicle approach precedes a scripted confrontation about scrolling.",(250,125,780,390),road,600)
        await shot("Controlled visitor expulsion","A timed handoff and scroll-linked departure resolve the private-property dispute.",(260,115,760,390),exit_scene,650)
        await shot("Terminal integrity failure","Timed impact events and a full-screen breach. The visitor is physically repossessed.",(290,55,710,460),finale,400,4.2)
        video=page.video;await ctx.close();raw=await video.path();await browser.close()
    parts=[]
    def solid_card(name,lines,secs):
        im=Image.new("RGB",(W,H),(13,15,19));d=ImageDraw.Draw(im)
        d.text((70,70),"BOOMER AUTOMATION  /  INTERNAL ENGINEERING REVIEW",font=ImageFont.truetype(MONO,19),fill=(240,205,131))
        for i,(txt,size) in enumerate(lines):d.text((70,250+i*90),txt,font=ImageFont.truetype(BOLD,size),fill=(246,246,246))
        img=OUT/(name+".png");im.save(img);f=OUT/(name+".mp4")
        ff("-loop","1","-i",img,"-t",secs,"-r","30","-c:v","libx264","-pix_fmt","yuv420p","-preset","fast","-crf","20",f);parts.append(f)
    solid_card("intro",[("ROT / 67",80),("An engineering case study.",48)],2.5)
    for i,(start,end,path,title,body,rect,freeze) in enumerate(shots,1):
        f=OUT/("motion-%02d.mp4"%i); length=min(3.2,max(0.8,end-start))
        ff("-ss",max(0,end-length-0.2),"-i",raw,"-t",length,"-an","-vf","fps=30,scale=1280:720,setsar=1","-c:v","libx264","-pix_fmt","yuv420p","-preset","fast","-crf","20",f);parts.append(f)
        overlay=OUT/("annotated-%02d.jpg"%i);frame_overlay(path,overlay,title,body,rect,i)
        f=OUT/("hold-%02d.mp4"%i)
        ff("-loop","1","-i",overlay,"-t",freeze,"-r","30","-c:v","libx264","-pix_fmt","yuv420p","-preset","fast","-crf","20",f);parts.append(f)
    solid_card("outro",[("While they were out partying btw.",50),("boomerautomation.com",38)],3)
    listing=OUT/"concat.txt";listing.write_text("\n".join("file '"+str(x.resolve())+"'" for x in parts))
    ff("-f","concat","-safe","0","-i",listing,"-c","copy","-movflags","+faststart",OUT/"Boomer-ROT67-Engineering-Documentary.mp4")
asyncio.run(main())
