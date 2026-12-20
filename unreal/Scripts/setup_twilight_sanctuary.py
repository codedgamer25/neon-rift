"""One-click Unreal Engine 5.4+ Python Editor builder for Neon Rift 3D — Twilight Sanctuary.

Run inside UE5 Editor (Output Log -> Python, or Tools -> Execute Python Script):
    py "Scripts/setup_twilight_sanctuary.py"

Idempotently:
1. Imports all 9 modular Blender-authored FBX meshes into /Game/Environment/TwilightSanctuary/Meshes
   (enables Nanite; sets complex-as-simple collision on the dueling deck & stairs).
2. Imports all 21 seamless 1024x1024 PBR textures into /Game/Environment/TwilightSanctuary/Textures
   (sets TC_Normalmap + flip_green_channel=True on *_Normal, TC_Masks + linear on *_ORM).
3. Imports all 7 hand-authored Blender VFX flipbooks into /Game/VFX/Flipbooks.
4. Builds & compiles PBR sanctuary materials + 2 VFX flipbook materials and assigns them to mesh slots.
5. Creates & saves /Game/Maps/L_TwilightSanctuary with Lumen GI/Reflections, SkyAtmosphere,
   VolumetricCloud, Volumetric ExponentialHeightFog, PostProcessVolume, golden-hour DirectionalLight,
   full Twilight Sanctuary architecture, flickering warm lanterns, floating temple ruins,
   PlayerStart, and ATwilightAtmosphereController.
"""

import math
import os
import unreal

PROJECT_DIR = unreal.Paths.project_dir()
RAW_ENV_DIR = os.path.join(PROJECT_DIR, "RawAssets", "Environment", "TwilightSanctuary")
RAW_MESH_DIR = os.path.join(RAW_ENV_DIR, "Meshes")
RAW_TEX_DIR = os.path.join(RAW_ENV_DIR, "Textures")
RAW_VFX_DIR = os.path.join(PROJECT_DIR, "RawAssets", "VFX")

DEST_MESHES = "/Game/Environment/TwilightSanctuary/Meshes"
DEST_TEX = "/Game/Environment/TwilightSanctuary/Textures"
DEST_MATS = "/Game/Environment/TwilightSanctuary/Materials"
DEST_VFX_TEX = "/Game/VFX/Flipbooks"
DEST_VFX_MATS = "/Game/VFX/Materials"
MAP_PATH = "/Game/Maps/L_TwilightSanctuary"

MESH_NAMES = [
    "SM_Sanctuary_DuelingDeck",
    "SM_Sanctuary_GrandTorii",
    "SM_Sanctuary_MonolithPillar",
    "SM_Sanctuary_StoneLantern",
    "SM_Sanctuary_BalustradeArc",
    "SM_Sanctuary_BrokenStairs",
    "SM_Sanctuary_CliffSpire",
    "SM_Sanctuary_FloatingRuin",
    "SM_Sanctuary_SakuraBonsai",
]

COMPLEX_COLLISION_MESHES = {
    "SM_Sanctuary_DuelingDeck",
    "SM_Sanctuary_BrokenStairs",
}

VFX_FLIPBOOKS = [
    "slash_swoosh",
    "impact_star",
    "shock_ring",
    "halo_glint",
    "dust_puff",
    "spark_streak",
    "trail_streak",
]

