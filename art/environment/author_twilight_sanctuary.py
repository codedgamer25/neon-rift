"""Author the Wuthering Waves / Genshin Twilight Sanctuary 3D Environment in Blender 4.x.

Run headless:
    blender -b --factory-startup --python art/environment/author_twilight_sanctuary.py -- \
        unreal/RawAssets/Environment/TwilightSanctuary art/environment/twilight_sanctuary.blend <renders_dir>

Builds 9 UV-unwrapped modular meshes (exported as both .fbx and .glb), assembles
the full Twilight Sanctuary diorama, saves the editable .blend, exports
TwilightSanctuary_Full.glb, and renders 3 Cycles beauty shots for review.
"""

import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT_ROOT = os.path.abspath(argv[0] if len(argv) > 0 else "unreal/RawAssets/Environment/TwilightSanctuary")
BLEND_OUT = os.path.abspath(argv[1] if len(argv) > 1 else "art/environment/twilight_sanctuary.blend")
RENDERS_DIR = os.path.abspath(argv[2]) if len(argv) > 2 else "/tmp/sanctuary_renders"

TEX_DIR = os.path.join(OUT_ROOT, "Textures")
MESH_DIR = os.path.join(OUT_ROOT, "Meshes")
os.makedirs(MESH_DIR, exist_ok=True)
os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)
os.makedirs(RENDERS_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------------------------------------------------------------------------
# Materials (referencing generated 1024x1024 PBR texture sets)
# ---------------------------------------------------------------------------

def _load_image(name, colorspace="sRGB"):
    path = os.path.join(TEX_DIR, name)
    if not os.path.exists(path):
        return None
    img = bpy.data.images.load(path, check_existing=True)
    img.colorspace_settings.name = colorspace
    return img


def make_pbr_mat(name, tex_prefix=None, base_color=(0.3, 0.3, 0.3), metallic=0.0, roughness=0.6,
                 emissive_strength=0.0, uv_scale=1.0, normal_strength=1.0, emission_color=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (250, 0)
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if tex_prefix:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        tc.location = (-850, 0)
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.location = (-650, 0)
        mp.inputs["Scale"].default_value = (uv_scale, uv_scale, 1.0)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])

        img_bc = _load_image(f"{tex_prefix}_BaseColor.png", "sRGB")
        if img_bc:
            n = nt.nodes.new("ShaderNodeTexImage")
            n.location = (-360, 260)
            n.image = img_bc
            nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
            nt.links.new(n.outputs["Color"], bsdf.inputs["Base Color"])

        img_orm = _load_image(f"{tex_prefix}_ORM.png", "Non-Color")
        if img_orm:
            n = nt.nodes.new("ShaderNodeTexImage")
            n.location = (-360, -20)
            n.image = img_orm
            sep = nt.nodes.new("ShaderNodeSeparateColor")
            sep.location = (-60, -20)
            nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
            nt.links.new(n.outputs["Color"], sep.inputs["Color"])
            nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
            nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])

        img_nrm = _load_image(f"{tex_prefix}_Normal.png", "Non-Color")
        if img_nrm:
            n = nt.nodes.new("ShaderNodeTexImage")
            n.location = (-360, -320)
            n.image = img_nrm
            nrm = nt.nodes.new("ShaderNodeNormalMap")
            nrm.location = (-60, -320)
            nrm.inputs["Strength"].default_value = normal_strength
            nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
            nt.links.new(n.outputs["Color"], nrm.inputs["Color"])
            nt.links.new(nrm.outputs["Normal"], bsdf.inputs["Normal"])

        img_em = _load_image(f"{tex_prefix}_Emissive.png", "sRGB")
        if img_em and emissive_strength > 0.0:
            n = nt.nodes.new("ShaderNodeTexImage")
            n.location = (-360, 520)
            n.image = img_em
            nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
            nt.links.new(n.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = emissive_strength
    elif emission_color and emissive_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission_color, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emissive_strength
    return mat


MATS = {
    "flagstone": make_pbr_mat("MI_Sanctuary_Flagstone", "T_Sanctuary_Flagstone", uv_scale=0.18, normal_strength=1.1),
    "stone": make_pbr_mat("MI_Sanctuary_CarvedStone", "T_Sanctuary_CarvedStone", emissive_strength=0.95, uv_scale=0.55, normal_strength=1.0),
    "vermilion": make_pbr_mat("MI_Sanctuary_VermilionWood", "T_Sanctuary_VermilionWood", uv_scale=0.35, normal_strength=0.9),
    "lantern": make_pbr_mat("MI_Sanctuary_LanternCore", "T_Sanctuary_LanternCore", emissive_strength=12.0, uv_scale=1.0),
    "cliff": make_pbr_mat("MI_Sanctuary_CliffRock", "T_Sanctuary_CliffRock", uv_scale=0.06, normal_strength=1.25),
    "sakura": make_pbr_mat("MI_Sanctuary_SakuraBlossom", "T_Sanctuary_SakuraBlossom", emissive_strength=0.55, uv_scale=0.8, normal_strength=0.6),
    "bark": make_pbr_mat("MI_Sanctuary_DarkBark", None, base_color=(0.13, 0.09, 0.08), metallic=0.0, roughness=0.88),
    "bronze": make_pbr_mat("MI_Sanctuary_Bronze", None, base_color=(0.56, 0.41, 0.22), metallic=0.92, roughness=0.32, emissive_strength=0.15, emission_color=(0.65, 0.42, 0.16)),
}


# ---------------------------------------------------------------------------
# BMesh helpers (box-projected clean world-metric UVs)
# ---------------------------------------------------------------------------

def box_uv(bm, scale=1.0):
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                uv = (co.x * scale, co.y * scale)
            elif ax >= ay:
                uv = (co.y * scale, co.z * scale)
            else:
                uv = (co.x * scale, co.z * scale)
            loop[uv_layer].uv = uv


def finalize_mesh(name, bm, mat_list, smooth_angle_deg=38.0):
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if not bm.loops.layers.uv:
        box_uv(bm, 1.0)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    for m in mat_list:
        me.materials.append(m)

    # Smooth shading with sharp-edge split approximation via Edge Split angle
    polys_smooth = [True] * len(me.polygons)
    me.polygons.foreach_set("use_smooth", polys_smooth)
    me.use_auto_smooth = True
    me.auto_smooth_angle = math.radians(smooth_angle_deg)
    me.update()

    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def add_bm_box(bm, size, center=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, mat_idx=0):
    xform = Matrix.Translation(center) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1.0))
    ret = bmesh.ops.create_cube(bm, size=1.0, matrix=xform)
    verts = ret["verts"]
    faces = list({f for v in verts for f in v.link_faces})
    for f in faces:
        f.material_index = mat_idx
    if bevel > 0.0:
        edges = list({e for f in faces for e in f.edges})
        bv = bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
        for f in bv.get("faces", []):
            f.material_index = mat_idx
    return verts


