import { canRestartShell, previewFor, styleNames } from '../detail/state.mjs';
import { createModelPreview } from '../detail/adapters.js';
import { mountWorks } from './ui.mjs';

// Standalone host for main's released play combinations. A can supply its own
// supports/onOpen pair without importing this page or keeping an old scene alive.
const dialog = document.querySelector('.work-view');
const stage = dialog.querySelector('.work-stage');
const status = dialog.querySelector('[role=status]');
let active;

function release() {
  active?.request.abort();
  active?.renderer.dispose();
  active = undefined;
  stage.replaceChildren();
}

async function showWork({ recipe }) {
  release();
  const request = new AbortController();
  function unavailable() {
    if (request.signal.aborted) return;
    release();
    status.textContent = '暂时无法显示成品，请返回作品后重试。';
  }
  const renderer = createModelPreview(stage, { onUnavailable: unavailable });
  active = { request, renderer };
  dialog.querySelector('h2').textContent = styleNames[recipe.styleId];
  status.textContent = '正在打开成品…';
  dialog.showModal();
  try {
    const handle = await renderer.prepare({ ...previewFor('play', recipe), recipe }, { signal: request.signal });
    if (request.signal.aborted) return;
    handle.commit();
    status.textContent = '可以直接试捏，每次打开都会恢复完整成品。';
  } catch { unavailable(); }
}

// A queued close from the previous dialog must not tear down a new opening.
dialog.addEventListener('close', () => { if (!dialog.open) release(); });
window.addEventListener('pagehide', () => { dialog.close(); release(); });
const gallery = mountWorks(document.getElementById('works'), {
  supports: recipe => canRestartShell('play', recipe),
  onOpen: showWork,
});
window.addEventListener('pageshow', event => { if (event.persisted) gallery.refresh(); });
