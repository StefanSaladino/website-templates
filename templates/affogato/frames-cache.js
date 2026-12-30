'use strict';

// Even samples are the original shot. Odd samples are optional intermediate
// renders that can be skipped on metered connections or during fast seeks.
function createFrameCache(onReady, onFailure) {
  const loaded = new Map(), pending = new Set(), failed = new Map();
  const decoded = new Map(), busy = new Map();
  const network = navigator.connection;
  const constrained = network?.saveData || ['slow-2g','2g','3g'].includes(network?.effectiveType);
  const capacity = navigator.deviceMemory <= 2 ? 16 : 26;
  const maxTasks = capacity === 16 ? 2 : 3;
  const end = offsets.length * 24 - 2;
  const bundle = i => Math.floor(i / 24) * 2 + i % 2;
  let priorities = [], wanted = [], head = -1, lastDirection = 0, lastMode = '';
  let worker = null;

  async function browserDecode(file) {
    if (typeof createImageBitmap === 'function') {
      try { return await createImageBitmap(file); } catch {}
    }
    const img = new Image();
    const src = URL.createObjectURL(file);
    try {
      img.decoding = 'async';
      img.src = src;
      await img.decode();
      return img;
    } finally { URL.revokeObjectURL(src); }
  }

  function fallback(index) {
    browserDecode(busy.get(index)).then(
      img => complete(index, img),
      () => { busy.delete(index); failed.set('frame'+index, Date.now()); onFailure(index); pump(); }
    );
  }

  function useMainThread() {
    if (!worker) return;
    worker.terminate();
    worker = null;
    for (const i of busy.keys()) fallback(i);
  }

  if (typeof Worker === 'function' && typeof createImageBitmap === 'function') {
    try {
      worker = new Worker('decode.js?v=smooth-1');
      worker.onmessage = ({data:{index, bitmap}}) => {
        if (bitmap) complete(index, bitmap);
        else useMainThread();
      };
      worker.onerror = useMainThread;
      worker.onmessageerror = useMainThread;
    } catch { worker = null; }
  }

  function complete(i, img) {
    busy.delete(i);
    failed.delete('frame'+i);
    if (Math.abs(i-head) <= capacity || wanted.includes(i)) {
      decoded.get(i)?.close?.();
      decoded.set(i,img);
      if (decoded.size > capacity) {
        let discard, farthest = -Infinity;
        for (const k of decoded.keys()) {
          const distance = Math.abs(k-head) - (wanted.includes(k) ? 1000 : 0);
          if (distance > farthest) { discard = k; farthest = distance; }
        }
        decoded.get(discard)?.close?.();
        decoded.delete(discard);
      }
      if (Math.abs(i-head) <= 4) onReady();
    } else img.close?.();
    pump();
  }

  function fetchGroup(key) {
    pending.add(key);
    const g = key >> 1, extra = key % 2 === 1;
    const bytes = (extra ? intermediate : offsets)[g][12];
    const name = (extra ? 'mezzo-' : 'dolce-') + g + '.bin?v=' + bytes;
    fetch(name, {priority: extra ? 'low' : 'auto'}).then(response => {
      if (!response.ok) throw Error('Missing bundle');
      return response.blob();
    }).then(blob => {
      if (blob.size !== bytes) throw Error('Truncated bundle');
      loaded.set(key,blob);
      failed.delete(key);
    }).catch(() => {
      failed.set(key,Date.now());
      if (!extra && (bundle(head) & ~1) === key) onFailure(head);
    }).finally(() => {
      pending.delete(key);
      pump();
    });
  }

  function coolingDown(id) {
    return failed.has(id) && Date.now()-failed.get(id)<1500;
  }

  function pump() {
    for (const key of priorities) {
      if (pending.size >= 3) break;
      if (!loaded.has(key) && !pending.has(key) && !coolingDown(key)) fetchGroup(key);
    }
    for (const i of wanted) {
      if (busy.size >= maxTasks) break;
      if (decoded.has(i) || busy.has(i) || coolingDown('frame'+i)) continue;
      const key = bundle(i), blob = loaded.get(key);
      if (!blob) continue;
      const bounds = (i%2 ? intermediate : offsets)[key>>1];
      const j = (i>>1)%12;
      const file = blob.slice(bounds[j],bounds[j+1],'image/webp');
      busy.set(i,file);
      if (worker) {
        try { worker.postMessage({index:i,file}); } catch { useMainThread(); }
      } else fallback(i);
    }
  }

  function plan(index, direction, speed, still) {
    const stride = still ? 0 : speed >= 2.5 ? Math.min(8,Math.round(speed)) : 1;
    const refine = !still && !constrained && stride === 1;
    const mode = stride + ':' + refine;
    if (head === index && direction === lastDirection && lastMode === mode && !failed.size) return;
    head = index; lastDirection = direction; lastMode = mode;
    const g = Math.floor(index/24);
    const keys = new Set(), samples = new Set();
    function addGroup(group, extra=false) {
      // The first bundle only contains empty glass, already in the background.
      if (group>0 && group<offsets.length) keys.add(group*2+Number(extra));
    }
    function add(i) {
      if (i<28 || i>end) return;
      if (i%2 && !refine) i = Math.min(end,i+direction);
      samples.add(i);
    }
    addGroup(g);
    add(index);
    if (!still) {
      add(index-direction);
      add(index+direction);
      addGroup(g+direction);
      if (refine) addGroup(g,true);
      addGroup(g+2*direction);
      addGroup(g-direction);
      if (refine) addGroup(g+direction,true);
      // Prioritize the current path, leaving a short trail ready for reversals.
      for (let j=1; j<=10; j++) {
        add(index+j*stride*direction);
        if (j<=5) add(index-j*direction);
      }
      if (refine) addGroup(g-direction,true);
      if (stride>1) {
        addGroup(g+3*direction);
        addGroup(g+4*direction);
      }
    }
    priorities = [...keys];
    wanted = [...samples].slice(0,capacity);
    pump();
  }
  return { plan, get: i => decoded.get(i) };
}
