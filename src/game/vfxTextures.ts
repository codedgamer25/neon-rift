import * as THREE from 'three';

export interface VfxTextureSet {
  slash: THREE.Texture;
  impact: THREE.Texture;
  ring: THREE.Texture;
  halo: THREE.Texture;
  dust: THREE.Texture;
  spark: THREE.Texture;
  trail: THREE.Texture;
}

let cachedSet: VfxTextureSet | null = null;

function configureVfxTexture(tex: THREE.Texture): THREE.Texture {
  // CRITICAL: flipY=false matches Godot top-left row-major atlas coordinates (row 0 = frames 0..cols-1).
  // Fragment shaders invert local cell V (`1.0 - vUv.y`) so +Y maps to the top of each frame.
  tex.flipY = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createTransparentFallback(): THREE.Texture {
  const data = new Uint8Array([0, 0, 0, 0]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  return configureVfxTexture(tex);
}

function loadVfxTexture(name: string, loader: THREE.TextureLoader | null): THREE.Texture {
  if (!loader) {
    return createTransparentFallback();
  }
  const tex = loader.load(`/assets/vfx/${name}.png`);
  return configureVfxTexture(tex);
}

/**
 * Returns a module-cached singleton set of hand-authored Blender VFX flipbook textures
 * shared by both `LocomotionFx` and `VfxPool`. Callers must NOT dispose these textures.
 */
export function getSharedVfxTextures(): VfxTextureSet {
  if (cachedSet) return cachedSet;

  const canLoadBrowserTextures =
    typeof document !== 'undefined' && typeof Image !== 'undefined';
  const loader = canLoadBrowserTextures ? new THREE.TextureLoader() : null;

  cachedSet = {
    slash: loadVfxTexture('slash_swoosh', loader),
    impact: loadVfxTexture('impact_star', loader),
    ring: loadVfxTexture('shock_ring', loader),
    halo: loadVfxTexture('halo_glint', loader),
    dust: loadVfxTexture('dust_puff', loader),
    spark: loadVfxTexture('spark_streak', loader),
    trail: loadVfxTexture('trail_streak', loader),
  };
  return cachedSet;
}