def add_bm_cyl(bm, r1, r2, depth, segs=16, center=(0, 0, 0), rot=(0, 0, 0), mat_idx=0, cap_ends=True):
    xform = Matrix.Translation(center) @ Euler(rot).to_matrix().to_4x4()
    ret = bmesh.ops.create_cone(
        bm, cap_ends=cap_ends, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth, matrix=xform,
    )
    for v in ret["verts"]:
        for f in v.link_faces:
            f.material_index = mat_idx
    return ret["verts"]


def add_ring_ribbon(bm, r_in, r_out, z_bot, z_top, segs=64, mat_idx=0, a0=0.0, a1=math.tau):
    closed = abs((a1 - a0) - math.tau) < 1e-4
    n = segs if closed else segs + 1
    rings = [[], [], [], []]  # in_bot, out_bot, out_top, in_top
    for i in range(n):
        t = i / segs
        a = a0 + (a1 - a0) * t
        ca, sa = math.cos(a), math.sin(a)
        rings[0].append(bm.verts.new((ca * r_in, sa * r_in, z_bot)))
        rings[1].append(bm.verts.new((ca * r_out, sa * r_out, z_bot)))
        rings[2].append(bm.verts.new((ca * r_out, sa * r_out, z_top)))
        rings[3].append(bm.verts.new((ca * r_in, sa * r_in, z_top)))
    for i in range(segs):
        j = (i + 1) % n
        for k in range(4):
            kn = (k + 1) % 4
            f = bm.faces.new((rings[k][i], rings[kn][i], rings[kn][j], rings[k][j]))
            f.material_index = mat_idx
    if not closed:
        f0 = bm.faces.new((rings[0][0], rings[3][0], rings[2][0], rings[1][0]))
        f1 = bm.faces.new((rings[0][-1], rings[1][-1], rings[2][-1], rings[3][-1]))
        f0.material_index = mat_idx
        f1.material_index = mat_idx


# ---------------------------------------------------------------------------
# 9 Modular Twilight Sanctuary Assets (pivot at (0,0,0) base center)
# ---------------------------------------------------------------------------

def build_dueling_deck():
    bm = bmesh.new()
    # Mats: 0=flagstone, 1=stone, 2=bronze
    # Primary combat deck (r=14.0m, top at z=0.0)
    add_bm_cyl(bm, 14.2, 14.0, 0.55, 64, (0, 0, -0.275), mat_idx=0)
    # Stepped outer stone ledge (r=15.4m, top at z=-0.22m)
    add_bm_cyl(bm, 15.8, 15.4, 0.90, 64, (0, 0, -0.67), mat_idx=1)
    # Deep foundation plinth tapering down into the mist
    add_bm_cyl(bm, 10.6, 14.5, 3.0, 32, (0, 0, -2.55), mat_idx=1)
    # Chamfered perimeter stone curb (r=13.5..14.0, h=0.28m)
    add_ring_ribbon(bm, 13.52, 13.98, 0.0, 0.24, 64, mat_idx=1)
    add_ring_ribbon(bm, 13.60, 13.90, 0.24, 0.30, 64, mat_idx=1)
    # Inlaid bronze sparring rings & central octagonal medallion
    add_ring_ribbon(bm, 4.66, 4.84, 0.002, 0.025, 64, mat_idx=2)
    add_ring_ribbon(bm, 12.96, 13.16, 0.002, 0.028, 64, mat_idx=2)
    add_ring_ribbon(bm, 1.32, 1.48, 0.002, 0.026, 8, mat_idx=2)
    add_bm_cyl(bm, 1.24, 1.24, 0.018, 8, (0, 0, 0.009), mat_idx=1)
    # 16 sculpted retaining buttress ribs beneath the terrace edge
    for i in range(16):
        a = i / 16.0 * math.tau
        bx, by = math.cos(a) * 14.4, math.sin(a) * 14.4
        add_bm_box(bm, (2.2, 0.85, 3.2), (bx * 0.96, by * 0.96, -1.95), (0, 0.26, a), bevel=0.06, mat_idx=1)
        # Bronze cap plate on every other rib
        if i % 2 == 0:
            add_bm_box(bm, (0.65, 0.92, 0.16), (math.cos(a) * 14.85, math.sin(a) * 14.85, -0.18), (0, 0, a), bevel=0.02, mat_idx=2)
    box_uv(bm, 0.42)
    return finalize_mesh("SM_Sanctuary_DuelingDeck", bm, [MATS["flagstone"], MATS["stone"], MATS["bronze"]], 36.0)