PBR_MAT_SPECS = [
    # (mat_name, slot_name, tex_prefix, emissive_mul, base_color, metallic, roughness)
    ("M_Sanctuary_Flagstone", "MI_Sanctuary_Flagstone", "T_Sanctuary_Flagstone", 0.0, None, 0.0, 0.65),
    ("M_Sanctuary_CarvedStone", "MI_Sanctuary_CarvedStone", "T_Sanctuary_CarvedStone", 0.95, None, 0.0, 0.7),
    ("M_Sanctuary_VermilionWood", "MI_Sanctuary_VermilionWood", "T_Sanctuary_VermilionWood", 0.0, None, 0.0, 0.45),
    ("M_Sanctuary_LanternCore", "MI_Sanctuary_LanternCore", "T_Sanctuary_LanternCore", 12.0, None, 0.0, 0.8),
    ("M_Sanctuary_CliffRock", "MI_Sanctuary_CliffRock", "T_Sanctuary_CliffRock", 0.0, None, 0.0, 0.82),
    ("M_Sanctuary_SakuraBlossom", "MI_Sanctuary_SakuraBlossom", "T_Sanctuary_SakuraBlossom", 0.55, None, 0.0, 0.65),
    ("M_Sanctuary_DarkBark", "MI_Sanctuary_DarkBark", None, 0.0, (0.13, 0.09, 0.08), 0.0, 0.88),
    ("M_Sanctuary_Bronze", "MI_Sanctuary_Bronze", None, 0.15, (0.56, 0.41, 0.22), 0.92, 0.32),
]

ASSET_TOOLS = unreal.AssetToolsHelpers.get_asset_tools()
MAT_LIB = unreal.MaterialEditingLibrary
ASSET_LIB = unreal.EditorAssetLibrary


# ---------------------------------------------------------------------------
# Coordinate conversion: Blender right-handed Z-up (m) -> UE5 left-handed Z-up (cm)
# ---------------------------------------------------------------------------

def bl_loc(x, y, z):
    return unreal.Vector(x * 100.0, -y * 100.0, z * 100.0)


def bl_rot(yaw_deg=0.0, pitch_deg=0.0, roll_deg=0.0):
    return unreal.Rotator(roll=roll_deg, pitch=pitch_deg, yaw=-yaw_deg)


# ---------------------------------------------------------------------------
# Import Helpers
# ---------------------------------------------------------------------------

def ensure_dir(path):
    if not ASSET_LIB.does_directory_exist(path):
        ASSET_LIB.make_directory(path)


def import_texture(filepath, dest_path, asset_name, kind="color"):
    full_obj = f"{dest_path}/{asset_name}"
    if ASSET_LIB.does_asset_exist(full_obj):
        return ASSET_LIB.load_asset(full_obj)
    task = unreal.AssetImportTask()
    task.filename = filepath
    task.destination_path = dest_path
    task.destination_name = asset_name
    task.replace_existing = True
    task.automated = True
    task.save = True
    ASSET_TOOLS.import_asset_tasks([task])
    tex = ASSET_LIB.load_asset(full_obj)
    if tex is None:
        unreal.log_warning(f"[NeonRift] Failed to import texture: {filepath}")
        return None
    if kind == "normal":
        tex.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_NORMALMAP)
        tex.set_editor_property("srgb", False)
        tex.set_editor_property("flip_green_channel", True)
    elif kind == "orm":
        tex.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_MASKS)
        tex.set_editor_property("srgb", False)
    elif kind == "vfx":
        tex.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_DEFAULT)
        tex.set_editor_property("srgb", False)
        tex.set_editor_property("address_x", unreal.TextureAddress.TA_CLAMP)
        tex.set_editor_property("address_y", unreal.TextureAddress.TA_CLAMP)
        tex.set_editor_property("never_stream", True)
    else:
        tex.set_editor_property("srgb", True)
    ASSET_LIB.save_loaded_asset(tex)
    return tex


