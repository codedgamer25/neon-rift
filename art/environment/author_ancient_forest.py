"""Author 7 modular Ancient Forest Clearing GLB assets in Blender 4.x.

Run headless:
    blender -b --factory-startup --python art/environment/author_ancient_forest.py -- \
        <tex_dir> art/environment/ancient_forest.blend <preview_png>

Exports identical single-object multi-material GLBs into both:
    godot/assets/models/environment/
    public/assets/models/environment/
"""

import math
import os
import random
import shutil
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
TEX_DIR = os.path.abspath(argv[0] if len(argv) > 0 else "/tmp/forest_tex")
BLEND_OUT = os.path.abspath(argv[1] if len(argv) > 1 else "art/environment/ancient_forest.blend")
PREVIEW_PNG = os.path.abspath(argv[2]) if len(argv) > 2 else None

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIRS = [
    os.path.join(ROOT, "godot", "assets", "models", "environment"),
    os.path.join(ROOT, "public", "assets", "models", "environment"),
]
for d in OUT_DIRS:
    os.makedirs(d, exist_ok=True)
os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------------------------------------------------------------------------
# Materials (embedded cleanly inside exported GLBs)
# ---------------------------------------------------------------------------

def _load_img(name, cs="sRGB"):
    p = os.path.join(TEX_DIR, name)
    if not os.path.exists(p):
        return None
    img = bpy.data.images.load(p, check_existing=True)
    img.colorspace_settings.name = cs
    return img


def make_mat(name, prefix=None, base=(0.2, 0.3, 0.2), rough=0.72, metal=0.0,
             em_strength=0.0, em_color=None, uv_scale=1.0, normal_str=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*base, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if prefix:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (uv_scale, uv_scale, 1.0)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])

        bc = _load_img(f"{prefix}_BaseColor.png", "sRGB")
        if bc:
            n = nt.nodes.new("ShaderNodeTexImage")
            n.image = bc
            nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
            nt.links.new(n.outputs["Color"], bsdf.inputs["Base Color"])

        rg = _load_img(f"{prefix}_Roughness.png", "Non-Color")
        if rg:
            n = nt.nodes.new("ShaderNodeTexImage")
            n.image = rg
            nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
            nt.links.new(n.outputs["Color"], bsdf.inputs["Roughness"])

        nm = _load_img(f"{prefix}_Normal.png", "Non-Color")
        if nm:
            n = nt.nodes.new("ShaderNodeTexImage")
            n.image = nm
            nmap = nt.nodes.new("ShaderNodeNormalMap")
            nmap.inputs["Strength"].default_value = normal_str
            nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
            nt.links.new(n.outputs["Color"], nmap.inputs["Color"])
            nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

        em = _load_img(f"{prefix}_Emissive.png", "sRGB")
        if em and em_strength > 0.0:
            n = nt.nodes.new("ShaderNodeTexImage")
            n.image = em
            nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
            nt.links.new(n.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = em_strength
    elif em_color and em_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*em_color, 1.0)
        bsdf.inputs["Emission Strength"].default_value = em_strength
    return mat


MATS = {
    "bark": make_mat("Forest_Bark", "T_Forest_Bark", uv_scale=0.65, normal_str=1.0),
    "pine": make_mat("Forest_Pine", "T_Forest_PineFoliage", uv_scale=0.55, normal_str=0.8),
    "blossom": make_mat("Forest_Blossom", "T_Forest_BlossomFoliage", em_strength=0.45, uv_scale=0.7, normal_str=0.65),
    "stone": make_mat("Forest_MossStone", "T_Forest_MossStone", em_strength=0.8, uv_scale=0.42, normal_str=1.0),
    "vermilion": make_mat("Forest_AgedVermilion", None, base=(0.48, 0.14, 0.11), rough=0.56, metal=0.05),
    "bronze": make_mat("Forest_PatinaBronze", None, base=(0.36, 0.30, 0.18), rough=0.38, metal=0.88),
    "lantern": make_mat("Forest_LanternCore", "T_Forest_Lantern", em_strength=6.5, uv_scale=1.0),
    "fern": make_mat("Forest_Fern", None, base=(0.14, 0.42, 0.15), rough=0.62, em_strength=0.08, em_color=(0.24, 0.48, 0.16)),
}


