import * as THREE from 'three';
import { WHITE } from '../../theme';
import type { SubstrateSkin } from './types';

/** Ch I (1974 CRT): flat phosphor-white slabs, reality-masked ones included. */
export const CRT_SUBSTRATE: SubstrateSkin = {
  body: () => new THREE.MeshBasicMaterial({ color: WHITE })
};
