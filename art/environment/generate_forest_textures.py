"""Generate seamless 512x512 PBR texture sets for the Ancient Forest Clearing.

Run headless via Blender 4.x (uses bundled numpy):
    blender -b --factory-startup --python art/environment/generate_forest_textures.py -- <out_dir>
"""

import os
import sys
import numpy as np
import bpy

SIZE = 512
TAU = 2.0 * np.pi

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT_DIR = os.path.abspath(argv[0] if len(argv) > 0 else "/tmp/forest_tex")
os.makedirs(OUT_DIR, exist_ok=True)


def _hash2(ix, iy, seed):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + int(seed) * 1442695041)
    n = (n ^ (n >> 13)) * 1274126177
    n = n ^ (n >> 16)
    return (n & 0xFFFFFF).astype(np.float32) / float(0x1000000)


def tile_noise(res, fx, fy=None, seed=0):
    fy = fx if fy is None else fy
    xs = np.linspace(0.0, float(fx), res, endpoint=False, dtype=np.float32)
    ys = np.linspace(0.0, float(fy), res, endpoint=False, dtype=np.float32)
    gx, gy = np.meshgrid(xs, ys)
    ix = np.floor(gx).astype(np.int32)
    iy = np.floor(gy).astype(np.int32)
    tx = gx - ix
    ty = gy - iy
    ux = tx * tx * (3.0 - 2.0 * tx)
    uy = ty * ty * (3.0 - 2.0 * ty)
    a = _hash2(ix % fx, iy % fy, seed)
    b = _hash2((ix + 1) % fx, iy % fy, seed)
    c = _hash2(ix % fx, (iy + 1) % fy, seed)
    d = _hash2((ix + 1) % fx, (iy + 1) % fy, seed)
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy


