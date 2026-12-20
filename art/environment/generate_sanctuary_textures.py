"""Generate seamless 1024x1024 PBR texture sets for the Twilight Sanctuary.

Run headless inside Blender 4.x (uses Blender's bundled numpy):
    blender -b --factory-startup --python art/environment/generate_sanctuary_textures.py -- \
        unreal/RawAssets/Environment/TwilightSanctuary/Textures <preview_png>

Writes OpenGL (+Y) Normal maps and linear ORM maps (R=AO, G=Roughness, B=Metallic).
UE5's import script sets flip_green_channel = True on *_Normal.png textures.
"""

import os
import sys
import numpy as np
import bpy

SIZE = 1024

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT_DIR = os.path.abspath(
    argv[0] if len(argv) > 0 else "unreal/RawAssets/Environment/TwilightSanctuary/Textures"
)
PREVIEW_PATH = os.path.abspath(argv[1]) if len(argv) > 1 else None
os.makedirs(OUT_DIR, exist_ok=True)


# ---------------------------------------------------------------------------
# Periodic noise & image helpers
# ---------------------------------------------------------------------------

def _hash2(ix, iy, seed):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + int(seed) * 1442695041)
    n = (n ^ (n >> 13)) * 1274126177
    n = n ^ (n >> 16)
    return (n & 0xFFFFFF).astype(np.float32) / float(0x1000000)


def tile_noise(res, freq, seed=0):
    """Seamless value noise at integer frequency `freq` over [0, 1)^2."""
    xs = np.linspace(0.0, float(freq), res, endpoint=False, dtype=np.float32)
    ys = np.linspace(0.0, float(freq), res, endpoint=False, dtype=np.float32)
    gx, gy = np.meshgrid(xs, ys)
    ix = np.floor(gx).astype(np.int32)
    iy = np.floor(gy).astype(np.int32)
    fx = gx - ix
    fy = gy - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)

    ix0 = ix % freq
    ix1 = (ix + 1) % freq
    iy0 = iy % freq
    iy1 = (iy + 1) % freq

    a = _hash2(ix0, iy0, seed)
    b = _hash2(ix1, iy0, seed)
    c = _hash2(ix0, iy1, seed)
    d = _hash2(ix1, iy1, seed)
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy


