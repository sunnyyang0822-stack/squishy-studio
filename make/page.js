import { createMaker } from './controller.mjs';
import { coreNames, shellNames, thicknessNames, styles, readLocation, writeLocation } from './recipe.mjs';
import { orbColors, colorNames } from '../detail/orb-colors.mjs';
import { createCoreScene, createFinishedScene, finishedSupport, audioProvider, worksProvider } from './providers.js';
import { createSamples } from './samples-adapter.js';

const $ = selector => document.querySelector(selector);
const events = new AbortController();
const on = (el, type, fn) => el.addEventListener(type, fn, { signal: events.signal });
let maker, lastStep, started = false;
const audio = audioProvider?.({ muted: true });
function chooseShell(id) {
  const { draft, step } = maker.getState();
  if (step !== 'shell') return;
  samples.choose();
  if (draft.shellMaterial === id) void samples.update(draft);
  else void maker.select('shellMaterial', id);
}
const core = createCoreScene($('.toy-mount'), { onUnavailable: () => maker?.unavailable('core') });
const samples = createSamples($('.samples-mount'), { onSelect: chooseShell, onUnavailable: () => maker?.unavailable('samples') });
for (const [selector, group, names, colors] of [
  ['.core-materials', 'coreMaterial', coreNames],
  ['.core-colors', 'coreColor', colorNames, true],
  ['.shell-colors', 'shellColor', colorNames, true],
  ['.wax-thickness', 'waxThickness', thicknessNames],
]) {
  for (const [id, name] of Object.entries(names)) {
    const label = document.createElement('label'); label.className = colors ? 'color-choice' : 'text-choice';
    const input = document.createElement('input'); input.type = 'radio'; input.name = group; input.value = id; input.setAttribute('aria-label', name);
    const face = document.createElement('span'); face.className = colors ? 'color-face' : 'text-face';
    if (colors) {
      const hex = orbColors.find(color => color.id === id).hex;
      label.style.setProperty('--swatch-color', hex);
      const swatch = document.createElement('span'); swatch.className = 'color-swatch'; swatch.style.backgroundColor = hex;
      face.append(swatch);
    } else face.textContent = name;
    face.setAttribute('aria-hidden', 'true'); label.append(input, face); $(selector).append(label);
    on(input, 'change', () => { if (input.checked) void maker.select(group, id); });
  }
}
const stepOrder = ['shape', 'core', 'shell', 'making', 'play'];
const titles = { core: '内芯试捏', shell: '选壳片', making: '合成', play: '自己的捏捏' };
const initial = readLocation(location.href);
function render(state) {
  const { draft, recipe, step, status, error, support } = state;
  const style = styles.find(style => style.id === recipe.styleId);
  document.title = `制作${style.name}｜Squishy Studio`;
  $('.toy-area').setAttribute('aria-label', style.name);
  if (state.workId != null && status !== 'ready') { document.title = '打开作品｜Squishy Studio'; $('.toy-area').setAttribute('aria-label', '作品'); }
  const collectionUrl = writeLocation(new URL('/collections/', location.href), { draft, step: 'core' });
  if (recipe.styleId !== 'orb') collectionUrl.hash = 'style-' + recipe.styleId;
  $('.detail-back').href = collectionUrl.pathname + collectionUrl.search + collectionUrl.hash;
  $('.step-panel').dataset.step = step;
  $('.maker-title').textContent = state.workId != null && status !== 'ready' ? '打开作品' : titles[step];
  $('.toy-stage').hidden = step !== 'core';
  $('.toy-stage').dataset.state = status === 'error' ? 'error' : 'ready';
  $('.toy-stage').setAttribute('aria-busy', String(status === 'loading'));
  $('.sample-stage').hidden = !['shell', 'making'].includes(step);
  $('.sample-stage').dataset.composing = String(step === 'making');
  const playing = step === 'play' && status === 'ready';
  const product = $('.finished-stage');
  product.hidden = !['making', 'play'].includes(step) || status === 'error';
  product.inert = !playing;
  $('.sample-stage').inert = step !== 'shell';
  $('.skip-composition').hidden = !state.composing;
  $('.making-settings p').hidden = status === 'error';
  $('.product-audio').hidden = !playing || !audio;
  $('.work-actions').hidden = !playing || !worksProvider;
  $('.save-work').disabled = ['saving', 'saved'].includes(state.saveStatus);
  $('.save-work').textContent = ({ saving: '保存中', saved: '已保存', failed: '重试保存' })[state.saveStatus] || '保存作品';
  $('.save-result').textContent = state.saveStatus === 'failed' ? '保存失败，仍可继续试捏。' : '';
  $('.recipe-caption').hidden = !playing;
  $('.restore-product').hidden = !playing;
  for (const id of ['core', 'shell', 'making', 'play']) $(`.${id}-settings`).hidden = step !== id;
  const thick = $('.thickness-group');
  if (recipe.shellMaterial !== 'wax' && thick.contains(document.activeElement)) document.activeElement.blur();
  thick.hidden = recipe.shellMaterial !== 'wax';
  for (const radio of document.querySelectorAll('.maker-options input')) {
    radio.checked = radio.value === (radio.name === 'shellColor' ? recipe.shellColor : draft[radio.name]);
  }
  for (const button of document.querySelectorAll('[data-shell]')) {
    button.setAttribute('aria-pressed', String(button.dataset.shell === recipe.shellMaterial));
    button.disabled = step === 'making';
  }
  for (const item of document.querySelectorAll('.workflow-progress li')) {
    const index = stepOrder.indexOf(item.dataset.step), current = stepOrder.indexOf(step);
    item.dataset.status = index < current ? 'complete' : index === current ? 'current' : 'upcoming';
    if (index === current) item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current');
  }
  $('.support-message').hidden = step !== 'shell' || support.supported;
  $('.support-message').textContent = support.reason || '';
  $('.maker-error').hidden = !error || error === support.reason;
  $('.maker-error').textContent = error;
  $('.maker-retry').hidden = status !== 'error';
  $('.maker-next').hidden = !['core', 'shell'].includes(step);
  $('.maker-next').textContent = step === 'core' ? '选壳片' : '合成捏捏';
  $('.maker-next').disabled = status !== 'ready' || step === 'shell' && !support.supported;
  $('.maker-back').hidden = step === 'core' || state.workId != null && !playing;
  $('.maker-back').textContent = ['play', 'making'].includes(step) ? '返回修改' : '上一步';
  $('.restore-product').disabled = status !== 'ready' || state.restoring;
  $('.restore-product').textContent = state.restoring ? '恢复中' : '恢复成品';
  $('.recipe-caption').textContent = `${style.name} · ${coreNames[recipe.coreMaterial]} · ${shellNames[recipe.shellMaterial]}${recipe.shellMaterial === 'wax' ? ' · ' + thicknessNames[recipe.waxThickness] : ''}`;
  $('.maker-status').textContent = `${titles[step]}，${status === 'loading' ? '加载中' : status === 'ready' ? '可操作' : error}`;
  if (lastStep !== step && started) $('.maker-title').focus({ preventScroll: true });
  lastStep = step;
  history.replaceState({ maker: true }, '', writeLocation(location.href, state));
}
maker = createMaker({
  core, samples, initial, audio, works: worksProvider, support: finishedSupport,
  createFinished: options => createFinishedScene($('.finished-mount'), options),
  onChange: render,
});
function navigate(fn) {
  const before = location.href;
  void fn();
  const after = location.href;
  if (before !== after) { history.replaceState({ maker: true }, '', before); history.pushState({ maker: true }, '', after); }
}
on($('.maker-next'), 'click', () => navigate(() => maker.next()));
on($('.maker-back'), 'click', () => navigate(() => maker.back()));
on($('.maker-retry'), 'click', () => void maker.retry());
on($('.restore-product'), 'click', () => void maker.restore());
for (const button of document.querySelectorAll('[data-shell]')) on(button, 'click', () => chooseShell(button.dataset.shell));
on($('.skip-composition'), 'click', () => maker.skip());
on($('.save-work'), 'click', () => void maker.save());
on($('.product-audio input'), 'input', event => audio?.setVolume(event.target.valueAsNumber / 100));
on($('.sound-toggle'), 'click', async event => {
  const button = event.currentTarget;
  const enable = button.getAttribute('aria-pressed') !== 'true';
  button.disabled = true;
  try {
    if (enable) await audio.unlock();
    audio.setMuted(!enable);
    button.setAttribute('aria-pressed', String(enable));
    button.textContent = enable ? '静音' : '开启声音';
  } catch { button.textContent = '重试开启声音'; }
  finally { button.disabled = false; }
});
on(document, 'visibilitychange', () => maker.setPaused(document.hidden));
on(window, 'blur', () => maker.setPaused(true));
on(window, 'focus', () => maker.setPaused(document.hidden));
on(window, 'popstate', () => void maker.restoreLocation(readLocation(location.href)));
on(window, 'pagehide', () => { maker.dispose(); events.abort(); });
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
render(maker.getState()); started = true; void maker.load();