def import_mesh(mesh_name):
    full_obj = f"{DEST_MESHES}/{mesh_name}"
    fbx_path = os.path.join(RAW_MESH_DIR, f"{mesh_name}.fbx")
    if not ASSET_LIB.does_asset_exist(full_obj):
        task = unreal.AssetImportTask()
        task.filename = fbx_path
        task.destination_path = DEST_MESHES
        task.destination_name = mesh_name
        task.replace_existing = True
        task.automated = True
        task.save = True

        opts = unreal.FbxImportUI()
        opts.import_mesh = True
        opts.import_textures = False
        opts.import_materials = False
        opts.import_as_skeletal = False
        opts.static_mesh_import_data.combine_meshes = True
        opts.static_mesh_import_data.auto_generate_collision = mesh_name not in COMPLEX_COLLISION_MESHES
        opts.static_mesh_import_data.normal_import_method = (
            unreal.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS_AND_TANGENTS
        )
        task.options = opts
        ASSET_TOOLS.import_asset_tasks([task])

    sm = ASSET_LIB.load_asset(full_obj)
    if sm is None:
        unreal.log_warning(f"[NeonRift] Failed to import mesh: {fbx_path}")
        return None

    # Enable Nanite on static sanctuary meshes
    try:
        nanite_settings = sm.get_editor_property("nanite_settings")
        nanite_settings.set_editor_property("enabled", True)
        sm.set_editor_property("nanite_settings", nanite_settings)
    except Exception as exc:
        unreal.log_warning(f"[NeonRift] Could not enable Nanite on {mesh_name}: {exc}")

    if mesh_name in COMPLEX_COLLISION_MESHES:
        body_setup = sm.get_editor_property("body_setup")
        if body_setup is not None:
            body_setup.set_editor_property(
                "collision_trace_flag",
                unreal.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE,
            )
    ASSET_LIB.save_loaded_asset(sm)
    return sm


# ---------------------------------------------------------------------------
# Material Builders
# ---------------------------------------------------------------------------

def _create_or_load_mat(dest_path, mat_name):
    full_obj = f"{dest_path}/{mat_name}"
    if ASSET_LIB.does_asset_exist(full_obj):
        mat = ASSET_LIB.load_asset(full_obj)
        MAT_LIB.delete_all_material_expressions(mat)
        return mat
    factory = unreal.MaterialFactoryNew()
    return ASSET_TOOLS.create_asset(mat_name, dest_path, unreal.Material, factory)


def build_pbr_material(mat_name, tex_prefix, emissive_mul, base_color, metallic, roughness, tex_cache):
    mat = _create_or_load_mat(DEST_MATS, mat_name)
    if tex_prefix:
        bc_tex = tex_cache.get(f"{tex_prefix}_BaseColor")
        if bc_tex:
            node = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -420, -240)
            node.texture = bc_tex
            MAT_LIB.connect_material_property(node, "RGB", unreal.MaterialProperty.MP_BASE_COLOR)

        orm_tex = tex_cache.get(f"{tex_prefix}_ORM")
        if orm_tex:
            node = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -420, 40)
            node.texture = orm_tex
            node.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_MASKS
            MAT_LIB.connect_material_property(node, "R", unreal.MaterialProperty.MP_AMBIENT_OCCLUSION)
            MAT_LIB.connect_material_property(node, "G", unreal.MaterialProperty.MP_ROUGHNESS)
            MAT_LIB.connect_material_property(node, "B", unreal.MaterialProperty.MP_METALLIC)

        nrm_tex = tex_cache.get(f"{tex_prefix}_Normal")
        if nrm_tex:
            node = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -420, 340)
            node.texture = nrm_tex
            node.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL
            MAT_LIB.connect_material_property(node, "RGB", unreal.MaterialProperty.MP_NORMAL)

        em_tex = tex_cache.get(f"{tex_prefix}_Emissive")
        if em_tex and emissive_mul > 0.0:
            enode = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -480, -520)
            enode.texture = em_tex
            snode = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionScalarParameter, -480, -640)
            snode.parameter_name = "EmissiveIntensity"
            snode.default_value = emissive_mul
            mul = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionMultiply, -180, -520)
            MAT_LIB.connect_material_expressions(enode, "RGB", mul, "A")
            MAT_LIB.connect_material_expressions(snode, "", mul, "B")
            MAT_LIB.connect_material_property(mul, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)
    else:
        c = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionVectorParameter, -360, -200)
        c.parameter_name = "BaseColor"
        c.default_value = unreal.LinearColor(base_color[0], base_color[1], base_color[2], 1.0)
        MAT_LIB.connect_material_property(c, "", unreal.MaterialProperty.MP_BASE_COLOR)

        m_node = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionScalarParameter, -360, 20)
        m_node.parameter_name = "Metallic"
        m_node.default_value = metallic
        MAT_LIB.connect_material_property(m_node, "", unreal.MaterialProperty.MP_METALLIC)

        r_node = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionScalarParameter, -360, 140)
        r_node.parameter_name = "Roughness"
        r_node.default_value = roughness
        MAT_LIB.connect_material_property(r_node, "", unreal.MaterialProperty.MP_ROUGHNESS)

        if emissive_mul > 0.0:
            ec = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionMultiply, -160, -340)
            snode = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionScalarParameter, -360, -340)
            snode.parameter_name = "EmissiveIntensity"
            snode.default_value = emissive_mul
            MAT_LIB.connect_material_expressions(c, "", ec, "A")
            MAT_LIB.connect_material_expressions(snode, "", ec, "B")
            MAT_LIB.connect_material_property(ec, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)

    MAT_LIB.recompile_material(mat)
    ASSET_LIB.save_loaded_asset(mat)
    return mat


