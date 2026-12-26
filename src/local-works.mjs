import { colorNames } from '../detail/orb-colors.mjs';
import { squishyStyles } from './squishy-styles.mjs';

// One key per work. No read/modify/write of a shared index across tabs.
const prefix = 'squishy-studio:work:';
const idPattern = /^[0-9a-f]{32}$/;
const fields = ['styleId', 'coreMaterial', 'coreColor', 'shellMaterial', 'shellColor', 'waxThickness'];
const styles = ['orb', 'cloud', 'cylinder', 'donut', 'pyramid', 'flower', 'star'];
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isId = id => typeof id === 'string' && idPattern.test(id);
const isColor = id => typeof id === 'string' && Object.hasOwn(colorNames, id);

export class LocalWorksError extends Error {
  constructor(code, cause) {
    super(code, { cause });
    this.name = 'LocalWorksError';
    this.code = code;
  }
}

function checkVersion(version) {
  if (!Number.isSafeInteger(version) || version < 0) throw new LocalWorksError('CORRUPT');
  if (version !== 1) throw new LocalWorksError('UNSUPPORTED_VERSION');
}

function snapshot(value) {
  if (!isObject(value) || !fields.every(field => Object.hasOwn(value, field))) {
    throw new LocalWorksError('INVALID_RECIPE');
  }
  // Pick primitives before serialization. Never spread a caller's scene or preferences.
  const { styleId, coreMaterial, coreColor, shellMaterial, shellColor, waxThickness } = value;
  if (!styles.includes(styleId) || !Object.hasOwn(squishyStyles, styleId)
      || !['clay', 'marshmallow', 'butter'].includes(coreMaterial)
      || !isColor(coreColor) || !isColor(shellColor)
      || !(shellMaterial === 'wax' && ['thin', 'medium', 'thick'].includes(waxThickness)
        || shellMaterial === 'polish' && waxThickness === null)) {
    throw new LocalWorksError('INVALID_RECIPE');
  }
  return { styleId, coreMaterial, coreColor, shellMaterial, shellColor, waxThickness };
}

function decode(id, raw) {
  let data;
  try { data = JSON.parse(raw); } catch (error) { throw new LocalWorksError('CORRUPT', error); }
  if (!isId(id) || !isObject(data)) throw new LocalWorksError('CORRUPT');
  checkVersion(data.version);
  checkVersion(data.recipeVersion);
  const { createdAt } = data;
  if (id !== data.id || !Number.isSafeInteger(createdAt) || createdAt < 0 || createdAt > 8640000000000000) {
    throw new LocalWorksError('CORRUPT');
  }
  return { id, version: 1, recipeVersion: 1, createdAt, recipe: snapshot(data.recipe) };
}

// Access to the localStorage property itself can throw, including on page load.
async function withStorage(operation) {
  try { return operation(globalThis.localStorage); }
  catch (error) {
    if (error instanceof LocalWorksError) throw error;
    const full = ['QuotaExceededError', 'NS_ERROR_DOM_QUOTA_REACHED'].includes(error?.name);
    throw new LocalWorksError(full ? 'QUOTA' : 'UNAVAILABLE', error);
  }
}

export async function save(input) {
  checkVersion(input?.recipeVersion);
  const recipe = snapshot(input.recipe);
  return withStorage(store => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      const id = Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
      const key = prefix + id;
      if (store.getItem(key) !== null) continue;
      const work = { id, version: 1, recipeVersion: 1, createdAt: Date.now(), recipe };
      const raw = JSON.stringify(work);
      store.setItem(key, raw);
      try {
        if (store.getItem(key) !== raw) throw new LocalWorksError('WRITE_FAILED');
      } catch (error) {
        // A read-back failure must not leave a second work after a retry.
        // This key was absent before this write. Never clear the whole store.
        store.removeItem(key);
        throw error;
      }
      return work;
    }
    throw new LocalWorksError('WRITE_FAILED');
  });
}

export async function get(id) {
  if (!isId(id)) throw new LocalWorksError('NOT_FOUND');
  return withStorage(store => {
    const raw = store.getItem(prefix + id);
    if (raw === null) throw new LocalWorksError('NOT_FOUND');
    return decode(id, raw);
  });
}

export async function list() {
  return withStorage(store => {
    const works = [], issues = [];
    for (let index = 0; index < store.length; index++) {
      const key = store.key(index);
      if (!key?.startsWith(prefix)) continue;
      const id = key.slice(prefix.length);
      const raw = store.getItem(key);
      if (raw === null) continue;
      try { works.push(decode(id, raw)); }
      catch (error) {
        if (!(error instanceof LocalWorksError)) throw error;
        issues.push({ id, code: error.code });
      }
    }
    works.sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
    return { works, issues };
  });
}

export async function remove(id) {
  if (!isId(id)) return false;
  return withStorage(store => {
    const key = prefix + id;
    if (store.getItem(key) === null) return false;
    store.removeItem(key);
    if (store.getItem(key) !== null) throw new LocalWorksError('WRITE_FAILED');
    return true;
  });
}

// Re-read on every open. The host owns its current release matrix and fresh scene.
export async function openWork(id, { supports, onOpen }) {
  const work = await get(id);
  if (supports(work.recipe) !== true) throw new LocalWorksError('UNPLAYABLE');
  return onOpen(work);
}
