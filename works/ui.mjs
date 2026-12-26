import { save, list, openWork } from '../src/local-works.mjs';
import { coreNames, styleNames, thicknessNames } from '../detail/state.mjs';
import { orbColors, colorNames } from '../detail/orb-colors.mjs';

const noticeLines = ['作品仅保存在当前设备的浏览器中。', '清除网站数据后，作品可能会丢失。'];
export const storageNotice = noticeLines.join('');
const problems = {
  QUOTA: '浏览器存储空间不足，请腾出空间后重试。',
  UNAVAILABLE: '浏览器存储不可用，请检查网站存储权限后重试。',
  WRITE_FAILED: '未能确认保存结果，请重试。',
  INVALID_RECIPE: '配方不完整或已失效。',
  UNSUPPORTED_VERSION: '当前版本不支持这份作品。',
  CORRUPT: '作品数据损坏，无法读取。',
  NOT_FOUND: '找不到这份作品，可能已被清除。',
  UNPLAYABLE: '这份作品暂时无法试捏，配方仍保留在这里。',
};
function message(error) {
  return Object.hasOwn(problems, error?.code) ? problems[error.code] : '请稍后重试。';
}
function element(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  return el;
}
function button(label) {
  const el = element('button', 'works-button', label);
  el.type = 'button';
  return el;
}
function notice() {
  const note = element('p', 'works-note');
  for (const text of noticeLines) note.append(element('span', '', text));
  return note;
}

// A mounts this only for a completed product, and remounts on recipe changes.
export function mountSave(root, getFinal) {
  const action = button('保存作品');
  const status = element('p', 'works-feedback');
  status.setAttribute('role', 'status');
  root.replaceChildren(action, status, notice());
  action.addEventListener('click', async () => {
    action.disabled = true;
    status.textContent = '正在保存…';
    try {
      await save(getFinal());
      action.textContent = '保存作品';
      status.textContent = '已保存到当前浏览器，可在“我的作品”中打开。';
    } catch (error) {
      action.textContent = '重试保存';
      status.textContent = '保存失败，' + message(error) + '你可以继续试捏。';
    } finally {
      action.disabled = false;
    }
  });
}

const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
function material(colorId, name) {
  const line = element('span', 'work-material');
  const dot = element('i', 'work-swatch');
  dot.style.backgroundColor = orbColors.find(color => color.id === colorId).hex;
  line.append(dot, colorNames[colorId] + ' · ' + name);
  return line;
}
function workRow({ id, createdAt, recipe }, host) {
  const { styleId, shellMaterial, shellColor, coreMaterial, coreColor, waxThickness } = recipe;
  const row = element('li', 'work-row');
  const art = element('div', 'work-art');
  art.style.setProperty('--shape', 'url("/assets/style-thumbnails/' + styleId + '.svg")');
  art.style.setProperty('--shell', orbColors.find(color => color.id === shellColor).hex);
  const details = element('div', 'work-details');
  const title = element('h2', '', styleNames[styleId]);
  const date = element('time', '', dateFormat.format(createdAt));
  date.dateTime = new Date(createdAt).toISOString();
  const shell = shellMaterial === 'wax' ? thicknessNames[waxThickness] + '蜡皮' : '指甲油';
  details.append(title, date, material(shellColor, shell), material(coreColor, coreNames[coreMaterial]));
  const action = button('打开');
  action.setAttribute('aria-label', '打开' + title.textContent + '，' + date.textContent);
  const feedback = element('p', 'work-problem');
  feedback.setAttribute('role', 'status');
  if (host.supports(recipe) !== true) {
    action.disabled = true;
    feedback.textContent = problems.UNPLAYABLE;
  }
  action.addEventListener('click', async () => {
    if (action.getAttribute('aria-busy') === 'true') return;
    action.setAttribute('aria-busy', 'true');
    feedback.textContent = '';
    try { await openWork(id, host); }
    catch (error) {
      feedback.textContent = '打开失败，' + message(error);
      if (error?.code === 'NOT_FOUND') action.disabled = true;
    } finally { action.removeAttribute('aria-busy'); }
  });
  row.append(art, details, action, feedback);
  return row;
}

export function mountWorks(root, host) {
  const summary = element('p', 'works-summary');
  summary.setAttribute('role', 'status');
  const content = element('div', 'works-content');
  const retry = button('重新读取');
  retry.addEventListener('click', refresh);
  root.replaceChildren(notice(), summary, content);

  async function refresh() {
    summary.textContent = '正在读取作品…';
    content.replaceChildren();
    let result;
    try { result = await list(); }
    catch (error) {
      summary.textContent = '无法读取作品，' + message(error);
      content.append(retry);
      return;
    }
    const { works, issues } = result;
    if (!works.length && !issues.length) {
      summary.textContent = '';
      const empty = element('div', 'works-empty');
      const art = element('img', '');
      art.src = '/assets/style-thumbnails/cloud.svg';
      art.alt = '';
      empty.append(art, element('h2', '', '还没有保存的作品'),
        element('p', '', '制作完成后，点“保存作品”，就能在这里找到它。'));
      content.append(empty);
      return;
    }
    const reasons = { CORRUPT: '数据损坏', INVALID_RECIPE: '配方失效', UNSUPPORTED_VERSION: '版本不兼容' };
    const codes = new Set(issues.map(issue => reasons[issue.code]));
    summary.textContent = issues.length ? issues.length + ' 件作品无法打开（' + [...codes].join('、') + '）。' : '';
    if (works.length) {
      const items = element('ul', 'works-list');
      for (const work of works) items.append(workRow(work, host));
      content.append(items);
    }
    if (issues.length) content.append(retry);
  }
  const ready = refresh();
  return { refresh, ready };
}