def build_grand_torii():
    bm = bmesh.new()
    # Mats: 0=vermilion, 1=stone, 2=bronze
    col_x = 3.55
    for sx in (-1.0, 1.0):
        x = sx * col_x
        # Stepped octagonal granite plinth (kamebara)
        add_bm_cyl(bm, 0.88, 0.82, 0.42, 8, (x, 0, 0.21), mat_idx=1)
        add_bm_cyl(bm, 0.72, 0.62, 0.56, 8, (x, 0, 0.70), mat_idx=1)
        # Bronze base collar
        add_bm_cyl(bm, 0.50, 0.46, 0.42, 20, (x, 0, 1.15), mat_idx=2)
        # Main tapered vermilion column (slightly battered inward)
        add_bm_cyl(bm, 0.42, 0.34, 7.15, 24, (x * 0.985, 0, 4.90), rot=(0, sx * 0.022, 0), mat_idx=0)
        # Upper bronze collar below kasagi
        add_bm_cyl(bm, 0.37, 0.37, 0.28, 24, (x * 0.96, 0, 7.55), mat_idx=2)
        # Daiwa ring
        add_bm_cyl(bm, 0.44, 0.44, 0.24, 24, (x * 0.955, 0, 8.02), mat_idx=2)

    # Lower penetrating beam (nuki) + protruding wedges (kusabi)
    add_bm_box(bm, (9.8, 0.34, 0.46), (0, 0, 6.72), bevel=0.03, mat_idx=0)
    for sx in (-1.0, 1.0):
        add_bm_box(bm, (0.28, 0.58, 0.16), (sx * 3.45, 0, 6.95), bevel=0.02, mat_idx=2)
        add_bm_box(bm, (0.22, 0.50, 0.16), (sx * 4.78, 0, 6.72), bevel=0.02, mat_idx=2)

    # Curved upturned top lintel (kasagi + shimaki + dark bronze cap)
    segs = 20
    half_w = 5.95
    for layer_name, w_mul, h_size, d_size, z_base, lift_mul, mat_idx in [
        ("shimaki", 0.94, 0.42, 0.88, 8.20, 0.92, 0),
        ("kasagi", 1.00, 0.46, 1.16, 8.58, 1.05, 0),
        ("cap", 1.03, 0.20, 1.32, 8.94, 1.12, 2),
    ]:
        prev_ring = None
        for i in range(segs + 1):
            t = (i / segs) * 2.0 - 1.0  # -1..1
            x = t * half_w * w_mul
            curve_z = (abs(t) ** 2.3) * 0.92 * lift_mul
            cz = z_base + curve_z
            tilt_y = -math.copysign(1.0, t) * (abs(t) ** 1.3) * 0.28 if abs(t) > 1e-3 else 0.0
            hd, hh = d_size * 0.5, h_size * 0.5
            pts_local = [(-hd, -hh), (hd, -hh), (hd, hh), (-hd, hh)]
            rot_m = Euler((0.0, tilt_y, 0.0)).to_matrix()
            ring = [bm.verts.new(Vector((x, 0, cz)) + rot_m @ Vector((0, py, pz))) for (py, pz) in pts_local]
            if prev_ring is not None:
                for k in range(4):
                    kn = (k + 1) % 4
                    f = bm.faces.new((prev_ring[k], ring[k], ring[kn], prev_ring[kn]))
                    f.material_index = mat_idx
            else:
                f = bm.faces.new(tuple(reversed(ring)))
                f.material_index = mat_idx
            prev_ring = ring
        f_end = bm.faces.new(tuple(prev_ring))
        f_end.material_index = mat_idx

    # Central strut (gakuzuka) + framed nameplate tablet (gakubuchi)
    add_bm_box(bm, (0.48, 0.42, 1.35), (0, 0, 7.52), bevel=0.03, mat_idx=0)
    add_bm_box(bm, (0.98, 0.22, 1.48), (0, 0, 7.55), bevel=0.04, mat_idx=2)
    add_bm_box(bm, (0.76, 0.28, 1.24), (0, 0, 7.55), bevel=0.02, mat_idx=1)

    box_uv(bm, 0.28)
    return finalize_mesh("SM_Sanctuary_GrandTorii", bm, [MATS["vermilion"], MATS["stone"], MATS["bronze"]], 40.0)


