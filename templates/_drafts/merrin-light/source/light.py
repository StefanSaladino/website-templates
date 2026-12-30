"""Light for each room: evening sky through the windows, the room's own lamps, and a soft fill from the open side."""
from shot import *
EV = {1: .9, 2: .7, 3: .7, 4: 1.15, 5: 1.05}
LAMP = {1: 1.6, 2: 2.6, 3: 2.2, 4: 5., 5: 9.}
FACE = {1: ('#efe6d3', .80), 2: ('#efe0c8', .74), 3: ('#e9d2c6', .62), 4: ('#a3a6b8', .40), 5: ('#5d6c92', .26), 6: ('#33436b', .2)}
SKY = {1: dict(top='#5d8cb8', mid='#d9cdb4', low='#ffdca0', glow='#ffbf66', az=104, k=1.35), 2: dict(top='#4d79a4', mid='#dcb48e', low='#ffc27a', glow='#ff9a3c', az=97, k=1.1),
 3: dict(top='#45659a', mid='#c08fa2', low='#ff9f80', glow='#ff7a4c', az=104, k=.85), 4: dict(top='#1f3c68', mid='#5d76a6', low='#c59aa0', glow='#e0866a', az=96, k=.5), 5: dict(top='#0a1838', mid='#1b3566', low='#4a6a9c', az=95, k=.34, stars=5.)}
FILL = {1: (150, '#ffeedd'), 2: (110, '#ffead4'), 3: (120, '#ffe6da'), 4: (100, '#ffe8cf'), 5: (115, '#ffe9da')}
def room(i):
    Ctx.org = Vector((0, 0, T.Z[i])); Ctx.col = S.collection; k = dict(SKY[i]); sky(k.pop('top'), k.pop('mid'), k.pop('low'), k.pop('glow', None), k.pop('az', 100), k.pop('k'), k.pop('stars', 0.)); chalk_set(*FACE[i])
    for o in S.objects:
        if o.type == 'LIGHT' and o.name.split('.')[0] in ('lant', 'pend', 'gl', 'read', 'bed'): o.data.energy *= LAMP[i]
    area('fill', (-1., -4.6, 2.3), (0, 1, 1.1), (5, 2.4), *FILL[i])
