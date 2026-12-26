// Adapt the shared deformation factories to a text mesh. Only front-facing vertices move.
export function createLetterSurface(letter, feel, reducedMotion) {
  const geometry = letter.geometry;
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const rest = position.array.slice();
  const positions = rest.slice();
  const count = positions.length / 3;
  geometry.computeBoundingBox();
  const thickness = Math.max(.05, geometry.boundingBox.max.z - geometry.boundingBox.min.z);
  const directions = new Float32Array(positions.length), radii = new Float32Array(count);
  const cellSize = .12, cells = new Map(), active = [];
  const key = (x, y) => `${Math.floor(x / cellSize)},${Math.floor(y / cellSize)}`;
  for (let i = 0; i < count; i++) {
    const j = i * 3;
    radii[i] = thickness * .72;
    if (normal.array[j + 2] > .45) {
      directions[j + 2] = 1; active.push(i);
      const cell = key(rest[j], rest[j + 1]);
      const list = cells.get(cell) || []; list.push(i); cells.set(cell, list);
    }
  }
  const surfaceGeometry = {
    directions, radii,
    neighborhood([x, y], radius) {
      const hits = [], cx = Math.floor(x / cellSize), cy = Math.floor(y / cellSize), span = Math.ceil(radius / cellSize);
      for (let dx = -span; dx <= span; dx++) for (let dy = -span; dy <= span; dy++) {
        for (const i of cells.get(`${cx + dx},${cy + dy}`) || []) {
          const j = i * 3, distance = Math.hypot(rest[j] - x, rest[j + 1] - y);
          if (distance < radius) hits.push([i, distance]);
        }
      }
      return hits;
    },
    path(a, b, step) {
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
      return Array.from({ length: n }, (_, i) => a.map((v, k) => v + (b[k] - v) * (i + 1) / n));
    },
  };
  const model = feel.createDeformation(positions, directions, { surfaceGeometry, reducedMotion });
  function apply() {
    for (const i of active) position.array[i * 3 + 2] = positions[i * 3 + 2];
    position.needsUpdate = true; geometry.computeBoundingSphere();
  }
  return { model, step(dt) { const result = model.step(dt); if (result.changed) apply(); return result; }, dispose() { position.array.set(rest); position.needsUpdate = true; geometry.computeBoundingSphere(); } };
}
