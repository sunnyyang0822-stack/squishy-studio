import { normalizeDraft, effectiveRecipe, recipeVersion, isRecipe } from './recipe.mjs';

const locationState = ({ draft, step, workId }) => ({
  draft: normalizeDraft(draft), step: workId != null ? 'play' : ['core', 'shell', 'play'].includes(step) ? step : 'core',
  workId, status: 'idle', error: '', restoring: false, saveStatus: 'idle', composing: false,
});

function failureMessage(error) {
  switch (error?.code) {
    case 'NOT_FOUND': return '找不到这件作品。';
    case 'CORRUPT': case 'INVALID_RECIPE': case 'UNSUPPORTED_VERSION': return '作品数据或版本不可用。';
    case 'UNSUPPORTED_RECIPE': case 'UNPLAYABLE': return '此作品暂不支持试捏。';
    case 'WORKS_UNAVAILABLE': case 'UNAVAILABLE': return '暂时无法打开作品，请重试。';
    case 'UNSUPPORTED': return error.message;
    default: return '加载失败，请重试';
  }
}

export function createMaker({ core, samples, createFinished, support, works, audio, initial = {}, onChange = () => {} }) {
  let state = locationState(initial);
  let disposed = false, request, revision = 0, finished, coreApplied, playingRecipe, paused = false;
  const snapshot = () => {
    const recipe = effectiveRecipe(state.draft);
    return { ...structuredClone(state), recipe, support: support(recipe) };
  };
  const emit = () => { if (!disposed) onChange(snapshot()); };
  const current = own => !disposed && own === revision;
  const playing = () => !disposed && state.step === 'play' && state.status === 'ready' && !!playingRecipe;

  function stopInput() {
    core.stopInput(); finished?.stopInput(); audio?.stop();
  }
  function cancel() {
    revision++;
    request?.abort(); request = undefined;
    stopInput();
    finished?.dispose(); finished = undefined; playingRecipe = undefined;
  }
  function unavailable(source) {
    if (disposed || (source === 'core' && state.step !== 'core')
      || (source === 'samples' && !['shell', 'making'].includes(state.step))) return;
    cancel(); coreApplied = undefined;
    state.status = 'error'; state.error = '无法显示模型，请重试';
    state.restoring = state.composing = false;
    emit();
  }

  async function render() {
    if (disposed) return;
    cancel();
    const own = revision;
    request = new AbortController();
    const { signal } = request;
    if (state.step !== 'core') { core.suspend?.(); coreApplied = undefined; }
    const making = state.step === 'making';
    state = { ...state, status: 'loading', error: '', restoring: false, composing: making, saveStatus: 'idle' };
    samples.setActive(state.step === 'shell' || making);
    emit();
    try {
      if (state.workId != null) {
        if (!works?.openWork) throw { code: 'WORKS_UNAVAILABLE' };
        // D re-reads the record and requires a strict boolean before calling onOpen.
        const work = await works.openWork(state.workId, {
          supports: value => support(value).supported === true,
          onOpen: value => value,
        });
        if (!current(own)) return;
        if (work?.recipeVersion !== recipeVersion || !isRecipe(work.recipe)) throw { code: 'INVALID_RECIPE' };
        state.draft = normalizeDraft(work.recipe);
      }
      const recipe = effectiveRecipe(state.draft);
      if (state.step === 'core') {
        const key = JSON.stringify([recipe.styleId, recipe.coreMaterial, recipe.coreColor]);
        if (key !== coreApplied) {
          await core.update(recipe, { signal });
          if (current(own)) coreApplied = key;
        }
      } else if (state.step === 'shell') {
        await samples.update(state.draft);
      } else {
        const capability = support(recipe);
        if (!capability.supported) {
          if (state.workId != null) throw { code: 'UNPLAYABLE' };
          state.step = 'shell'; state.composing = false;
          samples.setActive(true); emit();
          await samples.update(state.draft);
          if (!current(own)) return;
          state.error = capability.reason;
        } else {
          if (making) await samples.update(state.draft);
          if (!current(own)) return;
          const candidate = createFinished({
            onUnavailable() { if (current(own)) unavailable('finished'); },
            onEvent(event) { if (current(own) && playing() && !paused) audio?.handleEvent(event); },
          });
          if (!current(own)) { candidate.dispose(); return; }
          finished = candidate;
          if (candidate.supports && candidate.supports(recipe) !== true) throw { code: 'UNSUPPORTED_RECIPE' };
          const animation = making && state.composing ? samples.compose({ signal }).then(() => {
            if (current(own)) { state.composing = false; emit(); }
          }) : Promise.resolve();
          await Promise.all([animation, candidate.initialize(recipe, { signal })]);
          if (!current(own)) return;
          playingRecipe = recipe; state.step = 'play'; samples.setActive(false);
        }
      }
      if (!current(own)) return;
      state.status = 'ready'; emit();
    } catch (error) {
      if (!current(own)) return;
      cancel(); state.composing = false;
      state.status = 'error'; state.error = failureMessage(error); emit();
    }
  }

  function restoreLocation(next) {
    if (disposed) return Promise.resolve();
    state = locationState(next);
    return render();
  }
  return {
    getState: snapshot, load: render, retry: render, restoreLocation, unavailable,
    openWork(id) { return restoreLocation({ step: 'play', workId: id }); },
    select(group, value) {
      if (disposed || !['core', 'shell'].includes(state.step)) return Promise.resolve();
      const next = structuredClone(state.draft);
      if (group === 'shellColor') next.shellColors[next.shellMaterial] = value;
      else if (['styleId', 'coreMaterial', 'coreColor', 'shellMaterial', 'waxThickness'].includes(group)) next[group] = value;
      else return Promise.resolve();
      const normalized = normalizeDraft(next);
      if (JSON.stringify(normalized) === JSON.stringify(state.draft)) return Promise.resolve();
      state.draft = normalized;
      return render();
    },
    next() {
      if (disposed || state.status !== 'ready') return Promise.resolve();
      if (state.step === 'core') state.step = 'shell';
      else if (state.step === 'shell') {
        const capability = support(effectiveRecipe(state.draft));
        if (!capability.supported) { state.error = capability.reason; emit(); return Promise.resolve(); }
        state.step = 'making';
      } else return Promise.resolve();
      return render();
    },
    back() {
      if (disposed || state.step === 'core') return Promise.resolve();
      state.step = state.step === 'shell' ? 'core' : 'shell';
      state.workId = undefined;
      return render();
    },
    skip() {
      if (disposed || !state.composing) return;
      state.composing = false;
      samples.completeComposition(); emit();
    },
    async restore() {
      if (!playing() || state.restoring) return;
      const own = revision;
      stopInput(); state.restoring = true; emit();
      try { await finished.restore(); }
      catch {
        if (current(own)) {
          state.restoring = false; cancel();
          state.error = '恢复失败，请重试'; state.status = 'error'; emit();
        }
      } finally { if (current(own)) { state.restoring = false; emit(); } }
    },
    async save() {
      if (!playing() || !works?.save || state.saveStatus === 'saving') return;
      const own = revision;
      state.saveStatus = 'saving'; emit();
      try {
        const work = await works.save({ recipeVersion, recipe: { ...playingRecipe } });
        if (!current(own)) return;
        if (!work?.id || work.recipeVersion !== recipeVersion || !isRecipe(work.recipe)
          || !Object.keys(playingRecipe).every(key => work.recipe[key] === playingRecipe[key])) throw new Error('Write failed');
        state.saveStatus = 'saved';
      } catch {
        if (!current(own)) return;
        // Storage failure must not dispose, restart or disable a playable toy.
        state.saveStatus = 'failed';
      }
      emit();
    },
    setPaused(value) { if (!disposed) { paused = value; if (paused) stopInput(); } },
    dispose() {
      if (disposed) return;
      disposed = true; cancel(); core.dispose(); samples.dispose(); audio?.dispose();
    },
  };
}
