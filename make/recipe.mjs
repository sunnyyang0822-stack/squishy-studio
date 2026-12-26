import { squishyStyles } from '../src/squishy-styles.mjs';
import { colorNames } from '../detail/orb-colors.mjs';

export const recipeVersion = 1;
export const styles = Object.freeze(Object.values(squishyStyles).filter(style => style.id !== 'paw'));
export const coreNames = Object.freeze({ clay: '黏土', marshmallow: '棉花糖', butter: '慢回弹' });
export const shellNames = Object.freeze({ wax: '蜡皮', polish: '指甲油' });
export const thicknessNames = Object.freeze({ thin: '薄', medium: '中', thick: '厚' });
export const defaultRecipe = Object.freeze({ styleId: 'orb', coreMaterial: 'clay', coreColor: 'rose', shellMaterial: 'wax', shellColor: 'rose', waxThickness: 'medium' });
export const feelFor = material => material === 'butter' ? 'slow-rebound' : Object.hasOwn(coreNames, material) ? material : 'clay';
// A restored work must already be a complete recipe. Never repair a saved
// unknown style or color by substituting a valid default.
export function isRecipe(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (!Object.keys(defaultRecipe).every(key => Object.hasOwn(value, key))) return false;
  const { styleId, coreMaterial, coreColor, shellMaterial, shellColor, waxThickness } = value;
  return styles.some(style => style.id === styleId)
    && typeof coreMaterial === 'string' && Object.hasOwn(coreNames, coreMaterial)
    && [coreColor, shellColor].every(id => typeof id === 'string' && Object.hasOwn(colorNames, id))
    && (shellMaterial === 'polish' && waxThickness === null
      || shellMaterial === 'wax' && typeof waxThickness === 'string' && Object.hasOwn(thicknessNames, waxThickness));
}
const own = (set, value, fallback) => Object.hasOwn(set, value) ? value : fallback;
export function normalizeDraft(input = {}) {
  const selectedStyle = styles.find(style => style.id === (input.styleId || input.style));
  const styleId = selectedStyle?.id || 'orb';
  const shellMaterial = own(shellNames, input.shellMaterial, 'wax');
  const shellColors = {
    wax: own(colorNames, input.shellColors?.wax || input.waxColor, 'rose'),
    polish: own(colorNames, input.shellColors?.polish || input.polishColor, 'rose'),
  };
  if (Object.hasOwn(colorNames, input.shellColor)) shellColors[shellMaterial] = input.shellColor;
  return {
    styleId, coreMaterial: own(coreNames, input.coreMaterial, 'clay'),
    coreColor: own(colorNames, input.coreColor, 'rose'), shellMaterial, shellColors,
    waxThickness: own(thicknessNames, input.waxThickness, 'medium'),
  };
}
export function effectiveRecipe(draft) {
  return { styleId: draft.styleId, coreMaterial: draft.coreMaterial, coreColor: draft.coreColor,
    shellMaterial: draft.shellMaterial, shellColor: draft.shellColors[draft.shellMaterial],
    waxThickness: draft.shellMaterial === 'wax' ? draft.waxThickness : null };
}
export function readLocation(url) {
  const params = new URL(url).searchParams;
  if (params.has('work')) return { step: 'play', workId: params.get('work') };
  const draft = normalizeDraft(Object.fromEntries(params));
  // A transition cannot be resumed from an unfinished animation on reload.
  const requestedStep = params.get('step');
  const step = requestedStep === 'making' ? 'shell' : ['core', 'shell', 'play'].includes(requestedStep) ? requestedStep : 'core';
  return { draft, step };
}
export function writeLocation(url, { draft, step, workId }) {
  const target = new URL(url);
  if (step === 'play' && workId != null) {
    target.search = new URLSearchParams({ work: workId });
    return target;
  }
  target.search = new URLSearchParams({
    style: draft.styleId, step,
    coreMaterial: draft.coreMaterial, coreColor: draft.coreColor,
    shellMaterial: draft.shellMaterial, waxColor: draft.shellColors.wax,
    polishColor: draft.shellColors.polish, waxThickness: draft.waxThickness,
  }).toString();
  return target;
}
export function updateKind(before, after) {
  if (before.styleId !== after.styleId || before.coreMaterial !== after.coreMaterial) return 'scene';
  if (before.shellMaterial !== after.shellMaterial || before.waxThickness !== after.waxThickness) return 'shell';
  return before.coreColor !== after.coreColor || before.shellColor !== after.shellColor ? 'color' : 'none';
}