def build_vfx_material(mat_name, default_tex, additive=True):
    mat = _create_or_load_mat(DEST_VFX_MATS, mat_name)
    mat.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
    mat.set_editor_property(
        "blend_mode",
        unreal.BlendMode.BLEND_ADDITIVE if additive else unreal.BlendMode.BLEND_TRANSLUCENT,
    )
    mat.set_editor_property("two_sided", True)

    tp = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionTextureSampleParameter2D, -420, -100)
    tp.parameter_name = "FlipbookTex"
    if default_tex is not None:
        tp.texture = default_tex
    tp.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR

    tint = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionVectorParameter, -420, -300)
    tint.parameter_name = "Tint"
    tint.default_value = unreal.LinearColor(0.35, 0.88, 1.0, 1.0) if additive else unreal.LinearColor(0.82, 0.80, 0.84, 1.0)

    mul = MAT_LIB.create_material_expression(mat, unreal.MaterialExpressionMultiply, -140, -180)
    MAT_LIB.connect_material_expressions(tp, "RGB", mul, "A")
    MAT_LIB.connect_material_expressions(tint, "", mul, "B")
    MAT_LIB.connect_material_property(mul, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)
    MAT_LIB.connect_material_property(tp, "A", unreal.MaterialProperty.MP_OPACITY)

    MAT_LIB.recompile_material(mat)
    ASSET_LIB.save_loaded_asset(mat)
    return mat


# ---------------------------------------------------------------------------
# Level Assembly (/Game/Maps/L_TwilightSanctuary)
# ---------------------------------------------------------------------------

def spawn_mesh(actor_sub, sm, label, loc, rot, scale=None):
    actor = actor_sub.spawn_actor_from_class(unreal.StaticMeshActor, loc, rot)
    actor.set_actor_label(label)
    actor.static_mesh_component.set_static_mesh(sm)
    actor.static_mesh_component.set_mobility(unreal.ComponentMobility.STATIC)
    if scale is not None:
        actor.set_actor_scale3d(unreal.Vector(scale[0], scale[1], scale[2]))
    return actor