# ---------------------------------------------------------------------------
# BMesh helpers
# ---------------------------------------------------------------------------

def box_uv(bm, scale=0.6):
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                loop[uv_layer].uv = (co.x * scale, co.y * scale)
            elif ax >= ay:
                loop[uv_layer].uv = (co.y * scale, co.z * scale)
            else:
                loop[uv_layer].uv = (co.x * scale, co.z * scale)


def finalize(name, bm, mats, smooth_deg=42.0):
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if not bm.loops.layers.uv:
        box_uv(bm, 0.5)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.use_auto_smooth = True
    me.auto_smooth_angle = math.radians(smooth_deg)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def add_box(bm, size, center=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, mat_idx=0):
    xf = Matrix.Translation(center) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1.0))
    ret = bmesh.ops.create_cube(bm, size=1.0, matrix=xf)
    faces = list({f for v in ret["verts"] for f in v.link_faces})
    for f in faces:
        f.material_index = mat_idx
    if bevel > 0.0:
        edges = list({e for f in faces for e in f.edges})
        bv = bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
        for f in bv.get("faces", []):
            f.material_index = mat_idx
    return ret["verts"]


def add_cyl(bm, r1, r2, depth, segs=12, center=(0, 0, 0), rot=(0, 0, 0), mat_idx=0):
    xf = Matrix.Translation(center) @ Euler(rot).to_matrix().to_4x4()
    ret = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth, matrix=xf)
    for v in ret["verts"]:
        for f in v.link_faces:
            f.material_index = mat_idx
    return ret["verts"]


def add_tube(bm, pts, radii, segs=8, mat_idx=0):
    rings = []
    for i, (pt, rad) in enumerate(zip(pts, radii)):
        p = Vector(pt)
        if i == 0:
            tan = (Vector(pts[1]) - p).normalized()
        elif i == len(pts) - 1:
            tan = (p - Vector(pts[-2])).normalized()
        else:
            tan = (Vector(pts[i + 1]) - Vector(pts[i - 1])).normalized()
        ref = Vector((0, 0, 1)) if abs(tan.z) < 0.9 else Vector((1, 0, 0))
        u = tan.cross(ref).normalized()
        v = tan.cross(u).normalized()
        rings.append([bm.verts.new(p + (u * math.cos(a) + v * math.sin(a)) * rad) for a in [k / segs * math.tau for k in range(segs)]])
    for i in range(len(rings) - 1):
        for k in range(segs):
            kn = (k + 1) % segs
            bm.faces.new((rings[i][k], rings[i][kn], rings[i + 1][kn], rings[i + 1][k])).material_index = mat_idx
    bm.faces.new(tuple(rings[-1])).material_index = mat_idx


# ---------------------------------------------------------------------------
# 7 Modular Ancient Forest Clearing Assets
# ---------------------------------------------------------------------------

