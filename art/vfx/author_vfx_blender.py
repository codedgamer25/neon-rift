"""Neon Rift — hand-authored VFX flipbooks (Blender 4.x).

Run headless:
    blender -b --factory-startup --python art/vfx/author_vfx_blender.py -- <frames_out_dir> <blend_out_path>

Every effect lives in its own Blender scene and is animated the way 2D effects
animators work: one *drawing per frame* (a collection of brush strokes, star
spikes, smoke blobs and holdout "eraser" strokes) whose render visibility is
keyframed with CONSTANT interpolation. Open the saved .blend, scrub the
timeline of any scene and tweak the drawings, then re-render.

Channel-packed output (straight alpha PNG):
    R = hot core (renders white-hot in game)
    G = body     (renders in the weapon / element tint)
    B = rim      (renders as a deeper, translucent edge of the tint)
    A = coverage
Holdout material = eraser (punches alpha to 0 through every layer below it).
"""

import math
import os
import random
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
FRAMES_OUT = os.path.abspath(argv[0] if len(argv) > 0 else "/tmp/neon_vfx_frames")
BLEND_OUT = os.path.abspath(argv[1] if len(argv) > 1 else "/tmp/neon_rift_vfx.blend")
os.makedirs(FRAMES_OUT, exist_ok=True)

Z_LAYER = {"rim": 0.0, "body": 0.01, "core": 0.02, "erase": 0.03}


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------

def _emission_mat(name, rgba):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = rgba
    em.inputs["Strength"].default_value = 1.0
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return m


def _holdout_mat():
    m = bpy.data.materials.new("VFX_eraser")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    ho = nt.nodes.new("ShaderNodeHoldout")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(ho.outputs[0], out.inputs["Surface"])
    return m


bpy.ops.wm.read_factory_settings(use_empty=True)
MATS = {
    "core": _emission_mat("VFX_core_R", (1.0, 0.0, 0.0, 1.0)),
    "body": _emission_mat("VFX_body_G", (0.0, 1.0, 0.0, 1.0)),
    "rim": _emission_mat("VFX_rim_B", (0.0, 0.0, 1.0, 1.0)),
    "erase": _holdout_mat(),
}


# ---------------------------------------------------------------------------
# Drawing primitives (all 2D, XY plane)
# ---------------------------------------------------------------------------

class Drawing:
    """One animation drawing: geometry buckets per paint layer."""

    def __init__(self):
        self.layers = {k: ([], []) for k in Z_LAYER}

    def poly(self, layer, pts):
        if len(pts) < 3:
            return
        verts, faces = self.layers[layer]
        base = len(verts)
        verts.extend(pts)
        faces.append(tuple(range(base, base + len(pts))))

    def strip(self, layer, left, right):
        verts, faces = self.layers[layer]
        n = min(len(left), len(right))
        if n < 2:
            return
        base = len(verts)
        for i in range(n):
            verts.append(left[i])
            verts.append(right[i])
        for i in range(n - 1):
            a = base + i * 2
            faces.append((a, a + 2, a + 3, a + 1))


