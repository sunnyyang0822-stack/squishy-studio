// One graph per owner. No audio, fetch or AudioContext before the first gesture.
const clamp = value => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

function hold(param, now) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
  else {
    const value = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(value, now);
  }
}

export function createMixer({ muted = true, volume = .75, load, onOutput }) {
  let context, master, core, pending, bank, disposed = false;
  const voices = new Set(), controller = new AbortController();
  const { signal } = controller;
  const running = () => !disposed && !paused && !document.hidden && context?.state === 'running';
  const ready = () => running() && !!bank && !muted && volume > 0;

  function connect() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    context = new Audio({ latencyHint: 'interactive' });
    core = context.createGain();
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.knee.value = 8;
    compressor.ratio.value = 5;
    compressor.attack.value = .002;
    compressor.release.value = .105;
    master = context.createGain();
    master.gain.value = muted ? 0 : clamp(volume);
    core.connect(compressor);
    compressor.connect(master);
    master.connect(context.destination);
    onOutput?.(master);
    return compressor;
  }

  let mix, paused = false;
  async function unlock() {
    if (disposed || paused || document.hidden) return false;
    if (!running() && navigator.userActivation?.isActive === false) return false;
    if (!context) mix = connect();
    // resume() must happen on the gesture stack, ahead of fetch/decode.
    const resume = context.state === 'running' ? undefined : context.resume();
    if (!bank && !pending) {
      pending = load(context, signal).then(result => {
        if (!disposed) bank = result;
      }).finally(() => { pending = undefined; });
    }
    try { await Promise.all([resume, pending]); }
    catch (error) { if (!disposed) throw error; }
    return running() && !!bank;
  }

  function duck() {
    const now = context.currentTime;
    hold(core.gain, now);
    core.gain.linearRampToValueAtTime(.48, now + .004);
    core.gain.setTargetAtTime(1, now + .026, .032);
  }

  // Voices play finite, edge-faded recordings. Only measured motion can
  // renew a sustained voice. The audio clock closes it even if rAF stalls.
  function play(key, { level, rate = 1, cutoff, offset = 0, sustained = false }) {
    if (!ready() || !bank[key] || voices.size >= 6) return;
    const now = context.currentTime;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = bank[key];
    source.playbackRate.value = rate;
    gain.gain.value = 0;
    const filter = cutoff ? context.createBiquadFilter() : null;
    if (filter) {
      filter.frequency.value = cutoff;
      filter.Q.value = -.8;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(core);
    } else {
      source.connect(gain);
      gain.connect(mix);
      duck();
    }
    let released = false;
    const voice = {
      start: now, until: now + (source.buffer.duration - offset) / rate,
      disconnect() {
        released = true;
        voices.delete(voice);
        source.disconnect();
        filter?.disconnect();
        gain.disconnect();
      },
      update(intensity, frequency) {
        const t = context.currentTime;
        if (released || t >= voice.until) return;
        hold(gain.gain, t);
        gain.gain.linearRampToValueAtTime(clamp(intensity), t + (filter ? .012 : .0015));
        if (filter) filter.frequency.setTargetAtTime(frequency, t, .012);
        if (sustained) {
          gain.gain.setTargetAtTime(0, t + .085, .026);
          source.stop(t + .24);
        }
      },
      release(seconds = .015) {
        if (released) return;
        released = true;
        const t = context.currentTime;
        hold(gain.gain, t);
        gain.gain.linearRampToValueAtTime(0, t + seconds);
        source.stop(t + seconds + .002);
      },
    };
    source.onended = voice.disconnect;
    voices.add(voice);
    source.start(now, offset);
    voice.update(level, cutoff);
    return voice;
  }

  function stop() {
    for (const voice of voices) voice.release(.008);
    if (core) {
      core.gain.cancelScheduledValues(context.currentTime);
      core.gain.value = 1;
    }
  }
  function syncVolume() {
    if (!master || disposed) return;
    if (muted || volume === 0) stop();
    master.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, .005);
  }
  function pause() {
    paused = true;
    stop();
    // Suspended time freezes fades, so disconnect old voices immediately.
    for (const voice of voices) voice.disconnect();
    context?.suspend().catch(() => {});
  }
  function resume() {
    if (!paused || disposed || document.hidden) return;
    paused = false;
    context?.resume().catch(() => {}); // iOS may need the next unlock gesture.
  }
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume(), { signal });
  window.addEventListener('pagehide', pause, { signal });
  window.addEventListener('pageshow', resume, { signal });
  window.addEventListener('blur', stop, { signal });
  return {
    unlock, ready, play, stop,
    get time() { return context?.currentTime || 0; },
    setMuted(value) { muted = Boolean(value); syncVolume(); },
    setVolume(value) { volume = clamp(value); syncVolume(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      controller.abort();
      stop();
      for (const voice of voices) voice.disconnect();
      bank = null;
      master?.disconnect();
      context?.close().catch(() => {});
    },
  };
}
