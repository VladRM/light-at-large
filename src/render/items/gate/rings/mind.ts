import * as THREE from 'three';
import { OVERCLOCK_STYLE } from '../../eraParams';
import type { RingBuild } from './types';

/**
 * Ch VIII (∞ Mind at Large) and the Palimpsest's other gates: sculpted superposition portals. A metallic bezel and
 * a fine outer wire, then the gate kind's own rings: the quantum-gravity gate, the speed gate, or the standard /
 * origin superposition gate.
 */
export function superpositionRings(b: RingBuild): void {
  const { item, era, col, ringTall, doorway } = b;
  // Ch VI (∞ Mind at Large): Sculpted Superposition Architectural Portals
  const isOrigin = item.gateKind === 'chapter_aperture';
  const isQGrav = item.gateKind === 'quantum_gravity_on' || item.gateKind === 'quantum_gravity_off';
  const isOverclock = item.gateKind === 'overclock';
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x0d1224,
    emissive: isOverclock ? OVERCLOCK_STYLE[era].bezelEmissive : 0x162c48,
    emissiveIntensity: 0.55,
    metalness: 0.84,
    roughness: 0.18
  });
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * (isOrigin ? 0.54 : 0.49), isOrigin ? 0.16 : 0.13, 10, 32),
    bezelMat
  );
  bezel.scale.set(0.78, 1.0, 1.0);
  doorway.add(bezel);
  const outerWire = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * (isOrigin ? 0.58 : 0.54), 0.018, 6, 64),
    new THREE.MeshBasicMaterial({ color: col })
  );
  outerWire.scale.x = 0.78;
  doorway.add(outerWire);

  if (isQGrav) quantumGravityRings(b);
  else if (isOverclock) overclockRings(b);
  else superpositionCore(b, isOrigin);
}

/** Quantum Gravity Superposition Gate: upper ∞ cosmic cyan arc + lower 1974 green arc + spinning prism. */
function quantumGravityRings({ item, ringTall, fieldMat, doorway, grp, spins }: RingBuild): void {
  // Quantum Gravity Superposition Gate: Upper ∞ Cosmic Cyan arc + Lower 1974 Green arc + spinning prism!
  const topArc = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * 0.43, 0.085, 10, 24, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x5ef2ff })
  );
  topArc.scale.set(0.78, 1.0, 1.0);
  const botArc = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * 0.43, 0.085, 10, 24, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x44ff77 })
  );
  botArc.rotation.z = Math.PI;
  botArc.scale.set(0.78, 1.0, 1.0);
  const equator = new THREE.Mesh(
    new THREE.BoxGeometry(ringTall * 0.72, 0.055, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  const spinSq = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * 0.34, 0.048, 6, 4),
    new THREE.MeshBasicMaterial({ color: 0xb8faff, transparent: true, opacity: 0.9 })
  );
  spinSq.scale.set(0.78, 1.0, 1.0);
  spins.push({ obj: spinSq, speed: item.gateKind === 'quantum_gravity_on' ? 1.8 : -1.5 });
  const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.41, 28), fieldMat);
  field.scale.set(0.78, 1.0, 1.0);
  doorway.add(topArc, botArc, equator, spinSq, field);

  // Camera-facing opposing gravity chevrons above doorway (↑ Cyan Cosmic Ceiling, ↓ Green 1974 Floor)
  const qGlyph = new THREE.Group();
  const upChev = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.32, 3),
    new THREE.MeshBasicMaterial({ color: 0x5ef2ff })
  );
  upChev.position.set(0, 0.22, 0);
  const dnChev = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.32, 3),
    new THREE.MeshBasicMaterial({ color: 0x44ff77 })
  );
  dnChev.rotation.z = Math.PI;
  dnChev.position.set(0, -0.22, 0);
  if (item.gateKind === 'quantum_gravity_off') {
    upChev.rotation.z = Math.PI;
    upChev.material.color.setHex(0xffcb76);
    dnChev.material.color.setHex(0xffcb76);
  }
  qGlyph.add(upChev, dnChev);
  qGlyph.position.set(0, ringTall * 0.5 + 0.55, 0.3);
  grp.add(qGlyph);
}

/** Overclock / Accelerando / Unbound speed gate: blazing outer ring + spinning 6-spoke velocity halo. */
function overclockRings({ era, ringTall, glowMat, fieldMat, doorway, grp, spins }: RingBuild): void {
  const outer = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.43, 0.09, 10, 32), glowMat);
  outer.scale.set(0.78, 1.0, 1.0);
  const turbine = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * 0.34, 0.055, 6, 6),
    new THREE.MeshBasicMaterial({ color: OVERCLOCK_STYLE[era].turbine })
  );
  turbine.scale.set(0.78, 1.0, 1.0);
  spins.push({ obj: turbine, speed: 3.2 });
  const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.41, 28), fieldMat);
  field.scale.set(0.78, 1.0, 1.0);
  doorway.add(outer, turbine, field);
  // Forward speed-chevrons above the Overclock portal
  const chevGrp = new THREE.Group();
  const cMat = new THREE.MeshBasicMaterial({ color: OVERCLOCK_STYLE[era].color });
  for (const ox of [-0.24, 0.0, 0.24]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 3), cMat);
    cone.rotation.z = -Math.PI / 2;
    cone.position.x = ox;
    chevGrp.add(cone);
  }
  chevGrp.position.set(0, ringTall * 0.5 + 0.48, 0.3);
  grp.add(chevGrp);
}

/** Standard & Origin Superposition Gate: 1974 green square + ∞ cosmic circle + spinning hex halo. */
function superpositionCore({ ringTall, glowMat, fieldMat, doorway, spins }: RingBuild, isOrigin: boolean): void {
  const sq = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * (isOrigin ? 0.52 : 0.47), isOrigin ? 0.11 : 0.08, 6, 4),
    new THREE.MeshBasicMaterial({ color: 0x44ff77 })
  );
  sq.rotation.z = Math.PI / 4;
  sq.scale.set(0.78, 1.0, 1.0);
  const circ = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * (isOrigin ? 0.43 : 0.39), isOrigin ? 0.09 : 0.072, 10, 32),
    glowMat
  );
  circ.scale.set(0.78, 1.0, 1.0);
  const innerHex = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * (isOrigin ? 0.31 : 0.29), 0.05, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0x80f8ff, transparent: true, opacity: 0.88 })
  );
  innerHex.scale.set(0.78, 1.0, 1.0);
  spins.push({ obj: innerHex, speed: isOrigin ? 1.6 : 1.25 });
  const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * (isOrigin ? 0.43 : 0.39), 28), fieldMat);
  field.scale.set(0.78, 1.0, 1.0);
  doorway.add(sq, circ, innerHex, field);
  if (isOrigin) {
    const coreDot = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.32),
      new THREE.MeshBasicMaterial({ color: 0x44ff77 })
    );
    doorway.add(coreDot);
  }
}
