import { createMixer } from './product-audio/mixer.mjs';
import { loadBank } from './product-audio/bank.mjs';

const clamp = (value, min = 0, max = 1) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
const FEELS = Object.freeze({
  clay: { deform: 'clay-1', recover: 'ease-1' },
  marshmallow: { deform: 'marshmallow', recover: null },
  'slow-rebound': { deform: 'slow', recover: 'return' },
});
const SHELLS = Object.freeze({
  thin: 'thin-1',
  medium: 'medium-1',
  thick: 'thick-1',
  polish: 'polish-1',
});

export function createProductAudio({ muted = true, volume = .75 } = {}) {
  let disposed = false;
  let lastSequence = -1;
  let recipeKey = null;
  let lastShellTime = -Infinity;
  let coreVoice;
  const mixer = createMixer({ muted, volume, load: loadBank });

  const activeRecipe = event => {
    if (!event || event.version !== 1 || disposed) return false;
    if (event.sequence <= lastSequence) return false;
    lastSequence = event.sequence;
    if (recipeKey && event.recipeKey !== recipeKey) {
      mixer.stop();
      coreVoice = undefined;
    }
    recipeKey = event.recipeKey ?? recipeKey;
    return true;
  };

  const coreLevel = event => clamp((event.displacement ?? 0) * 18 + (event.speed ?? 0) * .012, .04, .82);
  const playCore = (event, key, level, rate = 1) => {
    if (coreVoice && event.type === 'core-deform') coreVoice.update(level, 900 + level * 1800);
    else coreVoice = mixer.play(key, { level, rate, cutoff: 4200, sustained: true });
  };

  function handleEvent(event) {
    if (!activeRecipe(event)) return false;
    const shellKey = SHELLS[event.shellMaterial === 'polish' ? 'polish' : event.waxThickness];
    if (event.type === 'shell-crack' && shellKey) {
      lastShellTime = event.time ?? lastShellTime;
      mixer.play(shellKey, {
        level: clamp(.22 + (event.count ?? 1) * .11, .22, .78),
        rate: event.measure === 'damaged-vertices' ? 1.12 : 1,
      });
      return true;
    }
    if (event.type === 'shell-fracture' && shellKey) {
      // B emits shell-crack immediately before shell-fracture for one frame.
      // Keep the fracture event observable without creating a doubled crack.
      if (Number.isFinite(event.time) && Math.abs(event.time - lastShellTime) < .04) return true;
      mixer.play(shellKey, { level: clamp(.35 + (event.count ?? 1) * .1, .35, .8), rate: 1.08 });
      return true;
    }
    const feel = FEELS[event.feelId];
    if (event.type === 'core-deform' && feel && event.active && !event.restoring && event.displacement > 1e-7) {
      // localExposure is a precise contact query. null/undefined stays conservative.
      const level = coreLevel(event) * (event.localExposure === true ? 1 : .42);
      playCore(event, feel.deform, level, event.localExposure === true ? 1.04 : .88);
      return true;
    }
    if (event.type === 'core-recover' && feel && event.restoring && event.displacement > 1e-7) {
      if (!feel.recover) return false;
      coreVoice = mixer.play(feel.recover, { level: coreLevel(event) * .62, cutoff: 3600 });
      return true;
    }
    if (event.type === 'core-motion-end') {
      coreVoice?.release(.035);
      coreVoice = undefined;
      return true;
    }
    if (event.type === 'shell-restore') {
      mixer.stop();
      coreVoice = undefined;
      return true;
    }
    return false;
  }

  return {
    unlock: () => mixer.unlock(),
    setMuted(value) { mixer.setMuted(value); },
    setVolume(value) { mixer.setVolume(value); },
    handleEvent,
    stop() { mixer.stop(); coreVoice = undefined; },
    dispose() { if (!disposed) { disposed = true; mixer.dispose(); coreVoice = undefined; } },
  };
}
