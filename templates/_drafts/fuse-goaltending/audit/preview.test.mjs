import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),js=await readFile(new URL('../src/preview.mjs',import.meta.url),'utf8');
test('local-only gate and explicit CSP',()=>{assert.match(html,/id="app" hidden/);assert.match(html,/connect-src 'self'/);assert.match(js,/\['localhost','127\.0\.0\.1','\[::1\]'\]/);assert.match(js,/if\(isLocal\)start\(\)/)});
test('all interface references resolve and IDs are unique',()=>{const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);for(const m of js.matchAll(/\$\('([^']+)'\)/g))assert(ids.includes(m[1]),m[1]);for(const m of html.matchAll(/for="([^"]+)"/g))assert(ids.includes(m[1]),m[1])});
test('no external photo or upload endpoints in preview',()=>{assert.doesNotMatch(html,/<img[^>]+src="https?:/);assert.doesNotMatch(js,/fetch\(['"]https?:/);assert.match(js,/root='assets\/local\/'/);assert.match(js,/fetch\(root\+'front-pair\.png'\)/)});

test('campaign and customizer share the source-pixel render path',()=>{assert.match(html,/class="primary finale-cta" href="#customize"/);assert.match(js,/\['hero-photo','custom-photo'\]/);});