def build_monolith_pillar():
    bm = bmesh.new()
    # Mats: 0=stone, 1=bronze
    add_bm_box(bm, (1.68, 1.68, 0.44), (0, 0, 0.22), bevel=0.06, mat_idx=0)
    add_bm_box(bm, (1.36, 1.36, 0.48), (0, 0, 0.68), bevel=0.05, mat_idx=0)
    add_bm_cyl(bm, 0.66, 0.62, 0.16, 8, (0, 0, 1.00), mat_idx=1)
    # Fluted octagonal shaft
    shaft_verts = add_bm_cyl(bm, 0.58, 0.46, 4.35, 8, (0, 0, 3.25), mat_idx=0)
    # Angular weathered bevelled top fracture
    for v in shaft_verts:
        if v.co.z > 4.8:
            v.co.z += v.co.x * 0.42 - v.co.y * 0.25 + 0.15
    # Twin bronze collar bands
    add_bm_cyl(bm, 0.56, 0.56, 0.16, 8, (0, 0, 2.05), mat_idx=1)
    add_bm_cyl(bm, 0.51, 0.51, 0.18, 8, (0, 0, 4.05), mat_idx=1)
    # Capstone shard
    add_bm_cyl(bm, 0.52, 0.36, 0.42, 8, (0, 0, 5.56), rot=(0.06, -0.08, 0.0), mat_idx=0)
    box_uv(bm, 0.38)
    return finalize_mesh("SM_Sanctuary_MonolithPillar", bm, [MATS["stone"], MATS["bronze"]], 34.0)


def build_stone_lantern():
    bm = bmesh.new()
    # Mats: 0=stone, 1=lantern, 2=bronze
    # Hexagonal base + column
    add_bm_cyl(bm, 0.54, 0.46, 0.24, 6, (0, 0, 0.12), mat_idx=0)
    add_bm_cyl(bm, 0.36, 0.30, 0.18, 6, (0, 0, 0.33), mat_idx=0)
    add_bm_cyl(bm, 0.20, 0.17, 0.88, 8, (0, 0, 0.84), mat_idx=0)
    # Lotus dish (chūdai)
    add_bm_cyl(bm, 0.20, 0.38, 0.16, 6, (0, 0, 1.32), mat_idx=0)
    add_bm_cyl(bm, 0.40, 0.40, 0.10, 6, (0, 0, 1.44), mat_idx=0)
    # Glowing 6-sided shoji firebox inner core
    add_bm_cyl(bm, 0.25, 0.25, 0.44, 6, (0, 0, 1.70), mat_idx=1)
    # 6 corner stone mullions around firebox
    for i in range(6):
        a = i / 6.0 * math.tau
        mx, my = math.cos(a) * 0.285, math.sin(a) * 0.285
        add_bm_box(bm, (0.07, 0.07, 0.48), (mx, my, 1.70), (0, 0, a), bevel=0.01, mat_idx=0)
    # Sweeping curved pagoda roof (kasa) with upturned eaves
    add_bm_cyl(bm, 0.68, 0.36, 0.18, 6, (0, 0, 2.02), mat_idx=0)
    eave_verts = add_bm_cyl(bm, 0.72, 0.42, 0.08, 6, (0, 0, 1.98), mat_idx=2)
    for v in eave_verts:
        if math.hypot(v.co.x, v.co.y) > 0.55:
            v.co.z += 0.07
    add_bm_cyl(bm, 0.36, 0.14, 0.22, 6, (0, 0, 2.20), mat_idx=0)
    # Lotus bud finial (hōju)
    add_bm_cyl(bm, 0.11, 0.02, 0.20, 8, (0, 0, 2.38), mat_idx=2)
    box_uv(bm, 0.9)
    return finalize_mesh("SM_Sanctuary_StoneLantern", bm, [MATS["stone"], MATS["lantern"], MATS["bronze"]], 36.0)


def build_balustrade_arc():
    bm = bmesh.new()
    # Curved 34-degree arc segment along r=14.6m, shifted so midpoint sits at (0,0,0) tangent to X
    r_mid = 14.6
    span = math.radians(34.0)
    a0, a1 = -span * 0.5 + math.pi * 0.5, span * 0.5 + math.pi * 0.5
    add_ring_ribbon(bm, r_mid - 0.34, r_mid + 0.34, 0.0, 0.22, 16, mat_idx=0, a0=a0, a1=a1)
    add_ring_ribbon(bm, r_mid - 0.22, r_mid + 0.22, 0.22, 0.88, 16, mat_idx=0, a0=a0, a1=a1)
    # Recessed bronze accent rail
    add_ring_ribbon(bm, r_mid - 0.24, r_mid + 0.24, 0.62, 0.70, 16, mat_idx=1, a0=a0, a1=a1)
    # Chamfered coping stone
    add_ring_ribbon(bm, r_mid - 0.36, r_mid + 0.36, 0.88, 1.08, 16, mat_idx=0, a0=a0, a1=a1)
    # End piers
    for ang in (a0, a1):
        px, py = math.cos(ang) * r_mid, math.sin(ang) * r_mid
        add_bm_box(bm, (0.76, 0.76, 1.24), (px, py, 0.62), (0, 0, ang), bevel=0.04, mat_idx=0)
        add_bm_box(bm, (0.84, 0.84, 0.14), (px, py, 1.26), (0, 0, ang), bevel=0.02, mat_idx=1)
    # Shift vertices so base-center of arc sits at local (0, 0, 0)
    for v in bm.verts:
        v.co.y -= r_mid
    box_uv(bm, 0.45)
    return finalize_mesh("SM_Sanctuary_BalustradeArc", bm, [MATS["stone"], MATS["bronze"]], 36.0)


