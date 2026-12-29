#!/usr/bin/env node
/**
 * Footage in, scroll page out. Needs Node 18+ and ffmpeg.
 *
 *   node make.mjs shot.mp4      cut the clip (or a folder of numbered PNGs) into frames, then update the page
 *   node make.mjs               only update the page after editing scene.json
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const at = (...p) => join(here, ...p);
const scene = JSON.parse(readFileSync(at('scene.json'), 'utf8'));
const source = process.argv[2];
const run = (cmd, args) => execFileSync(cmd, ['-v', 'error', ...args], { maxBuffer: 1 << 28 });

if (source) {
  const folder = statSync(source).isDirectory();
  let input, rate = null;
  if (folder) {
    const names = readdirSync(source).filter((n) => /^\d+\.png$/.test(n)).sort();
    if (!names.length) throw new Error(`No numbered .png files in ${source}`);
    scene.frames = names.length;
    input = ['-framerate', '30', '-start_number', String(Number(names[0].slice(0, -4))), '-i', join(source, `%0${names[0].length - 4}d.png`)];
  } else {
    const seconds = Number(run('ffprobe', ['-show_entries', 'format=duration', '-of', 'csv=p=0', source]));
    // Never ask for more frames than the clip holds: repeated frames would feel like the scroll had stuck.
    const [a, b] = String(run('ffprobe', ['-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate', '-of', 'csv=p=0', source])).trim().replace(',', '').split('/').map(Number);
    const held = Math.floor(seconds * (a / (b || 1)));
    scene.frames = Math.min(scene.frames, held); rate = scene.frames / seconds; input = ['-i', source];
  }
  for (const set of [scene.wide, scene.tall]) {
    const out = at(set.dir);
    if (existsSync(out)) for (const n of readdirSync(out)) if (/^\d{4}\.webp$/.test(n)) rmSync(join(out, n));
    mkdirSync(out, { recursive: true });
    const size = `scale='if(gt(iw,ih),min(iw,${set.size}),-2)':'if(gt(iw,ih),-2,min(ih,${set.size}))':flags=lanczos`;
    run('ffmpeg', ['-y', ...input, '-an', '-vf', [rate && `fps=${rate}`, size].filter(Boolean).join(','), '-frames:v', String(scene.frames), '-start_number', '0', '-c:v', 'libwebp', '-quality', String(set.quality), '-compression_level', '5', '-f', 'image2', join(out, '%04d.webp')]);
    const made = readdirSync(out).filter((n) => /^\d{4}\.webp$/.test(n));
    scene.frames = Math.min(scene.frames, made.length);
    console.log(`${set.dir}: ${made.length} frames, ${(made.reduce((s, n) => s + statSync(join(out, n)).size, 0) / 1e6).toFixed(1)} MB`);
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
const still = (c, i) => String(Math.min(scene.frames - 1, (scene.chapters[i + 1]?.from ?? scene.frames) - (i ? 2 : 11))).padStart(4, '0');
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