def smoothstep(e0, e1, x):
    if e0 == e1:
        return 0.0 if x < e0 else 1.0
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def catmull(points, samples_per_seg=8):
    """Smooth a hand-placed polyline like a brush engine stabiliser."""
    if len(points) < 3:
        return list(points)
    pts = [points[0]] + list(points) + [points[-1]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for s in range(samples_per_seg):
            t = s / samples_per_seg
            t2, t3 = t * t, t * t * t
            x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
            y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
            out.append((x, y))
    out.append(points[-1])
    return out


def brush_stroke(d, layer, centre, width_fn, bias=0.5):
    """Pressure-tapered brush stroke along a centre line.

    width_fn(t) gives the full stroke width at t in [0,1]. bias=0 hangs the
    whole width on the left normal, 1 on the right, 0.5 = centred.
    """
    n = len(centre)
    if n < 2:
        return
    left, right = [], []
    for i in range(n):
        p = centre[i]
        a = centre[max(0, i - 1)]
        b = centre[min(n - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        ln = math.hypot(tx, ty) or 1.0
        nx, ny = -ty / ln, tx / ln
        w = max(0.0, width_fn(i / (n - 1)))
        wl = w * (1.0 - bias)
        wr = w * bias
        left.append((p[0] + nx * wl, p[1] + ny * wl))
        right.append((p[0] - nx * wr, p[1] - ny * wr))
    d.strip(layer, left, right)


def arc_points(cx, cy, r, a0, a1, steps=48, wobble=0.0, rng=None):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        a = a0 + (a1 - a0) * t
        rr = r + (rng.uniform(-wobble, wobble) if (rng and wobble) else 0.0)
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    return pts


def disk(d, layer, cx, cy, r, steps=40, wobble=0.0, rng=None, squash=1.0):
    pts = []
    for i in range(steps):
        a = i / steps * math.tau
        rr = r * (1.0 + (rng.uniform(-wobble, wobble) if (rng and wobble) else 0.0))
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * squash))
    d.poly(layer, pts)


def spike(d, layer, cx, cy, angle, inner_r, length, half_w, bow=0.35, steps=8):
    """One concave anime star spike (sharp tip, inward-bowed flanks)."""
    ca, sa = math.cos(angle), math.sin(angle)
    px, py = -sa, ca
    bl = (cx + ca * inner_r * 0.3 + px * half_w, cy + sa * inner_r * 0.3 + py * half_w)
    br = (cx + ca * inner_r * 0.3 - px * half_w, cy + sa * inner_r * 0.3 - py * half_w)
    tip = (cx + ca * length, cy + sa * length)
    pts = [bl]
    for s in range(1, steps):
        t = s / steps
        bx = bl[0] + (tip[0] - bl[0]) * t
        by = bl[1] + (tip[1] - bl[1]) * t
        inset = math.sin(t * math.pi) * half_w * bow
        pts.append((bx - px * inset, by - py * inset))
    pts.append(tip)
    for s in range(steps - 1, 0, -1):
        t = s / steps
        bx = br[0] + (tip[0] - br[0]) * t
        by = br[1] + (tip[1] - br[1]) * t
        inset = math.sin(t * math.pi) * half_w * bow
        pts.append((bx + px * inset, by + py * inset))
    pts.append(br)
    d.poly(layer, pts)


def star(d, layer, cx, cy, spikes, core_r, bow=0.35):
    """spikes: list of (angle_rad, length, half_width)."""
    for (ang, length, hw) in spikes:
        if length > 0.01 and hw > 0.002:
            spike(d, layer, cx, cy, ang, core_r, length, hw, bow)
    if core_r > 0.004:
        disk(d, layer, cx, cy, core_r, 28)


def chip(d, layer, cx, cy, ang, size, stretch=2.2):
    """Small flying shard: elongated diamond pointing along its flight angle."""
    ca, sa = math.cos(ang), math.sin(ang)
    px, py = -sa, ca
    L, W = size * stretch, size * 0.55
    d.poly(layer, [
        (cx + ca * L, cy + sa * L),
        (cx + px * W, cy + py * W),
        (cx - ca * L * 0.45, cy - sa * L * 0.45),
        (cx - px * W, cy - py * W),
    ])


def arc_stroke(d, layer, cx, cy, r, a0, a1, width, taper_in=0.25, taper_out=0.25, bias=0.5, wobble=0.0, rng=None):
    pts = arc_points(cx, cy, r, a0, a1, 56, wobble, rng)

    def w(t):
        return width * smoothstep(0.0, taper_in, t) * smoothstep(1.0, 1.0 - taper_out, t)

    brush_stroke(d, layer, pts, w, bias)


# ---------------------------------------------------------------------------
# Scene / render plumbing
# ---------------------------------------------------------------------------

def new_effect_scene(name, px_w, px_h, half_w, half_h, n_frames):
    sc = bpy.data.scenes.new(name)
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24
    sc.cycles.use_denoising = False
    sc.cycles.pixel_filter_type = "BLACKMAN_HARRIS"
    sc.cycles.filter_width = 1.35
    sc.cycles.max_bounces = 0
    sc.render.film_transparent = True
    sc.render.resolution_x = px_w
    sc.render.resolution_y = px_h
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.frame_start = 0
    sc.frame_end = n_frames - 1
    sc.render.fps = 24
    sc.render.filepath = os.path.join(FRAMES_OUT, name + "_")

    cam_data = bpy.data.cameras.new(name + "_cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 2.0 * max(half_w, half_h)
    cam = bpy.data.objects.new(name + "_cam", cam_data)
    cam.location = (0.0, 0.0, 10.0)
    sc.collection.objects.link(cam)
    sc.camera = cam
    return sc


def publish_drawing(sc, frame_idx, n_frames, d):
    coll = bpy.data.collections.new(f"{sc.name}_drawing_{frame_idx:02d}")
    sc.collection.children.link(coll)
    for layer, (verts, faces) in d.layers.items():
        if not faces:
            continue
        me = bpy.data.meshes.new(f"{coll.name}_{layer}")
        me.from_pydata([(x, y, Z_LAYER[layer]) for (x, y) in verts], [], faces)
        me.validate(clean_customdata=False)
        me.update()
        me.materials.append(MATS[layer])
        ob = bpy.data.objects.new(me.name, me)
        coll.objects.link(ob)
        # Frame-by-frame exposure: visible only on its own frame.
        for f in range(n_frames):
            ob.hide_render = f != frame_idx
            ob.hide_viewport = f != frame_idx
            ob.keyframe_insert("hide_render", frame=f)
            ob.keyframe_insert("hide_viewport", frame=f)
        if ob.animation_data and ob.animation_data.action:
            for fc in ob.animation_data.action.fcurves:
                for kp in fc.keyframe_points:
                    kp.interpolation = "CONSTANT"


# ---------------------------------------------------------------------------
# 1. SLASH SWOOSH — unwrapped blade-arc smear (x = along arc, +y = cutting edge)
# ---------------------------------------------------------------------------

def author_slash():
    n = 8
    sc = new_effect_scene("slash_swoosh", 512, 128, 2.0, 0.5, n)
    rng = random.Random(7)

    def top_y(x):
        return 0.40 - 0.035 * (x / 2.0) ** 2

    # tail, head, max width, wisps(t0,t1,gap,w), erasers(t0,t1,depth,thick), splits
    keys = [
        dict(tail=-2.00, head=-0.85, w=0.30, wisps=[], cuts=[], split=None),
        dict(tail=-2.00, head=0.55, w=0.56, wisps=[(0.40, 0.88, 0.05, 0.030)], cuts=[], split=None),
        dict(tail=-1.85, head=1.72, w=0.70, wisps=[(0.32, 0.86, 0.06, 0.038), (0.58, 0.94, 0.15, 0.022)], cuts=[], split=None),
        dict(tail=-1.20, head=1.98, w=0.66, wisps=[(0.28, 0.84, 0.07, 0.034), (0.52, 0.93, 0.17, 0.020)],
             cuts=[(0.00, 0.42, 0.58, 0.030)], split=None),
        dict(tail=-0.40, head=2.00, w=0.52, wisps=[(0.36, 0.80, 0.08, 0.026), (0.60, 0.90, 0.18, 0.016)],
             cuts=[(0.00, 0.62, 0.48, 0.040), (0.00, 0.36, 0.76, 0.030)], split=None),
        dict(tail=0.45, head=1.98, w=0.36, wisps=[(0.44, 0.78, 0.09, 0.018)],
             cuts=[(0.00, 0.70, 0.50, 0.045)], split=[(0.00, 0.40), (0.50, 1.00)]),
        dict(tail=1.05, head=1.95, w=0.20, wisps=[], cuts=[(0.00, 0.80, 0.50, 0.040)],
             split=[(0.00, 0.24), (0.34, 0.62), (0.72, 1.00)]),
        dict(tail=1.45, head=1.90, w=0.085, wisps=[], cuts=[], split=[(0.00, 0.28), (0.52, 1.00)]),
    ]

    for fi, k in enumerate(keys):
        d = Drawing()
        tail, head, wmax = k["tail"], k["head"], k["w"]
        span = head - tail

        def profile(t, wmax=wmax):
            rise = smoothstep(0.0, 0.62, t) ** 0.85
            fall = smoothstep(1.0, 0.86, t)
            return wmax * rise * fall

        segments = k["split"] or [(0.0, 1.0)]
        for (s0, s1) in segments:
            jitter = rng.uniform(-0.012, 0.012)
            steps = max(6, int(56 * (s1 - s0)))
            ts = [s0 + (s1 - s0) * i / steps for i in range(steps + 1)]
            xs = [tail + span * t for t in ts]
            top = [(x, top_y(x) + jitter) for x in xs]

            def seg_w(i, mul, add=0.0, ts=ts, s0=s0, s1=s1):
                t = ts[i]
                local = (t - s0) / max(1e-4, (s1 - s0))
                end_soft = smoothstep(0.0, 0.10, local) * smoothstep(1.0, 0.86, local) if k["split"] else 1.0
                return max(0.0, profile(t) * mul * end_soft + add * end_soft)

            for layer, mul, lift, add in (("rim", 1.0, 0.035, 0.03), ("body", 0.78, 0.0, 0.0), ("core", 0.22, -0.01, 0.012)):
                upper = [(x, y + lift) for (x, y) in top]
                lower = [(x, y - seg_w(i, mul, add)) for i, (x, y) in enumerate(top)]
                d.strip(layer, upper, lower)

        # Speed wisps hanging under the stroke (hand-placed, offset tails)
        for (t0, t1, gap, ww) in k["wisps"]:
            steps = 24
            pts = []
            for i in range(steps + 1):
                t = t0 + (t1 - t0) * i / steps
                x = tail + span * t
                pts.append((x, top_y(x) - profile(t) - gap))
            brush_stroke(d, "body", pts, lambda t, ww=ww: ww * math.sin(math.pi * t) ** 0.7, 0.5)
            brush_stroke(d, "rim", pts, lambda t, ww=ww: (ww + 0.03) * math.sin(math.pi * t) ** 0.7, 0.5)

        # Eraser strands: holdout strokes that tear the smear into filaments
        for (t0, t1, depth, thick) in k["cuts"]:
            steps = 30
            pts = []
            for i in range(steps + 1):
                t = t0 + (t1 - t0) * i / steps
                x = tail + span * t
                pts.append((x, top_y(x) - profile(t) * depth))
            brush_stroke(d, "erase", pts, lambda t, thick=thick: thick * (1.0 - t) ** 0.6, 0.5)

        publish_drawing(sc, fi, n, d)
    return sc


# ---------------------------------------------------------------------------
# 2. IMPACT STAR — asymmetric 4-point hit flash with flying chips
# ---------------------------------------------------------------------------

def author_impact():
    n = 8
    sc = new_effect_scene("impact_star", 256, 256, 1.0, 1.0, n)
    rng = random.Random(21)
    rot = math.radians(-12.0)
    main_dirs = [0.0, math.pi * 0.5, math.pi, math.pi * 1.5]
    diag_dirs = [math.pi * 0.25, math.pi * 0.75, math.pi * 1.25, math.pi * 1.75]
    chip_angles = [rng.uniform(0, math.tau) for _ in range(7)]
    chip_sizes = [rng.uniform(0.028, 0.05) for _ in range(7)]

    # (main lengths R,U,L,D), main half-width, diag len, core r, chip radius, ring r, ring w
    keys = [
        ((0.30, 0.26, 0.28, 0.22), 0.10, 0.00, 0.20, 0.00, 0.00, 0.000),
        ((0.98, 0.70, 0.84, 0.56), 0.150, 0.36, 0.17, 0.52, 0.00, 0.000),
        ((1.00, 0.78, 0.90, 0.60), 0.105, 0.30, 0.12, 0.68, 0.50, 0.070),
        ((0.92, 0.72, 0.82, 0.52), 0.068, 0.22, 0.075, 0.80, 0.64, 0.050),
        ((0.76, 0.58, 0.66, 0.42), 0.044, 0.12, 0.040, 0.88, 0.76, 0.032),
        ((0.54, 0.40, 0.46, 0.28), 0.028, 0.00, 0.000, 0.93, 0.86, 0.018),
        ((0.30, 0.22, 0.26, 0.15), 0.016, 0.00, 0.000, 0.96, 0.00, 0.000),
        ((0.12, 0.09, 0.10, 0.06), 0.009, 0.00, 0.000, 0.00, 0.00, 0.000),
    ]
    for fi, (lens, hw, dlen, core_r, chip_r, ring_r, ring_w) in enumerate(keys):
        d = Drawing()
        main = [(rot + a, L, hw) for a, L in zip(main_dirs, lens)]
        diag = [(rot + a, dlen * (1.0 if i % 2 == 0 else 0.72), hw * 0.45) for i, a in enumerate(diag_dirs)] if dlen > 0 else []
        # rim = widest silhouette, body = slightly inset, core = hot centre star
        star(d, "rim", 0, 0, [(a, L * 1.06 + 0.04, w * 1.45 + 0.012) for a, L, w in main + diag], core_r * 1.35 + 0.03, 0.30)
        star(d, "body", 0, 0, main + diag, core_r * 1.12, 0.38)
        star(d, "core", 0, 0, [(a, L * 0.62, w * 0.42) for a, L, w in main], core_r, 0.45)
        if chip_r > 0:
            keep = 7 if fi < 5 else (4 if fi == 5 else 3)
            for i in range(keep):
                a = chip_angles[i]
                r = chip_r * (0.82 + 0.18 * ((i * 37) % 10) / 10.0)
                s = chip_sizes[i] * (1.0 - 0.12 * fi)
                chip(d, "body", math.cos(a) * r, math.sin(a) * r, a, s)
                chip(d, "rim", math.cos(a) * r, math.sin(a) * r, a, s * 1.5)
        if ring_r > 0:
            # broken brush ring — three hand-placed arcs with uneven gaps
            for (a0, a1) in ((0.15, 1.85), (2.25, 3.95), (4.35, 5.95)):
                arc_stroke(d, "rim", 0, 0, ring_r, a0 + rot, a1 + rot, ring_w + 0.02, 0.3, 0.3)
                arc_stroke(d, "body", 0, 0, ring_r, a0 + rot, a1 + rot, ring_w, 0.3, 0.3)
        if fi >= 4:
            # eraser bite: the flash breaks up from the centre outward
            disk(d, "erase", 0.0, 0.0, 0.05 + 0.05 * (fi - 4), 24)
        publish_drawing(sc, fi, n, d)
    return sc


# ---------------------------------------------------------------------------
# 3. SHOCK RING — broken brush ring that thins as it expands
# ---------------------------------------------------------------------------

def author_ring():
    n = 8
    sc = new_effect_scene("shock_ring", 256, 256, 1.0, 1.0, n)
    rng = random.Random(5)
    arcs = [(0.05, 2.05), (2.30, 4.25), (4.45, 6.10)]
    keys = [  # radius, width, gap growth, inner echo radius/width
        (0.58, 0.20, 0.00, 0.00, 0.000),
        (0.68, 0.17, 0.05, 0.44, 0.050),
        (0.76, 0.13, 0.12, 0.54, 0.040),
        (0.82, 0.10, 0.22, 0.62, 0.030),
        (0.87, 0.075, 0.34, 0.68, 0.020),
        (0.90, 0.052, 0.48, 0.00, 0.000),
        (0.93, 0.032, 0.64, 0.00, 0.000),
        (0.95, 0.016, 0.80, 0.00, 0.000),
    ]
    for fi, (r, w, gap, er, ew) in enumerate(keys):
        d = Drawing()
        for (a0, a1) in arcs:
            mid = (a0 + a1) * 0.5
            half = (a1 - a0) * 0.5 * (1.0 - gap)
            s0, s1 = mid - half, mid + half
            arc_stroke(d, "rim", 0, 0, r, s0, s1, w + 0.035, 0.22, 0.30, 0.55, 0.004, rng)
            arc_stroke(d, "body", 0, 0, r, s0, s1, w, 0.22, 0.30, 0.55)
            arc_stroke(d, "core", 0, 0, r + w * 0.22, s0 + 0.12, s1 - 0.12, w * 0.28, 0.3, 0.3, 0.5)
        if er > 0:
            for (a0, a1) in ((0.9, 2.6), (3.7, 5.3)):
                arc_stroke(d, "body", 0, 0, er, a0, a1, ew, 0.35, 0.35)
        publish_drawing(sc, fi, n, d)
    return sc


# ---------------------------------------------------------------------------
# 4. HALO GLINT — converging counter-parry halo + 4-point telegraph glint
# ---------------------------------------------------------------------------

def author_halo():
    n = 8
    sc = new_effect_scene("halo_glint", 256, 256, 1.0, 1.0, n)
    keys = [  # outer ring r, glint scale (x,y), lock flash, fade
        (0.95, 0.40, 0.36, 0.0),
        (0.86, 1.00, 0.86, 0.0),
        (0.77, 0.92, 0.74, 0.0),
        (0.68, 0.84, 0.62, 0.0),
        (0.59, 0.76, 0.52, 0.0),
        (0.50, 0.70, 0.44, 0.0),
        (0.43, 1.06, 0.80, 1.0),
        (0.42, 0.50, 0.20, 0.0),
    ]
    target_r = 0.42
    for fi, (outer, gx, gy, lock) in enumerate(keys):
        d = Drawing()
        # stationary target ring (thin, 4 notches)
        for q in range(4):
            a0 = q * math.pi * 0.5 + 0.12
            a1 = (q + 1) * math.pi * 0.5 - 0.12
            arc_stroke(d, "body", 0, 0, target_r, a0, a1, 0.022 if fi < 7 else 0.012, 0.15, 0.15)
            arc_stroke(d, "rim", 0, 0, target_r, a0, a1, 0.05 if fi < 7 else 0.025, 0.15, 0.15)
        # converging timing ring — 4 brush arcs centred on the diagonals
        if fi < 7:
            for q in range(4):
                mid = q * math.pi * 0.5 + math.pi * 0.25
                arc_stroke(d, "rim", 0, 0, outer, mid - 0.62, mid + 0.62, 0.075, 0.4, 0.4)
                arc_stroke(d, "body", 0, 0, outer, mid - 0.58, mid + 0.58, 0.040, 0.4, 0.4)
                arc_stroke(d, "core", 0, 0, outer, mid - 0.30, mid + 0.30, 0.014, 0.4, 0.4)
        if lock > 0:
            arc_stroke(d, "rim", 0, 0, target_r, 0.0, math.tau, 0.12, 0.0, 0.0)
            arc_stroke(d, "core", 0, 0, target_r, 0.0, math.tau, 0.04, 0.0, 0.0)
        # telegraph glint: long horizontal flare, shorter vertical
        spikes = [(0.0, 0.92 * gx, 0.055), (math.pi, 0.92 * gx, 0.055),
                  (math.pi * 0.5, 0.78 * gy, 0.045), (math.pi * 1.5, 0.78 * gy, 0.045)]
        star(d, "rim", 0, 0, [(a, L * 1.05 + 0.03, w * 1.6) for a, L, w in spikes], 0.085 * gx + 0.02, 0.3)
        star(d, "body", 0, 0, spikes, 0.07 * gx, 0.4)
        star(d, "core", 0, 0, [(a, L * 0.6, w * 0.45) for a, L, w in spikes], 0.05 * gx, 0.5)
        publish_drawing(sc, fi, n, d)
    return sc


# ---------------------------------------------------------------------------
# 5. DUST PUFF — cel-shaded smoke (R = highlight, G = mid, B = shadow)
# ---------------------------------------------------------------------------

def author_dust():
    """Dust uses its own channel meaning: B = shadow base, G = rim-light, R = mid tone.

    Paint order (B under G under R) leaves a lit crescent on the upper-left of
    every lobe and a shadow crescent along the bottom, like cel-painted smoke.
    """
    n = 8
    sc = new_effect_scene("dust_puff", 256, 256, 1.0, 1.0, n)
    rng = random.Random(11)
    lobes = [(-0.30, -0.10, 0.34), (0.05, 0.02, 0.42), (0.36, -0.12, 0.30), (-0.10, 0.28, 0.26), (0.24, 0.26, 0.22)]
    # erasers bite in from the outside edge and drift inward as the puff thins out
    bites = [(-0.78, 0.05, 0.9), (0.70, -0.30, 0.6), (0.10, 0.70, 1.4), (-0.40, -0.62, 1.9), (0.62, 0.45, 2.4)]
    for fi in range(n):
        d = Drawing()
        t = fi / (n - 1)
        grow = 0.45 + 0.75 * (1.0 - (1.0 - min(1.0, t * 1.6)) ** 2)
        rise = t * 0.22
        for (lx, ly, lr) in lobes:
            cx, cy, r = lx * grow, ly * grow + rise, lr * grow * (1.0 - 0.25 * t)
            disk(d, "rim", cx + r * 0.04, cy - r * 0.08, r, 36, 0.04, rng)            # shadow base
            disk(d, "body", cx - r * 0.06, cy + r * 0.05, r * 0.96, 36, 0.03, rng)    # rim-light
            disk(d, "core", cx + r * 0.07, cy - r * 0.04, r * 0.86, 36, 0.03, rng)    # mid tone
        if fi >= 4:
            k = (fi - 3) / (n - 3)
            for (bx, by, phase) in bites:
                inward = min(1.0, k * phase * 0.8)
                hx, hy = bx * (1.0 - 0.40 * inward) * grow, by * (1.0 - 0.40 * inward) * grow + rise
                disk(d, "erase", hx, hy, (0.10 + 0.30 * inward) * grow, 32, 0.10, rng)
        publish_drawing(sc, fi, n, d)
    return sc


# ---------------------------------------------------------------------------
# 6. SPARK STREAK — single tapered needle (head at +y)
# ---------------------------------------------------------------------------

def author_spark():
    sc = new_effect_scene("spark_streak", 64, 256, 0.25, 1.0, 1)
    d = Drawing()
    pts = [(0.0, -0.95 + 1.9 * i / 40) for i in range(41)]

    def w(t, scale):
        return scale * (t ** 1.6) * smoothstep(1.0, 0.90, t)

    brush_stroke(d, "rim", pts, lambda t: w(t, 0.30), 0.5)
    brush_stroke(d, "body", pts, lambda t: w(t, 0.18), 0.5)
    brush_stroke(d, "core", pts, lambda t: w(t, 0.07), 0.5)
    publish_drawing(sc, 0, 1, d)
    return sc


# ---------------------------------------------------------------------------
# 7. BLADE TRAIL — static ribbon texture (x: 0 old tail -> 1 live edge, +y = tip)
# ---------------------------------------------------------------------------

def author_trail():
    sc = new_effect_scene("trail_streak", 512, 128, 2.0, 0.5, 1)
    d = Drawing()
    steps = 64
    xs = [-2.0 + 4.0 * i / steps for i in range(steps + 1)]

    def edge(x):
        return 0.44 - 0.02 * ((x + 2.0) / 4.0)

    def wid(x, mul):
        t = (x + 2.0) / 4.0
        return mul * (0.06 + 0.58 * t ** 1.35) * smoothstep(0.0, 0.10, t)

    for layer, mul, lift in (("rim", 1.0, 0.03), ("body", 0.72, 0.0), ("core", 0.16, -0.008)):
        d.strip(layer, [(x, edge(x) + lift) for x in xs], [(x, edge(x) - wid(x, mul)) for x in xs])
    # hand-placed inner streak filaments that break into dashes toward the tail
    for (depth, t0, w) in ((0.45, 0.30, 0.016), (0.70, 0.45, 0.012)):
        dashes = [(t0, t0 + 0.12), (t0 + 0.18, t0 + 0.34), (t0 + 0.40, 1.0)]
        for (a, b) in dashes:
            if a >= 1.0:
                continue
            seg = [(-2.0 + 4.0 * (a + (min(b, 1.0) - a) * i / 16), 0.0) for i in range(17)]
            seg = [(x, edge(x) - wid(x, 1.0) * depth) for (x, _) in seg]
            brush_stroke(d, "core", seg, lambda t, w=w: w * math.sin(math.pi * t) ** 0.5, 0.5)
    # eraser nicks along the old tail so it frays instead of fading
    for (x0, x1, depth) in ((-2.0, -1.1, 0.55), (-2.0, -0.6, 0.30)):
        seg = [(x0 + (x1 - x0) * i / 16, 0.0) for i in range(17)]
        seg = [(x, edge(x) - wid(x, 1.0) * depth) for (x, _) in seg]
        brush_stroke(d, "erase", seg, lambda t: 0.035 * (1.0 - t), 0.5)
    publish_drawing(sc, 0, 1, d)
    return sc


# ---------------------------------------------------------------------------

AUTHORS = [author_slash, author_impact, author_ring, author_halo, author_dust, author_spark, author_trail]

scenes = [fn() for fn in AUTHORS]
bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT, compress=True)
for sc in scenes:
    print(f"[neon-vfx] rendering {sc.name} ({sc.frame_end + 1} frames)")
    bpy.ops.render.render(animation=True, scene=sc.name)
print("[neon-vfx] done ->", FRAMES_OUT)