def build_broken_stairs():
    bm = bmesh.new()
    rng = random.Random(31)
    steps = 12
    width = 6.4
    depth = 7.5
    step_d = depth / steps
    step_h = 3.0 / steps
    for i in range(steps):
        y = (i + 0.5) * step_d
        z_top = -i * step_h
        h = step_h + 0.45
        w_jit = width * (1.0 - (0.04 if i > 8 else 0.0) - rng.uniform(0.0, 0.03))
        add_bm_box(bm, (w_jit, step_d + 0.06, h), (rng.uniform(-0.08, 0.08), y, z_top - h * 0.5),
                   bevel=0.025, mat_idx=0)
    # Stepped flanking cheek walls descending into the fog
    for sx in (-1.0, 1.0):
        for seg in range(4):
            y0 = (seg + 0.5) * (depth / 4.0)
            z0 = -seg * 0.72 + 0.45
            add_bm_box(bm, (0.68, depth / 4.0 + 0.12, 2.2), (sx * (width * 0.5 + 0.34), y0, z0 - 0.5),
                       bevel=0.04, mat_idx=1)
            add_bm_box(bm, (0.80, depth / 4.0 + 0.16, 0.16), (sx * (width * 0.5 + 0.34), y0, z0 + 0.64),
                       bevel=0.02, mat_idx=1)
    box_uv(bm, 0.42)
    return finalize_mesh("SM_Sanctuary_BrokenStairs", bm, [MATS["flagstone"], MATS["stone"]], 34.0)


def build_cliff_spire():
    bm = bmesh.new()
    rng = random.Random(77)
    # Main jagged spire + secondary twin shoulder peak
    peaks = [(0.0, 0.0, 38.0, 9.2, 1.2), (5.8, -2.5, 25.5, 6.4, 0.9), (-4.6, 2.8, 19.0, 5.2, 0.8)]
    for (px, py, h, r_base, tip_r) in peaks:
        layers = 9
        segs = 9
        prev_ring = None
        for li in range(layers + 1):
            t = li / layers
            z = t * h
            # Stepped stratified ledges (Wuthering Waves mountain silhouettes)
            step_shelf = 0.88 if li % 2 == 1 else 1.04
            rad = (r_base * (1.0 - t * 0.86) + tip_r * t) * step_shelf
            lean_x = px + math.sin(t * 2.1) * 1.4
            lean_y = py + math.cos(t * 1.7) * 0.9
            ring = []
            for si in range(segs):
                a = si / segs * math.tau + li * 0.18
                rr = rad * rng.uniform(0.72, 1.22)
                ring.append(bm.verts.new((lean_x + math.cos(a) * rr, lean_y + math.sin(a) * rr, z)))
            if prev_ring is not None:
                for si in range(segs):
                    sj = (si + 1) % segs
                    f = bm.faces.new((prev_ring[si], prev_ring[sj], ring[sj], ring[si]))
                    f.material_index = 0
            else:
                f = bm.faces.new(tuple(reversed(ring)))
                f.material_index = 0
            prev_ring = ring
        # Sharp ridge cap
        tip_v = bm.verts.new((px + rng.uniform(-1.0, 1.0), py + rng.uniform(-1.0, 1.0), h + 1.8))
        for si in range(segs):
            sj = (si + 1) % segs
            bm.faces.new((prev_ring[si], prev_ring[sj], tip_v)).material_index = 0
    box_uv(bm, 0.08)
    return finalize_mesh("SM_Sanctuary_CliffSpire", bm, [MATS["cliff"]], 28.0)


def build_floating_ruin():
    bm = bmesh.new()
    rng = random.Random(53)
    # Inverted jagged floating crag base (0=cliff, 1=stone, 2=bronze)
    layers = 5
    segs = 8
    prev_ring = None
    for li in range(layers):
        t = li / (layers - 1)
        z = -4.2 + t * 4.2
        rad = 0.4 + 3.25 * (t ** 0.72)
        ring = []
        for si in range(segs):
            a = si / segs * math.tau + li * 0.22
            rr = rad * rng.uniform(0.78, 1.18)
            ring.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, z)))
        if prev_ring is not None:
            for si in range(segs):
                sj = (si + 1) % segs
                bm.faces.new((prev_ring[si], prev_ring[sj], ring[sj], ring[si])).material_index = 0
        else:
            bm.faces.new(tuple(reversed(ring))).material_index = 0
        prev_ring = ring
    bm.faces.new(tuple(prev_ring)).material_index = 0

    # Top temple platform + broken stone arch + weathered pillar stump
    add_bm_cyl(bm, 2.75, 2.65, 0.34, 8, (0, 0, 0.16), mat_idx=1)
    add_bm_cyl(bm, 0.36, 0.32, 3.1, 8, (-1.45, 0.0, 1.85), mat_idx=1)
    add_bm_cyl(bm, 0.36, 0.32, 2.1, 8, (1.45, 0.0, 1.35), mat_idx=1)
    add_bm_box(bm, (2.35, 0.62, 0.44), (-0.65, 0.0, 3.55), (0, -0.09, 0), bevel=0.04, mat_idx=1)
    add_bm_cyl(bm, 0.40, 0.40, 0.14, 8, (-1.45, 0.0, 2.95), mat_idx=2)
    # 3 orbiting smaller floating rock shards
    for ang, dist, z_off, sc in [(0.7, 3.9, 1.2, 0.68), (2.8, 3.6, -1.0, 0.52), (4.8, 4.1, 2.2, 0.58)]:
        add_bm_box(bm, (sc * 1.1, sc * 0.85, sc * 1.6), (math.cos(ang) * dist, math.sin(ang) * dist, z_off),
                   (rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), ang), bevel=0.08, mat_idx=0)
    box_uv(bm, 0.28)
    return finalize_mesh("SM_Sanctuary_FloatingRuin", bm, [MATS["cliff"], MATS["stone"], MATS["bronze"]], 34.0)


