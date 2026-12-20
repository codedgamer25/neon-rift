"""Author 7 bespoke anime-action & samurai-mech character GLBs in Blender 4.0.2.

Run headless:
    blender -b --factory-startup --python art/characters/author_anime_characters.py -- \
        <preview_png>

Exports identical GLBs into both:
    godot/assets/models/actors/
    public/assets/models/characters/

Assets generated:
  1. char_raikiri.glb      (RAIKIRI-01 · Electro Shogun — Sakurada_Fumiriya.vrm + sculpted samurai armor)
  2. char_kaze_rival.glb   (KAZE-ZERO  · Oni-Ronin Rival — Sakurada_Fumiriya.vrm + Oni menpo mask & horns)
  3. char_shibu.glb        (SHIBU-X    · Shadow Shinobi — Darkness_Shibu.vrm + spring bones + shinobi gear)
  4. char_vanguard.glb     (VANGUARD-7 · Sakura Valkyrie — Vita.vrm + spring bones + Valkyrie armor)
  5. char_fumiriya.glb     (FUMIRIYA   · Dawn Valkyrie — Vita.vrm + spring bones + Dawn Paladin armor)
  6. char_kensei_mech.glb  (KENSEI-BOT · Solar Shogun Mech — 100% Blender-sculpted 22-bone mecha rig)
  7. char_spirit_drone.glb (Shogun Ward-Drone — octagonal talisman core + twin stabilizer rings)
"""

import colorsys
import math
import os
import shutil
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PREVIEW_PNG = os.path.abspath(argv[0]) if len(argv) > 0 else None

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VRM_DIR = os.path.join(ROOT, "public", "assets", "models", "vrm")
OUT_DIRS = [
    os.path.join(ROOT, "godot", "assets", "models", "actors"),
    os.path.join(ROOT, "public", "assets", "models", "characters"),
]
for d in OUT_DIRS:
    os.makedirs(d, exist_ok=True)


# ---------------------------------------------------------------------------
# Geometry helpers (clean beveled plates, curved horns/pauldrons, tubes)
# ---------------------------------------------------------------------------