def build_level(meshes):
    lvl_sub = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    actor_sub = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    lvl_sub.new_level(MAP_PATH)

    # 1. Golden-Hour Twilight Lighting & Atmosphere
    sun = actor_sub.spawn_actor_from_class(
        unreal.DirectionalLight, unreal.Vector(0, 0, 1200), unreal.Rotator(roll=0, pitch=-12.0, yaw=164.0)
    )
    sun.set_actor_label("TwilightSun")
    sun_c = sun.get_component_by_class(unreal.DirectionalLightComponent)
    sun_c.set_editor_property("intensity", 5.5)
    sun_c.set_editor_property("light_color", unreal.Color(255, 186, 122, 255))
    sun_c.set_editor_property("atmosphere_sun_light", True)

    sky_atmo = actor_sub.spawn_actor_from_class(unreal.SkyAtmosphere, unreal.Vector.ZERO_VECTOR, unreal.Rotator())
    sky_atmo.set_actor_label("TwilightSkyAtmosphere")

    sky_light = actor_sub.spawn_actor_from_class(unreal.SkyLight, unreal.Vector(0, 0, 500), unreal.Rotator())
    sky_light.set_actor_label("TwilightSkyLight")
    sl_c = sky_light.get_component_by_class(unreal.SkyLightComponent)
    sl_c.set_editor_property("real_time_capture", True)
    sl_c.set_editor_property("intensity", 1.2)

    clouds = actor_sub.spawn_actor_from_class(unreal.VolumetricCloud, unreal.Vector.ZERO_VECTOR, unreal.Rotator())
    clouds.set_actor_label("TwilightVolumetricCloud")

    fog = actor_sub.spawn_actor_from_class(unreal.ExponentialHeightFog, unreal.Vector(0, 0, -400), unreal.Rotator())
    fog.set_actor_label("ValleyMistFog")
    fc = fog.get_component_by_class(unreal.ExponentialHeightFogComponent)
    fc.set_editor_property("fog_density", 0.018)
    fc.set_editor_property("fog_inscattering_luminance", unreal.LinearColor(0.32, 0.16, 0.28, 1.0))
    fc.set_editor_property("volumetric_fog", True)
    fc.set_editor_property("volumetric_fog_scattering_distribution", 0.55)

    ppv = actor_sub.spawn_actor_from_class(unreal.PostProcessVolume, unreal.Vector.ZERO_VECTOR, unreal.Rotator())
    ppv.set_actor_label("TwilightPostProcess")
    ppv.set_editor_property("unbound", True)
    settings = ppv.get_editor_property("settings")
    settings.set_editor_property("override_bloom_intensity", True)
    settings.set_editor_property("bloom_intensity", 0.42)
    settings.set_editor_property("override_dynamic_global_illumination_method", True)
    settings.set_editor_property("dynamic_global_illumination_method", unreal.DynamicGlobalIlluminationMethod.LUMEN)
    settings.set_editor_property("override_reflection_method", True)
    settings.set_editor_property("reflection_method", unreal.ReflectionMethod.LUMEN)
    ppv.set_editor_property("settings", settings)

    # 2. Sanctuary Architecture (mirrors author_twilight_sanctuary.py)
    spawn_mesh(actor_sub, meshes["SM_Sanctuary_DuelingDeck"], "DuelingDeck", bl_loc(0.0, 0.0, 0.0), bl_rot(0.0))
    spawn_mesh(actor_sub, meshes["SM_Sanctuary_GrandTorii"], "GrandTorii", bl_loc(0.0, 14.3, 0.0), bl_rot(0.0))
    spawn_mesh(actor_sub, meshes["SM_Sanctuary_BrokenStairs"], "BrokenStairs", bl_loc(0.0, 15.2, -0.05), bl_rot(0.0))

    pillar_angles_deg = [12, 36, 144, 168, 200, 236, 290, 336]
    for idx, deg in enumerate(pillar_angles_deg):
        rad = math.radians(deg)
        spawn_mesh(
            actor_sub, meshes["SM_Sanctuary_MonolithPillar"], f"MonolithPillar_{idx:02d}",
            bl_loc(math.cos(rad) * 14.55, math.sin(rad) * 14.55, -0.22),
            bl_rot(deg - 90.0),
            (1.0, 1.0, 0.90 + (idx % 3) * 0.12),
        )

    bal_angles_deg = [18, 162, 200, 236, 272, 308, 342]
    for idx, deg in enumerate(bal_angles_deg):
        rad = math.radians(deg)
        spawn_mesh(
            actor_sub, meshes["SM_Sanctuary_BalustradeArc"], f"BalustradeArc_{idx:02d}",
            bl_loc(math.cos(rad) * 14.6, math.sin(rad) * 14.6, -0.22),
            bl_rot(deg - 90.0),
        )

    lantern_coords = [
        (-4.8, 12.2, 0.0),
        (4.8, 12.2, 0.0),
        (-11.2, 6.2, 0.0),
        (11.2, 6.2, 0.0),
        (-10.8, -7.2, 0.0),
        (10.8, -7.2, 0.0),
    ]
    for idx, (lx, ly, lz) in enumerate(lantern_coords):
        spawn_mesh(
            actor_sub, meshes["SM_Sanctuary_StoneLantern"], f"StoneLantern_{idx:02d}",
            bl_loc(lx, ly, lz), bl_rot(idx * 37.0),
        )
        pl = actor_sub.spawn_actor_from_class(unreal.PointLight, bl_loc(lx, ly, lz + 1.72), unreal.Rotator())
        pl.set_actor_label(f"LanternLight_{idx:02d}")
        pl.tags.append(unreal.Name("SanctuaryLantern"))
        plc = pl.get_component_by_class(unreal.PointLightComponent)
        plc.set_editor_property("intensity", 3800.0)
        plc.set_editor_property("attenuation_radius", 950.0)
        plc.set_editor_property("light_color", unreal.Color(255, 166, 72, 255))

    spawn_mesh(actor_sub, meshes["SM_Sanctuary_SakuraBonsai"], "SakuraBonsai_L", bl_loc(-9.4, 12.0, -0.18), bl_rot(28.0), (1.15, 1.15, 1.15))
    spawn_mesh(actor_sub, meshes["SM_Sanctuary_SakuraBonsai"], "SakuraBonsai_R", bl_loc(9.6, 11.8, -0.18), bl_rot(-142.0), (1.08, 1.08, 1.08))

    spire_specs = [
        (0, 62, 1.05, 1.25), (32, 54, 0.95, 1.10), (62, 66, 1.20, 1.35), (96, 78, 1.10, 1.18),
        (128, 60, 0.92, 1.08), (158, 70, 1.28, 1.40), (190, 56, 1.00, 1.12), (222, 82, 1.35, 1.45),
        (254, 64, 1.05, 1.16), (288, 74, 1.22, 1.32), (318, 52, 0.88, 1.02), (344, 88, 1.40, 1.50),
    ]
    for idx, (deg, dist, sc_xy, sc_z) in enumerate(spire_specs):
        rad = math.radians(deg)
        spawn_mesh(
            actor_sub, meshes["SM_Sanctuary_CliffSpire"], f"CliffSpire_{idx:02d}",
            bl_loc(math.cos(rad) * dist, math.sin(rad) * dist, -20.0),
            bl_rot(deg * 1.37),
            (sc_xy, sc_xy, sc_z),
        )

    ruin_specs = [
        (-22.0, 26.0, 7.5, 22.0, 1.15),
        (24.0, 28.0, 9.2, -48.0, 1.05),
        (-30.0, -8.0, 6.0, 110.0, 0.95),
        (31.0, -10.0, 8.0, -125.0, 1.00),
        (-11.0, 50.0, 18.5, 18.0, 1.22),
    ]
    floating_cls = unreal.load_class(None, "/Script/NeonRiftUE.SanctuaryFloatingActor")
    for idx, (rx, ry, rz, ryaw, rsc) in enumerate(ruin_specs):
        if floating_cls is not None:
            fa = actor_sub.spawn_actor_from_class(floating_cls, bl_loc(rx, ry, rz), bl_rot(ryaw))
            fa.set_actor_label(f"FloatingRuin_{idx:02d}")
            fa.set_actor_scale3d(unreal.Vector(rsc, rsc, rsc))
            fa.get_editor_property("mesh_component").set_static_mesh(meshes["SM_Sanctuary_FloatingRuin"])
            fa.set_editor_property("phase_offset", idx * 1.35)
        else:
            spawn_mesh(actor_sub, meshes["SM_Sanctuary_FloatingRuin"], f"FloatingRuin_{idx:02d}", bl_loc(rx, ry, rz), bl_rot(ryaw), (rsc, rsc, rsc))

    # 3. Gameplay Spawn & Atmosphere Controller
    ps = actor_sub.spawn_actor_from_class(unreal.PlayerStart, bl_loc(0.0, -6.5, 1.0), bl_rot(90.0))
    ps.set_actor_label("SanctuaryPlayerStart")

    ctrl_cls = unreal.load_class(None, "/Script/NeonRiftUE.TwilightAtmosphereController")
    if ctrl_cls is not None:
        ctrl = actor_sub.spawn_actor_from_class(ctrl_cls, unreal.Vector.ZERO_VECTOR, unreal.Rotator())
        ctrl.set_actor_label("TwilightAtmosphereController")

    lvl_sub.save_current_level()
    unreal.log(f"[NeonRift] Built & saved {MAP_PATH}")