def _add_branch_tube(bm, pts, radii, segs=8, mat_idx=0):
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
        ring = [bm.verts.new(p + (u * math.cos(a) + v * math.sin(a)) * rad)
                for a in [k / segs * math.tau for k in range(segs)]]
        rings.append(ring)
    for i in range(len(rings) - 1):
        for k in range(segs):
            kn = (k + 1) % segs
            bm.faces.new((rings[i][k], rings[i][kn], rings[i + 1][kn], rings[i + 1][k])).material_index = mat_idx
    bm.faces.new(tuple(rings[-1])).material_index = mat_idx


def build_sakura_bonsai():
    bm = bmesh.new()
    rng = random.Random(19)
    # Mats: 0=bark, 1=sakura
    # Gnarled windswept main trunk
    trunk_pts = [(0, 0, 0.0), (0.18, 0.05, 0.9), (0.55, 0.22, 1.9), (0.32, 0.45, 3.0),
                 (-0.28, 0.52, 4.05), (-0.75, 0.35, 4.95)]
    trunk_r = [0.48, 0.38, 0.31, 0.24, 0.17, 0.10]
    _add_branch_tube(bm, trunk_pts, trunk_r, 9, mat_idx=0)
    # Exposed surface roots
    for a in (0.2, 1.9, 3.5, 5.0):
        _add_branch_tube(bm, [(0, 0, 0.25), (math.cos(a) * 0.72, math.sin(a) * 0.72, 0.06),
                              (math.cos(a) * 1.25, math.sin(a) * 1.25, -0.08)], [0.22, 0.12, 0.05], 6, mat_idx=0)
    # 5 sweeping secondary branches with blossom canopies
    limbs = [
        [(0.45, 0.20, 2.05), (1.35, -0.45, 2.85), (2.25, -0.82, 3.40)],
        [(0.32, 0.45, 2.95), (-0.85, -0.68, 3.65), (-1.85, -1.25, 4.05)],
        [(0.12, 0.48, 3.35), (1.15, 1.15, 4.15), (1.95, 1.42, 4.60)],
        [(-0.28, 0.52, 4.05), (-1.22, 1.02, 4.78), (-1.92, 1.28, 5.10)],
        [(-0.75, 0.35, 4.95), (-0.42, -0.25, 5.55), (0.18, -0.55, 5.90)],
    ]
    canopy_centers = []
    for limb in limbs:
        _add_branch_tube(bm, limb, [0.16, 0.11, 0.055], 7, mat_idx=0)
        canopy_centers.append((Vector(limb[-1]), 1.38))
        canopy_centers.append((Vector(limb[1]).lerp(Vector(limb[-1]), 0.55) + Vector((0, 0, 0.22)), 1.05))
    canopy_centers.append((Vector((-0.65, 0.35, 5.35)), 1.55))

    # Layered sculptural twilight-blossom canopy clusters (flattened stylised clouds)
    for (center, rad) in canopy_centers:
        for sub in range(3):
            off = Vector((rng.uniform(-0.55, 0.55) * rad, rng.uniform(-0.55, 0.55) * rad, rng.uniform(-0.18, 0.28) * rad))
            sc = rad * rng.uniform(0.56, 0.86)
            xform = Matrix.Translation(center + off) @ Matrix.Diagonal((sc * 1.22, sc * 1.08, sc * 0.62, 1.0))
            ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0, matrix=xform)
            for v in ret["verts"]:
                v.co.x += rng.uniform(-0.08, 0.08) * sc
                v.co.y += rng.uniform(-0.08, 0.08) * sc
                v.co.z += rng.uniform(-0.06, 0.06) * sc
                for f in v.link_faces:
                    f.material_index = 1
    box_uv(bm, 0.45)
    return finalize_mesh("SM_Sanctuary_SakuraBonsai", bm, [MATS["bark"], MATS["sakura"]], 55.0)


# ---------------------------------------------------------------------------
# Export helpers
# ---------------------------------------------------------------------------

def export_asset(ob):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob

    fbx_path = os.path.join(MESH_DIR, f"{ob.name}.fbx")
    bpy.ops.export_scene.fbx(
        filepath=fbx_path,
        use_selection=True,
        global_scale=1.0,
        apply_unit_scale=True,
        apply_scale_options="FBX_SCALE_ALL",
        axis_forward="-Y",
        axis_up="Z",
        mesh_smooth_type="FACE",
        use_mesh_modifiers=True,
        bake_space_transform=True,
        path_mode="AUTO",
    )
    glb_path = os.path.join(MESH_DIR, f"{ob.name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        use_selection=True,
        export_format="GLB",
        export_apply=True,
    )
    print(f"[sanctuary] exported {ob.name}: tris={sum(len(p.vertices)-2 for p in ob.data.polygons)}")


