"""Update the Feed on the published draft without touching any coastal assets."""
from pathlib import Path
import re,sys
src=Path(sys.argv[1]); dest=Path(sys.argv[2])
def section(s,marker):
    start=s.index(marker); end=s.index('</section>',start)+len('</section>')
    return s[start:end]
for rel in ['index.html','cast/index.html']:
    base='./' if rel=='index.html' else '../'
    path=dest/rel; previous=path.read_text(); author=(src/rel).read_text()
    first=section(author,'<section class="feed-runway"')
    second=section(author,'<section id="feed-thermostat"')
    if '<section class="feed-runway"' in previous:
        old=section(previous,'<section class="feed-runway"')
        previous=previous.replace(old,first+second,1)
        if previous.count('<section id="feed-thermostat"')>1:
            start=previous.index('<section id="feed-thermostat"',previous.index('<section id="feed-thermostat"')+1)
            end=previous.index('</section>',start)+len('</section>')
            previous=previous[:start]+previous[end:]
    else:
        marker='<section class="signal-runway"' if rel=='index.html' else '<section class="route-end"'
        old=section(previous,marker)
        previous=previous.replace(old,first+second+(old if rel!='index.html' else ''),1)
    previous=re.sub(r'<link rel="stylesheet" href="[^"]*feed\.css[^"]*">','',previous)
    previous=re.sub(r'<script type="module" src="[^"]*feed\.mjs[^"]*"></script>','',previous)
    previous=previous.replace('</head>',f'<link rel="stylesheet" href="{base}feed.css?v=d072"></head>')
    previous=previous.replace('</body>',f'<script type="module" src="{base}feed.mjs?v=d072"></script></body>')
    path.write_text(previous)
for rel in ['now/index.html','feed.css','feed.mjs']:
    (dest/rel).write_bytes((src/rel).read_bytes())
p=dest/'SECTION-01-PRODUCTION.md'
text=p.read_text()
entry=(src/'FEED-D07.md').read_text().split('## D07.2',1)[1]
if '## D07.2' not in text:p.write_text(text+'\n## D07.2'+entry)
(dest/'FEED-D07.md').write_bytes((src/'FEED-D07.md').read_bytes())
