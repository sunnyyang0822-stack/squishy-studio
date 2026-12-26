// The same camera ray that produced the accepted press, against this frame's
// deformed core and rendered shell. This measures visibility at one point,
// never contact area, and a falling wax chip may still cover the point.
export function contactExposure(raycaster, core, shell, material) {
  if (!shell?.visible || !core.visible) return null;
  const surface = raycaster.intersectObject(core, false)[0];
  if (!surface) return null;
  // Dynamic shell geometry doesn't update THREE's cached picking sphere.
  for (const child of shell.children) if (child.isMesh) child.geometry.computeBoundingSphere();
  const hit = raycaster.intersectObject(shell, true).find(h => h.object.visible);
  if (!hit || hit.distance > surface.distance + 1e-6) return true;
  if (Math.abs(hit.distance - surface.distance) <= 1e-6) return null;
  if (material === 'wax') return false;
  // A polish triangle can be perforated by fragment-shader discard. Only
  // claim coverage below the shader's minimum strength, never infer a hole
  // from damage or from the CPU approximation of its GPU noise field.
  const damage = hit.object.geometry.attributes.polishDamage;
  const { face, barycoord: w } = hit;
  if (material !== 'polish' || !damage || !face || !w) return null;
  const strength = damage.getX(face.a) * w.x + damage.getX(face.b) * w.y + damage.getX(face.c) * w.z;
  return strength < .025 - 1e-6 ? false : null;
}
