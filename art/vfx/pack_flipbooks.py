"""Pack Blender-rendered VFX frames into flipbook atlases for Godot + Web.

    python3 art/vfx/pack_flipbooks.py <frames_dir> [preview_png]

Writes godot/assets/vfx/<name>.png and public/assets/vfx/<name>.png.
Atlas layout is row-major, top-left = frame 0 (see FLIPBOOKS below; the
engines use the same cols/rows constants).
"""

import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIRS = [os.path.join(ROOT, "godot", "assets", "vfx"), os.path.join(ROOT, "public", "assets", "vfx")]

# name: (frames, cols, rows)
FLIPBOOKS = {
    "slash_swoosh": (8, 2, 4),
    "impact_star": (8, 4, 2),
    "shock_ring": (8, 4, 2),
    "halo_glint": (8, 4, 2),
    "dust_puff": (8, 4, 2),
    "spark_streak": (1, 1, 1),
    "trail_streak": (1, 1, 1),
}

# Dust decode used by both engines: R = mid tone, G = rim-light, B = shadow.
DUST_PALETTE = ((0.70, 0.71, 0.76), (0.93, 0.92, 0.88), (0.40, 0.41, 0.50))


def load_frames(frames_dir, name, count):
    return [Image.open(os.path.join(frames_dir, f"{name}_{i:04d}.png")).convert("RGBA") for i in range(count)]


def pack(frames, cols, rows):
    fw, fh = frames[0].size
    atlas = Image.new("RGBA", (fw * cols, fh * rows), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        atlas.paste(fr, ((i % cols) * fw, (i // cols) * fh))
    return atlas


def tinted(img, tint, rim_mul=0.55, bg=(10, 12, 20), palette=None):
    """Preview the channel-packed mask the way the game shaders composite it.

    palette=(r_col, g_col, b_col) decodes each channel to an explicit colour
    (used for the cel-painted dust); otherwise R = white core, G = tint,
    B = deeper tint rim.
    """
    out = Image.new("RGB", img.size, bg)
    src = img.load()
    dst = out.load()
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            r, g, b, a = src[x, y]
            if a == 0:
                continue
            R, G, B, A = r / 255.0, g / 255.0, b / 255.0, a / 255.0
            if palette:
                col = [R * palette[0][i] + G * palette[1][i] + B * palette[2][i] for i in range(3)]
                k = A
            else:
                col = [R * 1.0 + G * t + B * t * rim_mul for t in tint]
                k = A * min(1.0, R + G * 0.95 + B * 0.6)
            dst[x, y] = tuple(int(min(255, bg[i] * (1 - k) + 255 * min(1.0, col[i]) * k)) for i in range(3))
    return out


def main():
    frames_dir = sys.argv[1]
    preview = sys.argv[2] if len(sys.argv) > 2 else None
    for d in OUT_DIRS:
        os.makedirs(d, exist_ok=True)
    previews = []
    for name, (count, cols, rows) in FLIPBOOKS.items():
        atlas = pack(load_frames(frames_dir, name, count), cols, rows)
        for d in OUT_DIRS:
            atlas.save(os.path.join(d, f"{name}.png"), optimize=True)
        print(f"{name}: {atlas.size[0]}x{atlas.size[1]} ({count} frames, {cols}x{rows})")
        tint = (0.45, 0.85, 1.0)
        if name == "halo_glint":
            tint = (1.0, 0.86, 0.30)
        palette = DUST_PALETTE if name == "dust_puff" else None
        previews.append(tinted(atlas, tint, palette=palette))
    if preview:
        w = max(p.size[0] for p in previews)
        h = sum(p.size[1] + 8 for p in previews)
        sheet = Image.new("RGB", (w, h), (30, 30, 36))
        y = 0
        for p in previews:
            sheet.paste(p, (0, y))
            y += p.size[1] + 8
        sheet.save(preview)
        print("preview ->", preview)


if __name__ == "__main__":
    main()
