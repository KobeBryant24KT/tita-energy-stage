import * as THREE from 'three';

export interface ProceduralTextureSet {
  stoneAlbedo: THREE.CanvasTexture;
  stoneRoughness: THREE.CanvasTexture;
  tileTopAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  sparkleParticle: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates crisp procedural textures in memory (zero external network requests).
 */
export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Travertine / limestone grain albedo
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 256;
  stoneCanvas.height = 256;
  const sCtx = stoneCanvas.getContext('2d')!;
  sCtx.fillStyle = '#f5f1eb';
  sCtx.fillRect(0, 0, 256, 256);

  // Subtle horizontal sedimentary striations + mineral speckles
  for (let y = 0; y < 256; y += 2) {
    const shade = 236 + Math.floor(Math.sin(y * 0.14) * 7 + (Math.random() - 0.5) * 8);
    sCtx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
    sCtx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 1 + Math.random() * 3;
    const alpha = 0.04 + Math.random() * 0.06;
    sCtx.fillStyle = Math.random() > 0.5 ? `rgba(120,100,82,${alpha})` : `rgba(255,252,248,${alpha})`;
    sCtx.fillRect(x, y, w, 1.5);
  }

  const stoneAlbedo = new THREE.CanvasTexture(stoneCanvas);
  stoneAlbedo.colorSpace = THREE.SRGBColorSpace;
  stoneAlbedo.wrapS = THREE.RepeatWrapping;
  stoneAlbedo.wrapT = THREE.RepeatWrapping;
  stoneAlbedo.anisotropy = maxAnisotropy;

  // 2. Linear roughness variation map
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 128;
  roughCanvas.height = 128;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 600; i++) {
    const v = 175 + Math.floor(Math.random() * 60);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.fillRect(Math.random() * 128, Math.random() * 128, 3, 2);
  }
  const stoneRoughness = new THREE.CanvasTexture(roughCanvas);
  stoneRoughness.colorSpace = THREE.NoColorSpace;
  stoneRoughness.wrapS = THREE.RepeatWrapping;
  stoneRoughness.wrapT = THREE.RepeatWrapping;
  stoneRoughness.anisotropy = maxAnisotropy;

  // 3. Architectural inlaid tile top texture (subtle stone border + hairline geometry)
  const topCanvas = document.createElement('canvas');
  topCanvas.width = 256;
  topCanvas.height = 256;
  const tCtx = topCanvas.getContext('2d')!;
  tCtx.drawImage(stoneCanvas, 0, 0);

  // Subtle inlaid square framing
  tCtx.strokeStyle = 'rgba(130, 110, 92, 0.24)';
  tCtx.lineWidth = 4;
  tCtx.strokeRect(18, 18, 220, 220);
  tCtx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  tCtx.lineWidth = 2;
  tCtx.strokeRect(22, 22, 212, 212);

  // Center tiny compass diamond motif
  tCtx.save();
  tCtx.translate(128, 128);
  tCtx.rotate(Math.PI / 4);
  tCtx.strokeStyle = 'rgba(150, 125, 98, 0.22)';
  tCtx.lineWidth = 2.5;
  tCtx.strokeRect(-14, -14, 28, 28);
  tCtx.restore();

  const tileTopAlbedo = new THREE.CanvasTexture(topCanvas);
  tileTopAlbedo.colorSpace = THREE.SRGBColorSpace;
  tileTopAlbedo.anisotropy = maxAnisotropy;

  // 4. Soft radial contact shadow
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(28, 24, 34, 0.58)');
  grad.addColorStop(0.55, 'rgba(28, 24, 34, 0.22)');
  grad.addColorStop(1, 'rgba(28, 24, 34, 0.0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 5. Soft glowing mote particle texture
  const spCanvas = document.createElement('canvas');
  spCanvas.width = 64;
  spCanvas.height = 64;
  const spCtx = spCanvas.getContext('2d')!;
  const spGrad = spCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
  spGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  spGrad.addColorStop(0.35, 'rgba(255, 236, 188, 0.75)');
  spGrad.addColorStop(1, 'rgba(255, 220, 150, 0)');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 64, 64);
  const sparkleParticle = new THREE.CanvasTexture(spCanvas);
  sparkleParticle.colorSpace = THREE.SRGBColorSpace;

  return {
    stoneAlbedo,
    stoneRoughness,
    tileTopAlbedo,
    contactShadow,
    sparkleParticle,
    dispose: () => {
      stoneAlbedo.dispose();
      stoneRoughness.dispose();
      tileTopAlbedo.dispose();
      contactShadow.dispose();
      sparkleParticle.dispose();
    },
  };
}