def build_cedar_tree():
    bm = bmesh.new()
    rng = random.Random(101)
    # 0=bark, 1=pine
    trunk = [(0, 0, 0.0), (0.12, -0.05, 2.2), (0.28, 0.10, 4.8), (0.16, 0.20, 7.6), (-0.06, 0.12, 10.6), (0.0, 0.05, 13.4)]
    add_tube(bm, trunk, [0.68, 0.48, 0.36, 0.26, 0.16, 0.06], segs=9, mat_idx=0)
    # Buttressed roots
    for i in range(5):
        a = i / 5.0 * math.tau + rng.uniform(-0.2, 0.2)
        add_tube(bm, [(0, 0, 1.05), (math.cos(a) * 0.72, math.sin(a) * 0.72, 0.28),
                      (math.cos(a) * 1.45, math.sin(a) * 1.45, -0.08)], [0.24, 0.16, 0.07], segs=6, mat_idx=0)
    # 5 organic scalloped tiered cedar bough layers (not simple cones!)
    tiers = [
        (4.6, 3.35, 1.85, 0.24, 0.08),
        (6.6, 2.85, 1.72, 0.18, 0.16),
        (8.6, 2.35, 1.62, 0.06, 0.14),
        (10.5, 1.78, 1.55, -0.04, 0.10),
        (12.2, 1.15, 1.68, 0.0, 0.05),
    ]
    for ti, (z_base, r_out, h_tier, ox, oy) in enumerate(tiers):
        segs = 14
        ring_bot, ring_mid, ring_top = [], [], []
        for s in range(segs):
            a = s / segs * math.tau + ti * 0.42
            lobe = 0.74 + 0.30 * abs(math.sin(s * 0.5 * math.pi + ti)) + rng.uniform(-0.08, 0.08)
            droop = -0.32 * (lobe - 0.7)
            rb = r_out * lobe
            rm = r_out * 0.62 * lobe
            rt = r_out * 0.22
            ring_bot.append(bm.verts.new((ox + math.cos(a) * rb, oy + math.sin(a) * rb, z_base + droop)))
            ring_mid.append(bm.verts.new((ox + math.cos(a) * rm, oy + math.sin(a) * rm, z_base + h_tier * 0.52)))
            ring_top.append(bm.verts.new((ox + math.cos(a) * rt, oy + math.sin(a) * rt, z_base + h_tier)))
        tip = bm.verts.new((ox, oy, z_base + h_tier + 0.48))
        under = bm.verts.new((ox, oy, z_base + 0.35))
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((ring_bot[s], ring_bot[sn], ring_mid[sn], ring_mid[s])).material_index = 1
            bm.faces.new((ring_mid[s], ring_mid[sn], ring_top[sn], ring_top[s])).material_index = 1
            bm.faces.new((ring_top[s], ring_top[sn], tip)).material_index = 1
            bm.faces.new((ring_bot[sn], ring_bot[s], under)).material_index = 1
    box_uv(bm, 0.35)
    return finalize("forest_cedar_tree", bm, [MATS["bark"], MATS["pine"]], 38.0)


def build_blossom_tree():
    bm = bmesh.new()
    rng = random.Random(202)
    # 0=bark, 1=blossom
    trunk = [(0, 0, 0.0), (0.20, 0.06, 1.15), (0.65, 0.25, 2.35), (0.38, 0.52, 3.65),
             (-0.32, 0.60, 4.9), (-0.85, 0.42, 5.95)]
    add_tube(bm, trunk, [0.56, 0.44, 0.35, 0.27, 0.18, 0.11], segs=8, mat_idx=0)
    for a in (0.15, 1.75, 3.35, 4.95):
        add_tube(bm, [(0, 0, 0.32), (math.cos(a) * 0.85, math.sin(a) * 0.85, 0.08),
                      (math.cos(a) * 1.48, math.sin(a) * 1.48, -0.08)], [0.24, 0.13, 0.05], segs=6, mat_idx=0)
    limbs = [
        [(0.52, 0.22, 2.55), (1.65, -0.52, 3.45), (2.75, -0.95, 4.10)],
        [(0.38, 0.52, 3.60), (-1.05, -0.82, 4.40), (-2.25, -1.45, 4.90)],
        [(0.12, 0.56, 4.10), (1.35, 1.38, 5.05), (2.35, 1.72, 5.60)],
        [(-0.32, 0.60, 4.90), (-1.42, 1.22, 5.75), (-2.28, 1.52, 6.18)],
        [(-0.85, 0.42, 5.95), (-0.42, -0.32, 6.65), (0.28, -0.68, 7.05)],
    ]
    canopies = [(Vector((-0.72, 0.42, 6.35)), 1.80)]
    for limb in limbs:
        add_tube(bm, limb, [0.18, 0.12, 0.06], segs=6, mat_idx=0)
        canopies.append((Vector(limb[-1]), 1.62))
        canopies.append((Vector(limb[1]).lerp(Vector(limb[-1]), 0.52) + Vector((0, 0, 0.25)), 1.22))
    for (center, rad) in canopies:
        for _ in range(3):
            off = Vector((rng.uniform(-0.55, 0.55) * rad, rng.uniform(-0.55, 0.55) * rad, rng.uniform(-0.18, 0.26) * rad))
            sc = rad * rng.uniform(0.55, 0.85)
            xf = Matrix.Translation(center + off) @ Matrix.Diagonal((sc * 1.26, sc * 1.12, sc * 0.60, 1.0))
            ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=xf)
            for v in ret["verts"]:
                v.co.x += rng.uniform(-0.10, 0.10) * sc
                v.co.y += rng.uniform(-0.10, 0.10) * sc
                v.co.z += rng.uniform(-0.07, 0.07) * sc
                for f in v.link_faces:
                    f.material_index = 1
    box_uv(bm, 0.42)
    return finalize("forest_blossom_tree", bm, [MATS["bark"], MATS["blossom"]], 52.0)