def place_instance(name, proto, loc, rot_deg=(0, 0, 0), scale=(1, 1, 1), coll=None):
    inst = bpy.data.objects.new(name, proto.data)
    inst.location = loc
    inst.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    inst.scale = scale
    (coll or bpy.context.scene.collection).objects.link(inst)
    return inst


# ---------------------------------------------------------------------------
# Build & Export 9 Modular Assets, then Assemble Diorama
# ---------------------------------------------------------------------------

protos = {}
for builder in [
    build_dueling_deck,
    build_grand_torii,
    build_monolith_pillar,
    build_stone_lantern,
    build_balustrade_arc,
    build_broken_stairs,
    build_cliff_spire,
    build_floating_ruin,
    build_sakura_bonsai,
]:
    ob = builder()
    export_asset(ob)
    protos[ob.name] = ob

# Move prototypes out of scene into an unrendered template collection
proto_coll = bpy.data.collections.new("_Prototypes")
for ob in protos.values():
    bpy.context.scene.collection.objects.unlink(ob)
    proto_coll.objects.link(ob)

diorama = bpy.data.collections.new("TwilightSanctuary")
bpy.context.scene.collection.children.link(diorama)

# Exact diorama layout (also mirrored in unreal/Scripts/setup_twilight_sanctuary.py)
place_instance("DuelingDeck", protos["SM_Sanctuary_DuelingDeck"], (0.0, 0.0, 0.0), coll=diorama)
place_instance("GrandTorii", protos["SM_Sanctuary_GrandTorii"], (0.0, 14.3, 0.0), (0, 0, 0), coll=diorama)
place_instance("BrokenStairs", protos["SM_Sanctuary_BrokenStairs"], (0.0, 15.2, -0.05), (0, 0, 0), coll=diorama)

# 8 Monolith Pillars around outer ledge (clear of both the Grand Torii and flanking Sakura trunks)
pillar_angles_deg = [12, 36, 144, 168, 200, 236, 290, 336]
for idx, deg in enumerate(pillar_angles_deg):
    rad = math.radians(deg)
    place_instance(
        f"MonolithPillar_{idx:02d}", protos["SM_Sanctuary_MonolithPillar"],
        (math.cos(rad) * 14.55, math.sin(rad) * 14.55, -0.22),
        (0, 0, deg - 90.0),
        (1.0, 1.0, 0.90 + (idx % 3) * 0.12),
        coll=diorama,
    )

# 7 Curved Balustrade Arcs ringing the deck (leaving opening for the Grand Torii at 90 deg)
bal_angles_deg = [18, 162, 200, 236, 272, 308, 342]
for idx, deg in enumerate(bal_angles_deg):
    rad = math.radians(deg)
    place_instance(
        f"BalustradeArc_{idx:02d}", protos["SM_Sanctuary_BalustradeArc"],
        (math.cos(rad) * 14.6, math.sin(rad) * 14.6, -0.22),
        (0, 0, deg - 90.0),
        coll=diorama,
    )

# 6 Stone Lanterns with warm flickering amber point lights
lantern_coords = [
    (-4.8, 12.2, 0.0),
    (4.8, 12.2, 0.0),
    (-11.2, 6.2, 0.0),
    (11.2, 6.2, 0.0),
    (-10.8, -7.2, 0.0),
    (10.8, -7.2, 0.0),
]
for idx, (lx, ly, lz) in enumerate(lantern_coords):
    place_instance(f"StoneLantern_{idx:02d}", protos["SM_Sanctuary_StoneLantern"], (lx, ly, lz), (0, 0, idx * 37.0), coll=diorama)
    ldata = bpy.data.lights.new(f"LanternLight_{idx:02d}", type="POINT")
    ldata.color = (1.0, 0.62, 0.24)
    ldata.energy = 1100.0
    ldata.shadow_soft_size = 0.35
    lob = bpy.data.objects.new(ldata.name, ldata)
    lob.location = (lx, ly, lz + 1.72)
    diorama.objects.link(lob)

# 2 Windswept Sakura Bonsai trees flanking the Grand Torii
place_instance("SakuraBonsai_L", protos["SM_Sanctuary_SakuraBonsai"], (-9.4, 12.0, -0.18), (0, 0, 28.0), (1.15, 1.15, 1.15), coll=diorama)
place_instance("SakuraBonsai_R", protos["SM_Sanctuary_SakuraBonsai"], (9.6, 11.8, -0.18), (0, 0, -142.0), (1.08, 1.08, 1.08), coll=diorama)

# 12 Jagged Stratified Cliff Spires ringing the twilight abyss (r=46..92m)
spire_specs = [
    (0, 62, 1.05, 1.25), (32, 54, 0.95, 1.10), (62, 66, 1.20, 1.35), (96, 78, 1.10, 1.18),
    (128, 60, 0.92, 1.08), (158, 70, 1.28, 1.40), (190, 56, 1.00, 1.12), (222, 82, 1.35, 1.45),
    (254, 64, 1.05, 1.16), (288, 74, 1.22, 1.32), (318, 52, 0.88, 1.02), (344, 88, 1.40, 1.50),
]
for idx, (deg, dist, sc_xy, sc_z) in enumerate(spire_specs):
    rad = math.radians(deg)
    place_instance(
        f"CliffSpire_{idx:02d}", protos["SM_Sanctuary_CliffSpire"],
        (math.cos(rad) * dist, math.sin(rad) * dist, -20.0),
        (0, 0, deg * 1.37),
        (sc_xy, sc_xy, sc_z),
        coll=diorama,
    )

