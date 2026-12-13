import * as THREE from 'three';
import type { LevelItem } from '../../core/types';
import { itemLayout } from './common';
import type { BuiltItem, CueFx, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

function buildTwinCue(item: LevelItem & { kind: 'twin_cue' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, zPos } = itemLayout(item, ctx.era);
  // Ch IV Lead-mode cue: a small hollow white-gold beat diamond on the twin's plane (just under the glass) that
  // flashes as the twin jumps. Hollow + lead colour so it never reads as a (solid magenta) twin hazard.
  const grp = new THREE.Group();
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.5, depthWrite: false });
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.035, 1.4), lineMat);
  line.position.y = -0.03;
  const glyphMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.6, depthWrite: false });
  const glyph = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.058, 5, 4), glyphMat);
  glyph.position.set(0.25, 0.66, 0.62);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffd0dc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const ring = new THREE.Mesh(ctx.pulseRingGeom, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.04;
  ring.visible = false;
  grp.add(line, glyph, ring);
  const cueFx: CueFx = { glyph, glyphMat, lineMat, ring, ringMat, wasTriggered: false, flashStart: null };
  grp.position.set(cx, 0, zPos);
  return { mesh: grp, cue: cueFx };
}

/** Ch IV twin_cue: subtle mark on the twin's plane; flashes when the hero crosses it in Lead mode. */
function updateCue(v: ItemVisual, ctx: ItemFrameContext): void {
  const { hero, time, fade } = ctx;
  const c = v.cue!;
  const it = v.item;
  const lead = hero.mirrorActive && hero.twinDelayBeats !== 0 && !hero.waveForm;
  const trig = Boolean(it.triggered);
  if (trig && !c.wasTriggered && lead && Math.abs(it.x - hero.x) < 2) c.flashStart = time;
  c.wasTriggered = trig;

  let flash = 0;
  let f = 1;
  if (c.flashStart !== null) {
    f = (time - c.flashStart) / 0.5;
    if (f >= 1) c.flashStart = null;
    else flash = 1 - f;
  }
  const base = (lead ? 0.75 : hero.mirrorActive ? 0.35 : 0.18) * (trig && flash === 0 ? 0.35 : 1);
  c.glyphMat.opacity = Math.min(1, base + flash) * fade;
  c.glyphMat.color.setHex(flash > 0.3 ? 0xffffff : 0xffc543);
  c.lineMat.opacity = Math.min(1, base * 0.7 + flash * 0.6) * fade;
  c.glyph.scale.setScalar(1 + 0.9 * flash);
  c.ring.visible = flash > 0;
  if (flash > 0) {
    c.ring.scale.setScalar(0.3 + 2.0 * f);
    c.ringMat.opacity = 0.8 * flash * fade;
  }
}

export const twinCue: ItemVisualModule<'twin_cue'> = { build: buildTwinCue, update: updateCue };