def build_shrine_arch():
    bm = bmesh.new()
    # 0=vermilion, 1=stone, 2=bronze
    for sx in (-1.0, 1.0):
        x = sx * 3.15
        add_cyl(bm, 0.82, 0.76, 0.38, 8, (x, 0, 0.19), mat_idx=1)
        add_cyl(bm, 0.66, 0.56, 0.52, 8, (x, 0, 0.64), mat_idx=1)
        add_cyl(bm, 0.46, 0.42, 0.36, 16, (x, 0, 1.06), mat_idx=2)
        add_cyl(bm, 0.38, 0.31, 6.25, 18, (x * 0.985, 0, 4.35), rot=(0, sx * 0.02, 0), mat_idx=0)
        add_cyl(bm, 0.34, 0.34, 0.24, 16, (x * 0.96, 0, 6.65), mat_idx=2)
        add_cyl(bm, 0.41, 0.41, 0.22, 16, (x * 0.955, 0, 7.12), mat_idx=2)
    # Penetrating crossbeam (nuki) + wedges
    add_box(bm, (8.8, 0.32, 0.42), (0, 0, 5.95), bevel=0.03, mat_idx=0)
    for sx in (-1.0, 1.0):
        add_box(bm, (0.24, 0.52, 0.15), (sx * 3.06, 0, 6.18), bevel=0.02, mat_idx=2)
        add_box(bm, (0.20, 0.46, 0.15), (sx * 4.32, 0, 5.95), bevel=0.02, mat_idx=2)
    # Curved upturned kasagi roof + bronze cap
    segs = 18
    half_w = 5.15
    for w_mul, h_sz, d_sz, z_base, lift_mul, m_idx in [
        (0.95, 0.38, 0.80, 7.26, 0.88, 0),
        (1.00, 0.42, 1.06, 7.62, 1.02, 0),
        (1.03, 0.18, 1.22, 7.94, 1.10, 2),
    ]:
        prev = None
        for i in range(segs + 1):
            t = (i / segs) * 2.0 - 1.0
            x = t * half_w * w_mul
            cz = z_base + (abs(t) ** 2.2) * 0.82 * lift_mul
            tilt_y = -math.copysign(1.0, t) * (abs(t) ** 1.3) * 0.26 if abs(t) > 1e-3 else 0.0
            hd, hh = d_sz * 0.5, h_sz * 0.5
            rm = Euler((0.0, tilt_y, 0.0)).to_matrix()
            ring = [bm.verts.new(Vector((x, 0, cz)) + rm @ Vector((0, py, pz))) for py, pz in [(-hd, -hh), (hd, -hh), (hd, hh), (-hd, hh)]]
            if prev is not None:
                for k in range(4):
                    kn = (k + 1) % 4
                    bm.faces.new((prev[k], ring[k], ring[kn], prev[kn])).material_index = m_idx
            else:
                bm.faces.new(tuple(reversed(ring))).material_index = m_idx
            prev = ring
        bm.faces.new(tuple(prev)).material_index = m_idx
    # Central strut & carved mossy tablet
    add_box(bm, (0.44, 0.38, 1.18), (0, 0, 6.66), bevel=0.02, mat_idx=0)
    add_box(bm, (0.88, 0.20, 1.32), (0, 0, 6.68), bevel=0.03, mat_idx=2)
    add_box(bm, (0.68, 0.25, 1.10), (0, 0, 6.68), bevel=0.02, mat_idx=1)
    # Weathered entrance threshold step stones
    for i, (sx, sy, sw) in enumerate([(-1.1, 0.0, 2.0), (0.95, 0.05, 1.9), (0.0, -0.85, 3.6)]):
        add_box(bm, (sw, 0.95, 0.16), (sx, sy, 0.05), (0, 0, (i - 1) * 0.03), bevel=0.03, mat_idx=1)
    box_uv(bm, 0.32)
    return finalize("forest_shrine_arch", bm, [MATS["vermilion"], MATS["stone"], MATS["bronze"]], 38.0)


