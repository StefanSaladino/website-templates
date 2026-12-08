"""Discover media belonging to the named public soundboard entry."""
import sys,re,html,urllib.request,urllib.parse,subprocess
from pathlib import Path
from html.parser import HTMLParser
ROOT=Path(sys.argv[1])
PAGE='https://soundboardguys.com/sound/huss-huss-huss'
ID='67b485f1014d705c666266be39d0a389'
def request(url):
    req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Referer':PAGE})
    with urllib.request.urlopen(req,timeout=15) as response:
        return response.read(8*1024*1024+1)
class Media(HTMLParser):
    def __init__(self):super().__init__();self.urls=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        for key in ('src','href','content','data-src','data-audio','data-url','data-sound-url','data-audio-url','data-mp3'):
            value=a.get(key) or ''
            if tag in ('audio','source') or re.search(r'\.(mp3|ogg|wav|m4a)(?:\?|$)',value,re.I):
                self.urls.append(value)
page=request(PAGE).decode('utf-8','replace')
parser=Media();parser.feed(page)
unescaped=html.unescape(page).replace('\\/','/').replace('\\u002F','/').replace('\\u0026','&').replace('\\u003D','=')
urls=parser.urls+re.findall(r"""(?:https?://|/)[^"' <>\s\\]+?\.(?:mp3|ogg|wav|m4a)(?:\?[^"' <>\s\\]*)?""",unescaped,re.I)
candidates=[]
for value in urls:
    url=urllib.parse.urljoin(PAGE,value)
    if not url.startswith('https://'):continue
    if urllib.parse.urlsplit(url).hostname not in ('soundboardguys.com','www.soundboardguys.com','media.soundboardguys.com'):continue
    if ID in url or 'huss-huss-huss' in url.lower() or 'huss_huss_huss' in url.lower():
        if 'phonk' not in url.lower() and url not in candidates:candidates.append(url)
print('Matching published media candidates:',candidates)
for url in candidates[:8]:
    raw=Path('/tmp/huss-intro-candidate')
    try:
        data=request(url)
        assert 1024<len(data)<=8*1024*1024
        raw.write_bytes(data)
        duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(raw)],text=True).strip())
        if not 9.5<=duration<=13.0:
            print('Reject nonmatching duration',duration,url);continue
        subprocess.run([sys.executable,str(Path(__file__).with_name('trim-huss-intro.py')),str(ROOT),str(raw),url,PAGE],check=True)
        print('PASS source acquisition',url);sys.exit(0)
    except Exception as exc:
        print('Candidate rejected:',str(exc))
raise SystemExit('No validated complete recording found on public soundboard page')
