import { createPackageRenderer, placeName } from '/assets/hall-packaging.js';

const packageIds = ['cloud', 'star'];
const names = { cloud: '云朵', star: '五角星' };

async function renderHallPackages() {
  const renderer = createPackageRenderer();
  try {
    await document.fonts.load('400 16px "Squishy Pocket Ink"', '云朵五角星');
    for (const id of packageIds) {
      const art = document.querySelector(`[data-hall-package="${id}"]`);
      if (!art) continue;
      const canvas = art.querySelector('.hall-package-canvas');
      const name = art.querySelector('.hall-package-name');
      const width = Math.max(160, Math.round(art.getBoundingClientRect().width));
      const height = Math.round(width * 5 / 6);
      const result = await renderer.render(id, `/assets/hall-packaging/${id}.glb`, canvas, {
        width, height, tilt: 8, pixelRatio: window.devicePixelRatio || 1,
      });
      placeName(name, result.quad, { color: result.nameColor, minimum: 10, maximum: 28 });
      art.dataset.rendered = 'true';
    }
  } finally {
    renderer.dispose();
  }
}

renderHallPackages().catch(error => {
  console.error('hall packaging render failed', error);
  for (const art of document.querySelectorAll('.hall-package-art')) {
    art.querySelector('.hall-package-canvas').hidden = true;
    art.querySelector('.style-art-fallback').hidden = false;
  }
});