def _new_bm_obj(name, bm, mats, parent=None, arm_obj=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    if arm_obj is not None:
        mod = ob.modifiers.new(name="Armature", type="ARMATURE")
        mod.object = arm_obj
    return ob


def _add_box(bm, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, mat_idx=0, vg_idx=None, vg_layer=None):
    sx, sy, sz = size
    xf = Matrix.Translation(loc) @ Euler(rot, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((sx, sy, sz, 1.0))
    ret = bmesh.ops.create_cube(bm, size=1.0, matrix=xf)
    verts = ret["verts"]
    faces = list({f for v in verts for f in v.link_faces})
    for f in faces:
        f.material_index = mat_idx
    if bevel > 0.0:
        edges = list({e for f in faces for e in f.edges})
        b_ret = bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
        for g in b_ret.get("faces", []):
            g.material_index = mat_idx
        verts = list(set(verts) | set(b_ret.get("verts", [])))
    if vg_layer is not None and vg_idx is not None:
        for v in verts:
            if v.is_valid:
                v[vg_layer][vg_idx] = 1.0
    return verts


def _add_cyl(bm, r_bot, r_top, depth, segs=12, loc=(0, 0, 0), rot=(0, 0, 0), mat_idx=0, vg_idx=None, vg_layer=None):
    xf = Matrix.Translation(loc) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    ret = bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r_bot, radius2=r_top, depth=depth, matrix=xf
    )
    verts = ret["verts"]
    for v in verts:
        for f in v.link_faces:
            f.material_index = mat_idx
    if vg_layer is not None and vg_idx is not None:
        for v in verts:
            v[vg_layer][vg_idx] = 1.0
    return verts


def _add_curved_plate(bm, center, radius, arc_span, height, thickness, yaw_center=0.0,
                      tilt_x=0.0, segs=8, mat_idx=0, vg_weights=None, vg_layer=None, rot_euler=None,
                      radius_top=None, aspect_x=1.0, aspect_y=1.0):
    """Curved cylindrical/tapered/elliptical armor segment (sode pauldrons, bracers, greaves, obi, menpo)."""
    rot_m = Euler(rot_euler, "XYZ").to_matrix() if rot_euler is not None else Euler((tilt_x, 0.0, yaw_center), "XYZ").to_matrix()
    r_top_val = radius if radius_top is None else radius_top
    rings = []
    for zi, (z_off, r_val) in enumerate(((-height * 0.5, radius), (height * 0.5, r_top_val))):
        inner_r = r_val
        outer_r = r_val + thickness
        row_in, row_out = [], []
        for s in range(segs + 1):
            t = s / segs - 0.5
            a = t * arc_span
            ca, sa = math.cos(a), math.sin(a)
            pi = Vector((sa * inner_r * aspect_x, ca * inner_r * aspect_y, z_off))
            po = Vector((sa * outer_r * aspect_x, ca * outer_r * aspect_y, z_off))
            vi = bm.verts.new(Vector(center) + rot_m @ pi)
            vo = bm.verts.new(Vector(center) + rot_m @ po)
            row_in.append(vi)
            row_out.append(vo)
        rings.append((row_in, row_out))

    (in0, out0), (in1, out1) = rings
    for s in range(segs):
        bm.faces.new((out0[s], out0[s + 1], out1[s + 1], out1[s])).material_index = mat_idx
        bm.faces.new((in0[s + 1], in0[s], in1[s], in1[s + 1])).material_index = mat_idx
        bm.faces.new((out1[s], out1[s + 1], in1[s + 1], in1[s])).material_index = mat_idx
        bm.faces.new((in0[s], in0[s + 1], out0[s + 1], out0[s])).material_index = mat_idx
    bm.faces.new((in0[0], out0[0], out1[0], in1[0])).material_index = mat_idx
    bm.faces.new((out0[segs], in0[segs], in1[segs], out1[segs])).material_index = mat_idx

    verts = in0 + out0 + in1 + out1
    if vg_layer is not None and vg_weights:
        for v in verts:
            for gi, w in vg_weights:
                v[vg_layer][gi] = w
    return verts


def _add_tube(bm, pts, radii, segs=8, mat_idx=0, vg_weights=None, vg_layer=None):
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
        ring = []
        for k in range(segs):
            a = k / segs * math.tau
            vert = bm.verts.new(p + (u * math.cos(a) + v * math.sin(a)) * rad)
            if vg_layer is not None and vg_weights:
                for gi, w in vg_weights:
                    vert[vg_layer][gi] = w
            ring.append(vert)
        rings.append(ring)
    for i in range(len(rings) - 1):
        for k in range(segs):
            kn = (k + 1) % segs
            bm.faces.new((rings[i][k], rings[i][kn], rings[i + 1][kn], rings[i + 1][k])).material_index = mat_idx
    bm.faces.new(tuple(reversed(rings[0]))).material_index = mat_idx
    bm.faces.new(tuple(rings[-1])).material_index = mat_idx


def make_pbr_mat(name, base=(0.2, 0.2, 0.25), rough=0.45, metal=0.6, emit=None, emit_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*base, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit is not None and emit_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def _process_material_image(img, tmp_dir, max_dim=512, grade_fn=None):
    w, h = img.size[0], img.size[1]
    if w <= 0 or h <= 0:
        return img
    # Make sure pixel buffer is decoded into memory before editing/scaling
    px = np.array(img.pixels[:], dtype=np.float32)
    if px.size != w * h * 4:
        return img
    if max(w, h) > max_dim:
        sc = max_dim / max(w, h)
        nw = max(16, int(round(w * sc)))
        nh = max(16, int(round(h * sc)))
        img.scale(nw, nh)
        w, h = nw, nh
        px = np.array(img.pixels[:], dtype=np.float32)
    arr = px.reshape((h, w, 4))
    if grade_fn is not None:
        rgb = np.clip(arr[:, :, :3], 0.0, 1.0)
        arr[:, :, :3] = np.clip(grade_fn(rgb), 0.0, 1.0)

    safe_name = "".join(ch if ch.isalnum() or ch in "._-" else "_" for ch in img.name)
    tmp_path = os.path.join(tmp_dir, f"{safe_name}.png")
    out_img = bpy.data.images.new(name=f"{safe_name}_opt", width=w, height=h, alpha=True)
    out_img.colorspace_settings.name = img.colorspace_settings.name
    out_img.pixels.foreach_set(arr.ravel())
    out_img.filepath_raw = tmp_path
    out_img.file_format = "PNG"
    out_img.save()
    loaded = bpy.data.images.load(tmp_path, check_existing=False)
    loaded.colorspace_settings.name = img.colorspace_settings.name
    loaded.pack()
    bpy.data.images.remove(out_img)
    return loaded


def _grade_multiply_and_contrast(rgb, tint, sat_mul=1.0, val_mul=1.0):
    t = np.array(tint, dtype=np.float32).reshape((1, 1, 3))
    out = rgb * val_mul
    luma = out[:, :, 0:1] * 0.299 + out[:, :, 1:2] * 0.587 + out[:, :, 2:3] * 0.114
    out = luma + (out - luma) * sat_mul
    out = out * t
    return np.clip(out, 0.0, 1.0)


def _grade_tint_blend(rgb, target, blend=0.55, val_mul=1.0):
    luma = rgb[:, :, 0:1] * 0.299 + rgb[:, :, 1:2] * 0.587 + rgb[:, :, 2:3] * 0.114
    tgt = np.array(target, dtype=np.float32).reshape((1, 1, 3))
    shaded = np.clip((luma * 0.85 + 0.22) * tgt, 0.0, 1.0)
    return np.clip((rgb * (1.0 - blend) + shaded * blend) * val_mul, 0.0, 1.0)


def _is_protected_skin_or_eye(name_low):
    return any(k in name_low for k in ("face_00", "body_00", "eyewhite", "eyehighlight", "facemouth", "facebrow", "faceeyelash", "faceeyeline", "eyeextra"))


def _prune_shape_keys(face_obj, keep_map):
    """Keep exactly 4 unified named shape keys: Blink, Angry, Joy, BattleShout."""
    if not face_obj or not face_obj.data.shape_keys:
        return
    sk = face_obj.data.shape_keys
    keep_names = {"Basis"}
    for orig, new_name in keep_map.items():
        kb = sk.key_blocks.get(orig)
        if kb is not None:
            kb.name = new_name
            keep_names.add(new_name)
    to_remove = [kb.name for kb in sk.key_blocks if kb.name not in keep_names]
    for nm in reversed(to_remove):
        kb = sk.key_blocks.get(nm)
        if kb is not None:
            face_obj.shape_key_remove(kb)


def _find_bone_head(arm_obj, bn):
    b = arm_obj.data.bones.get(bn)
    return b.head_local.copy() if b else Vector((0, 0, 0))


def _ensure_vg(ob, bone_names):
    vg_map = {}
    for bn in bone_names:
        if bn not in ob.vertex_groups:
            ob.vertex_groups.new(name=bn)
        vg_map[bn] = ob.vertex_groups[bn].index
    return vg_map


def export_glb(filepath, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        use_selection=True,
        export_format="GLB",
        export_apply=False,
        export_yup=True,
        export_skins=True,
        export_morph=True,
        export_materials="EXPORT",
        export_texcoords=True,
        export_normals=True,
        export_image_format="AUTO",
    )
    for d in OUT_DIRS[1:]:
        shutil.copy2(filepath, os.path.join(d, os.path.basename(filepath)))
    kb = os.path.getsize(filepath) // 1024
    print(f"[chars] exported {os.path.basename(filepath)} size={kb}KB")


# ---------------------------------------------------------------------------
# Anime VRM-based bespoke armored characters (preserving full VRM rigs!)
# ---------------------------------------------------------------------------

def build_anime_character(cfg):
    import tempfile
    bpy.ops.wm.read_factory_settings(use_empty=True)
    vrm_path = os.path.join(VRM_DIR, cfg["vrm"])
    bpy.ops.import_scene.gltf(filepath=vrm_path)

    # Remove stray Icosphere or non-rigged helper meshes
    arm_obj = None
    meshes = []
    for ob in list(bpy.data.objects):
        if ob.type == "ARMATURE":
            arm_obj = ob
        elif ob.type == "MESH":
            if "Icosphere" in ob.name or len(ob.vertex_groups) == 0:
                bpy.data.objects.remove(ob, do_unlink=True)
            else:
                meshes.append(ob)

    if arm_obj is None:
        raise RuntimeError(f"No armature in {vrm_path}")

    # Prune blendshapes down to Blink, Angry, Joy, BattleShout
    face_obj = next((m for m in meshes if "Face" in m.name), None)
    _prune_shape_keys(face_obj, cfg["keep_shapes"])

    # Grade & resize textures to max 512px via temp PNGs (preserving alpha!)
    with tempfile.TemporaryDirectory(prefix="neon_vrm_") as tmp_dir:
        img_remap = {}
        for mat in bpy.data.materials:
            if not mat.use_nodes:
                continue
            mlow = mat.name.lower()
            grade_fn = None
            if not _is_protected_skin_or_eye(mlow):
                if "eyeiris" in mlow and cfg.get("iris_tint"):
                    tgt = cfg["iris_tint"]
                    grade_fn = lambda rgb, t=tgt: _grade_tint_blend(rgb, t, 0.72, 1.08)
                elif "hair" in mlow and cfg.get("hair_tint"):
                    tgt, bl, vm = cfg["hair_tint"]
                    grade_fn = lambda rgb, t=tgt, b=bl, v=vm: _grade_tint_blend(rgb, t, b, v)
                elif any(k in mlow for k in ("tops", "bottoms", "shoes", "accessory")) and cfg.get("cloth_tint"):
                    tgt, bl, vm = cfg["cloth_tint"]
                    grade_fn = lambda rgb, t=tgt, b=bl, v=vm: _grade_tint_blend(rgb, t, b, v)
            primary_tex = None
            for node in mat.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image is not None:
                    orig_im = node.image
                    if orig_im.name in img_remap:
                        node.image = img_remap[orig_im.name]
                    else:
                        processed = _process_material_image(orig_im, tmp_dir, max_dim=512, grade_fn=grade_fn)
                        img_remap[orig_im.name] = processed
                        node.image = processed
                    if primary_tex is None:
                        primary_tex = node
            if primary_tex is not None:
                bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
                if bsdf is not None:
                    bc_in = bsdf.inputs.get("Base Color")
                    if bc_in is not None:
                        for lk in list(bc_in.links):
                            mat.node_tree.links.remove(lk)
                        bc_in.default_value = (1.0, 1.0, 1.0, 1.0)
                        mat.node_tree.links.new(primary_tex.outputs["Color"], bc_in)

    # Build Blender-sculpted, bone-skinned armor relative to actual bone rest positions
    # Determine forward axis in Blender space from Foot -> ToeBase
    foot_l = _find_bone_head(arm_obj, "J_Bip_L_Foot")
    toe_l = _find_bone_head(arm_obj, "J_Bip_L_ToeBase")
    fwd_y = 1.0 if (toe_l.y - foot_l.y) >= 0.0 else -1.0
    # Left is X < 0 in VRoid import; yaw_front points curved plates toward fwd_y
    yaw_front = 0.0 if fwd_y > 0.0 else math.pi
    yaw_back = math.pi if fwd_y > 0.0 else 0.0

    hips = _find_bone_head(arm_obj, "J_Bip_C_Hips")
    chest = _find_bone_head(arm_obj, "J_Bip_C_UpperChest")
    head = _find_bone_head(arm_obj, "J_Bip_C_Head")
    head_t = arm_obj.data.bones["J_Bip_C_Head"].tail_local.copy()
    sh_l = _find_bone_head(arm_obj, "J_Bip_L_UpperArm")
    sh_r = _find_bone_head(arm_obj, "J_Bip_R_UpperArm")
    el_l = _find_bone_head(arm_obj, "J_Bip_L_LowerArm")
    el_r = _find_bone_head(arm_obj, "J_Bip_R_LowerArm")
    ha_l = _find_bone_head(arm_obj, "J_Bip_L_Hand")
    ha_r = _find_bone_head(arm_obj, "J_Bip_R_Hand")
    ul_l = _find_bone_head(arm_obj, "J_Bip_L_UpperLeg")
    ul_r = _find_bone_head(arm_obj, "J_Bip_R_UpperLeg")
    ll_l = _find_bone_head(arm_obj, "J_Bip_L_LowerLeg")
    ll_r = _find_bone_head(arm_obj, "J_Bip_R_LowerLeg")
    fl_l = _find_bone_head(arm_obj, "J_Bip_L_Foot")
    fl_r = _find_bone_head(arm_obj, "J_Bip_R_Foot")
    h_scale = (head.z / 1.684)

    p_mat = make_pbr_mat(f"{cfg['id']}_ArmorPrimary", base=cfg["armor_primary"], rough=0.38, metal=0.72)
    t_mat = make_pbr_mat(f"{cfg['id']}_ArmorTrim", base=cfg["armor_trim"], rough=0.32, metal=0.88,
                         emit=cfg.get("trim_emit"), emit_strength=cfg.get("trim_emit_str", 0.0))
    c_mat = make_pbr_mat(f"{cfg['id']}_ArmorCloth", base=cfg["armor_cloth"], rough=0.68, metal=0.05)

    bm = bmesh.new()
    dl = bm.verts.layers.deform.verify()

    armor_bones = [
        "J_Bip_C_Hips", "J_Bip_C_UpperChest", "J_Bip_C_Head",
        "J_Bip_L_Shoulder", "J_Bip_L_UpperArm", "J_Bip_L_LowerArm",
        "J_Bip_R_Shoulder", "J_Bip_R_UpperArm", "J_Bip_R_LowerArm",
        "J_Bip_L_UpperLeg", "J_Bip_L_LowerLeg",
        "J_Bip_R_UpperLeg", "J_Bip_R_LowerLeg",
    ]
    vg_names = {bn: i for i, bn in enumerate(armor_bones)}

    is_female = cfg["vrm"] != "Sakurada_Fumiriya.vrm"

    def add_sode_pauldron(side_s, sh_pos, el_pos, layers=2, wide=1.0):
        sh_bn = "J_Bip_L_Shoulder" if side_s < 0 else "J_Bip_R_Shoulder"
        ua_bn = "J_Bip_L_UpperArm" if side_s < 0 else "J_Bip_R_UpperArm"
        w = [(vg_names[sh_bn], 0.88), (vg_names[ua_bn], 0.12)]
        out_dir = Vector((side_s, 0.0, 0.0))
        yaw_out = -math.pi * 0.5 if side_s < 0 else math.pi * 0.5
        base = sh_pos.lerp(el_pos, 0.24) + Vector((0, 0, 0.036 * h_scale))
        for li in range(layers):
            drop = li * 0.042 * h_scale
            off = base + out_dir * (li * 0.014) * h_scale * wide + Vector((0, 0, -drop))
            _add_curved_plate(
                bm, off, radius=0.072 * h_scale * wide, arc_span=1.95,
                height=0.040 * h_scale, thickness=0.010 * h_scale,
                rot_euler=(0.0, -side_s * 0.28, yaw_out), segs=9, mat_idx=0, vg_weights=w, vg_layer=dl
            )
            _add_curved_plate(
                bm, off + Vector((0, 0, -0.018 * h_scale)), radius=0.074 * h_scale * wide, arc_span=2.00,
                height=0.010 * h_scale, thickness=0.012 * h_scale,
                rot_euler=(0.0, -side_s * 0.28, yaw_out), segs=9, mat_idx=1, vg_weights=w, vg_layer=dl
            )

    def add_bracer(side_s, el_pos, ha_pos):
        bn = "J_Bip_L_LowerArm" if side_s < 0 else "J_Bip_R_LowerArm"
        w = [(vg_names[bn], 1.0)]
        mid = el_pos.lerp(ha_pos, 0.50)
        r_elbow = (0.028 if is_female else 0.034) * h_scale
        r_wrist = (0.023 if is_female else 0.029) * h_scale
        # With rot_euler=(0, +pi/2, 0): local +Z maps to +X and -Z maps to -X; Left arm is -X, Right arm is +X
        r_bot, r_top = (r_wrist, r_elbow) if side_s < 0 else (r_elbow, r_wrist)
        _add_curved_plate(
            bm, mid, radius=r_bot, radius_top=r_top, arc_span=math.pi * 1.32,
            height=0.125 * h_scale, thickness=0.008 * h_scale,
            rot_euler=(0.0, math.pi * 0.5, 0.0), segs=10, mat_idx=0, vg_weights=w, vg_layer=dl
        )
        cuff_pos = el_pos.lerp(ha_pos, 0.72)
        _add_curved_plate(
            bm, cuff_pos, radius=r_wrist + 0.001 * h_scale, radius_top=r_wrist + 0.001 * h_scale, arc_span=math.pi * 1.38,
            height=0.015 * h_scale, thickness=0.010 * h_scale,
            rot_euler=(0.0, math.pi * 0.5, 0.0), segs=10, mat_idx=1, vg_weights=w, vg_layer=dl
        )

    def add_greave(side_s, knee_pos, foot_pos):
        bn = "J_Bip_L_LowerLeg" if side_s < 0 else "J_Bip_R_LowerLeg"
        w = [(vg_names[bn], 1.0)]
        mid = knee_pos.lerp(foot_pos, 0.48)
        _add_curved_plate(
            bm, mid + Vector((0, fwd_y * 0.012 * h_scale, 0)), radius=0.048 * h_scale, arc_span=1.65,
            height=0.22 * h_scale, thickness=0.011 * h_scale,
            yaw_center=yaw_front, tilt_x=0.0, segs=8, mat_idx=0, vg_weights=w, vg_layer=dl
        )
        _add_curved_plate(
            bm, mid + Vector((0, fwd_y * 0.014 * h_scale, 0.095 * h_scale)), radius=0.052 * h_scale, arc_span=1.35,
            height=0.022 * h_scale, thickness=0.014 * h_scale,
            yaw_center=yaw_front, tilt_x=0.0, segs=6, mat_idx=1, vg_weights=w, vg_layer=dl
        )

    def add_obi_and_saya(with_saya=True):
        w = [(vg_names["J_Bip_C_Hips"], 1.0)]
        obi_c = hips + Vector((0, 0, 0.072 * h_scale))
        ax = 1.14 if is_female else 1.22
        ay = 0.88 if is_female else 0.90
        _add_curved_plate(bm, obi_c, radius=0.116 * h_scale, arc_span=math.tau * 0.99,
                          height=0.060 * h_scale, thickness=0.010 * h_scale,
                          yaw_center=0.0, segs=20, mat_idx=2, vg_weights=w, vg_layer=dl,
                          aspect_x=ax, aspect_y=ay)
        _add_curved_plate(bm, obi_c + Vector((0, 0, 0.026 * h_scale)), radius=0.119 * h_scale, arc_span=math.tau * 0.99,
                          height=0.012 * h_scale, thickness=0.012 * h_scale,
                          yaw_center=0.0, segs=20, mat_idx=1, vg_weights=w, vg_layer=dl,
                          aspect_x=ax, aspect_y=ay)
        # Small stylized right-hip tasset plate
        tasset_c = obi_c + Vector((0.128 * h_scale * ax * 0.92, 0.0, -0.048 * h_scale))
        _add_box(bm, (0.014 * h_scale, 0.078 * h_scale, 0.095 * h_scale),
                 tasset_c, rot=(0.0, math.radians(-14), 0.0), bevel=0.003, mat_idx=0, vg_idx=w[0][0], vg_layer=dl)
        _add_box(bm, (0.018 * h_scale, 0.082 * h_scale, 0.014 * h_scale),
                 tasset_c + Vector((0.008 * h_scale, 0.0, -0.044 * h_scale)),
                 rot=(0.0, math.radians(-14), 0.0), bevel=0.002, mat_idx=1, vg_idx=w[0][0], vg_layer=dl)
        if with_saya:
            # Lacquered katana scabbard angled cleanly off left hip (-X side)
            p0 = hips + Vector((-0.148 * h_scale, fwd_y * 0.14 * h_scale, 0.06 * h_scale))
            p1 = hips + Vector((-0.200 * h_scale, -fwd_y * 0.34 * h_scale, -0.14 * h_scale))
            p2 = hips + Vector((-0.228 * h_scale, -fwd_y * 0.68 * h_scale, -0.28 * h_scale))
            _add_tube(bm, [p0, p1, p2], [0.018 * h_scale, 0.016 * h_scale, 0.013 * h_scale],
                      segs=8, mat_idx=0, vg_weights=w, vg_layer=dl)
            _add_tube(bm, [p0, p0.lerp(p1, 0.12)], [0.022 * h_scale, 0.021 * h_scale],
                      segs=8, mat_idx=1, vg_weights=w, vg_layer=dl)

    style = cfg["style"]
    if style == "raikiri":
        add_sode_pauldron(-1.0, sh_l, el_l, layers=3, wide=1.10)
        add_sode_pauldron(1.0, sh_r, el_r, layers=3, wide=1.10)
        add_bracer(-1.0, el_l, ha_l)
        add_bracer(1.0, el_r, ha_r)
        add_greave(-1.0, ll_l, fl_l)
        add_greave(1.0, ll_r, fl_r)
        add_obi_and_saya(True)
        # Chest electro shogun crest
        wc = [(vg_names["J_Bip_C_UpperChest"], 1.0)]
        _add_box(bm, (0.09 * h_scale, 0.018 * h_scale, 0.07 * h_scale),
                 chest + Vector((0, fwd_y * 0.105 * h_scale, 0.06 * h_scale)),
                 rot=(0, math.radians(45), 0), bevel=0.004, mat_idx=1, vg_idx=wc[0][0], vg_layer=dl)
        # Swept forehead brow-crest
        wh = [(vg_names["J_Bip_C_Head"], 1.0)]
        hc = head + Vector((0, fwd_y * 0.01 * h_scale, 0.145 * h_scale))
        _add_curved_plate(bm, hc, radius=0.092 * h_scale, arc_span=2.2,
                          height=0.022 * h_scale, thickness=0.010 * h_scale,
                          yaw_center=yaw_front, segs=10, mat_idx=0, vg_weights=wh, vg_layer=dl)
        for sx in (-1.0, 1.0):
            _add_tube(bm, [
                hc + Vector((sx * 0.015 * h_scale, fwd_y * 0.102 * h_scale, 0.005 * h_scale)),
                hc + Vector((sx * 0.09 * h_scale, fwd_y * 0.115 * h_scale, 0.055 * h_scale)),
                hc + Vector((sx * 0.16 * h_scale, fwd_y * 0.075 * h_scale, 0.115 * h_scale)),
            ], [0.012 * h_scale, 0.009 * h_scale, 0.003 * h_scale], segs=6, mat_idx=1, vg_weights=wh, vg_layer=dl)

    elif style == "kaze_rival":
        # Asymmetric heavy dragon-scale shoulder pauldron on left (-X)
        add_sode_pauldron(-1.0, sh_l, el_l, layers=3, wide=1.22)
        add_sode_pauldron(1.0, sh_r, el_r, layers=1, wide=0.95)
        add_bracer(-1.0, el_l, ha_l)
        add_bracer(1.0, el_r, ha_r)
        add_greave(-1.0, ll_l, fl_l)
        add_greave(1.0, ll_r, fl_r)
        add_obi_and_saya(True)
        # Sculpted Oni Menpo half-mask covering lower jaw/cheeks
        wh = [(vg_names["J_Bip_C_Head"], 1.0)]
        mask_c = head + Vector((0, fwd_y * 0.018 * h_scale, 0.058 * h_scale))
        _add_curved_plate(bm, mask_c, radius=0.082 * h_scale, arc_span=1.95,
                          height=0.068 * h_scale, thickness=0.012 * h_scale,
                          yaw_center=yaw_front, tilt_x=0.10 * fwd_y, segs=10, mat_idx=0, vg_weights=wh, vg_layer=dl)
        _add_curved_plate(bm, mask_c + Vector((0, 0, -0.022 * h_scale)), radius=0.086 * h_scale, arc_span=1.65,
                          height=0.014 * h_scale, thickness=0.014 * h_scale,
                          yaw_center=yaw_front, tilt_x=0.10 * fwd_y, segs=8, mat_idx=1, vg_weights=wh, vg_layer=dl)
        # Oni fangs / jaw ridges
        for sx in (-1.0, 1.0):
            _add_tube(bm, [
                mask_c + Vector((sx * 0.032 * h_scale, fwd_y * 0.088 * h_scale, -0.012 * h_scale)),
                mask_c + Vector((sx * 0.042 * h_scale, fwd_y * 0.102 * h_scale, 0.018 * h_scale)),
            ], [0.009 * h_scale, 0.003 * h_scale], segs=5, mat_idx=1, vg_weights=wh, vg_layer=dl)
        # Dramatic curved obsidian-and-crimson Kabuto Oni horns!
        hc = head + Vector((0, fwd_y * 0.01 * h_scale, 0.155 * h_scale))
        _add_curved_plate(bm, hc, radius=0.095 * h_scale, arc_span=2.3,
                          height=0.028 * h_scale, thickness=0.011 * h_scale,
                          yaw_center=yaw_front, segs=10, mat_idx=0, vg_weights=wh, vg_layer=dl)
        for sx in (-1.0, 1.0):
            _add_tube(bm, [
                hc + Vector((sx * 0.050 * h_scale, fwd_y * 0.085 * h_scale, 0.005 * h_scale)),
                hc + Vector((sx * 0.105 * h_scale, fwd_y * 0.095 * h_scale, 0.095 * h_scale)),
                hc + Vector((sx * 0.150 * h_scale, fwd_y * 0.040 * h_scale, 0.195 * h_scale)),
            ], [0.020 * h_scale, 0.013 * h_scale, 0.004 * h_scale], segs=7, mat_idx=1, vg_weights=wh, vg_layer=dl)

    elif style == "shibu":
        add_sode_pauldron(-1.0, sh_l, el_l, layers=1, wide=0.92)
        add_sode_pauldron(1.0, sh_r, el_r, layers=1, wide=0.92)
        add_bracer(-1.0, el_l, ha_l)
        add_bracer(1.0, el_r, ha_r)
        add_obi_and_saya(True)
        # Kunai thigh strap on right leg (+X)
        wl = [(vg_names["J_Bip_R_UpperLeg"], 1.0)]
        th_c = ul_r.lerp(ll_r, 0.34)
        _add_curved_plate(bm, th_c, radius=0.068 * h_scale, arc_span=math.tau * 0.99,
                          height=0.036 * h_scale, thickness=0.010 * h_scale,
                          yaw_center=0.0, segs=12, mat_idx=2, vg_weights=wl, vg_layer=dl)
        _add_box(bm, (0.018 * h_scale, 0.026 * h_scale, 0.095 * h_scale),
                 th_c + Vector((0.078 * h_scale, 0, 0)), bevel=0.003, mat_idx=1, vg_idx=wl[0][0], vg_layer=dl)
        # Twin crimson shinobi hairpin fins
        wh = [(vg_names["J_Bip_C_Head"], 1.0)]
        hc = head + Vector((0, 0, 0.155 * h_scale))
        for sx in (-1.0, 1.0):
            _add_tube(bm, [
                hc + Vector((sx * 0.095 * h_scale, fwd_y * 0.01 * h_scale, 0.0)),
                hc + Vector((sx * 0.165 * h_scale, -fwd_y * 0.06 * h_scale, 0.075 * h_scale)),
            ], [0.013 * h_scale, 0.003 * h_scale], segs=6, mat_idx=1, vg_weights=wh, vg_layer=dl)

    elif style == "vanguard":
        add_sode_pauldron(-1.0, sh_l, el_l, layers=2, wide=1.08)
        add_sode_pauldron(1.0, sh_r, el_r, layers=2, wide=1.08)
        add_bracer(-1.0, el_l, ha_l)
        add_bracer(1.0, el_r, ha_r)
        add_greave(-1.0, ll_l, fl_l)
        add_greave(1.0, ll_r, fl_r)
        add_obi_and_saya(False)
        # Gold-edged collar gorget
        wc = [(vg_names["J_Bip_C_UpperChest"], 1.0)]
        _add_curved_plate(bm, chest + Vector((0, 0, 0.095 * h_scale)), radius=0.095 * h_scale, arc_span=2.8,
                          height=0.032 * h_scale, thickness=0.010 * h_scale,
                          yaw_center=yaw_front, segs=12, mat_idx=1, vg_weights=wc, vg_layer=dl)
        # Twin swept Valkyrie wing-crest hairpins
        wh = [(vg_names["J_Bip_C_Head"], 1.0)]
        hc = head + Vector((0, 0, 0.155 * h_scale))
        for sx in (-1.0, 1.0):
            _add_tube(bm, [
                hc + Vector((sx * 0.095 * h_scale, fwd_y * 0.015 * h_scale, -0.01 * h_scale)),
                hc + Vector((sx * 0.155 * h_scale, -fwd_y * 0.04 * h_scale, 0.055 * h_scale)),
                hc + Vector((sx * 0.195 * h_scale, -fwd_y * 0.11 * h_scale, 0.135 * h_scale)),
            ], [0.018 * h_scale, 0.014 * h_scale, 0.004 * h_scale], segs=6, mat_idx=1, vg_weights=wh, vg_layer=dl)

    elif style == "fumiriya":
        # Asymmetric paladin shoulder shield on left (-X)
        add_sode_pauldron(-1.0, sh_l, el_l, layers=3, wide=1.18)
        add_bracer(-1.0, el_l, ha_l)
        add_bracer(1.0, el_r, ha_r)
        add_greave(-1.0, ll_l, fl_l)
        add_greave(1.0, ll_r, fl_r)
        add_obi_and_saya(False)
        # Flared dawn-gold collar mantle
        wc = [(vg_names["J_Bip_C_UpperChest"], 1.0)]
        _add_curved_plate(bm, chest + Vector((0, 0, 0.095 * h_scale)), radius=0.105 * h_scale, arc_span=math.tau * 0.85,
                          height=0.036 * h_scale, thickness=0.011 * h_scale,
                          yaw_center=yaw_back, segs=14, mat_idx=1, vg_weights=wc, vg_layer=dl)
        # Celestial crescent circlet
        wh = [(vg_names["J_Bip_C_Head"], 1.0)]
        hc = head + Vector((0, fwd_y * 0.015 * h_scale, 0.165 * h_scale))
        _add_curved_plate(bm, hc, radius=0.098 * h_scale, arc_span=2.3,
                          height=0.018 * h_scale, thickness=0.009 * h_scale,
                          yaw_center=yaw_front, segs=12, mat_idx=1, vg_weights=wh, vg_layer=dl)
        _add_tube(bm, [
            hc + Vector((-0.065 * h_scale, fwd_y * 0.105 * h_scale, 0.055 * h_scale)),
            hc + Vector((0.0, fwd_y * 0.112 * h_scale, 0.012 * h_scale)),
            hc + Vector((0.065 * h_scale, fwd_y * 0.105 * h_scale, 0.055 * h_scale)),
        ], [0.005 * h_scale, 0.014 * h_scale, 0.005 * h_scale], segs=6, mat_idx=1, vg_weights=wh, vg_layer=dl)

    armor_ob = _new_bm_obj(cfg["armor_name"], bm, [p_mat, t_mat, c_mat], parent=arm_obj, arm_obj=arm_obj)
    for bn in armor_bones:
        armor_ob.vertex_groups.new(name=bn)

    out_path = os.path.join(OUT_DIRS[0], cfg["out"])
    export_glb(out_path, [arm_obj] + meshes + [armor_ob])
    return arm_obj, meshes + [armor_ob]


# ---------------------------------------------------------------------------
# 100% Blender-Sculpted 22-Bone Samurai Mecha (char_kensei_mech.glb)
# ---------------------------------------------------------------------------

def build_kensei_mech():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Author facing -Y in Blender so glTF Y-up export faces +Z!
    arm_data = bpy.data.armatures.new("KenseiMech_Armature")
    arm_obj = bpy.data.objects.new("Armature", arm_data)
    bpy.context.scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    def add_bone(name, head, tail, parent_name=None):
        eb = arm_data.edit_bones.new(name)
        eb.head = Vector(head)
        eb.tail = Vector(tail)
        if parent_name:
            eb.parent = arm_data.edit_bones[parent_name]
        return eb

    # Exact 22-bone heroic 8-head Gundam/Samurai rig (height ~2.00m, feet at z=0)
    add_bone("Hips", (0, 0, 1.00), (0, 0, 1.12))
    add_bone("Spine", (0, 0, 1.12), (0, 0, 1.28), "Hips")
    add_bone("Spine1", (0, 0, 1.28), (0, 0, 1.44), "Spine")
    add_bone("Spine2", (0, 0, 1.44), (0, 0, 1.62), "Spine1")
    add_bone("Neck", (0, 0, 1.62), (0, 0, 1.72), "Spine2")
    add_bone("Head", (0, 0, 1.72), (0, 0, 1.98), "Neck")

    # Left = +X in facing -Y (Wait: looking down -Y, +X is to the RIGHT of viewer?
    # Looking from -Y toward +Y (front view): viewer's left is -X, viewer's right is +X.
    # For a character facing -Y, their LEFT arm is at +X and RIGHT arm is at -X!
    for side, sgn in (("Left", 1.0), ("Right", -1.0)):
        add_bone(f"{side}Shoulder", (sgn * 0.08, 0, 1.56), (sgn * 0.24, 0, 1.54), "Spine2")
        add_bone(f"{side}UpperArm", (sgn * 0.24, 0, 1.54), (sgn * 0.56, 0, 1.52), f"{side}Shoulder")
        add_bone(f"{side}LowerArm", (sgn * 0.56, 0, 1.52), (sgn * 0.84, 0, 1.52), f"{side}UpperArm")
        add_bone(f"{side}Hand", (sgn * 0.84, 0, 1.52), (sgn * 0.96, 0, 1.52), f"{side}LowerArm")

        add_bone(f"{side}UpperLeg", (sgn * 0.14, 0, 0.96), (sgn * 0.15, 0, 0.54), "Hips")
        add_bone(f"{side}LowerLeg", (sgn * 0.15, 0, 0.54), (sgn * 0.16, 0, 0.12), f"{side}UpperLeg")
        add_bone(f"{side}Foot", (sgn * 0.16, 0, 0.12), (sgn * 0.16, -0.14, 0.04), f"{side}LowerLeg")
        add_bone(f"{side}Toes", (sgn * 0.16, -0.14, 0.04), (sgn * 0.16, -0.24, 0.02), f"{side}Foot")

    bpy.ops.object.mode_set(mode="OBJECT")

    m_prim = make_pbr_mat("Mech_ArmorPrimary", base=(0.78, 0.77, 0.73), rough=0.34, metal=0.68)
    m_dark = make_pbr_mat("Mech_ArmorDark", base=(0.16, 0.16, 0.20), rough=0.46, metal=0.72)
    m_trim = make_pbr_mat("Mech_TrimGold", base=(0.88, 0.68, 0.26), rough=0.28, metal=0.92)
    m_core = make_pbr_mat("Mech_CoreGlow", base=(1.0, 0.82, 0.30), rough=0.18, metal=0.0,
                          emit=(1.0, 0.76, 0.22), emit_strength=3.6)

    bone_list = [b.name for b in arm_data.bones]
    bidx = {bn: i for i, bn in enumerate(bone_list)}

    bm = bmesh.new()
    dl = bm.verts.layers.deform.verify()

    # Pelvis & Kusazuri samurai skirt plates (Hips)
    _add_box(bm, (0.38, 0.25, 0.18), (0, 0, 1.00), bevel=0.025, mat_idx=1, vg_idx=bidx["Hips"], vg_layer=dl)
    _add_box(bm, (0.42, 0.28, 0.05), (0, 0, 1.06), bevel=0.012, mat_idx=2, vg_idx=bidx["Hips"], vg_layer=dl)
    _add_box(bm, (0.12, 0.06, 0.18), (0, -0.15, 0.94), bevel=0.012, mat_idx=0, vg_idx=bidx["Hips"], vg_layer=dl)
    for sgn in (-1.0, 1.0):
        _add_box(bm, (0.045, 0.26, 0.26), (sgn * 0.23, 0, 0.91), rot=(0, -sgn * 0.24, 0), bevel=0.01, mat_idx=0, vg_idx=bidx["Hips"], vg_layer=dl)
        _add_box(bm, (0.052, 0.24, 0.03), (sgn * 0.255, 0, 0.80), rot=(0, -sgn * 0.24, 0), bevel=0.005, mat_idx=2, vg_idx=bidx["Hips"], vg_layer=dl)

    # Abdomen pistons (Spine / Spine1)
    _add_cyl(bm, 0.13, 0.15, 0.20, 10, (0, 0, 1.18), mat_idx=1, vg_idx=bidx["Spine"], vg_layer=dl)
    _add_box(bm, (0.30, 0.22, 0.16), (0, 0, 1.32), bevel=0.02, mat_idx=1, vg_idx=bidx["Spine1"], vg_layer=dl)
    _add_box(bm, (0.32, 0.24, 0.045), (0, 0, 1.26), bevel=0.008, mat_idx=2, vg_idx=bidx["Spine1"], vg_layer=dl)

    # Layered Samurai Chest Cuirass + Solar Reactor Core (Spine2) — offset front slab cleanly to avoid overlap
    _add_box(bm, (0.44, 0.28, 0.28), (0, 0.02, 1.50), bevel=0.026, mat_idx=0, vg_idx=bidx["Spine2"], vg_layer=dl)
    _add_box(bm, (0.48, 0.10, 0.18), (0, -0.145, 1.54), bevel=0.018, mat_idx=0, vg_idx=bidx["Spine2"], vg_layer=dl)
    _add_box(bm, (0.28, 0.16, 0.14), (0, 0.19, 1.52), bevel=0.02, mat_idx=1, vg_idx=bidx["Spine2"], vg_layer=dl)
    # Backpack thruster vents
    for sgn in (-1.0, 1.0):
        _add_cyl(bm, 0.042, 0.055, 0.12, 8, (sgn * 0.09, 0.26, 1.48), rot=(math.radians(78), 0, 0), mat_idx=2, vg_idx=bidx["Spine2"], vg_layer=dl)
        _add_cyl(bm, 0.028, 0.028, 0.02, 8, (sgn * 0.09, 0.315, 1.47), rot=(math.radians(78), 0, 0), mat_idx=3, vg_idx=bidx["Spine2"], vg_layer=dl)
    # Glowing chest core ring + lens seated cleanly in front of chest slab
    _add_cyl(bm, 0.084, 0.074, 0.045, 12, (0, -0.20, 1.53), rot=(math.pi * 0.5, 0, 0), mat_idx=2, vg_idx=bidx["Spine2"], vg_layer=dl)
    _add_cyl(bm, 0.056, 0.052, 0.052, 12, (0, -0.21, 1.53), rot=(math.pi * 0.5, 0, 0), mat_idx=3, vg_idx=bidx["Spine2"], vg_layer=dl)
    # Collar gorget
    _add_box(bm, (0.28, 0.24, 0.07), (0, 0.02, 1.65), bevel=0.015, mat_idx=2, vg_idx=bidx["Spine2"], vg_layer=dl)

    # Neck & Kabuto Samurai Helm (Head)
    _add_cyl(bm, 0.072, 0.068, 0.12, 10, (0, 0, 1.68), mat_idx=1, vg_idx=bidx["Neck"], vg_layer=dl)
    _add_box(bm, (0.22, 0.23, 0.22), (0, 0.0, 1.82), bevel=0.035, mat_idx=0, vg_idx=bidx["Head"], vg_layer=dl)
    # Kabuto neck guard flare
    _add_box(bm, (0.30, 0.22, 0.10), (0, 0.06, 1.74), rot=(0.24, 0, 0), bevel=0.018, mat_idx=1, vg_idx=bidx["Head"], vg_layer=dl)
    # Glowing visor T-slit
    _add_box(bm, (0.16, 0.04, 0.032), (0, -0.118, 1.81), bevel=0.004, mat_idx=3, vg_idx=bidx["Head"], vg_layer=dl)
    _add_box(bm, (0.04, 0.04, 0.065), (0, -0.118, 1.795), bevel=0.004, mat_idx=3, vg_idx=bidx["Head"], vg_layer=dl)
    # Faceplate chin guard
    _add_box(bm, (0.15, 0.06, 0.08), (0, -0.108, 1.745), bevel=0.012, mat_idx=1, vg_idx=bidx["Head"], vg_layer=dl)
    # Sweeping Kuwagata gold samurai crest!
    for sgn in (-1.0, 1.0):
        _add_tube(bm, [
            (sgn * 0.02, -0.13, 1.88),
            (sgn * 0.12, -0.15, 1.97),
            (sgn * 0.23, -0.10, 2.08),
        ], [0.022, 0.018, 0.006], segs=6, mat_idx=2, vg_weights=[(bidx["Head"], 1.0)], vg_layer=dl)

    # Arms, Tiered Sode Pauldrons, Forearm Shields, Fists & Legs
    for side, sgn in (("Left", 1.0), ("Right", -1.0)):
        # Layered shoulder sode armor
        _add_box(bm, (0.16, 0.26, 0.22), (sgn * 0.27, 0, 1.56), rot=(0, -sgn * 0.18, 0), bevel=0.02, mat_idx=0, vg_idx=bidx[f"{side}Shoulder"], vg_layer=dl)
        _add_box(bm, (0.18, 0.28, 0.036), (sgn * 0.29, 0, 1.46), rot=(0, -sgn * 0.18, 0), bevel=0.006, mat_idx=2, vg_idx=bidx[f"{side}Shoulder"], vg_layer=dl)
        _add_box(bm, (0.15, 0.24, 0.07), (sgn * 0.30, 0, 1.66), rot=(0, -sgn * 0.32, 0), bevel=0.01, mat_idx=2, vg_idx=bidx[f"{side}Shoulder"], vg_layer=dl)

        # Upper arm
        _add_box(bm, (0.28, 0.13, 0.13), (sgn * 0.41, 0, 1.53), bevel=0.02, mat_idx=1, vg_idx=bidx[f"{side}UpperArm"], vg_layer=dl)
        _add_cyl(bm, 0.072, 0.072, 0.14, 10, (sgn * 0.56, 0, 1.52), rot=(math.pi * 0.5, 0, 0), mat_idx=2, vg_idx=bidx[f"{side}LowerArm"], vg_layer=dl)
        # Armored forearm gauntlet
        _add_box(bm, (0.26, 0.15, 0.16), (sgn * 0.70, 0, 1.52), bevel=0.02, mat_idx=0, vg_idx=bidx[f"{side}LowerArm"], vg_layer=dl)
        _add_box(bm, (0.04, 0.16, 0.17), (sgn * 0.80, 0, 1.52), bevel=0.008, mat_idx=2, vg_idx=bidx[f"{side}LowerArm"], vg_layer=dl)
        # Fist
        _add_box(bm, (0.13, 0.11, 0.11), (sgn * 0.90, 0, 1.52), bevel=0.02, mat_idx=1, vg_idx=bidx[f"{side}Hand"], vg_layer=dl)

        # Thigh armor
        _add_box(bm, (0.18, 0.21, 0.40), (sgn * 0.145, 0, 0.75), bevel=0.024, mat_idx=1, vg_idx=bidx[f"{side}UpperLeg"], vg_layer=dl)
        _add_box(bm, (0.16, 0.06, 0.30), (sgn * 0.145, -0.10, 0.76), bevel=0.014, mat_idx=0, vg_idx=bidx[f"{side}UpperLeg"], vg_layer=dl)
        # Knee guard
        _add_box(bm, (0.15, 0.12, 0.15), (sgn * 0.155, -0.09, 0.54), bevel=0.02, mat_idx=2, vg_idx=bidx[f"{side}LowerLeg"], vg_layer=dl)
        # Tapered shin greave
        _add_box(bm, (0.19, 0.21, 0.39), (sgn * 0.155, 0, 0.33), bevel=0.024, mat_idx=0, vg_idx=bidx[f"{side}LowerLeg"], vg_layer=dl)
        _add_box(bm, (0.20, 0.22, 0.045), (sgn * 0.155, 0, 0.17), bevel=0.008, mat_idx=2, vg_idx=bidx[f"{side}LowerLeg"], vg_layer=dl)
        # Armored Samurai Sabaton foot & split toe
        _add_box(bm, (0.18, 0.22, 0.10), (sgn * 0.16, -0.04, 0.05), bevel=0.018, mat_idx=1, vg_idx=bidx[f"{side}Foot"], vg_layer=dl)
        _add_box(bm, (0.16, 0.12, 0.075), (sgn * 0.16, -0.18, 0.038), bevel=0.015, mat_idx=0, vg_idx=bidx[f"{side}Toes"], vg_layer=dl)

    mech_ob = _new_bm_obj("KenseiMech_Body", bm, [m_prim, m_dark, m_trim, m_core], parent=arm_obj, arm_obj=arm_obj)
    for bn in bone_list:
        mech_ob.vertex_groups.new(name=bn)

    out_path = os.path.join(OUT_DIRS[0], "char_kensei_mech.glb")
    export_glb(out_path, [arm_obj, mech_ob])
    return arm_obj, [mech_ob]


# ---------------------------------------------------------------------------
# Shogun Ward-Drone (char_spirit_drone.glb, replacing DamagedHelmet.glb)
# ---------------------------------------------------------------------------

def build_spirit_drone():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m_body = make_pbr_mat("Drone_Body", base=(0.12, 0.14, 0.19), rough=0.38, metal=0.80)
    m_trim = make_pbr_mat("Drone_Trim", base=(0.76, 0.62, 0.30), rough=0.30, metal=0.90)
    m_core = make_pbr_mat("Drone_Core", base=(0.24, 0.90, 1.0), rough=0.16, metal=0.0,
                          emit=(0.24, 0.90, 1.0), emit_strength=4.0)

    bm = bmesh.new()
    # Octagonal talisman chassis (centered at z=0.45m, facing -Y -> glTF +Z)
    _add_cyl(bm, 0.28, 0.28, 0.32, 8, (0, 0, 0.45), mat_idx=0)
    _add_cyl(bm, 0.20, 0.08, 0.16, 8, (0, 0, 0.68), mat_idx=1)
    _add_cyl(bm, 0.08, 0.20, 0.16, 8, (0, 0, 0.22), mat_idx=1)
    # Glowing forward optic eye (-Y)
    _add_cyl(bm, 0.125, 0.115, 0.08, 12, (0, -0.27, 0.45), rot=(math.pi * 0.5, 0, 0), mat_idx=1)
    _add_cyl(bm, 0.088, 0.085, 0.09, 12, (0, -0.285, 0.45), rot=(math.pi * 0.5, 0, 0), mat_idx=2)
    # Twin counter-tilted energy stabilizer rings
    for tilt_x, tilt_y, r in ((0.42, 0.36, 0.44), (-0.42, -0.36, 0.50)):
        _add_curved_plate(bm, (0, 0, 0.45), radius=r, arc_span=math.tau * 0.99,
                          height=0.036, thickness=0.024, tilt_x=tilt_x, segs=24, mat_idx=1)
        _add_curved_plate(bm, (0, 0, 0.45), radius=r - 0.008, arc_span=math.tau * 0.99,
                          height=0.012, thickness=0.012, tilt_x=tilt_x, segs=24, mat_idx=2)

    drone_ob = _new_bm_obj("SpiritDrone", bm, [m_body, m_trim, m_core])
    out_path = os.path.join(OUT_DIRS[0], "char_spirit_drone.glb")
    export_glb(out_path, [drone_ob])
    return drone_ob


# ---------------------------------------------------------------------------
# Character lineup configs
# ---------------------------------------------------------------------------

VRM_F_KEEP = {"target_12": "Blink", "target_0": "Angry", "target_2": "Joy", "target_29": "BattleShout"}
VRM_M_KEEP = {"target_10": "Blink", "target_2": "Angry", "target_3": "Joy", "target_23": "BattleShout"}

CONFIGS = [
    {
        "id": "raikiri",
        "out": "char_raikiri.glb",
        "vrm": "Sakurada_Fumiriya.vrm",
        "style": "raikiri",
        "armor_name": "Armor_Raikiri",
        "keep_shapes": VRM_M_KEEP,
        "cloth_tint": ((0.18, 0.19, 0.34), 0.72, 1.0),
        "hair_tint": ((0.76, 0.74, 0.92), 0.58, 1.15),
        "iris_tint": (0.68, 0.38, 1.0),
        "armor_primary": (0.19, 0.21, 0.36),
        "armor_trim": (0.70, 0.44, 1.0),
        "armor_cloth": (0.48, 0.30, 0.92),
        "trim_emit": (0.64, 0.36, 1.0),
        "trim_emit_str": 0.9,
    },
    {
        "id": "kaze_rival",
        "out": "char_kaze_rival.glb",
        "vrm": "Sakurada_Fumiriya.vrm",
        "style": "kaze_rival",
        "armor_name": "Armor_Kaze",
        "keep_shapes": VRM_M_KEEP,
        "cloth_tint": ((0.12, 0.11, 0.14), 0.80, 0.95),
        "hair_tint": ((0.18, 0.12, 0.16), 0.68, 0.90),
        "iris_tint": (0.98, 0.18, 0.28),
        "armor_primary": (0.14, 0.14, 0.18),
        "armor_trim": (0.94, 0.18, 0.28),
        "armor_cloth": (0.78, 0.14, 0.22),
        "trim_emit": (0.98, 0.20, 0.28),
        "trim_emit_str": 1.1,
    },
    {
        "id": "shibu",
        "out": "char_shibu.glb",
        "vrm": "Darkness_Shibu.vrm",
        "style": "shibu",
        "armor_name": "Armor_Shibu",
        "keep_shapes": VRM_F_KEEP,
        "cloth_tint": ((0.16, 0.15, 0.22), 0.45, 0.98),
        "hair_tint": ((0.64, 0.08, 0.14), 0.86, 1.02),
        "iris_tint": (0.98, 0.26, 0.46),
        "armor_primary": (0.18, 0.18, 0.24),
        "armor_trim": (0.96, 0.24, 0.44),
        "armor_cloth": (0.82, 0.16, 0.34),
        "trim_emit": (0.96, 0.24, 0.44),
        "trim_emit_str": 0.9,
    },
    {
        "id": "vanguard",
        "out": "char_vanguard.glb",
        "vrm": "Vita.vrm",
        "style": "vanguard",
        "armor_name": "Armor_Vanguard",
        "keep_shapes": VRM_F_KEEP,
        "cloth_tint": ((0.96, 0.68, 0.80), 0.85, 1.12),
        "hair_tint": ((0.98, 0.72, 0.82), 0.62, 1.10),
        "iris_tint": (0.98, 0.46, 0.66),
        "armor_primary": (0.88, 0.85, 0.90),
        "armor_trim": (0.96, 0.44, 0.70),
        "armor_cloth": (0.92, 0.52, 0.68),
        "trim_emit": (0.96, 0.46, 0.74),
        "trim_emit_str": 0.65,
    },
    {
        "id": "fumiriya",
        "out": "char_fumiriya.glb",
        "vrm": "Vita.vrm",
        "style": "fumiriya",
        "armor_name": "Armor_Fumiriya",
        "keep_shapes": VRM_F_KEEP,
        "cloth_tint": ((0.14, 0.30, 0.62), 0.72, 1.04),
        "hair_tint": ((0.76, 0.88, 0.98), 0.58, 1.12),
        "iris_tint": (0.20, 0.86, 1.0),
        "armor_primary": (0.86, 0.90, 0.95),
        "armor_trim": (0.26, 0.86, 0.98),
        "armor_cloth": (0.20, 0.42, 0.76),
        "trim_emit": (0.28, 0.88, 1.0),
        "trim_emit_str": 0.85,
    },
]

# 1. Export all 7 GLBs cleanly one at a time
for cfg in CONFIGS:
    build_anime_character(cfg)
build_kensei_mech()
build_spirit_drone()

# 2. Render combined lineup preview of all 7 exported GLBs facing the camera
if PREVIEW_PNG:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    os.makedirs(os.path.dirname(PREVIEW_PNG), exist_ok=True)
    lineup = [
        ("char_raikiri.glb", -4.4),
        ("char_kaze_rival.glb", -2.95),
        ("char_shibu.glb", -1.5),
        ("char_vanguard.glb", -0.05),
        ("char_fumiriya.glb", 1.4),
        ("char_kensei_mech.glb", 3.05),
        ("char_spirit_drone.glb", 4.55),
    ]
    for fn, xpos in lineup:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIRS[0], fn))
        added = [o for o in bpy.data.objects if o not in before]
        roots = [o for o in added if o.parent is None]
        for r in roots:
            r.location = (xpos, 0.0, 0.55 if "drone" in fn else 0.0)
            r.rotation_mode = "XYZ"
            if fn in ("char_raikiri.glb", "char_kaze_rival.glb", "char_shibu.glb", "char_vanguard.glb", "char_fumiriya.glb"):
                r.rotation_euler = (0.0, 0.0, math.pi)

    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 12
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 3
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 640
    sc.render.image_settings.file_format = "PNG"

    # Soft studio floor
    bm_g = bmesh.new()
    _add_box(bm_g, (16.0, 8.0, 0.1), (0.0, 0.0, -0.05), mat_idx=0)
    _new_bm_obj("_Floor", bm_g, [make_pbr_mat("Floor", base=(0.14, 0.16, 0.21), rough=0.82, metal=0.1)])

    world = bpy.data.worlds.new("Studio")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.20, 0.24, 0.30, 1.0)
        bg.inputs["Strength"].default_value = 1.6

    sd = bpy.data.lights.new("Key", type="SUN")
    sd.energy = 3.2
    sd.color = (1.0, 0.94, 0.86)
    sun = bpy.data.objects.new("Key", sd)
    sun.rotation_euler = (math.radians(52), 0.0, math.radians(-24))
    sc.collection.objects.link(sun)

    cd = bpy.data.cameras.new("Cam")
    cd.lens = 32.0
    cam = bpy.data.objects.new("Cam", cd)
    cam.location = (0.05, -10.5, 1.38)
    cam.rotation_euler = (Vector((0.05, 0.0, 1.02)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.filepath = PREVIEW_PNG
    bpy.ops.render.render(write_still=True)
    print(f"[chars] rendered lineup -> {PREVIEW_PNG}")
