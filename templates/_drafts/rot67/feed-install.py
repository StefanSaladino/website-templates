"""Publish feed-only changes on top of the approved live coastal assets."""
from pathlib import Path
import re,sys,hashlib
src=Path(sys.argv[1]); dest=Path(sys.argv[2])
markers=['<section class="feed-runway"','<section id="feed-thermostat"']
def section(s,marker):
    start=s.index(marker); end=s.index('</section>',start)+len('</section>')
    return s[start:end]
for rel in ['index.html','cast/index.html']:
    base='./' if rel=='index.html' else '../'
    path=dest/rel; previous=path.read_text(); author=(src/rel).read_text()
    sequence=section(author,markers[0])+section(author,'<section id="john-pork"')+re.search(r'<div class="pork-exit[^>]*>[\s\S]*?</div>',author).group(0)+section(author,'<section class="road-runway"')+re.search(r'<div class="road-credit"[\s\S]*?</div>',author).group(0)
    if markers[0] in previous:
        start=previous.index(markers[0]); end=start+len(section(previous,markers[0]))
        for marker in markers[1:]+['<section id="john-pork"']:
            if marker in previous:
                pos=previous.index(marker); end=max(end,pos+len(section(previous,marker)))
        exit_match=re.match(r'<div class="pork-exit[^>]*>[\s\S]*?</div>',previous[end:])
        if exit_match: end+=exit_match.end()
        if previous[end:].startswith('<section class="road-runway"'):
            end+=len(section(previous[end:],'<section class="road-runway"'))
            credit=re.match(r'<div class="road-credit"[\s\S]*?</div>',previous[end:])
            if credit: end+=credit.end()
        previous=previous[:start]+sequence+previous[end:]
    else:
        marker='<section class="signal-runway"' if rel=='index.html' else '<section class="route-end"'
        old=section(previous,marker); previous=previous.replace(old,sequence+(old if rel!='index.html' else ''),1)
    previous=re.sub(r'<link rel="stylesheet" href="[^"]*pork\.css[^"]*">','',previous)
    previous=re.sub(r'<script type="module" src="[^"]*pork\.mjs[^"]*"></script>','',previous)
    previous=re.sub(r'<link rel="stylesheet" href="[^"]*feed\.css[^"]*">','',previous)
    previous=re.sub(r'<script type="module" src="[^"]*feed\.mjs[^"]*"></script>','',previous)
    previous=previous.replace('</head>',f'<link rel="stylesheet" href="{base}feed.css?v=d071i"></head>')
    previous=previous.replace('</body>',f'<script type="module" src="{base}feed.mjs?v=d071i"></script></body>')
    previous=re.sub(r'<section id="feed-thermostat"[\s\S]*?</section>', '', previous)
    previous=re.sub(r'<section class="dispatches" id="feed-channels"[\s\S]*?</section>', '', previous)
    assert previous.count(markers[0])==1 and 'data-thermostat' not in previous
    previous=re.sub(r'assets/bombardiro-cutout\.webp(?:\?v=[^"\s]*)?', 'assets/bombardiro-cutout.webp?v=d071d', previous)
    previous=previous.replace('No audio by default.', 'Sound on by default where permitted; mute at any time.')
    previous=previous.replace('</head>',f'<link rel="stylesheet" href="{base}pork.css?v=d072e"></head>')
    previous=previous.replace('</body>',f'<script type="module" src="{base}pork.mjs?v=d073a"></script></body>')
    previous=re.sub(r'<link rel="stylesheet" href="[^"]*road\.css[^"]*">','',previous)
    previous=re.sub(r'<script type="module" src="[^"]*road\.mjs[^"]*"></script>','',previous)
    previous=previous.replace('</head>',f'<link rel="stylesheet" href="{base}road.css?v=d073c1"></head>')
    previous=previous.replace('</body>',f'<script type="module" src="{base}road.mjs?v=d073c1"></script></body>')
    assert previous.count('<section id="john-pork"')==1 and previous.count('<section class="road-runway"')==1
    path.write_text(previous)
for rel in ['now/index.html','road.css','road.mjs','assets/road-dialogue.vtt','pork.css','pork.mjs','feed.css','feed.mjs','huss-rig.mjs','huss-bridge.mjs','huss-sound.mjs','coast-life.mjs','assets/huss-party.webp','assets/huss-static.webp','FEED-D07.md','HitTheRoadMapDude.md']:
    (dest/rel).write_bytes((src/rel).read_bytes())
for rel,digest in [('assets/huss-party.webp','ab03f739ebb6b904c0853d6720914bb221c7d5089cb1912e2aaf8bce6bc40d5b'),('assets/huss-static.webp','e84d42463d79a9e200977eb084fb03fc1a910fa0009727a92460bdc39c16239f')]:
    assert hashlib.sha256((dest/rel).read_bytes()).hexdigest()==digest,rel
p=dest/'SECTION-01-PRODUCTION.md';text=p.read_text();feed=(src/'FEED-D07.md').read_text()
for phase in ['D07.2','D07.1b','D06.7','D07.1c','D07.1d','D07.1e','D07.2r','D07.1g','D07.1h','D07.1i','D07.1j','D07.2a','D07.2b','D07.2c','D07.2d','D07.2e','D07.2f','D07.3a','D07.3b','D07.3c','D07.3c1']:
    header='## '+phase+' —'
    if header not in text:
        entry=feed[feed.index(header):].split('\n## ',1)[0]
        text+='\n'+entry+'\n'
p.write_text(text)