def build_stone_lantern():
    bm = bmesh.new()
    # 0=stone, 1=lantern, 2=bronze
    add_cyl(bm, 0.50, 0.42, 0.22, 6, (0, 0, 0.11), mat_idx=0)
    add_cyl(bm, 0.32, 0.27, 0.16, 6, (0, 0, 0.30), mat_idx=0)
    add_cyl(bm, 0.18, 0.15, 0.82, 8, (0, 0, 0.78), mat_idx=0)
    add_cyl(bm, 0.18, 0.36, 0.15, 6, (0, 0, 1.24), mat_idx=0)
    add_cyl(bm, 0.38, 0.38, 0.09, 6, (0, 0, 1.36), mat_idx=0)
    add_cyl(bm, 0.23, 0.23, 0.42, 6, (0, 0, 1.60), mat_idx=1)
    for i in range(6):
        a = i / 6.0 * math.tau
        add_box(bm, (0.065, 0.065, 0.46), (math.cos(a) * 0.26, math.sin(a) * 0.26, 1.60), (0, 0, a), mat_idx=0)
    add_cyl(bm, 0.64, 0.34, 0.17, 6, (0, 0, 1.92), mat_idx=0)
    ev = add_cyl(bm, 0.68, 0.38, 0.07, 6, (0, 0, 1.88), mat_idx=2)
    for v in ev:
        if math.hypot(v.co.x, v.co.y) > 0.52:
            v.co.z += 0.065
    add_cyl(bm, 0.34, 0.12, 0.20, 6, (0, 0, 2.08), mat_idx=0)
    add_cyl(bm, 0.10, 0.02, 0.18, 8, (0, 0, 2.24), mat_idx=2)
    box_uv(bm, 0.85)
    return finalize("forest_stone_lantern", bm, [MATS["stone"], MATS["lantern"], MATS["bronze"]], 36.0)


def build_ruin_pillar():
    bm = bmesh.new()
    # 0=stone, 1=bronze
    add_box(bm, (1.42, 1.42, 0.36), (0, 0, 0.18), bevel=0.05, mat_idx=0)
    add_box(bm, (1.14, 1.14, 0.40), (0, 0, 0.56), bevel=0.04, mat_idx=0)
    add_cyl(bm, 0.56, 0.52, 0.14, 8, (0, 0, 0.82), mat_idx=1)
    verts = add_cyl(bm, 0.50, 0.40, 3.65, 8, (0, 0, 2.70), mat_idx=0)
    for v in verts:
        if v.co.z > 4.0:
            v.co.z += v.co.x * 0.65 - v.co.y * 0.25 + 0.12
    add_cyl(bm, 0.47, 0.47, 0.14, 8, (0, 0, 1.85), mat_idx=1)
    add_cyl(bm, 0.43, 0.43, 0.14, 8, (0, 0, 3.25), mat_idx=1)
    box_uv(bm, 0.40)
    return finalize("forest_ruin_pillar", bm, [MATS["stone"], MATS["bronze"]], 34.0)


def build_moss_boulder():
    bm = bmesh.new()
    rng = random.Random(303)
    rocks = [
        ((0.0, 0.0, 0.48), (1.35, 1.05, 0.72), 2),
        ((0.95, 0.45, 0.30), (0.72, 0.62, 0.48), 1),
        ((-0.88, -0.38, 0.24), (0.62, 0.54, 0.38), 1),
    ]
    for (pos, sc, sub) in rocks:
        xf = Matrix.Translation(pos) @ Matrix.Diagonal((*sc, 1.0))
        ret = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0, matrix=xf)
        for v in ret["verts"]:
            v.co.x += rng.uniform(-0.12, 0.12) * sc[0]
            v.co.y += rng.uniform(-0.12, 0.12) * sc[1]
            v.co.z = max(-0.08, v.co.z + rng.uniform(-0.08, 0.10) * sc[2])
            for f in v.link_faces:
                f.material_index = 0
    box_uv(bm, 0.45)
    return finalize("forest_moss_boulder", bm, [MATS["stone"]], 32.0)


