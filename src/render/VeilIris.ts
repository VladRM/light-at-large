import * as THREE from 'three';

/**
 * THE VEIL (Huxley's Reducing Valve / Kastrup's Dissociative Boundary)
 * Chapter V's monumental rotating Concentric Geometric Iris.
 * Not an evil monster — a serene, immense threshold of 3 nested membranes
 * that visibly crack, expand, and dissolve into stardust as you clear each phase!
 */
export class VeilIris {
  public group: THREE.Group;
  private outerMembrane: THREE.Mesh;
  private midMembrane: THREE.Mesh;
  private innerMembrane: THREE.Mesh;
  private coreLight: THREE.Mesh;
  private outerFade = 1;
  private midFade = 1;
  private innerFade = 1;

  constructor() {
    this.group = new THREE.Group();

    this.outerMembrane = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.16, 6, 6), // Hexagonal outer Reducing Valve
      new THREE.MeshBasicMaterial({
        color: 0xff5ca8,
        transparent: true,
        opacity: 0.72
      })
    );
    this.midMembrane = new THREE.Mesh(
      new THREE.TorusGeometry(4.9, 0.14, 6, 8), // Octagonal middle boundary
      new THREE.MeshBasicMaterial({
        color: 0x7b78ff,
        transparent: true,
        opacity: 0.78
      })
    );
    this.innerMembrane = new THREE.Mesh(
      new THREE.TorusGeometry(3.1, 0.14, 8, 24), // Inner radiant aperture
      new THREE.MeshBasicMaterial({
        color: 0x5ef2ff,
        transparent: true,
        opacity: 0.9
      })
    );
    this.coreLight = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.45, 0),
      new THREE.MeshBasicMaterial({
        color: 0xfff5d6,
        wireframe: true,
        transparent: true,
        opacity: 0.85
      })
    );

    this.group.add(this.outerMembrane, this.midMembrane, this.innerMembrane, this.coreLight);
    this.group.visible = false;
  }

  public update(
    dt: number,
    time: number,
    heroX: number,
    bass: number,
    membranesLeft: number,
    visible: boolean
  ): void {
    this.group.visible = visible;
    if (!visible) return;

    this.group.position.set(heroX + 12.5, 5.4 + Math.sin(time * 1.1) * 0.4, -11.5);

    const targetOuter = membranesLeft >= 3 ? 1 : 0;
    const targetMid = membranesLeft >= 2 ? 1 : 0;
    const targetInner = membranesLeft >= 1 ? 1 : 0;

    this.outerFade += (targetOuter - this.outerFade) * Math.min(1, dt * 3.5);
    this.midFade += (targetMid - this.midFade) * Math.min(1, dt * 3.5);
    this.innerFade += (targetInner - this.innerFade) * Math.min(1, dt * 3.5);

    this.outerMembrane.rotation.z = time * 0.35;
    this.outerMembrane.scale.setScalar(1.0 + (1 - this.outerFade) * 0.9 + bass * 0.08);
    (this.outerMembrane.material as THREE.MeshBasicMaterial).opacity = this.outerFade * 0.72;

    this.midMembrane.rotation.z = -time * 0.55;
    this.midMembrane.scale.setScalar(1.0 + (1 - this.midFade) * 0.8 + bass * 0.1);
    (this.midMembrane.material as THREE.MeshBasicMaterial).opacity = this.midFade * 0.78;

    this.innerMembrane.rotation.z = time * 0.85;
    this.innerMembrane.scale.setScalar(1.0 + (1 - this.innerFade) * 0.7 + bass * 0.12);
    (this.innerMembrane.material as THREE.MeshBasicMaterial).opacity = this.innerFade * 0.9;

    this.coreLight.rotation.y = time * 0.9;
    this.coreLight.rotation.x = time * 0.5;
    this.coreLight.scale.setScalar(1.0 + bass * 0.35 + (3 - membranesLeft) * 0.25);
  }
}
