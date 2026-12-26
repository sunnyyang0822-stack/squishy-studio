import * as THREE from 'three';
import { createLetterSurface } from './brand-surface.mjs';
import { chooseBrandFeel, getBrandFeel } from './brand-presets.mjs';

export function installBrandInteraction({ stage, canvas, title, camera, reducedMotion, render }) {
  const feelId = chooseBrandFeel();
  const feel = getBrandFeel(feelId);
  stage.dataset.brandFeel = feelId;
  const letters = [];
  title.traverse(object => {
    if (!object.isMesh) return;
    letters.push({ mesh: object, surface: createLetterSurface(object, feel, reducedMotion.matches) });
  });
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let active = null, pointerId = null, lastPoint = null, frame = 0;
  const toLocal = (mesh, point) => mesh.worldToLocal(point.clone());
  const hit = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const found = raycaster.intersectObjects(letters.map(item => item.mesh), false)[0];
    if (!found) return null;
    const item = letters.find(value => value.mesh === found.object);
    return { item, point: toLocal(item.mesh, found.point) };
  };
  const animate = () => {
    frame = 0;
    let changed = false;
    for (const item of letters) changed ||= item.surface.step(.016).needsFrame;
    if (changed) { render(); frame = requestAnimationFrame(animate); }
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(animate); };
  const end = (cancelled = false) => {
    if (!active) return;
    if (cancelled) active.surface.model.cancel(); else active.surface.model.release();
    active = null; pointerId = null; lastPoint = null; wake();
  };
  const onDown = event => {
    if (event.pointerType === 'touch' && active) return;
    const target = hit(event);
    if (!target) return;
    active = target.item; pointerId = event.pointerId; lastPoint = target.point;
    active.surface.model.begin([target.point.x, target.point.y, 0]);
    canvas.setPointerCapture?.(pointerId); wake();
  };
  const onMove = event => {
    if (!active || event.pointerId !== pointerId) return;
    const target = hit(event);
    if (!target || target.item !== active) return;
    const point = target.point;
    const distance = Math.hypot(point.x - lastPoint.x, point.y - lastPoint.y);
    active.surface.model.move([point.x, point.y, 0], Math.min(1, distance));
    lastPoint = point; wake();
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', () => end());
  canvas.addEventListener('pointercancel', () => end(true));
  canvas.addEventListener('lostpointercapture', () => end(true));
  window.addEventListener('blur', () => end(true));
  const restore = document.querySelector('[data-brand-restore]');
  const onRestore = () => {
    for (const item of letters) { item.surface.model.reset(); item.surface.step(0); }
    render();
  };
  restore?.addEventListener('click', onRestore);
  return () => {
    end(true); cancelAnimationFrame(frame); restore?.removeEventListener('click', onRestore);
    for (const item of letters) item.surface.dispose();
  };
}