def build_fern_cluster():
    bm = bmesh.new()
    rng = random.Random(404)
    fronds = 9
    for i in range(fronds):
        a = (i / fronds) * math.tau + rng.uniform(-0.18, 0.18)
        ca, sa = math.cos(a), math.sin(a)
        px, py = -sa, ca
        length = rng.uniform(0.68, 0.96)
        height = rng.uniform(0.46, 0.72)
        half_w = rng.uniform(0.14, 0.20)
        segs = 4
        prev_l = prev_r = None
        for s in range(segs + 1):
            t = s / segs
            r = t * length
            z = height * math.sin(t * math.pi * 0.78) + (0.04 if s == 0 else 0.0)
            w = half_w * math.sin(t * math.pi) * (1.15 - 0.35 * t)
            if s == segs:
                tip = bm.verts.new((ca * r, sa * r, z - 0.06))
                if prev_l is not None:
                    bm.faces.new((prev_l, prev_r, tip)).material_index = 0
            else:
                vl = bm.verts.new((ca * r + px * w, sa * r + py * w, z))
                vr = bm.verts.new((ca * r - px * w, sa * r - py * w, z))
                if prev_l is not None:
                    bm.faces.new((prev_l, prev_r, vr, vl)).material_index = 0
                prev_l, prev_r = vl, vr
    box_uv(bm, 0.8)
    return finalize("forest_fern_cluster", bm, [MATS["fern"]], 50.0)


def export_glb(ob):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    first_path = os.path.join(OUT_DIRS[0], f"{ob.name}.glb")
    bpy.ops.export_scene.gltf(filepath=first_path, use_selection=True, export_format="GLB", export_apply=True)
    for d in OUT_DIRS[1:]:
        shutil.copy2(first_path, os.path.join(d, f"{ob.name}.glb"))
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    kb = os.path.getsize(first_path) // 1024
    print(f"[forest] exported {ob.name}.glb tris={tris} size={kb}KB")


# ---------------------------------------------------------------------------
# Build all 7 assets, save .blend, and render lineup preview
# ---------------------------------------------------------------------------

builders = [
    (build_cedar_tree, (-12.5, 0.0, 0.0)),
    (build_blossom_tree, (-5.5, 0.0, 0.0)),
    (build_shrine_arch, (2.2, 0.0, 0.0)),
    (build_stone_lantern, (8.6, 0.0, 0.0)),
    (build_ruin_pillar, (11.2, 0.0, 0.0)),
    (build_moss_boulder, (14.4, 0.0, 0.0)),
    (build_fern_cluster, (17.2, 0.0, 0.0)),
]

for fn, lineup_pos in builders:
    ob = fn()
    export_glb(ob)
    ob.location = lineup_pos

bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT, compress=True)
print(f"[forest] saved {BLEND_OUT}")

if PREVIEW_PNG:
    os.makedirs(os.path.dirname(PREVIEW_PNG), exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 12
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 3
    sc.render.resolution_x = 960
    sc.render.resolution_y = 540
    sc.render.image_settings.file_format = "PNG"

    # Ground strip
    bm_g = bmesh.new()
    add_box(bm_g, (44.0, 14.0, 0.2), (2.0, 0.0, -0.1), mat_idx=0)
    gmat = make_mat("PreviewGround", None, base=(0.14, 0.22, 0.12), rough=0.88)
    finalize("_Ground", bm_g, [gmat])

    world = bpy.data.worlds.new("PreviewWorld")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.42, 0.56, 0.68, 1.0)
        bg.inputs["Strength"].default_value = 1.2

    sd = bpy.data.lights.new("Sun", type="SUN")
    sd.energy = 3.8
    sd.color = (1.0, 0.88, 0.72)
    sun = bpy.data.objects.new("Sun", sd)
    sun.rotation_euler = (math.radians(52), 0.0, math.radians(-35))
    sc.collection.objects.link(sun)

    cd = bpy.data.cameras.new("Cam")
    cd.lens = 28.0
    cam = bpy.data.objects.new("Cam", cd)
    cam.location = (2.2, -23.0, 6.2)
    cam.rotation_euler = (Vector((2.2, 0.0, 3.8)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.filepath = PREVIEW_PNG
    bpy.ops.render.render(write_still=True)
    print(f"[forest] rendered lineup -> {PREVIEW_PNG}")
