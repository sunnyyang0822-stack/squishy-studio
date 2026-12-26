import { getOrbFeel } from './orb-feels.mjs';

export const validatedBrandPresets = Object.freeze(['clay', 'slow-rebound']);
export function chooseBrandFeel(random = Math.random) {
  const index = Math.min(validatedBrandPresets.length - 1, Math.floor(random() * validatedBrandPresets.length));
  return validatedBrandPresets[index];
}
export function getBrandFeel(id) { return getOrbFeel(id); }
