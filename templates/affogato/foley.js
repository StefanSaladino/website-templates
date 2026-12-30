'use strict';

// One gesture unlocks the audio context and requests a single, gapless sprite.
// All cues follow *presented* frames, so a late image cannot leave a sound
// playing against a stalled scene. The MP3 is fetched only on opt-in. Play uses its own synced audio.
window.createFoley = function createFoley(button,film) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context, track, loading, enabled=false, language='it', generation=0;
  let pouring, idle, last=-1;
  const active=new Set();
  const cues=[
    {at:39.5, from:1.29, until:1.77},
    {at:80.5, from:2.64, until:3.11},
    {at:240.5, from:8.03, until:9.04},
    {at:279, from:9.3, until:9.74},
    {at:295, from:9.80, until:10.64}
  ];
  function label(lang) {
    language=lang;
    const it=lang==='it';
    button.setAttribute('aria-pressed',String(enabled));
    button.setAttribute('aria-label',it?'Effetti sonori':'Sound effects');
    button.title=enabled?(it?'Disattiva audio':'Mute'):(it?'Attiva audio':'Enable sound');
  }
  function end(voice) {
    if (!voice || !active.delete(voice))return;
    const time=context.currentTime;
    const gain=voice.gain.gain;
    gain.cancelScheduledValues(time);
    gain.setTargetAtTime(0,time,.011);
    voice.source.stop(time+.06);
    if (voice===pouring) pouring=null;
  }
  function stop() {
    clearTimeout(idle);
    for(const voice of active) end(voice);
    last=-1;
  }
  function play(from,until,volume,fade) {
    const source=context.createBufferSource(), gain=context.createGain();
    const voice={source,gain};
    const t=context.currentTime;
    source.buffer=track;
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(volume,t+fade);
    gain.gain.setValueAtTime(volume,t+until-from-.041);
    gain.gain.linearRampToValueAtTime(0,t+until-from);
    source.connect(gain);
    gain.connect(context.destination);
    source.onended=()=>{
      active.delete(voice);
      if (voice===pouring) pouring=null;
      source.disconnect();
      gain.disconnect();
    };
    source.start(t,from,until-from);
    active.add(voice);
    return voice;
  }
  function advance(frame) {
    if (frame<30)for(const cue of cues)cue.fired=false;
    const prev=last;last=frame;
    if (!enabled || !track || context.state!=='running' || document.hidden || prev<0)return;
    // Falling objects don't clink in reverse. Rearm only after moving well
    // clear of a landing so small trackpad oscillations can't retrigger it.
    if (frame<prev || frame-prev>16) {
      stop();last=frame;
      for (const cue of cues) if (frame<cue.at-5)cue.fired=false;
      return;
    }
    for (const cue of cues) {
      if (frame<cue.at-5)cue.fired=false;
      if (!cue.fired && prev<cue.at && frame>=cue.at) {
        cue.fired=true;
        play(cue.from,cue.until,.85,.004);
      }
    }
    clearTimeout(idle);
    if (frame>=107.5 && frame<215) {
      // Start midstream when resuming a scrub. Always preserve natural pitch.
      if (!pouring) pouring=play(Math.min(frame/30,6.58),7.44,.76,.038);
      idle=setTimeout(()=>end(pouring),145);
    } else end(pouring);
  }
  button.hidden=!Audio;
  button.onclick=async()=>{
    const id=++generation;
    enabled=!enabled;
    film.muted=!enabled;
    label(language);
    if (!enabled) {stop();button.removeAttribute('aria-busy');return}
    try {
      context ||= new Audio();
      const unlock=context.resume();
      loading ||= fetch('affogato.mp3').then(r=>{
        if(!r.ok)throw Error('Sound unavailable');
        return r.arrayBuffer();
      }).then(bytes=>new Promise((resolve,reject)=>context.decodeAudioData(bytes,resolve,reject)));
      button.setAttribute('aria-busy','true');
      [track]=await Promise.all([loading,unlock]);
      if (id===generation && context.state!=='running')throw Error('Audio interrupted');
    } catch {
      if (id===generation) {
        stop();enabled=false;film.muted=true;loading=null;
        label(language);
        button.title=language==='it'?'Audio non disponibile':'Sound unavailable';
      }
    } finally {
      if (id===generation || !enabled)button.removeAttribute('aria-busy');
    }
  };
  window.addEventListener('pagehide',stop);
  return {advance,stop,label};
};