def fbm(res, base_freq=4, octaves=5, seed=1, gain=0.5, lacunarity=2, aniso_x=1):
    total = np.zeros((res, res), dtype=np.float32)
    amp = 1.0
    norm = 0.0
    freq = base_freq
    for o in range(octaves):
        if aniso_x == 1:
            total += amp * tile_noise(res, freq, seed + o * 31)
        else:
            # Stretched horizontal grain (wood/strata)
            fy = min(res // 2, freq * aniso_x)
            fx = max(1, freq)
            xs = np.linspace(0.0, float(fx), res, endpoint=False, dtype=np.float32)
            ys = np.linspace(0.0, float(fy), res, endpoint=False, dtype=np.float32)
            gx, gy = np.meshgrid(xs, ys)
            ix = np.floor(gx).astype(np.int32)
            iy = np.floor(gy).astype(np.int32)
            tx = gx - ix
            ty = gy - iy
            ux = tx * tx * (3.0 - 2.0 * tx)
            uy = ty * ty * (3.0 - 2.0 * ty)
            a = _hash2(ix % fx, iy % fy, seed + o * 31)
            b = _hash2((ix + 1) % fx, iy % fy, seed + o * 31)
            c = _hash2(ix % fx, (iy + 1) % fy, seed + o * 31)
            d = _hash2((ix + 1) % fx, (iy + 1) % fy, seed + o * 31)
            total += amp * ((a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy)
        norm += amp
        amp *= gain
        freq = min(res // 2, freq * lacunarity)
    return total / max(norm, 1e-6)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / max(e1 - e0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def mix_rgb(a, b, t):
    t = np.clip(t, 0.0, 1.0)[..., None]
    return a * (1.0 - t) + b * t


def height_to_normal(height, strength=3.0):
    """Seamless Sobel height->normal (OpenGL +Y up)."""
    # Note: image row 0 is bottom in Blender buffers (v=0 -> bottom, v=1 -> top)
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
    nx = -dx
    ny = -dy
    nz = np.ones_like(height)
    inv_len = 1.0 / np.maximum(np.sqrt(nx * nx + ny * ny + nz * nz), 1e-6)
    out = np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=-1)
    return np.clip(out, 0.0, 1.0).astype(np.float32)


def save_png(path, rgb, colorspace="sRGB"):
    h, w, _ = rgb.shape
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[..., :3] = np.clip(rgb, 0.0, 1.0)
    # Blender pixel buffer is bottom-to-top, matching our mesh UVs and height_to_normal +Y
    img = bpy.data.images.new("_tmp_tex", width=w, height=h, alpha=False, float_buffer=False)
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)
    print(f"[tex] saved {os.path.basename(path)} ({w}x{h})")


def pack_orm(ao, rough, metal):
    return np.stack([np.clip(ao, 0, 1), np.clip(rough, 0, 1), np.clip(metal, 0, 1)], axis=-1).astype(np.float32)


def coords():
    xs = np.linspace(0.0, 1.0, SIZE, endpoint=False, dtype=np.float32)
    ys = np.linspace(0.0, 1.0, SIZE, endpoint=False, dtype=np.float32)
    return np.meshgrid(xs, ys)


# ---------------------------------------------------------------------------
# 1. Flagstone Courtyard (cool slate + warm dusk stone, damp rain patches, moss)
# ---------------------------------------------------------------------------

def gen_flagstone():
    u, v = coords()
    rows, cols = 4, 4
    n_macro = fbm(SIZE, 4, 4, seed=10)
    n_micro = fbm(SIZE, 16, 4, seed=21)
    n_puddle = fbm(SIZE, 2, 4, seed=37)
    n_warp = fbm(SIZE, 8, 3, seed=55)

    # Staggered ashlar running bond
    rv = v * rows + (n_warp - 0.5) * 0.025
    row_idx = np.floor(rv).astype(np.int32) % rows
    stagger = (row_idx % 2) * 0.5
    cu = u * cols + stagger + (n_macro - 0.5) * 0.02
    col_idx = np.floor(cu).astype(np.int32) % cols

    fu = np.mod(cu, 1.0)
    fv = np.mod(rv, 1.0)
    du = np.minimum(fu, 1.0 - fu)
    dv = np.minimum(fv, 1.0 - fv)
    edge_dist = np.minimum(du, dv)

    # Subtle bevelled ashlar face + mortar groove
    groove = smoothstep(0.008, 0.036, edge_dist)
    bevel = smoothstep(0.025, 0.09, edge_dist)
    tile_rand = _hash2(col_idx, row_idx, 91)

    height = groove * (0.62 + 0.24 * bevel + 0.14 * n_micro + 0.06 * tile_rand)
    # Fine chipped cracks across occasional tiles
    crack_field = np.abs(fbm(SIZE, 6, 4, seed=77) - 0.5)
    crack = (1.0 - smoothstep(0.004, 0.018, crack_field)) * (tile_rand > 0.58) * groove
    height = np.clip(height - crack * 0.22, 0.0, 1.0)

    slate = np.array([0.22, 0.24, 0.29], dtype=np.float32)
    warm_stone = np.array([0.33, 0.30, 0.30], dtype=np.float32)
    mortar = np.array([0.08, 0.085, 0.10], dtype=np.float32)
    moss = np.array([0.16, 0.24, 0.14], dtype=np.float32)

    stone_col = mix_rgb(slate, warm_stone, tile_rand * 0.72 + n_macro * 0.28)
    stone_col *= (0.86 + 0.28 * n_micro)[..., None]
    col = mix_rgb(mortar, stone_col, groove)
    # Subtle moss in mortar seams where moisture collects
    moss_mask = (1.0 - groove * 0.92) * smoothstep(0.45, 0.75, n_macro)
    col = mix_rgb(col, moss, moss_mask * 0.78)
    col = mix_rgb(col, mortar * 0.8, crack * 0.7)

    # Rain-damp puddles lower roughness (0.30) and slightly darken stone albedo
    puddle = smoothstep(0.56, 0.74, n_puddle) * groove
    col *= (1.0 - 0.22 * puddle)[..., None]
    ao = 0.42 + 0.58 * groove * (0.78 + 0.22 * bevel) - crack * 0.35
    rough = np.clip(0.76 - 0.14 * n_micro - 0.42 * puddle + (1.0 - groove) * 0.18, 0.30, 0.92)
    metal = np.zeros_like(rough)

    prefix = os.path.join(OUT_DIR, "T_Sanctuary_Flagstone")
    save_png(prefix + "_BaseColor.png", col, "sRGB")
    save_png(prefix + "_Normal.png", height_to_normal(height, 4.5), "Non-Color")
    save_png(prefix + "_ORM.png", pack_orm(ao, rough, metal), "Non-Color")
    return col


# ---------------------------------------------------------------------------
# 2. Carved Temple Stone (flutes, weathering, golden leyline rune band)
# ---------------------------------------------------------------------------

def gen_carved_stone():
    u, v = coords()
    n_macro = fbm(SIZE, 4, 4, seed=101)
    n_micro = fbm(SIZE, 16, 4, seed=113)
    n_moss = fbm(SIZE, 6, 4, seed=127)

    # Vertical classical temple fluting
    flute = 0.5 + 0.5 * np.cos(u * (2.0 * np.pi) * 12.0)
    flute = smoothstep(0.18, 0.88, flute)
    # Horizontal frieze band near upper third for carved golden leyline rune trim
    band = smoothstep(0.62, 0.64, v) * (1.0 - smoothstep(0.78, 0.80, v))
    band_border = (
        smoothstep(0.60, 0.615, v) * (1.0 - smoothstep(0.625, 0.635, v))
        + smoothstep(0.785, 0.795, v) * (1.0 - smoothstep(0.805, 0.82, v))
    )
    band_border = np.clip(band_border, 0.0, 1.0)

    # Geometric interlocking key-fret glyph pattern inside the band
    gu = np.mod(u * 12.0, 1.0)
    gv = np.clip((v - 0.635) / 0.15, 0.0, 1.0)
    glyph = (
        ((np.abs(gu - 0.5) < 0.34) & (np.abs(gv - 0.5) < 0.12))
        | ((np.abs(gu - 0.22) < 0.08) & (gv > 0.18) & (gv < 0.82))
        | ((np.abs(gu - 0.78) < 0.08) & (gv > 0.18) & (gv < 0.82))
        | ((np.abs(gu - 0.5) < 0.10) & (np.abs(gv - 0.5) < 0.36))
    ).astype(np.float32) * band
    # Erode runes slightly with weathering noise
    rune_mask = glyph * smoothstep(0.28, 0.55, n_macro + 0.15)

    # Horizontal block courses
    course_seam = smoothstep(0.012, 0.032, np.minimum(np.mod(v * 4.0, 1.0), 1.0 - np.mod(v * 4.0, 1.0)))
    height = (0.48 + 0.22 * flute * (1.0 - band) + 0.18 * band_border + 0.12 * n_micro) * (0.65 + 0.35 * course_seam)
    height = np.clip(height - rune_mask * 0.18, 0.0, 1.0)

    light_stone = np.array([0.42, 0.40, 0.39], dtype=np.float32)
    dark_stone = np.array([0.22, 0.22, 0.26], dtype=np.float32)
    moss = np.array([0.16, 0.26, 0.15], dtype=np.float32)
    gold = np.array([1.0, 0.74, 0.30], dtype=np.float32)

    col = mix_rgb(dark_stone, light_stone, 0.45 * n_macro + 0.35 * flute + 0.20 * n_micro)
    col *= (0.72 + 0.28 * course_seam)[..., None]
    moss_mask = smoothstep(0.58, 0.82, n_moss) * smoothstep(0.45, 0.0, v) * 0.75 + (1.0 - course_seam) * 0.28
    col = mix_rgb(col, moss, np.clip(moss_mask, 0.0, 0.8))
    col = mix_rgb(col, gold * 0.85, rune_mask * 0.9 + band_border * 0.25)

    emis = gold * (rune_mask[..., None] * 0.95)
    ao = np.clip(0.52 + 0.30 * flute + 0.18 * course_seam - moss_mask * 0.18, 0.3, 1.0)
    rough = np.clip(0.74 - 0.16 * n_micro - 0.28 * rune_mask + 0.12 * moss_mask, 0.32, 0.94)
    metal = np.clip(rune_mask * 0.85 + band_border * 0.22, 0.0, 1.0)

    prefix = os.path.join(OUT_DIR, "T_Sanctuary_CarvedStone")
    save_png(prefix + "_BaseColor.png", col, "sRGB")
    save_png(prefix + "_Normal.png", height_to_normal(height, 4.0), "Non-Color")
    save_png(prefix + "_ORM.png", pack_orm(ao, rough, metal), "Non-Color")
    save_png(prefix + "_Emissive.png", emis, "sRGB")
    return col


# ---------------------------------------------------------------------------
# 3. Vermilion Shrine Wood + Patinated Bronze Trim Band
# ---------------------------------------------------------------------------

def gen_vermilion_wood():
    u, v = coords()
    n_grain = fbm(SIZE, 4, 5, seed=202, aniso_x=8)
    n_wear = fbm(SIZE, 6, 4, seed=211)

    wood_wave = 0.5 + 0.5 * np.sin((v * 28.0 + n_grain * 4.5) * (2.0 * np.pi))
    height = 0.55 + 0.25 * n_grain + 0.12 * wood_wave

    vermilion = np.array([0.59, 0.165, 0.125], dtype=np.float32)  # #962A20
    vermilion_dark = np.array([0.28, 0.065, 0.055], dtype=np.float32)
    bronze = np.array([0.32, 0.24, 0.14], dtype=np.float32)
    patina = np.array([0.15, 0.25, 0.22], dtype=np.float32)

    # Seamless subtle lacquer wear (no hard vertical wrap line on horizontal beams)
    base_wear = smoothstep(0.45, 0.88, n_wear) * 0.28
    wood_col = mix_rgb(vermilion, vermilion_dark, np.clip(base_wear + (1.0 - wood_wave) * 0.14, 0.0, 0.65))

    # Horizontal patinated temple bronze collar trim band (near top edge of UV)
    bronze_band = smoothstep(0.84, 0.855, v) * (1.0 - smoothstep(0.955, 0.97, v))
    bronze_col = mix_rgb(bronze, patina, smoothstep(0.55, 0.82, n_wear) * 0.45)
    col = mix_rgb(wood_col, bronze_col, bronze_band)
    height = np.clip(height + bronze_band * 0.22, 0.0, 1.0)

    ao = np.clip(0.76 + 0.18 * wood_wave + 0.06 * (1.0 - base_wear), 0.45, 1.0)
    rough = np.clip(0.42 + 0.20 * n_wear - 0.12 * bronze_band + 0.10 * base_wear, 0.26, 0.78)
    metal = np.clip(bronze_band, 0.0, 1.0)

    prefix = os.path.join(OUT_DIR, "T_Sanctuary_VermilionWood")
    save_png(prefix + "_BaseColor.png", col, "sRGB")
    save_png(prefix + "_Normal.png", height_to_normal(height, 2.8), "Non-Color")
    save_png(prefix + "_ORM.png", pack_orm(ao, rough, metal), "Non-Color")
    return col


# ---------------------------------------------------------------------------
# 4. Lantern Shoji/Washi Paper Core + Dark Lattice Muntins
# ---------------------------------------------------------------------------

def gen_lantern_core():
    u, v = coords()
    n_paper = fbm(SIZE, 10, 4, seed=307)

    # 3x4 lattice shoji grid
    gu = np.mod(u * 3.0, 1.0)
    gv = np.mod(v * 4.0, 1.0)
    frame_u = smoothstep(0.055, 0.095, np.minimum(gu, 1.0 - gu))
    frame_v = smoothstep(0.045, 0.082, np.minimum(gv, 1.0 - gv))
    paper_mask = frame_u * frame_v

    # Warm candle radial gradient hotter in the center
    dist_c = np.sqrt((u - 0.5) ** 2 * 0.8 + (v - 0.48) ** 2 * 1.1)
    glow_falloff = np.clip(1.15 - dist_c * 1.05, 0.35, 1.0)

    paper_col = np.array([1.0, 0.87, 0.62], dtype=np.float32)
    paper_warm = np.array([0.96, 0.64, 0.26], dtype=np.float32)
    muntin_col = np.array([0.07, 0.055, 0.05], dtype=np.float32)

    p_col = mix_rgb(paper_warm, paper_col, glow_falloff * 0.72 + n_paper * 0.28)
    col = mix_rgb(muntin_col, p_col, paper_mask)
    emis = p_col * (paper_mask * (0.65 + 0.55 * glow_falloff))[..., None]

    height = 0.72 * (1.0 - paper_mask) + 0.28 * n_paper * paper_mask
    ao = 0.48 + 0.52 * paper_mask
    rough = np.clip(0.84 * paper_mask + 0.52 * (1.0 - paper_mask), 0.4, 0.92)
    metal = np.zeros_like(rough)

    prefix = os.path.join(OUT_DIR, "T_Sanctuary_LanternCore")
    save_png(prefix + "_BaseColor.png", col, "sRGB")
    save_png(prefix + "_Normal.png", height_to_normal(height, 3.2), "Non-Color")
    save_png(prefix + "_ORM.png", pack_orm(ao, rough, metal), "Non-Color")
    save_png(prefix + "_Emissive.png", emis, "sRGB")
    return col


# ---------------------------------------------------------------------------
# 5. Stratified Twilight Cliff Rock (basalt + warm ochre bedding planes)
# ---------------------------------------------------------------------------

def gen_cliff_rock():
    u, v = coords()
    n_macro = fbm(SIZE, 3, 5, seed=409)
    n_strata = fbm(SIZE, 6, 4, seed=421, aniso_x=6)
    n_fine = fbm(SIZE, 16, 4, seed=433)

    layer_phase = v * 9.0 + (n_macro - 0.5) * 2.1 + n_strata * 0.9
    strata_step = 0.5 + 0.5 * np.sin(layer_phase * (2.0 * np.pi))
    shelf = smoothstep(0.32, 0.78, strata_step)
    height = np.clip(0.45 * shelf + 0.35 * n_macro + 0.20 * n_fine, 0.0, 1.0)

    basalt = np.array([0.14, 0.14, 0.19], dtype=np.float32)
    ochre = np.array([0.38, 0.28, 0.23], dtype=np.float32)
    dusk_plum = np.array([0.23, 0.19, 0.24], dtype=np.float32)
    lichen = np.array([0.24, 0.29, 0.22], dtype=np.float32)

    col = mix_rgb(basalt, dusk_plum, n_macro * 0.85)
    col = mix_rgb(col, ochre, shelf * smoothstep(0.35, 0.80, n_strata) * 0.72)
    col *= (0.80 + 0.36 * n_fine)[..., None]
    lichen_mask = smoothstep(0.68, 0.88, n_fine) * shelf * 0.55
    col = mix_rgb(col, lichen, lichen_mask)

    ao = np.clip(0.44 + 0.42 * shelf + 0.14 * n_fine, 0.30, 1.0)
    rough = np.clip(0.76 + 0.18 * n_fine - 0.14 * shelf, 0.56, 0.96)
    metal = np.zeros_like(rough)

    prefix = os.path.join(OUT_DIR, "T_Sanctuary_CliffRock")
    save_png(prefix + "_BaseColor.png", col, "sRGB")
    save_png(prefix + "_Normal.png", height_to_normal(height, 5.2), "Non-Color")
    save_png(prefix + "_ORM.png", pack_orm(ao, rough, metal), "Non-Color")
    return col


# ---------------------------------------------------------------------------
# 6. Stylized Twilight Sakura / Autumn-Rose Blossom Canopy
# ---------------------------------------------------------------------------

def gen_sakura():
    n_macro = fbm(SIZE, 4, 4, seed=503)
    n_petals = fbm(SIZE, 16, 4, seed=521)
    n_tips = fbm(SIZE, 32, 3, seed=541)

    deep_rose = np.array([0.52, 0.19, 0.28], dtype=np.float32)
    blossom_pink = np.array([0.92, 0.56, 0.64], dtype=np.float32)
    sunset_gold = np.array([1.0, 0.78, 0.62], dtype=np.float32)

    petal_bright = smoothstep(0.28, 0.78, n_petals * 0.65 + n_tips * 0.35)
    sun_tips = smoothstep(0.64, 0.90, n_macro * 0.55 + n_tips * 0.45)

    col = mix_rgb(deep_rose, blossom_pink, petal_bright)
    col = mix_rgb(col, sunset_gold, sun_tips * 0.72)
    emis = sunset_gold * (sun_tips * 0.24)[..., None]

    height = np.clip(0.35 * n_macro + 0.45 * n_petals + 0.20 * n_tips, 0.0, 1.0)
    ao = np.clip(0.46 + 0.54 * petal_bright, 0.32, 1.0)
    rough = np.clip(0.64 + 0.18 * (1.0 - petal_bright), 0.50, 0.88)
    metal = np.zeros_like(rough)

    prefix = os.path.join(OUT_DIR, "T_Sanctuary_SakuraBlossom")
    save_png(prefix + "_BaseColor.png", col, "sRGB")
    save_png(prefix + "_Normal.png", height_to_normal(height, 3.0), "Non-Color")
    save_png(prefix + "_ORM.png", pack_orm(ao, rough, metal), "Non-Color")
    save_png(prefix + "_Emissive.png", emis, "sRGB")
    return col


# ---------------------------------------------------------------------------
# Run & optional contact sheet preview
# ---------------------------------------------------------------------------

def main():
    albedos = [
        gen_flagstone(),
        gen_carved_stone(),
        gen_vermilion_wood(),
        gen_lantern_core(),
        gen_cliff_rock(),
        gen_sakura(),
    ]
    if PREVIEW_PATH:
        os.makedirs(os.path.dirname(PREVIEW_PATH), exist_ok=True)
        # 3x2 contact sheet at 256px each
        thumb = 256
        sheet = np.zeros((thumb * 2, thumb * 3, 3), dtype=np.float32)
        step = SIZE // thumb
        for i, arr in enumerate(albedos):
            r = i // 3
            c = i % 3
            sheet[(1 - r) * thumb:(2 - r) * thumb, c * thumb:(c + 1) * thumb, :] = arr[::step, ::step, :]
        save_png(PREVIEW_PATH, sheet, "sRGB")
    print("[tex] done ->", OUT_DIR)


if __name__ == "__main__":
    main()
