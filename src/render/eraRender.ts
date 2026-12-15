import type { EraId } from '../core/types';

/**
 * Per-era (skin) render infrastructure: how the post pipeline sizes its targets and glow, which sky the world uses,
 * how the sky clock behaves under reduced motion, and a few per-era tints. `theme.ts` holds the palette and mood;
 * this holds the plumbing. The per-era drawing code itself lives in the shaders and environments.
 * `Record<EraId, EraRender>` makes a missing era a compile error.
 */

/** Era ids by the composite look they get (the stable ids of `CAMPAIGN`; Ch V is 7, Ch VII is 0). */
export const ERA = {
  /** Ch VII The Afterimage. */
  afterimage: 0,
  /** Ch I The Pinhole: 1974 CRT. */
  crt: 1,
  /** Ch II Duality: 1987 chip raster. */
  chip: 2,
  /** Ch III The Interface: 1998 3dfx. */
  voodoo: 3,
  /** Ch IV The Retina: 2024. */
  retina: 4,
  /** Ch VI The Veil: 2038 cosmos. */
  cosmos: 5,
  /** Ch VIII Mind at Large. */
  mind: 6,
  /** Ch V The Palimpsest. */
  palimpsest: 7
} as const satisfies Record<string, EraId>;

/**
 * How PostPipeline renders the world for this era: 'crt' at 2x CRT_GRID (glow at 1x), 'chip' at exactly CHIP_GRID
 * (nearest filtering, the hero drawn at canvas size over it), 'full' at canvas size.
 */
export type RenderTargetMode = 'crt' | 'chip' | 'full';

/** Which sky the world draws: Afterimage's two-pass backdrop, the shared sky with SkySoftPass, or the shared sky alone. */
export type SkyKind = 'afterimage' | 'soft' | 'plain';

/** sampleGlow parameters: radius (canvas px), luma threshold and radius gain per unit of bass. */
export interface GlowParams {
  readonly radius: number;
  readonly threshold: number;
  readonly bassGain: number;
}

/** The shared sky's clock (`uTime`) and, under reduced motion, what it freezes to. */
export interface SkyClock {
  /** 'music': the beat-locked music clock (FrameContext.musicTime); 'time': the real animation clock. */
  readonly source: 'time' | 'music';
  /** Reduced motion: `uTime` is held at this value (null = the clock keeps running). */
  readonly reducedTime: number | null;
  /** Reduced motion: `uBass` becomes base + bass * gain (null = the live bass). */
  readonly reducedBass: { readonly base: number; readonly gain: number } | null;
}

export interface EraRender {
  readonly target: RenderTargetMode;
  /** Glow pass parameters; null = no glow pass (era 2). */
  readonly glow: GlowParams | null;
  readonly sky: SkyKind;
  readonly skyClock: SkyClock;
  /** Base tint of the hero's photon body (and of the era's incarnation in the finale's cathedral). */
  readonly photonTint: number;
  /** Colour of the hero's particle trail; null = no trail (era 1). */
  readonly trailColor: number | null;
}

/** The 1974 CRT's phosphor grid (shade1974CRT `pix`): era 1 renders the world at 2x it and its glow at 1x. */
export const CRT_GRID = [360, 202] as const;
/** The 1987 chip raster (shade1987Chip `pix`): era 2 renders the world at exactly this size, one texel per cell. */
export const CHIP_GRID = [640, 360] as const;

const LIVE_CLOCK: SkyClock = { source: 'time', reducedTime: null, reducedBass: null };

export const ERA_RENDER: Record<EraId, EraRender> = {
  0: {
    target: 'full',
    glow: { radius: 4.0, threshold: 0.5, bassGain: 0 },
    sky: 'afterimage',
    skyClock: LIVE_CLOCK,
    photonTint: 0x57ffef,
    trailColor: 0x8fffea
  },
  1: {
    target: 'crt',
    glow: { radius: 3.0, threshold: 0.25, bassGain: 0 },
    sky: 'plain',
    skyClock: LIVE_CLOCK,
    photonTint: 0x55ff85,
    // Zero decorative particles in stark 1974 1-bit CRT!
    trailColor: null
  },
  2: {
    target: 'chip',
    glow: null,
    sky: 'plain',
    skyClock: LIVE_CLOCK,
    photonTint: 0xffae24,
    trailColor: 0xffd24c
  },
  3: {
    target: 'full',
    glow: { radius: 3.2, threshold: 0.52, bassGain: 1.6 },
    sky: 'plain',
    skyClock: LIVE_CLOCK,
    photonTint: 0x51caff,
    trailColor: 0x00e5ff
  },
  4: {
    target: 'full',
    glow: { radius: 4.5, threshold: 0.42, bassGain: 3.5 },
    sky: 'plain',
    // Still haze / shafts / strands at a fixed pleasant phase; the bass glow is only a faint lift.
    skyClock: { source: 'time', reducedTime: 11.5, reducedBass: { base: 0.3, gain: 0.1 } },
    photonTint: 0xffc15c,
    trailColor: 0xffb84d
  },
  5: {
    target: 'full',
    glow: { radius: 5.2, threshold: 0.42, bassGain: 4.0 },
    // Soft layers only once the Veil shows (SceneManager checks the reveal).
    sky: 'soft',
    skyClock: LIVE_CLOCK,
    photonTint: 0x72eaff,
    trailColor: 0x5ef2ff
  },
  6: {
    target: 'full',
    glow: { radius: 2.8, threshold: 0.48, bassGain: 0 },
    sky: 'soft',
    skyClock: { source: 'music', reducedTime: 0, reducedBass: { base: 0, gain: 0 } },
    photonTint: 0x58edff,
    trailColor: 0xffffff
  },
  7: {
    target: 'full',
    glow: { radius: 5.0, threshold: 0.41, bassGain: 1.5 },
    sky: 'plain',
    skyClock: { source: 'time', reducedTime: 0, reducedBass: null },
    photonTint: 0xffd27a,
    trailColor: 0xffdb94
  }
};

/** Every era id, ascending. */
export const ERA_IDS: readonly EraId[] = (Object.keys(ERA_RENDER).map(Number) as EraId[]).sort((a, b) => a - b);

/**
 * Startup check for code that branches on era ids outside the type system (GLSL if/else chains on `uEra`): `order`
 * must list every EraId exactly once, ascending by one from 0, so each `uEra < N.5` threshold separates exactly one
 * era from the next. Throws (at module load) when an era is added without a branch of its own.
 */
export function assertEraChain<const T extends readonly EraId[]>(
  // Compile time as well: a list missing an EraId does not type-check (the error names the missing era).
  order: T & ([Exclude<EraId, T[number]>] extends [never] ? unknown : { readonly missingEra: Exclude<EraId, T[number]> }),
  where: string
): void {
  const ok = order.length === ERA_IDS.length && order.every((id, i) => id === i && ERA_IDS[i] === id);
  if (!ok) throw new Error(`${where}: era branches [${order.join(', ')}] do not cover the eras [${ERA_IDS.join(', ')}]`);
}
