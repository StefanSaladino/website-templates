"""After thin.py: while the front wall turns, keep pictures close together, so no edge is ever guessed from far away. python closer.py"""
import json, path as P
for K, rules in (('tall', ((.6, 1.14, 2), (1.14, 1.6, 3))), ('wide', ((.5, 1.36, 2),))):
    Q = P.pictures(K)[1]; keep = set(json.load(open(f'keep-{K}.json')))
    for lo, hi, gap in rules:
        last = max(i for i in keep if Q[i] <= lo)
        for i in range(last, len(Q)):
            if Q[i] > hi: break
            if i in keep or i-last >= gap: keep.add(i); last = i
    last = 0           # the evening moves on between two pictures, and the windows show it: never more than a quarter of a screen apart
    for i in range(1, len(Q)):
        if 1.6 < Q[i] < 8.8 and i-1 > last and i not in keep and Q[i+1]-Q[last] > .27: keep.add(i)
        if i in keep: last = i
    json.dump(sorted(keep), open(f'keep-{K}.json', 'w')); print(K, len(keep))
