import * as THREE from 'three';

function makePixelTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

export interface EraTextureSet {
  pcbTraceA: THREE.CanvasTexture;
  pcbTraceB: THREE.CanvasTexture;
  pcbFloor: THREE.CanvasTexture;
  polyPanel: THREE.CanvasTexture;
  corridorDeck: THREE.CanvasTexture;
}

let cached: EraTextureSet | null = null;

export function getEraTextures(): EraTextureSet {
  if (cached) return cached;

  // Ch II (1987 Macro-Microchip): Crisp etched copper/gold Trace A silicon block
  const pcbTraceA = makePixelTexture(32, 32, (ctx) => {
    ctx.fillStyle = '#113038';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#ffd24c'; // Crisp gold copper top trace rail
    ctx.fillRect(0, 0, 32, 3);
    ctx.fillStyle = '#1d4c56';
    ctx.fillRect(2, 4, 28, 25);
    ctx.fillStyle = '#0a1e24';
    ctx.fillRect(0, 29, 32, 3);
    // Clean microchip internal pin lines
    ctx.fillStyle = '#38c8b8';
    ctx.fillRect(6, 14, 20, 3);
    ctx.fillStyle = '#ffd24c';
    ctx.fillRect(5, 8, 3, 3);
    ctx.fillRect(24, 8, 3, 3);
    ctx.fillRect(5, 22, 3, 3);
    ctx.fillRect(24, 22, 3, 3);
  });

  // Ch II Parallel Trace B block (calm violet-plum silicon trace so Trace A vs B reads cleanly!)
  const pcbTraceB = makePixelTexture(32, 32, (ctx) => {
    ctx.fillStyle = '#2d1c58';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#d48cff';
    ctx.fillRect(0, 0, 32, 3);
    ctx.fillStyle = '#442a7c';
    ctx.fillRect(2, 4, 28, 25);
    ctx.fillStyle = '#1b1038';
    ctx.fillRect(0, 29, 32, 3);
    ctx.fillStyle = '#b488ff';
    ctx.fillRect(8, 14, 16, 3);
  });

  // Ch II Clean Emerald-Indigo Silicon Wafer Floor (calm, readable!)
  const pcbFloor = makePixelTexture(
    64,
    64,
    (ctx) => {
      ctx.fillStyle = '#0b1e24';
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = '#122e36';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillRect(32, 32, 32, 32);
      // Subtle etched gold bus trace lines
      ctx.fillStyle = '#1e4a44';
      ctx.fillRect(0, 15, 64, 2);
      ctx.fillRect(31, 0, 2, 64);
      ctx.fillStyle = '#4a4224';
      ctx.fillRect(29, 13, 6, 6);
    },
    180,
    5
  );

  // Ch III (1998 Minimalist 3D): Matte slate tech panel with crisp cyan edge
  const polyPanel = makePixelTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#221c4a';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#2c255e';
    ctx.fillRect(4, 9, 56, 50);
    ctx.fillStyle = '#00d8f0';
    ctx.fillRect(0, 0, 64, 5);
    ctx.fillStyle = '#161234';
    ctx.fillRect(10, 16, 44, 34);
    ctx.fillStyle = '#3878a8';
    ctx.fillRect(20, 31, 24, 4);
  });

  // Ch III Clean 3-Lane Vector Speedway Floor
  const corridorDeck = makePixelTexture(
    128,
    128,
    (ctx) => {
      ctx.fillStyle = '#0f1126';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#1e7898';
      ctx.fillRect(0, 4, 128, 3);
      ctx.fillRect(0, 42, 128, 2);
      ctx.fillRect(0, 84, 128, 2);
      ctx.fillRect(0, 121, 128, 3);
      ctx.fillStyle = '#191d3c';
      ctx.fillRect(0, 0, 4, 128);
      ctx.fillRect(64, 0, 4, 128);
      ctx.fillStyle = '#312b5e';
      for (const cy of [23, 63, 103]) {
        ctx.beginPath();
        ctx.moveTo(28, cy - 6);
        ctx.lineTo(42, cy);
        ctx.lineTo(28, cy + 6);
        ctx.lineTo(33, cy);
        ctx.closePath();
        ctx.fill();
      }
    },
    140,
    1
  );

  cached = { pcbTraceA, pcbTraceB, pcbFloor, polyPanel, corridorDeck };
  return cached;
}
