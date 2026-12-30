#!/usr/bin/env node
/**
 * Footage in, scroll page out. Needs Node 18+ and ffmpeg.
 *
 *   node make.mjs shot.mp4      cut the clip (or a folder of numbered PNGs) into frames, then update the page
 *   node make.mjs shot.mp4 --fill   the same, and let ffmpeg draw in-between pictures when the clip holds too few
 *   node make.mjs               only update the page after editing scene.json
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const at = (...p) => join(here, ...p);
const scene = JSON.parse(readFileSync(at('scene.json'), 'utf8'));
const source = process.argv.slice(2).find((a) => !a.startsWith('--'));
const fill = process.argv.includes('--fill');
const run = (cmd, args) => execFileSync(cmd, ['-v', 'error', ...args], { maxBuffer: 1 << 28 });

if (source) {
  const folder = statSync(source).isDirectory();
  // scene.json numbers the film in steps ("frames"). A step can hold several pictures, listed in "between",
  // because a slow scroll shows every gap: aim for a new picture at least every 12 pixels of scrolling.
  const screens = scene.chapters.reduce((s, c) => s + c.scroll, 0);
  let input, filter = null, pictures;
  if (folder) {
    // Names are film positions: 0011.png, or 0011.500.png for a picture halfway to step 12.
    const names = readdirSync(source).filter((n) => /^\d+(\.\d+)?\.png$/.test(n)).sort((a, b) => parseFloat(a) - parseFloat(b));
    if (!names.length) throw new Error(`No numbered .png files in ${source}`);
    const first = Math.floor(parseFloat(names[0])), spots = names.map((n) => Math.floor(parseFloat(n)) - first), dir = mkdtempSync(join(tmpdir(), 'pictures-'));
    names.forEach((n, i) => symlinkSync(resolve(source, n), join(dir, `${String(i).padStart(5, '0')}.png`)));
    pictures = names.length; scene.frames = spots.at(-1) + 1;
    scene.between = Array.from({ length: scene.frames - 1 }, (_, i) => spots.filter((s) => s === i).length).join('');
    if (!/^[1-9]+$/.test(scene.between) || scene.between.length !== scene.frames - 1) throw new Error('Every step needs between one and nine pictures');
    input = ['-framerate', '30', '-i', join(dir, '%05d.png')];
  } else {
    const seconds = Number(run('ffprobe', ['-show_entries', 'format=duration', '-of', 'csv=p=0', source]));
    const [a, b] = String(run('ffprobe', ['-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate', '-of', 'csv=p=0', source])).trim().replace(',', '').split('/').map(Number);
    // Never take more pictures than the clip holds: repeated ones would feel like the scroll had stuck.
    const held = Math.floor(seconds * (a / (b || 1)));
    scene.frames = Math.min(scene.frames, held);
    const wanted = Math.min(9, Math.ceil((screens * 750) / scene.frames / 12)), per = fill ? wanted : Math.max(1, Math.min(wanted, Math.floor((held - 1) / (scene.frames - 1))));
    pictures = (scene.frames - 1) * per + 1; scene.between = String(per).repeat(scene.frames - 1);
    const rate = pictures / seconds; input = ['-i', source];
    filter = pictures > held ? `minterpolate=fps=${rate}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1` : `fps=${rate}`;
    const gap = Math.round((screens * 750) / pictures);
    if (gap > 14) console.warn(`This gives one picture every ${gap} pixels of scrolling on a phone, which will look stepped. Use a longer or slower clip, lower the "scroll" numbers in scene.json, or add --fill.`);
    if (pictures > held) console.warn('In-between pictures were drawn by ffmpeg. Look closely at thin or fast parts before using them.');
  }
  for (const set of [scene.wide, scene.tall]) {
    const out = at(set.dir);
    if (existsSync(out)) for (const n of readdirSync(out)) if (/^\d{4}\.webp$/.test(n)) rmSync(join(out, n));
    mkdirSync(out, { recursive: true });
    const size = `scale='if(gt(iw,ih),min(iw,${set.size}),-2)':'if(gt(iw,ih),-2,min(ih,${set.size}))':flags=lanczos`;
    run('ffmpeg', ['-y', ...input, '-an', '-vf', [filter, size].filter(Boolean).join(','), '-frames:v', String(pictures), '-start_number', '0', '-c:v', 'libwebp', '-quality', String(set.quality), '-compression_level', '5', '-f', 'image2', join(out, '%04d.webp')]);
    const made = readdirSync(out).filter((n) => /^\d{4}\.webp$/.test(n));
    if (made.length < pictures) { console.warn(`Only ${made.length} of ${pictures} pictures came out, so the film ends a little early.`); while (scene.frames > 2 && [...scene.between].slice(0, scene.frames - 1).reduce((s, n) => s + Number(n), 1) > made.length) scene.frames--; scene.between = scene.between.slice(0, scene.frames - 1); pictures = made.length; }
    console.log(`${set.dir}: ${made.length} pictures, ${(made.reduce((s, n) => s + statSync(join(out, n)).size, 0) / 1e6).toFixed(1)} MB`);
  }
  // The page takes its ground colour from the picture's top-left corner, so the two meet without a seam.
  const [r, g, b] = run('ffmpeg', ['-i', at(scene.wide.dir, '0000.webp'), '-vf', 'crop=16:16:4:4,scale=1:1:flags=area', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
  scene.background = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
  const late = scene.chapters.filter((c) => c.from >= scene.frames);
  if (late.length) console.warn(`These chapters start after the last frame (${scene.frames - 1}). Lower "from" in scene.json: ${late.map((c) => c.id).join(', ')}`);
  writeFileSync(at('scene.json'), JSON.stringify(scene, null, 2).replace(/\[\s+([^[\]{}]+?)\s+\]/g, (_, x) => `[${x.replace(/\s+/g, ' ')}]`) + '\n');
  console.log(`Ground colour ${scene.background}`);
}

// ---- titles into the page ----
const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const picture = (step) => [...(scene.between ?? '1'.repeat(scene.frames - 1))].slice(0, step).reduce((s, n) => s + Number(n), 0);
const still = (c, i) => String(picture(Math.min(scene.frames - 1, (scene.chapters[i + 1]?.from ?? scene.frames) - (i ? 2 : 11)))).padStart(4, '0');
const list = scene.chapters.map((c, i) => {
  const h = i ? 'h2' : 'h1';
  return `        <li id="${safe(c.id)}">\n          <div>\n            <${h}>${safe(c.title)}</${h}>\n            <p>${safe(c.text)}</p>\n          </div>\n          <img src="${scene.wide.dir}/${still(c, i)}.webp" alt="" loading="lazy">\n        </li>`;
}).join('\n');
const page = readFileSync(at('index.html'), 'utf8');
const next = page
  .replace(/(<!-- chapters:start[^>]*-->)[\s\S]*?(\s*<!-- chapters:end -->)/, (_, a, b) => `${a}\n      <ol>\n${list}\n      </ol>${b}`)
  .replace(/(<canvas[^>]*aria-label=")[^"]*/, (_, a) => a + safe(scene.alt))
  .replace(/--screens:[\d.]+/, `--screens:${+(scene.chapters.reduce((s, c) => s + c.scroll, 0) + scene.hold + 1).toFixed(2)}`)
  .replace(/(<meta name="theme-color" content=")[^"]*/, (_, a) => a + scene.background);
writeFileSync(at('index.html'), next);
const css = readFileSync(at('styles.css'), 'utf8');
writeFileSync(at('styles.css'), css.replace(/--red: #[0-9a-f]{6}/i, `--red: ${scene.background}`));
console.log(`Page updated: ${scene.chapters.length} chapters over ${scene.frames} frames`);