# 5 Floating Temple Ruins suspended above the canyon mist (kept clear of the Torii silhouette)
ruin_specs = [
    (-22.0, 26.0, 7.5, 22.0, 1.15),
    (24.0, 28.0, 9.2, -48.0, 1.05),
    (-30.0, -8.0, 6.0, 110.0, 0.95),
    (31.0, -10.0, 8.0, -125.0, 1.00),
    (-11.0, 50.0, 18.5, 18.0, 1.22),
]
for idx, (rx, ry, rz, ryaw, rsc) in enumerate(ruin_specs):
    place_instance(f"FloatingRuin_{idx:02d}", protos["SM_Sanctuary_FloatingRuin"], (rx, ry, rz), (0, 0, ryaw), (rsc, rsc, rsc), coll=diorama)

# Export assembled showcase GLB (only diorama meshes)
bpy.ops.object.select_all(action="DESELECT")
for ob in diorama.objects:
    if ob.type == "MESH":
        ob.select_set(True)
full_glb = os.path.join(OUT_ROOT, "TwilightSanctuary_Full.glb")
bpy.ops.export_scene.gltf(filepath=full_glb, use_selection=True, export_format="GLB", export_apply=True)
print(f"[sanctuary] exported full showcase GLB -> {full_glb}")

# ---------------------------------------------------------------------------
# Dramatic Twilight Sunset World & Lighting (Cycles)
# ---------------------------------------------------------------------------

sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 16
sc.cycles.use_denoising = False
sc.cycles.max_bounces = 4
sc.cycles.diffuse_bounces = 2
sc.cycles.glossy_bounces = 2
sc.render.resolution_x = 960
sc.render.resolution_y = 540
sc.render.image_settings.file_format = "PNG"
sc.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
sc.view_settings.exposure = 0.15

world = bpy.data.worlds.new("TwilightSky")
sc.world = world
world.use_nodes = True
wn = world.node_tree
wn.nodes.clear()
w_out = wn.nodes.new("ShaderNodeOutputWorld")
bg = wn.nodes.new("ShaderNodeBackground")
bg.inputs["Strength"].default_value = 1.65
tc = wn.nodes.new("ShaderNodeTexCoord")
sep = wn.nodes.new("ShaderNodeSeparateXYZ")
ramp = wn.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[0].color = (0.04, 0.025, 0.06, 1.0)      # misty violet abyss
e1 = ramp.color_ramp.elements.new(0.06)
e1.color = (0.98, 0.44, 0.22, 1.0)                                # golden-amber sunset horizon
e2 = ramp.color_ramp.elements.new(0.20)
e2.color = (0.62, 0.24, 0.42, 1.0)                                # magenta dusk band
ramp.color_ramp.elements[-1].position = 0.52
ramp.color_ramp.elements[-1].color = (0.06, 0.08, 0.22, 1.0)      # deep twilight indigo zenith
wn.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
wn.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
wn.links.new(ramp.outputs["Color"], bg.inputs["Color"])
wn.links.new(bg.outputs["Background"], w_out.inputs["Surface"])

# Low golden-hour sun right behind the Grand Torii for dramatic rim light + long stone shadows
sun_d = bpy.data.lights.new("TwilightSun", type="SUN")
sun_d.energy = 4.6
sun_d.color = (1.0, 0.72, 0.46)
sun_d.angle = math.radians(1.6)
sun = bpy.data.objects.new("TwilightSun", sun_d)
sun.rotation_euler = (math.radians(78.0), 0.0, math.radians(164.0))
sc.collection.objects.link(sun)

# Cool indigo twilight sky fill from behind the camera
fill_d = bpy.data.lights.new("TwilightRimFill", type="SUN")
fill_d.energy = 0.75
fill_d.color = (0.48, 0.58, 0.98)
fill_d.angle = math.radians(22.0)
fill = bpy.data.objects.new("TwilightRimFill", fill_d)
fill.rotation_euler = (math.radians(48.0), 0.0, math.radians(-22.0))
sc.collection.objects.link(fill)

# Save master editable .blend
bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT, compress=True)
print(f"[sanctuary] saved master .blend -> {BLEND_OUT}")


# ---------------------------------------------------------------------------
# Render 3 Cycles Beauty Shots
# ---------------------------------------------------------------------------

def render_shot(filename, cam_pos, target, lens=28.0):
    cam_d = bpy.data.cameras.new(filename)
    cam_d.lens = lens
    cam_d.clip_end = 500.0
    cam = bpy.data.objects.new(filename, cam_d)
    cam.location = cam_pos
    direction = Vector(target) - Vector(cam_pos)
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam
    out_path = os.path.join(RENDERS_DIR, filename)
    sc.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print(f"[sanctuary] rendered {out_path}")


render_shot("ue_sanctuary_01_wide.png", (0.0, -21.5, 7.6), (0.0, 9.0, 2.2), lens=26.0)
render_shot("ue_sanctuary_02_torii_duel.png", (-5.5, -10.5, 2.3), (0.4, 14.0, 3.8), lens=30.0)
render_shot("ue_sanctuary_03_closeup_props.png", (0.2, 5.2, 2.4), (5.8, 12.6, 1.8), lens=38.0)
print("[sanctuary] ALL DONE")
