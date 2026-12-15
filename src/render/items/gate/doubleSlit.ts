import * as THREE from 'three';
import { quantumPanel } from '../quantumPanel';
import type { LevelItem } from '../../../core/types';
import { ERA_THEMES } from '../../theme';
import { itemLayout } from '../common';
import type { ItemBuildContext } from '../types';
import type { GateBuild } from './types';

// A level dotted trail enters the opening and divides into two wave strands.
// The plane only draws the filaments and their travelling highlights.
const flowFragment = /* glsl */ `
  varying vec2 vPoint;
  uniform vec3 uLight;
  uniform vec3 uWave;
  uniform float uTime;
  uniform float uFade;
  void main() {
    float x = vPoint.x;
    float split = smoothstep(0.0, 0.65, x);
    float wave = split * 0.29 * sin(3.2 * x);
    float d1 = abs(vPoint.y - wave);
    float d2 = abs(vPoint.y + wave);
    float d = min(d1, d2);
    float dots = smoothstep(0.15, 0.8, cos(12.0 * x - 5.0 * uTime));
    float phase = fract((x + 2.5) / 5.0 - uTime * 0.55) - 0.5;
    float pulse = exp(-96.0 * phase * phase);
    float edge = smoothstep(-2.5, -1.7, x) * (1.0 - smoothstep(1.45, 2.5, x));
    float width = 0.022 + 0.020 * pulse;
    float core = 1.0 - smoothstep(width, width + max(0.012, fwidth(d)), d);
    float glow = 0.16 * exp(-12.0 * d);
    float alpha = edge * mix(0.12 + 0.88 * dots, 1.0, split) * (0.50 + 0.50 * pulse);
    vec3 color = mix(uLight, uWave, split * smoothstep(-0.02, 0.02, d1 - d2));
    gl_FragColor = vec4(color, (core + glow) * alpha * uFade);
    #include <colorspace_fragment>
  }
`;

export function buildDoubleSlitGate(item: LevelItem, ctx: ItemBuildContext, col: number): GateBuild {
  const { cx, zPos } = itemLayout(item, ctx.era);
  const bottom = item.requireAperture ? item.y : 0;
  const radius = (item.requireAperture ? item.h : 6.2) / 2;
  const portal = { x: cx, y: bottom + radius, z: zPos, r: radius, rotY: -Math.PI * 0.2, sx: 0.92, color: col };
  const group = new THREE.Group();
  group.position.set(cx, 0, zPos);

  if (bottom > 0) {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(item.w, bottom, 0.84),
      ctx.era === 6 ? quantumPanel(item.w, bottom, col) : new THREE.MeshStandardMaterial({ color: 0x173442, roughness: 0.5, metalness: 0.35 })
    );
    base.position.y = bottom / 2;
    const lip = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.065, 0.86), new THREE.MeshBasicMaterial({ color: col }));
    lip.position.y = bottom - 0.0325;
    group.add(base, lip);
  }

  const doorway = new THREE.Group();
  doorway.position.y = portal.y;
  doorway.rotation.y = portal.rotY;
  group.add(doorway);

  // Taper both ends of each rim to leave the approach and exit visibly open.
  const crescent = new THREE.Shape();
  crescent.moveTo(-1, 0.30);
  crescent.bezierCurveTo(-0.89, 0.74, -0.45, 1, 0, 1);
  crescent.bezierCurveTo(0.45, 1, 0.89, 0.74, 1, 0.30);
  crescent.bezierCurveTo(0.72, 0.82, 0.34, 0.91, 0, 0.91);
  crescent.bezierCurveTo(-0.34, 0.91, -0.72, 0.82, -1, 0.30);
  const rimGeometry = new THREE.ExtrudeGeometry(crescent, { depth: 0.055, bevelEnabled: false });
  const rimLight = new THREE.MeshBasicMaterial({ color: col });
  const echoLight = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.34, depthWrite: false });
  for (const rotation of [0, Math.PI]) {
    const rim = new THREE.Mesh(rimGeometry, rimLight);
    rim.scale.set(radius * portal.sx, radius, radius);
    rim.rotation.z = rotation;
    const echo = new THREE.Mesh(rimGeometry, echoLight);
    echo.scale.copy(rim.scale).multiplyScalar(0.89);
    echo.rotation.z = rotation;
    echo.position.z = -0.18;
    doorway.add(rim, echo);
  }

  const wave = ERA_THEMES[ctx.era].wave;
  const flow = new THREE.ShaderMaterial({
    uniforms: {
      uLight: { value: new THREE.Color(col) },
      uWave: { value: new THREE.Color(wave.primary === col ? wave.secondary : wave.primary) },
      uTime: { value: 0 },
      uFade: { value: 1 }
    },
    vertexShader: `
      varying vec2 vPoint;
      void main() {
        vPoint = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: flowFragment,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.7), flow);
  trail.position.set(0, portal.y, -0.25);
  group.add(trail);
  return { mesh: group, portal, doorways: [doorway], pedestalGlass: [], spins: [], slitFlow: flow };
}