def main():
    for d in (DEST_MESHES, DEST_TEX, DEST_MATS, DEST_VFX_TEX, DEST_VFX_MATS, "/Game/Maps"):
        ensure_dir(d)

    # 1. Import PBR textures
    tex_cache = {}
    for _, _, prefix, _, _, _, _ in PBR_MAT_SPECS:
        if not prefix:
            continue
        for suffix, kind in (("BaseColor", "color"), ("Normal", "normal"), ("ORM", "orm"), ("Emissive", "color")):
            fname = f"{prefix}_{suffix}.png"
            fpath = os.path.join(RAW_TEX_DIR, fname)
            if os.path.exists(fpath):
                tex_cache[f"{prefix}_{suffix}"] = import_texture(fpath, DEST_TEX, f"{prefix}_{suffix}", kind)

    # 2. Import VFX flipbooks
    vfx_cache = {}
    for name in VFX_FLIPBOOKS:
        fpath = os.path.join(RAW_VFX_DIR, f"{name}.png")
        if os.path.exists(fpath):
            vfx_cache[name] = import_texture(fpath, DEST_VFX_TEX, f"T_VFX_{name}", "vfx")

    # 3. Build PBR + VFX Materials
    slot_to_mat = {}
    for mat_name, slot_name, prefix, em_mul, base_col, metal, rough in PBR_MAT_SPECS:
        slot_to_mat[slot_name] = build_pbr_material(mat_name, prefix, em_mul, base_col, metal, rough, tex_cache)

    build_vfx_material("M_VFX_FlipbookAdditive", vfx_cache.get("slash_swoosh"), additive=True)
    build_vfx_material("M_VFX_DustFlipbook", vfx_cache.get("dust_puff"), additive=False)

    # 4. Import meshes & bind material slots
    meshes = {}
    for mname in MESH_NAMES:
        sm = import_mesh(mname)
        if sm is None:
            continue
        static_mats = sm.get_editor_property("static_materials")
        for idx, smat in enumerate(static_mats):
            sname = str(smat.material_slot_name)
            if sname in slot_to_mat:
                sm.set_material(idx, slot_to_mat[sname])
        ASSET_LIB.save_loaded_asset(sm)
        meshes[mname] = sm

    # 5. Build & save Twilight Sanctuary level
    build_level(meshes)
    ASSET_LIB.save_directory("/Game", only_if_is_dirty=True, recursive=True)
    unreal.log("[NeonRift] Twilight Sanctuary setup complete!")


if __name__ == "__main__":
    main()