def fbm(res, base_fx=4, base_fy=None, octaves=4, seed=1, gain=0.5):
    base_fy = base_fx if base_fy is None else base_fy
    total = np.zeros((res, res), dtype=np.float32)
    amp = 1.0
    norm = 0.0
    fx, fy = base_fx, base_fy
    for o in range(octaves):
        total += amp * tile_noise(res, min(res // 2, fx), min(res // 2, fy), seed + o * 29)
        norm += amp
        amp *= gain
        fx *= 2
        fy *= 2
    return total / max(norm, 1e-6)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / max(e1 - e0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def mix_rgb(a, b, t):
    t = np.clip(t, 0.0, 1.0)[..., None]
    return a * (1.0 - t) + b * t


def height_to_normal(height, strength=3.0):
    l = np.roll(height, 1, axis=1)
    r = np.roll(height, -1, axis=1)
    d = np.roll(height, 1, axis=0)
    u = np.roll(height, -1, axis=0)
    tl = np.roll(d, 1, axis=1)
    tr = np.roll(d, -1, axis=1)
    bl = np.roll(u, 1, axis=1)
    br = np.roll(u, -1, axis=1)
    dx = ((tr + 2.0 * r + br) - (tl + 2.0 * l + bl)) * strength
    dy = ((bl + 2.0 * u + br) - (tl + 2.0 * d + tr)) * strength
    nx, ny, nz = -dx, -dy, np.ones_like(height)
    inv_len = 1.0 / np.maximum(np.sqrt(nx * nx + ny * ny + nz * nz), 1e-6)
    return np.clip(np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=-1), 0, 1).astype(np.float32)


def save_png(path, rgb, colorspace="sRGB"):
    h, w, _ = rgb.shape
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[..., :3] = np.clip(rgb, 0.0, 1.0)
    img = bpy.data.images.new("_tmp_f", width=w, height=h, alpha=False, float_buffer=False)
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)
    print(f"[ftex] {os.path.basename(path)}")


def save_gray(path, arr):
    save_png(path, np.repeat(np.clip(arr, 0, 1)[..., None], 3, axis=-1), "Non-Color")


def coords():
    xs = np.linspace(0.0, 1.0, SIZE, endpoint=False, dtype=np.float32)
    ys = np.linspace(0.0, 1.0, SIZE, endpoint=False, dtype=np.float32)
    return np.meshgrid(xs, ys)


def gen_bark():
    u, v = coords()
    n_ridge = fbm(SIZE, 10, 2, 4, seed=11)
    n_moss = fbm(SIZE, 4, 4, 4, seed=17)
    n_fine = fbm(SIZE, 16, 8, 3, seed=23)
    furrow = 0.5 + 0.5 * np.sin((u * 14.0 + n_ridge * 1.4) * TAU)
    height = np.clip(0.55 * furrow + 0.30 * n_ridge + 0.15 * n_fine, 0.0, 1.0)

    dark_bark = np.array([0.14, 0.085, 0.06], dtype=np.float32)
    warm_cedar = np.array([0.31, 0.16, 0.10], dtype=np.float32)
    moss = np.array([0.16, 0.28, 0.13], dtype=np.float32)
    col = mix_rgb(dark_bark, warm_cedar, smoothstep(0.2, 0.85, furrow) * 0.78 + n_fine * 0.22)
    moss_m = smoothstep(0.60, 0.84, n_moss) * (1.0 - furrow * 0.5)
    col = mix_rgb(col, moss, moss_m * 0.72)
    rough = np.clip(0.86 - 0.12 * furrow + 0.08 * moss_m, 0.65, 0.96)

    p = os.path.join(OUT_DIR, "T_Forest_Bark")
    save_png(p + "_BaseColor.png", col, "sRGB")
    save_png(p + "_Normal.png", height_to_normal(height, 4.2), "Non-Color")
    save_gray(p + "_Roughness.png", rough)


def gen_pine_foliage():
    n_macro = fbm(SIZE, 4, 4, 4, seed=31)
    n_tuft = fbm(SIZE, 14, 14, 4, seed=41)
    n_tip = fbm(SIZE, 28, 28, 3, seed=53)

    deep_pine = np.array([0.055, 0.16, 0.095], dtype=np.float32)
    emerald = np.array([0.12, 0.34, 0.16], dtype=np.float32)
    jade_sun = np.array([0.30, 0.52, 0.22], dtype=np.float32)

    tuft = smoothstep(0.25, 0.78, n_tuft * 0.65 + n_tip * 0.35)
    sun = smoothstep(0.58, 0.88, n_macro * 0.55 + n_tip * 0.45)
    col = mix_rgb(deep_pine, emerald, tuft)
    col = mix_rgb(col, jade_sun, sun * 0.78)
    height = np.clip(0.4 * n_macro + 0.4 * n_tuft + 0.2 * n_tip, 0.0, 1.0)
    rough = np.clip(0.76 - 0.18 * tuft - 0.10 * sun, 0.46, 0.90)

    p = os.path.join(OUT_DIR, "T_Forest_PineFoliage")
    save_png(p + "_BaseColor.png", col, "sRGB")
    save_png(p + "_Normal.png", height_to_normal(height, 3.2), "Non-Color")
    save_gray(p + "_Roughness.png", rough)


def gen_blossom_foliage():
    n_macro = fbm(SIZE, 4, 4, 4, seed=61)
    n_petal = fbm(SIZE, 16, 16, 4, seed=71)
    n_tip = fbm(SIZE, 32, 32, 3, seed=83)

    deep_rose = np.array([0.56, 0.20, 0.30], dtype=np.float32)
    sakura = np.array([0.95, 0.58, 0.67], dtype=np.float32)
    golden_peach = np.array([1.0, 0.82, 0.64], dtype=np.float32)

    bright = smoothstep(0.26, 0.78, n_petal * 0.65 + n_tip * 0.35)
    warm = smoothstep(0.62, 0.90, n_macro * 0.55 + n_tip * 0.45)
    col = mix_rgb(deep_rose, sakura, bright)
    col = mix_rgb(col, golden_peach, warm * 0.76)
    emis = golden_peach * (warm * 0.22)[..., None]
    height = np.clip(0.35 * n_macro + 0.45 * n_petal + 0.20 * n_tip, 0.0, 1.0)
    rough = np.clip(0.68 - 0.16 * bright, 0.48, 0.86)

    p = os.path.join(OUT_DIR, "T_Forest_BlossomFoliage")
    save_png(p + "_BaseColor.png", col, "sRGB")
    save_png(p + "_Normal.png", height_to_normal(height, 2.8), "Non-Color")
    save_gray(p + "_Roughness.png", rough)
    save_png(p + "_Emissive.png", emis, "sRGB")


def gen_moss_stone():
    u, v = coords()
    n_macro = fbm(SIZE, 4, 4, 4, seed=97)
    n_micro = fbm(SIZE, 16, 16, 4, seed=103)
    n_moss = fbm(SIZE, 5, 5, 4, seed=109)

    course = smoothstep(0.015, 0.04, np.minimum(np.mod(v * 3.0, 1.0), 1.0 - np.mod(v * 3.0, 1.0)))
    crack_f = np.abs(fbm(SIZE, 6, 6, 4, seed=127) - 0.5)
    crack = (1.0 - smoothstep(0.006, 0.024, crack_f)) * 0.65
    # Subtle warm rune glyph trim band near upper third
    band = smoothstep(0.68, 0.70, v) * (1.0 - smoothstep(0.76, 0.78, v))
    gu = np.mod(u * 8.0, 1.0)
    glyph = (((np.abs(gu - 0.5) < 0.28) & (np.abs(v - 0.73) < 0.014))
             | ((np.abs(gu - 0.5) < 0.09) & (np.abs(v - 0.73) < 0.032))).astype(np.float32) * band
    rune = glyph * smoothstep(0.32, 0.62, n_macro + 0.1)

    height = np.clip((0.55 + 0.25 * n_macro + 0.20 * n_micro) * (0.65 + 0.35 * course) - crack * 0.25 - rune * 0.12, 0, 1)

    granite_d = np.array([0.24, 0.25, 0.26], dtype=np.float32)
    granite_l = np.array([0.46, 0.45, 0.42], dtype=np.float32)
    moss = np.array([0.15, 0.32, 0.13], dtype=np.float32)
    gold = np.array([1.0, 0.78, 0.36], dtype=np.float32)

    col = mix_rgb(granite_d, granite_l, 0.55 * n_macro + 0.45 * n_micro)
    col *= (0.72 + 0.28 * course - crack * 0.35)[..., None]
    moss_mask = smoothstep(0.52, 0.78, n_moss) * 0.85 + (1.0 - course) * 0.45
    col = mix_rgb(col, moss, np.clip(moss_mask, 0.0, 0.86))
    col = mix_rgb(col, gold * 0.85, rune * 0.8)
    emis = gold * (rune * 0.75)[..., None]
    rough = np.clip(0.80 - 0.14 * n_micro + 0.10 * moss_mask - 0.30 * rune, 0.36, 0.94)

    p = os.path.join(OUT_DIR, "T_Forest_MossStone")
    save_png(p + "_BaseColor.png", col, "sRGB")
    save_png(p + "_Normal.png", height_to_normal(height, 4.0), "Non-Color")
    save_gray(p + "_Roughness.png", rough)
    save_png(p + "_Emissive.png", emis, "sRGB")


def gen_lantern():
    u, v = coords()
    n_paper = fbm(SIZE, 10, 10, 4, seed=139)
    gu = np.mod(u * 3.0, 1.0)
    gv = np.mod(v * 3.0, 1.0)
    pane = smoothstep(0.06, 0.10, np.minimum(gu, 1.0 - gu)) * smoothstep(0.06, 0.10, np.minimum(gv, 1.0 - gv))
    dist_c = np.sqrt((u - 0.5) ** 2 + (v - 0.48) ** 2)
    glow = np.clip(1.15 - dist_c * 1.1, 0.38, 1.0)
    warm = np.array([1.0, 0.86, 0.56], dtype=np.float32)
    amber = np.array([0.96, 0.58, 0.22], dtype=np.float32)
    frame = np.array([0.08, 0.06, 0.05], dtype=np.float32)
    pcol = mix_rgb(amber, warm, glow * 0.72 + n_paper * 0.28)
    col = mix_rgb(frame, pcol, pane)
    emis = pcol * (pane * (0.65 + 0.55 * glow))[..., None]
    height = 0.72 * (1.0 - pane) + 0.25 * n_paper * pane
    rough = np.clip(0.84 * pane + 0.54 * (1.0 - pane), 0.42, 0.92)

    p = os.path.join(OUT_DIR, "T_Forest_Lantern")
    save_png(p + "_BaseColor.png", col, "sRGB")
    save_png(p + "_Normal.png", height_to_normal(height, 2.8), "Non-Color")
    save_gray(p + "_Roughness.png", rough)
    save_png(p + "_Emissive.png", emis, "sRGB")


def main():
    gen_bark()
    gen_pine_foliage()
    gen_blossom_foliage()
    gen_moss_stone()
    gen_lantern()
    print("[ftex] done ->", OUT_DIR)


if __name__ == "__main__":
    main()
