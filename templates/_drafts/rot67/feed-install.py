"""Publish only the new feed into the current live draft; preserve existing coastal assets."""
from pathlib import Path
import re,sys
src=Path(sys.argv[1]); dest=Path(sys.argv[2])
for rel,pattern in [('index.html',r'<section class="signal-runway"[\s\S]*?</section>'),('cast/index.html',r'<section class="route-end"[\s\S]*?</section>')]:
    base='./' if rel=='index.html' else '../'
    path=dest/rel
    previous=path.read_text()
    author=(src/rel).read_text()
    # Extract only the new feed; its closing section is before the footer/next route.
    start=author.index('<section class="feed-runway"')
    end=author.index('</section>',start)+len('</section>')
    section=author[start:end]
    assert previous.count('class="feed-runway"')==0, 'Feed already exists; use a future scoped revision'
    replacement=section
    if rel=='cast/index.html':
        replacement+= '<section class="route-end"><p>Return to the exhibition.</p><a href="../six-seven/">6 / 7</a></section>'
    updated,n=re.subn(pattern,lambda m:replacement,previous,count=1)
    assert n==1,rel
    updated=updated.replace('</head>',f'<link rel="stylesheet" href="{base}feed.css?v=d071"></head>')
    updated=updated.replace('</body>',f'<script type="module" src="{base}feed.mjs?v=d071"></script></body>')
    path.write_text(updated)
for rel in ['now/index.html','feed.css','feed.mjs']:
    (dest/rel).write_bytes((src/rel).read_bytes())
# Keep the live ledger untouched. Note that D06.6a failed external acquisition.
p=dest/'SECTION-01-PRODUCTION.md'
p.write_text(p.read_text()+'\n'+(src/'FEED-D07.md').read_text())
(dest/'FEED-D07.md').write_bytes((src/'FEED-D07.md').read_bytes())
