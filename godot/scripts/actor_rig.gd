extends Node3D

const CombatAnatomy = preload("res://scripts/combat_anatomy.gd")

## Exact Combat Gods Ground-Up Biomechanical Actor Rig (Godot 4):
## - Normalizes all 5 GLB actors (Soldier, Xbot, RobotExpressive, BrainStem, DamagedHelmet)
##   so every character uniformly faces +Z, stands at exact target_height, and plants feet at y = 0.
## - Runs a full 22+ bone root-space anatomical solver after AnimationPlayer (process_priority = 100):
##   * 4-phase Ground-Up Kinetic Chain (foot -> hip -> 3-vertebra spine -> clavicle -> arm -> wrist)
##   * Exact segment aiming (orient_segment_on_bone_in_root) + humeral elbow pole anti-chicken-wing alignment
##   * Analytical 2-bone left-arm IK (two-handed lower-tsuka Parry/Guard/Breaker + right-forearm lunge brace)
##   * Exact blade-axis forearm roll & wrist alignment + Sakate reverse-grip PI flip
##   * Physiological human ROM constraints (CombatAnatomy.enforce_anatomical_joint_constraints)
##   * Second-order damped springs for CoM shift, stance drop, body yaw & zero-pop quaternion slerp!

var visual_pivot: Node3D
var model_root: Node3D
var skeleton: Skeleton3D
var anim_player: AnimationPlayer
var weapon_attach: Node3D
var weapon_pivot: Node3D
var weapon_flip_pivot: Node3D
var weapon_node: Node3D
var weapon_scene: PackedScene
var blade_hilt_marker: Node3D
var blade_tip_marker: Node3D
var blade_lower_grip_marker: Node3D
var blade_mid_grip_marker: Node3D

var telegraph_disc: MeshInstance3D
var telegraph_mat: ShaderMaterial

var rig_kind: String = "soldier"
var stance_profile: String = "iaido"
var _base_model_pos: Vector3 = Vector3.ZERO
var _target_height: float = 1.85
var _sk_in_model_xf: Transform3D = Transform3D.IDENTITY

var _bones: Dictionary = {}
var _r_fingers: Array[Dictionary] = []
var _r_thumbs: Array[Dictionary] = []
var _l_fingers: Array[Dictionary] = []
var _l_thumbs: Array[Dictionary] = []
var _meshes: Array[MeshInstance3D] = []
var _anime_mats: Array[ShaderMaterial] = []
var _flash_mat: StandardMaterial3D
var _hit_flash_timer: float = 0.0
var _hit_flash_dur: float = 0.09
var _poise_shimmer_timer: float = 0.0
var _is_awakened: bool = false
var _awakened_mat: ShaderMaterial = null
var _aura_light: OmniLight3D = null
var _accent_color: Color = Color(0.76, 0.33, 1.0)
var outfit_id: String = "raikiri"
var _anim_cache: Dictionary = {}

# Genshin-style local per-actor hitlag, tactile impact shudder, grounded contact shadow & spring cloth
var local_hitlag_timer: float = 0.0
var _shudder_timer: float = 0.0
var _shudder_amp: float = 0.0
var _shudder_dir: Vector3 = Vector3.RIGHT
var _contact_shadow: MeshInstance3D = null
var _contact_shadow_mat: StandardMaterial3D = null
var _scarf_pivots: Array[Node3D] = []
var _scarf_angles: PackedFloat32Array = PackedFloat32Array()
var _scarf_vels: PackedFloat32Array = PackedFloat32Array()
var _scaled_attachments: Array[Node3D] = []
var _spring_bones: Array[Dictionary] = []
var _face_mesh: MeshInstance3D = null
var _face_bs_blink: int = -1
var _face_bs_angry: int = -1
var _face_bs_shout: int = -1
var _blink_timer: float = 2.4
var _blink_phase: float = -1.0
var _outline_mat: ShaderMaterial = null
var _prev_world_pos: Vector3 = Vector3.ZERO
var _prev_world_yaw: float = 0.0
var _world_track_init: bool = false
var _frame_fwd_spd: float = 0.0
var _frame_lat_spd: float = 0.0
var _frame_vert_spd: float = 0.0
var _frame_yaw_rate: float = 0.0

# Pose state & C1/C2 damped springs (matching modelCatalog.ts poseState)
var _ps_init: bool = false
var _prev_mode: String = ""
var _prev_attack_key: String = ""
var _mode_age: float = 0.0
var _trans_age: float = 0.0
var _trans_dur: float = 0.16
var _stride_phase: float = 0.0
var _smoothed_run_freq: float = 7.2
var _smoothed_turn_bank: float = 0.0
var _smoothed_visual_y: float = 0.0
var _visual_y_vel: float = 0.0
var _smoothed_com_x: float = 0.0
var _com_x_vel: float = 0.0
var _smoothed_com_z: float = 0.0
var _com_z_vel: float = 0.0
var _smoothed_body_yaw: float = 0.0
var _body_yaw_vel: float = 0.0
var _smoothed_grip_flip: float = 0.0
var _grip_flip_vel: float = 0.0
var _rest_foot_min_y: float = 0.0
var _has_rest_foot_min: bool = false
var _smoothed_foot_fix: float = 0.0
var _smoothed_r_curl: float = 0.94
var _smoothed_l_curl: float = 0.36
var _was_spinning: bool = false
var _prev_bone_quats: Dictionary = {}
var _elapsed_time: float = 0.0

var _pose_input: Dictionary = {
	"mode": "idle",
	"is_hand_to_hand": false,
	"stance": "iaido",
	"attack_id": "",
	"pose_style": "",
	"attack_progress": 0.0,
	"active_start_frac": 0.2,
	"active_end_frac": 0.58,
	"sub_progress": 0.0,
	"guard_recoil": 0.0,
	"weave_dir": 1,
	"weave_progress": 0.0,
	"dash_progress": 0.0,
	"dash_local_x": 0.0,
	"dash_local_z": 1.0,
	"move_local_x": 0.0,
	"move_local_z": 0.0,
	"target_local_yaw": 0.0,
	"target_local_pitch": 0.0,
	"move_speed_ratio": 0.0,
	"turn_lean": 0.0,
	"vertical_vel": 0.0,
	"air_flip_progress": 0.0,
	"last_attack_id": "",
	"hit_zone": "jaw_head",
	"hit_side_sign": -1,
	"hit_force": 0.72,
	"hit_is_ko": false,
	"hit_skid_speed": 0.0,
}

const BONE_ALIASES := {
	"hips": ["J_Bip_C_Hips", "mixamorig_Hips", "Hips", "hips", "Bone"],
	"spine": ["J_Bip_C_Spine", "mixamorig_Spine", "Spine", "spine", "Torso"],
	"spine1": ["J_Bip_C_Chest", "mixamorig_Spine1", "Spine1", "Abdomen"],
	"spine2": ["J_Bip_C_UpperChest", "mixamorig_Spine2", "Spine2", "UpperChest", "Torso_2", "Chest"],
	"neck": ["J_Bip_C_Neck", "mixamorig_Neck", "Neck", "neck"],
	"head": ["J_Bip_C_Head", "mixamorig_Head", "Head", "head"],
	"l_shoulder": ["J_Bip_L_Shoulder", "mixamorig_LeftShoulder", "LeftShoulder", "Shoulder.L"],
	"l_upper_arm": ["J_Bip_L_UpperArm", "mixamorig_LeftArm", "LeftUpperArm", "UpperArm.L"],
	"l_forearm": ["J_Bip_L_LowerArm", "mixamorig_LeftForeArm", "LeftLowerArm", "LowerArm.L"],
	"l_hand": ["J_Bip_L_Hand", "mixamorig_LeftHand", "LeftHand", "Hand.L", "Palm2.L"],
	"r_shoulder": ["J_Bip_R_Shoulder", "mixamorig_RightShoulder", "RightShoulder", "Shoulder.R"],
	"r_upper_arm": ["J_Bip_R_UpperArm", "mixamorig_RightArm", "RightUpperArm", "UpperArm.R"],
	"r_forearm": ["J_Bip_R_LowerArm", "mixamorig_RightForeArm", "RightLowerArm", "LowerArm.R"],
	"r_hand": ["J_Bip_R_Hand", "mixamorig_RightHand", "RightHand", "Hand.R", "Palm2.R"],
	"l_up_leg": ["J_Bip_L_UpperLeg", "mixamorig_LeftUpLeg", "LeftUpperLeg", "UpperLeg.L"],
	"l_leg": ["J_Bip_L_LowerLeg", "mixamorig_LeftLeg", "LeftLowerLeg", "LowerLeg.L"],
	"l_foot": ["J_Bip_L_Foot", "mixamorig_LeftFoot", "LeftFoot", "Foot.L"],
	"l_toe": ["J_Bip_L_ToeBase", "mixamorig_LeftToeBase", "LeftToes", "Foot.L_2"],
	"r_up_leg": ["J_Bip_R_UpperLeg", "mixamorig_RightUpLeg", "RightUpperLeg", "UpperLeg.R"],
	"r_leg": ["J_Bip_R_LowerLeg", "mixamorig_RightLeg", "RightLowerLeg", "LowerLeg.R"],
	"r_foot": ["J_Bip_R_Foot", "mixamorig_RightFoot", "RightFoot", "Foot.R"],
	"r_toe": ["J_Bip_R_ToeBase", "mixamorig_RightToeBase", "RightToes", "Foot.R_2"],
}


func _ready() -> void:
	# Run after AnimationPlayer (priority 0) so our full Combat Gods solver
	# layers seamlessly onto the skeleton right before GPU skinning.
	process_priority = 100


func setup(actor_glb_path: String, weapon_glb_path: String = "", target_height: float = 1.92, tint: Color = Color.WHITE, with_telegraph: bool = false, op_stance: String = "iaido", p_outfit_id: String = "") -> void:
	_target_height = target_height
	_accent_color = tint
	stance_profile = op_stance
	outfit_id = p_outfit_id if p_outfit_id != "" else op_stance
	if actor_glb_path.contains("char_kensei_mech"):
		rig_kind = "kensei_mech"
	elif actor_glb_path.contains("char_spirit_drone"):
		rig_kind = "drone"
	elif actor_glb_path.contains("char_"):
		rig_kind = "vrm_anime"
	elif actor_glb_path.contains("Xbot"):
		rig_kind = "xbot"
	elif actor_glb_path.contains("Robot"):
		rig_kind = "robot"
	elif actor_glb_path.contains("Soldier"):
		rig_kind = "soldier"
	else:
		rig_kind = "prop"

	for c in get_children():
		c.queue_free()
	visual_pivot = null
	model_root = null
	skeleton = null
	anim_player = null
	weapon_attach = null
	weapon_pivot = null
	weapon_flip_pivot = null
	weapon_node = null
	_contact_shadow = null
	_contact_shadow_mat = null
	_aura_light = null
	_meshes.clear()
	_anime_mats.clear()
	_bones.clear()
	_r_fingers.clear()
	_r_thumbs.clear()
	_l_fingers.clear()
	_l_thumbs.clear()
	_anim_cache.clear()
	_prev_bone_quats.clear()
	_scarf_pivots.clear()
	_scarf_angles.clear()
	_scarf_vels.clear()
	_scaled_attachments.clear()
	_spring_bones.clear()
	_face_mesh = null
	_face_bs_blink = -1
	_face_bs_angry = -1
	_face_bs_shout = -1
	_blink_timer = randf_range(1.6, 3.8)
	_blink_phase = -1.0
	_outline_mat = null
	_ps_init = false
	_has_rest_foot_min = false
	_rest_foot_min_y = 0.0
	_smoothed_foot_fix = 0.0
	_smoothed_r_curl = 0.94
	_smoothed_l_curl = 0.36
	_world_track_init = false
	_prev_mode = ""
	local_hitlag_timer = 0.0
	_shudder_timer = 0.0
	_poise_shimmer_timer = 0.0

	_flash_mat = StandardMaterial3D.new()
	_flash_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_flash_mat.albedo_color = Color(1.0, 0.98, 0.92)

	visual_pivot = Node3D.new()
	visual_pivot.rotation_order = EULER_ORDER_YXZ
	add_child(visual_pivot)

	if ResourceLoader.exists(actor_glb_path):
		var scene: PackedScene = load(actor_glb_path)
		if scene != null:
			model_root = scene.instantiate()
			visual_pivot.add_child(model_root)

	if model_root == null:
		model_root = Node3D.new()
		var mi := MeshInstance3D.new()
		var cap := CapsuleMesh.new()
		cap.radius = 0.34
		cap.height = 1.75
		mi.mesh = cap
		mi.position.y = 0.9
		model_root.add_child(mi)
		visual_pivot.add_child(model_root)

	_collect_nodes(model_root)
	_configure_animations()

	# Soldier.glb and VRoid-derived char_*.glb face -Z in glTF space; flip 180 deg so every actor faces +Z.
	if skeleton != null:
		_sk_in_model_xf = _transform_to_root(skeleton)
	var flip_y: float = PI if (actor_glb_path.contains("Soldier") or rig_kind == "vrm_anime") else 0.0
	_normalize_height(target_height, flip_y)
	_base_model_pos = model_root.position

	# Upgrade raw GLB PBR materials into clean Genshin / Wuthering Waves cel-shaded anime palettes!
	var palette := _resolve_outfit_palette(outfit_id, tint)
	_apply_anime_cel_materials(palette)

	# Attach legacy procedural silhouette gear ONLY for older placeholder rigs
	if rig_kind in ["soldier", "xbot"] and skeleton != null:
		_build_stylized_silhouette_gear(outfit_id, weapon_glb_path != "", palette)

	blade_hilt_marker = Node3D.new()
	blade_tip_marker = Node3D.new()
	blade_lower_grip_marker = Node3D.new()
	blade_mid_grip_marker = Node3D.new()

	if weapon_glb_path != "" and ResourceLoader.exists(weapon_glb_path):
		weapon_scene = load(weapon_glb_path)
		if weapon_scene != null:
			_attach_weapon(weapon_scene, weapon_glb_path, tint)
	else:
		add_child(blade_hilt_marker)
		add_child(blade_tip_marker)
		add_child(blade_lower_grip_marker)
		add_child(blade_mid_grip_marker)
		blade_hilt_marker.position = Vector3(-0.35, 1.1, 0.35)
		blade_tip_marker.position = Vector3(-0.35, 1.1, 1.35)

	if rig_kind != "prop":
		_build_contact_shadow(target_height)

	if with_telegraph:
		_build_telegraph_ring()


func _resolve_outfit_palette(oid: String, fallback_accent: Color) -> Dictionary:
	match oid:
		"raikiri", "iaido":
			return {
				"primary": Color(0.78, 0.80, 0.90),
				"secondary": Color(0.16, 0.19, 0.34),
				"trim": Color(0.60, 0.40, 0.98),
				"shadow": Color(0.56, 0.60, 0.76),
				"cloth": Color(0.52, 0.34, 0.96),
				"metal": 0.38,
				"blend": 0.92,
			}
		"martial_rival":
			return {
				"primary": Color(0.22, 0.22, 0.28),
				"secondary": Color(0.11, 0.11, 0.15),
				"trim": Color(0.94, 0.22, 0.36),
				"shadow": Color(0.46, 0.46, 0.58),
				"cloth": Color(0.86, 0.18, 0.30),
				"metal": 0.48,
				"blend": 0.94,
			}
		"shibu", "phantom":
			return {
				"primary": Color(0.24, 0.28, 0.38),
				"secondary": Color(0.12, 0.14, 0.22),
				"trim": Color(0.96, 0.30, 0.48),
				"shadow": Color(0.48, 0.52, 0.66),
				"cloth": Color(0.88, 0.22, 0.40),
				"metal": 0.40,
				"blend": 0.92,
			}
		"vanguard", "greatsword":
			return {
				"primary": Color(0.82, 0.78, 0.86),
				"secondary": Color(0.26, 0.18, 0.28),
				"trim": Color(0.96, 0.46, 0.74),
				"shadow": Color(0.58, 0.52, 0.66),
				"cloth": Color(0.94, 0.42, 0.68),
				"metal": 0.42,
				"blend": 0.92,
			}
		"seraph", "valkyrie":
			return {
				"primary": Color(0.78, 0.84, 0.92),
				"secondary": Color(0.18, 0.30, 0.42),
				"trim": Color(0.28, 0.88, 0.98),
				"shadow": Color(0.54, 0.64, 0.78),
				"cloth": Color(0.24, 0.82, 0.96),
				"metal": 0.44,
				"blend": 0.92,
			}
		"automaton", "colossus":
			return {
				"primary": Color(0.86, 0.84, 0.80),
				"secondary": Color(0.26, 0.22, 0.20),
				"trim": Color(0.98, 0.78, 0.28),
				"shadow": Color(0.56, 0.52, 0.50),
				"cloth": Color(0.96, 0.72, 0.24),
				"metal": 0.56,
				"blend": 0.84,
			}
		"trooper":
			return {
				"primary": Color(0.34, 0.40, 0.52),
				"secondary": Color(0.15, 0.18, 0.26),
				"trim": Color(0.28, 0.86, 0.98),
				"shadow": Color(0.48, 0.54, 0.66),
				"cloth": Color(0.22, 0.74, 0.90),
				"metal": 0.48,
				"blend": 0.90,
			}
		"boss_sentinel", "boss_titan", "boss_overlord":
			return {
				"primary": Color(0.28, 0.30, 0.38),
				"secondary": Color(0.13, 0.14, 0.20),
				"trim": fallback_accent,
				"shadow": Color(0.46, 0.48, 0.60),
				"cloth": fallback_accent,
				"metal": 0.54,
				"blend": 0.86,
			}
		"dojo_dummy":
			return {
				"primary": Color(0.78, 0.84, 0.82),
				"secondary": Color(0.22, 0.28, 0.30),
				"trim": Color(0.26, 0.92, 0.68),
				"shadow": Color(0.52, 0.60, 0.62),
				"cloth": Color(0.24, 0.90, 0.66),
				"metal": 0.35,
				"blend": 0.86,
			}
		_:
			return {
				"primary": Color(0.80, 0.82, 0.88),
				"secondary": Color(0.20, 0.22, 0.30),
				"trim": fallback_accent,
				"shadow": Color(0.54, 0.58, 0.70),
				"cloth": fallback_accent,
				"metal": 0.38,
				"blend": 0.84,
			}


func _get_outline_mat(width: float = 0.0042) -> ShaderMaterial:
	if _outline_mat == null:
		_outline_mat = ShaderMaterial.new()
		_outline_mat.shader = load("res://shaders/anime_outline.gdshader")
		_outline_mat.set_shader_parameter("u_outline_width", width)
		_outline_mat.set_shader_parameter("u_outline_color", Color(0.075, 0.065, 0.115))
	return _outline_mat


func _make_anime_mat(palette: Dictionary, albedo_tex: Texture2D = null, primary_override: Color = Color(-1, 0, 0), outfit_blend_override: float = -1.0, body_zoning: bool = false, shader_path: String = "res://shaders/anime_character.gdshader") -> ShaderMaterial:
	var sh: Shader = load(shader_path)
	var sm := ShaderMaterial.new()
	sm.shader = sh
	if albedo_tex != null:
		sm.set_shader_parameter("u_albedo_tex", albedo_tex)
		sm.set_shader_parameter("u_has_tex", true)
	else:
		sm.set_shader_parameter("u_has_tex", false)
	var p_col: Color = palette["primary"] if primary_override.r < 0.0 else primary_override
	sm.set_shader_parameter("u_primary_col", p_col)
	sm.set_shader_parameter("u_hit_flash", 0.0)
	sm.set_shader_parameter("u_poise_shimmer", 0.0)
	if not shader_path.contains("_alpha"):
		sm.set_shader_parameter("u_secondary_col", palette["secondary"])
		sm.set_shader_parameter("u_trim_col", palette["trim"])
		sm.set_shader_parameter("u_shadow_tint", palette["shadow"])
		sm.set_shader_parameter("u_metallic_sheen", float(palette["metal"]))
		sm.set_shader_parameter("u_rim_strength", 0.44)
		if not shader_path.contains("_ds"):
			sm.set_shader_parameter("u_body_zoning", body_zoning)
			sm.set_shader_parameter("u_outfit_blend", float(palette["blend"]) if outfit_blend_override < 0.0 else outfit_blend_override)
	_anime_mats.append(sm)
	return sm


func _apply_anime_cel_materials(palette: Dictionary) -> void:
	for m in _meshes:
		if not is_instance_valid(m) or m.mesh == null:
			continue
		var surf_cnt := m.mesh.get_surface_count()
		for si in range(surf_cnt):
			var orig_mat: Material = m.get_active_material(si)
			var mat_name: String = orig_mat.resource_name if (orig_mat != null and orig_mat.resource_name != "") else m.mesh.surface_get_name(si)
			var tex: Texture2D = null
			var base_col := Color(-1, 0, 0)
			if orig_mat is BaseMaterial3D:
				var bm := orig_mat as BaseMaterial3D
				tex = bm.albedo_texture
				base_col = bm.albedo_color

			if rig_kind == "vrm_anime":
				var is_alpha_overlay := (
					mat_name.contains("FaceEyeline") or mat_name.contains("FaceEyelash") or
					mat_name.contains("FaceBrow") or mat_name.contains("EyeHighlight") or
					mat_name.contains("EyeExtra")
				)
				if is_alpha_overlay:
					var am := _make_anime_mat(palette, tex, base_col if tex == null else Color(-1, 0, 0), -1.0, false, "res://shaders/anime_character_alpha.gdshader")
					m.set_surface_override_material(si, am)
					continue

				var is_hair_strand := mat_name.contains("Hair_0") or mat_name.contains("HAIR_0") or mat_name.contains("HairBack")
				var is_ds_cloth := (
					is_hair_strand or mat_name.contains("Tops") or mat_name.contains("Bottoms") or
					mat_name.contains("Shoes") or mat_name.contains("Accessory")
				)
				var is_skin := mat_name.contains("Face_00_SKIN") or mat_name.contains("Body_00_SKIN")
				var is_face_or_eye := mat_name.contains("Face") or mat_name.contains("Eye")
				var is_armor := mat_name.contains("Armor")

				if is_ds_cloth:
					var ds_tint: Color = base_col if tex == null else Color.WHITE
					var dm := _make_anime_mat(palette, tex, ds_tint, -1.0, false, "res://shaders/anime_character_ds.gdshader")
					dm.set_shader_parameter("u_use_direct_albedo", tex != null)
					dm.set_shader_parameter("u_alpha_cutout", true)
					dm.set_shader_parameter("u_alpha_scissor", 0.45)
					dm.set_shader_parameter("u_is_hair", is_hair_strand)
					dm.set_shader_parameter("u_metallic_sheen", 0.16 if is_hair_strand else 0.24)
					m.set_surface_override_material(si, dm)
				else:
					var om := _make_anime_mat(palette, tex, base_col if (tex == null and is_armor) else Color(-1, 0, 0), -1.0, false)
					om.set_shader_parameter("u_use_direct_albedo", true)
					om.set_shader_parameter("u_alpha_cutout", mat_name.contains("Body_00_SKIN") or mat_name.contains("EyeIris"))
					om.set_shader_parameter("u_alpha_scissor", 0.45)
					om.set_shader_parameter("u_is_skin", is_skin)
					om.set_shader_parameter("u_is_hair", false)
					om.set_shader_parameter("u_metallic_sheen", 0.56 if mat_name.contains("ArmorTrim") else (0.34 if is_armor else 0.08))
					om.set_shader_parameter("u_rim_strength", 0.18 if is_skin else (0.50 if is_armor else 0.36))
					# Clean inverted-hull ink outline ONLY on solid opaque armor/body (skip Face/Eye/alpha-cutout!)
					if (is_armor or mat_name.contains("Body_00_SKIN")) and not is_face_or_eye:
						om.next_pass = _get_outline_mat(0.0036 if is_armor else 0.0028)
					m.set_surface_override_material(si, om)

			elif rig_kind == "kensei_mech":
				if mat_name.contains("CoreGlow"):
					var gm := StandardMaterial3D.new()
					gm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
					gm.albedo_color = (palette["trim"] as Color).lightened(0.28)
					m.set_surface_override_material(si, gm)
				else:
					var col: Color = palette["primary"]
					var sheen := 0.52
					if mat_name.contains("ArmorDark"):
						col = palette["secondary"]
						sheen = 0.38
					elif mat_name.contains("TrimGold"):
						col = palette["trim"]
						sheen = 0.68
					var mm := _make_anime_mat(palette, null, col, 1.0, false)
					mm.set_shader_parameter("u_use_direct_albedo", true)
					mm.set_shader_parameter("u_metallic_sheen", sheen)
					mm.next_pass = _get_outline_mat(0.0046)
					m.set_surface_override_material(si, mm)

			elif rig_kind == "drone":
				if mat_name.contains("Core"):
					var dm_c := StandardMaterial3D.new()
					dm_c.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
					dm_c.albedo_color = (palette["trim"] as Color).lightened(0.32)
					m.set_surface_override_material(si, dm_c)
				else:
					var d_col: Color = palette["trim"] if mat_name.contains("Trim") else Color(0.16, 0.19, 0.28)
					var dr_m := _make_anime_mat(palette, null, d_col, 1.0, false)
					dr_m.set_shader_parameter("u_use_direct_albedo", true)
					dr_m.set_shader_parameter("u_metallic_sheen", 0.62)
					dr_m.next_pass = _get_outline_mat(0.0040)
					m.set_surface_override_material(si, dr_m)
			else:
				var cel_mat := _make_anime_mat(palette, tex, Color(-1, 0, 0), -1.0, true)
				m.set_surface_override_material(si, cel_mat)


func _attach_gear_to_bone(bone_key: String, node: Node3D, char_offset: Vector3, char_euler_deg: Vector3 = Vector3.ZERO) -> Node3D:
	if skeleton == null or not _bones.has(bone_key):
		return null
	var bi: int = _bones[bone_key]
	var ba := BoneAttachment3D.new()
	ba.bone_idx = bi
	skeleton.add_child(ba)

	var pivot := Node3D.new()
	ba.add_child(pivot)
	var bone_xf: Transform3D = model_root.transform * _sk_in_model_xf * skeleton.get_bone_global_rest(bi)
	var bone_basis := bone_xf.basis.orthonormalized()
	var chain_scale: float = maxf(0.0001, bone_xf.basis.get_scale().x)
	var desired_basis := Basis.from_euler(Vector3(deg_to_rad(char_euler_deg.x), deg_to_rad(char_euler_deg.y), deg_to_rad(char_euler_deg.z)))
	pivot.basis = (bone_basis.inverse() * desired_basis).scaled(Vector3.ONE / chain_scale)
	pivot.position = (bone_basis.inverse() * char_offset) / chain_scale
	pivot.add_child(node)
	_scaled_attachments.append(pivot)
	return pivot


func _fix_attachment_world_scales() -> void:
	for p in _scaled_attachments:
		if not is_instance_valid(p) or not p.is_inside_tree():
			continue
		var par := p.get_parent() as Node3D
		if par == null:
			continue
		var ps: float = par.global_transform.basis.get_scale().x
		if ps > 0.00001:
			var rot := p.basis.orthonormalized()
			p.basis = rot.scaled(Vector3.ONE / ps)


func _build_stylized_silhouette_gear(oid: String, has_weapon: bool, palette: Dictionary) -> void:
	var armor_mat := _make_anime_mat(palette, null, palette["secondary"].lightened(0.10), 1.0, false)
	var trim_mat := _make_anime_mat(palette, null, palette["trim"], 1.0, false)
	var cloth_mat := _make_anime_mat(palette, null, palette["cloth"], 1.0, false)
	var ivory_mat := _make_anime_mat(palette, null, palette["primary"], 1.0, false)
	var is_rival := (oid == "martial_rival")

	# 1. Sleek Curved Sculpted Shoulder Caps (attached to clavicle shoulder bones so arms never flip them!)
	for side_s in [-1.0, 1.0]:
		var pref_key := "r_shoulder" if side_s < 0.0 else "l_shoulder"
		var b_key := pref_key if _bones.has(pref_key) else ("r_upper_arm" if side_s < 0.0 else "l_upper_arm")
		var pauldron_root := Node3D.new()
		var cap := MeshInstance3D.new()
		var sm_cap := SphereMesh.new()
		sm_cap.radius = 0.115
		sm_cap.height = 0.095
		sm_cap.radial_segments = 14
		sm_cap.rings = 8
		cap.mesh = sm_cap
		cap.material_override = armor_mat if is_rival else ivory_mat
		cap.scale = Vector3(1.15, 0.72, 1.25)
		cap.position = Vector3(side_s * 0.145, 0.045, 0.0)
		cap.rotation_degrees = Vector3(0.0, 0.0, -side_s * 22.0)
		pauldron_root.add_child(cap)

		var trim_rib := MeshInstance3D.new()
		var tr_m := BoxMesh.new()
		tr_m.size = Vector3(0.16, 0.018, 0.18)
		trim_rib.mesh = tr_m
		trim_rib.material_override = trim_mat
		trim_rib.position = Vector3(side_s * 0.165, 0.018, 0.0)
		trim_rib.rotation_degrees = Vector3(0.0, 0.0, -side_s * 28.0)
		pauldron_root.add_child(trim_rib)

		var sh_off := Vector3(0.0, 0.01, 0.0) if _bones.has(pref_key) else Vector3(side_s * 0.02, 0.03, 0.0)
		_attach_gear_to_bone(b_key, pauldron_root, sh_off)

	# 2. Iconic Distinct Headgear Silhouette (Kaze-Zero Kabuto Horns + Visor vs Raikiri Curved Circlet + Wing-Fins)
	var head_gear := Node3D.new()
	if is_rival:
		var band := MeshInstance3D.new()
		var band_m := CylinderMesh.new()
		band_m.top_radius = 0.132
		band_m.bottom_radius = 0.136
		band_m.height = 0.044
		band.mesh = band_m
		band.material_override = armor_mat
		band.position = Vector3(0.0, 0.115, 0.01)
		head_gear.add_child(band)

		var visor := MeshInstance3D.new()
		var vm := BoxMesh.new()
		vm.size = Vector3(0.175, 0.024, 0.048)
		visor.mesh = vm
		var v_mat := StandardMaterial3D.new()
		v_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		v_mat.albedo_color = Color(1.0, 0.24, 0.38)
		visor.material_override = v_mat
		visor.position = Vector3(0.0, 0.106, 0.132)
		head_gear.add_child(visor)

		for horn_s in [-1.0, 1.0]:
			var horn := MeshInstance3D.new()
			var hm := PrismMesh.new()
			hm.size = Vector3(0.036, 0.23, 0.018)
			horn.mesh = hm
			horn.material_override = trim_mat
			horn.position = Vector3(horn_s * 0.088, 0.215, 0.105)
			horn.rotation_degrees = Vector3(14.0, 0.0, -horn_s * 34.0)
			head_gear.add_child(horn)
	else:
		# Sleek curved metallic circlet headband (no boxy corners!)
		var circlet := MeshInstance3D.new()
		var cm_ring := CylinderMesh.new()
		cm_ring.top_radius = 0.130
		cm_ring.bottom_radius = 0.133
		cm_ring.height = 0.030
		circlet.mesh = cm_ring
		circlet.material_override = armor_mat
		circlet.position = Vector3(0.0, 0.125, 0.005)
		head_gear.add_child(circlet)

		# Glowing crisp forehead gem emblem
		var gem := MeshInstance3D.new()
		var gm := PrismMesh.new()
		gm.size = Vector3(0.048, 0.068, 0.018)
		gem.mesh = gm
		var gem_mat := StandardMaterial3D.new()
		gem_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		gem_mat.albedo_color = palette["trim"].lightened(0.28)
		gem.material_override = gem_mat
		gem.position = Vector3(0.0, 0.140, 0.126)
		gem.rotation_degrees = Vector3(10.0, 0.0, 0.0)
		head_gear.add_child(gem)

		# Twin swept-back sleek anime Valkyrie/Kitsune temple wing-fins
		for ws in [-1.0, 1.0]:
			var fin := MeshInstance3D.new()
			var fm := PrismMesh.new()
			fm.size = Vector3(0.022, 0.185, 0.045)
			fin.mesh = fm
			fin.material_override = trim_mat
			fin.position = Vector3(ws * 0.128, 0.145, -0.025)
			fin.rotation_degrees = Vector3(-52.0, ws * 16.0, -ws * 18.0)
			head_gear.add_child(fin)
	_attach_gear_to_bone("head", head_gear, Vector3(0.0, 0.02, 0.0))

	# 3. Left-Hip Katana Scabbard (saya) + Sleek Waist Obi Sash
	var hip_gear := Node3D.new()
	var obi := MeshInstance3D.new()
	var obim := TorusMesh.new()
	obim.outer_radius = 0.212
	obim.inner_radius = 0.162
	obim.rings = 20
	obim.ring_segments = 10
	obi.mesh = obim
	obi.material_override = trim_mat
	obi.position = Vector3(0.0, 0.025, 0.0)
	hip_gear.add_child(obi)

	if has_weapon:
		var saya := MeshInstance3D.new()
		var sm := CylinderMesh.new()
		sm.top_radius = 0.019
		sm.bottom_radius = 0.015
		sm.height = 0.98
		saya.mesh = sm
		saya.material_override = armor_mat
		saya.position = Vector3(0.21, -0.04, -0.17)
		saya.rotation_degrees = Vector3(68.0, 12.0, 14.0)
		hip_gear.add_child(saya)
	_attach_gear_to_bone("hips", hip_gear, Vector3(0.0, 0.02, 0.0))

	# 4. Twin Sleek Tapered Genshin-Style Silk Scarf Ribbons (gracefully draped down the back!)
	var scarf_root := Node3D.new()
	var collar := MeshInstance3D.new()
	var col_m := TorusMesh.new()
	col_m.outer_radius = 0.165
	col_m.inner_radius = 0.115
	col_m.rings = 16
	col_m.ring_segments = 8
	collar.mesh = col_m
	collar.material_override = cloth_mat
	collar.position = Vector3(0.0, 0.10, -0.005)
	scarf_root.add_child(collar)

	var seg_lens := [0.20, 0.21, 0.20, 0.18]
	var seg_widths := [0.088, 0.076, 0.058, 0.032]
	for tail_side in [-1.0, 1.0]:
		var parent_seg: Node3D = scarf_root
		for si in range(seg_lens.size()):
			var piv := Node3D.new()
			if si == 0:
				piv.position = Vector3(tail_side * 0.058, 0.08, -0.135)
				piv.rotation_degrees = Vector3(12.0, 0.0, tail_side * 6.0)
			else:
				piv.position = Vector3(0.0, -seg_lens[si - 1], 0.0)
			parent_seg.add_child(piv)

			var seg_mi := MeshInstance3D.new()
			var sb := BoxMesh.new()
			sb.size = Vector3(seg_widths[si], seg_lens[si], 0.009)
			seg_mi.mesh = sb
			seg_mi.material_override = cloth_mat if (si < 3) else trim_mat
			seg_mi.position = Vector3(0.0, -seg_lens[si] * 0.5, 0.0)
			piv.add_child(seg_mi)

			_scarf_pivots.append(piv)
			_scarf_angles.append(0.18 if si == 0 else 0.02)
			_scarf_vels.append(0.0)
			parent_seg = piv

	_attach_gear_to_bone("spine2", scarf_root, Vector3(0.0, 0.06, 0.0))
	_fix_attachment_world_scales.call_deferred()


func _build_contact_shadow(target_height: float) -> void:
	var quad := QuadMesh.new()
	var sz := clampf(target_height * 0.78, 1.15, 2.2)
	quad.size = Vector2(sz, sz)
	_contact_shadow = MeshInstance3D.new()
	_contact_shadow.mesh = quad
	_contact_shadow.rotation.x = -PI * 0.5
	_contact_shadow.position = Vector3(0.0, 0.018, 0.0)
	_contact_shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	var img := Image.create(32, 32, false, Image.FORMAT_RGBA8)
	for y in range(32):
		for x in range(32):
			var u := (float(x) + 0.5) / 16.0 - 1.0
			var v := (float(y) + 0.5) / 16.0 - 1.0
			var r := sqrt(u * u + v * v)
			var a := clampf(pow(maxf(0.0, 1.0 - r), 1.85) * 0.58, 0.0, 0.58)
			img.set_pixel(x, y, Color(0.02, 0.03, 0.06, a))
	var tex := ImageTexture.create_from_image(img)

	_contact_shadow_mat = StandardMaterial3D.new()
	_contact_shadow_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_contact_shadow_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_contact_shadow_mat.albedo_texture = tex
	_contact_shadow_mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	_contact_shadow.material_override = _contact_shadow_mat
	add_child(_contact_shadow)


func _build_telegraph_ring() -> void:
	var quad := QuadMesh.new()
	quad.size = Vector2(2.4, 2.4)
	telegraph_disc = MeshInstance3D.new()
	telegraph_disc.mesh = quad
	telegraph_disc.rotation.x = -PI * 0.5
	telegraph_disc.position.y = 0.035
	telegraph_disc.visible = false
	telegraph_disc.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	var sh: Shader = load("res://shaders/telegraph_ring.gdshader")
	telegraph_mat = ShaderMaterial.new()
	telegraph_mat.shader = sh
	telegraph_disc.material_override = telegraph_mat
	add_child(telegraph_disc)


func set_telegraph(active: bool, is_unblockable: bool = false, progress: float = 0.0) -> void:
	if telegraph_disc == null or telegraph_mat == null:
		return
	# Show clean floor AoE ring ONLY on unblockable heavies (normal parryables read cleanly via stance + hilt glint!)
	var show_disc := active and is_unblockable
	telegraph_disc.visible = show_disc
	if show_disc:
		telegraph_mat.set_shader_parameter("ring_color", Color(1.0, 0.24, 0.36, 1.0))
		telegraph_mat.set_shader_parameter("progress", clampf(progress, 0.0, 1.0))


func _transform_to_root(n: Node) -> Transform3D:
	var xf := Transform3D.IDENTITY
	var cur: Node = n
	while cur != null and cur != model_root:
		if cur is BoneAttachment3D:
			var ba := cur as BoneAttachment3D
			var sk := ba.get_parent() as Skeleton3D
			if sk != null:
				var bi := ba.bone_idx
				if bi < 0 and ba.bone_name != "":
					bi = sk.find_bone(ba.bone_name)
				if bi >= 0:
					xf = sk.get_bone_global_rest(bi) * xf
		elif cur is Node3D:
			xf = (cur as Node3D).transform * xf
		cur = cur.get_parent()
	return xf


func _mesh_bounds_in_root(mi: MeshInstance3D) -> AABB:
	var xf := _transform_to_root(mi)
	if mi.skin != null and mi.skin.get_bind_count() > 0:
		var sk := mi.get_node_or_null(mi.skeleton) as Skeleton3D
		if sk == null:
			sk = skeleton
		if sk != null and sk.get_bone_count() > 0:
			var bi := mi.skin.get_bind_bone(0)
			if bi < 0:
				var bname := mi.skin.get_bind_name(0)
				if bname != "":
					bi = sk.find_bone(bname)
			if bi < 0 or bi >= sk.get_bone_count():
				bi = 0
			var skin_delta: Transform3D = sk.get_bone_global_rest(bi) * mi.skin.get_bind_pose(0)
			xf = xf * skin_delta
	return xf * mi.mesh.get_aabb()


func _normalize_height(target_height: float, flip_y: float = 0.0) -> void:
	model_root.scale = Vector3.ONE
	model_root.position = Vector3.ZERO
	model_root.rotation = Vector3(0.0, flip_y, 0.0)

	var has_box := false
	var bounds := AABB()
	var rot_xf := Transform3D(Basis(Vector3.UP, flip_y), Vector3.ZERO)
	var stack: Array[Node] = [model_root]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is MeshInstance3D and n.mesh != null:
			var box: AABB = rot_xf * _mesh_bounds_in_root(n as MeshInstance3D)
			bounds = box if not has_box else bounds.merge(box)
			has_box = true
		for c in n.get_children():
			stack.append(c)
	if not has_box:
		return
	var raw_h: float = bounds.size.y
	if raw_h < 0.0001:
		return
	var s := target_height / raw_h
	model_root.scale = Vector3.ONE * s
	var center := bounds.get_center()
	model_root.position = Vector3(-center.x * s, -bounds.position.y * s, -center.z * s)

	_has_rest_foot_min = false
	if skeleton != null:
		var foot_keys := ["l_foot", "r_foot", "l_toe", "r_toe"]
		var sk_rest_to_root := model_root.transform * _sk_in_model_xf
		var min_fy := INF
		var found_f := false
		for fk in foot_keys:
			if _bones.has(fk):
				var fp: Vector3 = sk_rest_to_root * skeleton.get_bone_global_rest(_bones[fk]).origin
				min_fy = minf(min_fy, fp.y)
				found_f = true
		if found_f:
			_rest_foot_min_y = min_fy
			_has_rest_foot_min = true


func _parse_phalanx_num(bn: String) -> int:
	if bn.ends_with("3") or bn.ends_with("_3"):
		return 3
	if bn.ends_with("2") or bn.ends_with("_2"):
		return 2
	return 1


func _parse_finger_idx(bn: String) -> int:
	if bn.contains("Index"):
		return 3
	if bn.contains("Middle"):
		return 2
	if bn.contains("Ring"):
		return 1
	return 0


func _collect_nodes(root: Node) -> void:
	var stack: Array[Node] = [root]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is Skeleton3D and skeleton == null:
			skeleton = n
		elif n is AnimationPlayer and anim_player == null:
			anim_player = n
		elif n is MeshInstance3D:
			var mi := n as MeshInstance3D
			_meshes.append(mi)
			if _face_mesh == null and mi.get_blend_shape_count() > 0:
				var b_blink := mi.find_blend_shape_by_name("Blink")
				var b_angry := mi.find_blend_shape_by_name("Angry")
				var b_shout := mi.find_blend_shape_by_name("BattleShout")
				if b_blink >= 0 or b_angry >= 0 or b_shout >= 0:
					_face_mesh = mi
					_face_bs_blink = b_blink
					_face_bs_angry = b_angry
					_face_bs_shout = b_shout
		for c in n.get_children():
			stack.append(c)

	if skeleton != null:
		for key in BONE_ALIASES.keys():
			for alias in BONE_ALIASES[key]:
				var idx := skeleton.find_bone(alias)
				if idx != -1:
					_bones[key] = idx
					break
		# Collect structured finger/thumb descriptors and VRoid J_Sec_* secondary spring bones
		for i in range(skeleton.get_bone_count()):
			var bn := skeleton.get_bone_name(i)
			if bn.ends_with("4") or bn.ends_with("_end"):
				continue
			if bn.contains("RightHandThumb") or bn.begins_with("J_Bip_R_Thumb"):
				_r_thumbs.append({"idx": i, "phalanx": _parse_phalanx_num(bn)})
			elif bn.contains("LeftHandThumb") or bn.begins_with("J_Bip_L_Thumb"):
				_l_thumbs.append({"idx": i, "phalanx": _parse_phalanx_num(bn)})
			elif bn.contains("RightHand") and (bn.contains("Index") or bn.contains("Middle") or bn.contains("Ring") or bn.contains("Pinky")):
				_r_fingers.append({"idx": i, "phalanx": _parse_phalanx_num(bn), "finger": _parse_finger_idx(bn)})
			elif bn.contains("LeftHand") and (bn.contains("Index") or bn.contains("Middle") or bn.contains("Ring") or bn.contains("Pinky")):
				_l_fingers.append({"idx": i, "phalanx": _parse_phalanx_num(bn), "finger": _parse_finger_idx(bn)})
			elif bn.begins_with("J_Bip_R_") and (bn.contains("Index") or bn.contains("Middle") or bn.contains("Ring") or bn.contains("Little")):
				_r_fingers.append({"idx": i, "phalanx": _parse_phalanx_num(bn), "finger": _parse_finger_idx(bn)})
			elif bn.begins_with("J_Bip_L_") and (bn.contains("Index") or bn.contains("Middle") or bn.contains("Ring") or bn.contains("Little")):
				_l_fingers.append({"idx": i, "phalanx": _parse_phalanx_num(bn), "finger": _parse_finger_idx(bn)})
			elif bn.begins_with("J_Sec_") and not bn.contains("Bust"):
				var d := 0
				var p_idx := skeleton.get_bone_parent(i)
				while p_idx >= 0 and skeleton.get_bone_name(p_idx).begins_with("J_Sec_"):
					d += 1
					p_idx = skeleton.get_bone_parent(p_idx)
				_spring_bones.append({
					"idx": i,
					"rest_q": skeleton.get_bone_rest(i).basis.orthonormalized().get_rotation_quaternion(),
					"angle_x": 0.0,
					"vel_x": 0.0,
					"angle_z": 0.0,
					"vel_z": 0.0,
					"is_hair": bn.contains("Hair"),
					"depth": float(d),
				})


func _configure_animations() -> void:
	if anim_player == null:
		return
	_anim_cache["idle"] = _pick_anim(["Idle", "idle", "Standing", "Animation"])
	_anim_cache["walk"] = _pick_anim(["Walk", "walk", "Walking", "Animation"])
	_anim_cache["run"] = _pick_anim(["Run", "run", "Running", "Walk", "walk", "Animation"])
	_anim_cache["jump"] = _pick_anim(["Jump", "WalkJump", "Idle", "idle", "Animation"])

	for k in ["idle", "walk", "run"]:
		var aname: String = _anim_cache.get(k, "")
		if aname != "" and anim_player.has_animation(aname):
			var anim := anim_player.get_animation(aname)
			if anim != null:
				anim.loop_mode = Animation.LOOP_LINEAR

	var idle_name: String = _anim_cache.get("idle", "")
	if idle_name != "":
		anim_player.play(idle_name)


func _pick_anim(candidates: Array[String]) -> String:
	if anim_player == null:
		return ""
	for c in candidates:
		if anim_player.has_animation(c):
			return c
	return ""


func _attach_weapon(scene: PackedScene, path: String, tint: Color) -> void:
	weapon_pivot = Node3D.new()
	weapon_flip_pivot = Node3D.new()
	weapon_pivot.add_child(weapon_flip_pivot)
	weapon_node = scene.instantiate()

	var blade_len := 1.35
	var shift_along_blade := 0.37
	var lower_grip_y := -0.17
	var mid_grip_y := 0.38
	if path.contains("mistsplitter"):
		weapon_node.rotation_degrees = Vector3(0.0, 0.0, -90.0)
		blade_len = 1.38
		shift_along_blade = 0.38
		lower_grip_y = -0.17
		mid_grip_y = blade_len * 0.28
	elif path.contains("katana_sasuke") or path.contains("katana_boruto"):
		weapon_node.rotation_degrees = Vector3(0.0, 0.0, 90.0)
		blade_len = 1.34
		shift_along_blade = 0.37
		lower_grip_y = -0.17
		mid_grip_y = blade_len * 0.28
	elif path.contains("greatsword"):
		weapon_node.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
		blade_len = 1.62
		shift_along_blade = 0.42
		lower_grip_y = -0.22
		mid_grip_y = blade_len * 0.28
	elif path.contains("halberd"):
		weapon_node.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
		blade_len = 1.88
		shift_along_blade = 0.34
		lower_grip_y = -0.36
		mid_grip_y = 0.38
	elif path.contains("kanabo_mace"):
		weapon_node.rotation_degrees = Vector3.ZERO
		blade_len = 1.32
		shift_along_blade = 0.14
		lower_grip_y = -0.18
		mid_grip_y = blade_len * 0.28
	else:
		weapon_node.rotation_degrees = Vector3.ZERO
		blade_len = 1.32
		shift_along_blade = 0.14
		lower_grip_y = -0.18
		mid_grip_y = blade_len * 0.28

	var w_len := _measure_longest_extent(weapon_node)
	if w_len > 0.0001:
		weapon_node.scale = Vector3.ONE * ((blade_len * 1.04) / w_len)
	weapon_node.position = Vector3(0.0, blade_len * shift_along_blade, 0.0)

	weapon_flip_pivot.add_child(weapon_node)
	weapon_flip_pivot.add_child(blade_hilt_marker)
	weapon_flip_pivot.add_child(blade_tip_marker)
	weapon_flip_pivot.add_child(blade_lower_grip_marker)
	weapon_flip_pivot.add_child(blade_mid_grip_marker)
	blade_hilt_marker.position = Vector3(0.0, 0.06, 0.0)
	blade_tip_marker.position = Vector3(0.0, blade_len, 0.0)
	blade_lower_grip_marker.position = Vector3(0.0, lower_grip_y, 0.0)
	blade_mid_grip_marker.position = Vector3(0.0, mid_grip_y, 0.0)

	# Align weapon_pivot in right hand so blade +Y points cleanly perpendicular out of closed palm hollow
	var desired_char_basis := Basis.from_euler(Vector3(deg_to_rad(72.0), deg_to_rad(8.0), deg_to_rad(10.0)))
	if skeleton != null and _bones.has("r_hand"):
		var attach := BoneAttachment3D.new()
		attach.bone_idx = _bones["r_hand"]
		skeleton.add_child(attach)
		weapon_attach = attach
		attach.add_child(weapon_pivot)

		var r_hand_idx: int = _bones["r_hand"]
		var bone_xf: Transform3D = model_root.transform * _sk_in_model_xf * skeleton.get_bone_global_rest(r_hand_idx)
		var hand_char_basis := bone_xf.basis.orthonormalized()
		var chain_scale: float = bone_xf.basis.get_scale().x
		var inv_sc: float = 1.0 / maxf(0.0001, chain_scale)
		weapon_pivot.basis = (hand_char_basis.inverse() * desired_char_basis)
		if chain_scale > 0.00001:
			weapon_pivot.basis = weapon_pivot.basis.scaled(Vector3.ONE / chain_scale)

		var mid_idx := skeleton.find_bone("J_Bip_R_Middle1")
		if mid_idx >= 0:
			var palm_local: Vector3 = skeleton.get_bone_global_rest(r_hand_idx).affine_inverse() * skeleton.get_bone_global_rest(mid_idx).origin
			weapon_pivot.position = palm_local * 0.82 + Vector3(0.0, -0.022, 0.004)
		elif rig_kind == "kensei_mech":
			weapon_pivot.position = (hand_char_basis.inverse() * Vector3(-0.068, -0.012, 0.022)) * inv_sc
		else:
			weapon_pivot.position = (hand_char_basis.inverse() * Vector3(-0.042, -0.018, 0.024)) * inv_sc
		_fix_weapon_world_scale.call_deferred()
	else:
		weapon_attach = Node3D.new()
		weapon_attach.position = Vector3(-0.36, 1.08, 0.34)
		visual_pivot.add_child(weapon_attach)
		weapon_pivot.basis = desired_char_basis
		weapon_attach.add_child(weapon_pivot)

	var stack: Array[Node] = [weapon_node]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is MeshInstance3D and n.mesh != null and n.mesh.get_surface_count() > 0:
			var mat: Material = n.get_active_material(0)
			if mat is StandardMaterial3D:
				var dup := mat.duplicate() as StandardMaterial3D
				dup.emission_enabled = true
				dup.emission = tint
				dup.emission_energy_multiplier = 0.18
				n.set_surface_override_material(0, dup)
		for c in n.get_children():
			stack.append(c)


func _measure_longest_extent(root: Node) -> float:
	var has_box := false
	var bounds := AABB()
	var stack: Array[Node] = [root]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is MeshInstance3D and n.mesh != null:
			var xf := Transform3D.IDENTITY
			var cur: Node = n
			while cur != null and cur != root:
				if cur is Node3D:
					xf = (cur as Node3D).transform * xf
				cur = cur.get_parent()
			var box: AABB = xf * n.mesh.get_aabb()
			bounds = box if not has_box else bounds.merge(box)
			has_box = true
		for c in n.get_children():
			stack.append(c)
	return maxf(bounds.size.x, maxf(bounds.size.y, bounds.size.z)) if has_box else 0.0


func _fix_weapon_world_scale() -> void:
	if weapon_pivot == null or not weapon_pivot.is_inside_tree():
		return
	var parent_scale: float = (weapon_pivot.get_parent() as Node3D).global_transform.basis.get_scale().x
	if parent_scale > 0.00001:
		var rot := weapon_pivot.basis.orthonormalized()
		weapon_pivot.basis = rot.scaled(Vector3.ONE / parent_scale)


func get_blade_points() -> Dictionary:
	if blade_hilt_marker != null and blade_tip_marker != null and is_inside_tree():
		return {"hilt": blade_hilt_marker.global_position, "tip": blade_tip_marker.global_position}
	return {"hilt": global_position + Vector3(0, 1.1, 0), "tip": global_position + Vector3(0, 1.1, 1.2)}


func set_weapon_visible(vis: bool) -> void:
	if weapon_node != null:
		weapon_node.visible = vis


func trigger_hit_flash(duration: float = 0.10) -> void:
	_hit_flash_timer = duration
	_hit_flash_dur = maxf(0.04, duration)
	for sm in _anime_mats:
		if is_instance_valid(sm):
			sm.set_shader_parameter("u_hit_flash", 1.0)


func trigger_local_hitlag(duration: float = 0.052, shudder_dir: Vector3 = Vector3.ZERO, shudder_amp: float = 0.0) -> void:
	local_hitlag_timer = maxf(local_hitlag_timer, duration)
	if shudder_amp > 0.001:
		_shudder_timer = maxf(_shudder_timer, duration + 0.03)
		_shudder_amp = maxf(_shudder_amp, shudder_amp)
		_shudder_dir = shudder_dir.normalized() if shudder_dir.length_squared() > 0.001 else Vector3.RIGHT


func trigger_poise_flinch(shudder_dir: Vector3 = Vector3.RIGHT) -> void:
	_poise_shimmer_timer = 0.18
	trigger_local_hitlag(0.038, shudder_dir, 0.028)
	for sm in _anime_mats:
		if is_instance_valid(sm):
			sm.set_shader_parameter("u_poise_shimmer", 1.0)


func set_awakened(enabled: bool, primary_col: Color = Color(1.0, 0.85, 0.28), secondary_col: Color = Color(0.40, 0.88, 1.0)) -> void:
	_is_awakened = enabled
	if enabled:
		if _awakened_mat == null:
			_awakened_mat = ShaderMaterial.new()
			_awakened_mat.shader = load("res://shaders/awakening_aura.gdshader")
		_awakened_mat.set_shader_parameter("u_primary_col", primary_col)
		_awakened_mat.set_shader_parameter("u_secondary_col", secondary_col)
		_awakened_mat.set_shader_parameter("u_intensity", 0.72)
		for m in _meshes:
			if is_instance_valid(m):
				m.material_overlay = _awakened_mat
		if GraphicsSettings.use_omni_lights():
			if _aura_light == null:
				_aura_light = OmniLight3D.new()
				_aura_light.position = Vector3(0.0, 1.25, 0.0)
				_aura_light.omni_range = 3.8
				_aura_light.light_energy = 1.05
				_aura_light.shadow_enabled = false
				add_child(_aura_light)
			_aura_light.light_color = primary_col
			_aura_light.visible = true
	else:
		for m in _meshes:
			if is_instance_valid(m):
				m.material_overlay = null
		if _aura_light != null:
			_aura_light.visible = false


## Backward-compatible simple pose API (used by tests/legacy callers).
func update_pose(delta: float, move_speed: float, grounded: bool, attack_pose: String, attack_progress: float, is_guarding: bool, is_staggered: bool) -> void:
	var mode := "idle"
	if is_staggered:
		mode = "guard_break"
	elif attack_pose != "":
		mode = "attack"
	elif is_guarding:
		mode = "guard"
	elif not grounded:
		mode = "air"
	elif move_speed > 0.5:
		mode = "run"
	update_combat_pose({
		"delta": delta,
		"mode": mode,
		"is_hand_to_hand": weapon_node == null or not weapon_node.visible,
		"stance": stance_profile,
		"pose_style": attack_pose,
		"attack_progress": attack_progress,
		"move_speed_ratio": clampf(move_speed / 9.4, 0.0, 1.35),
	})


## Full Combat Gods biomechanical pose update API.
func update_combat_pose(params: Dictionary) -> void:
	var delta: float = float(params.get("delta", 0.016))
	if _hit_flash_timer > 0.0:
		_hit_flash_timer = maxf(0.0, _hit_flash_timer - delta)
		var f_val := clampf(_hit_flash_timer / _hit_flash_dur, 0.0, 1.0)
		for sm in _anime_mats:
			if is_instance_valid(sm):
				sm.set_shader_parameter("u_hit_flash", f_val)

	if _poise_shimmer_timer > 0.0:
		_poise_shimmer_timer = maxf(0.0, _poise_shimmer_timer - delta)
		var p_val := clampf(_poise_shimmer_timer / 0.18, 0.0, 1.0)
		for sm in _anime_mats:
			if is_instance_valid(sm):
				sm.set_shader_parameter("u_poise_shimmer", p_val)

	for k in params.keys():
		_pose_input[k] = params[k]

	if anim_player != null:
		var m: String = str(_pose_input.get("mode", "idle"))
		var spd: float = float(_pose_input.get("move_speed_ratio", 0.0))
		var anim_key := "idle"
		if m == "air":
			anim_key = "jump"
		elif m == "run":
			anim_key = "run" if spd > 0.45 else "walk"
		var target_anim: String = _anim_cache.get(anim_key, "")
		if target_anim != "" and anim_player.has_animation(target_anim) and anim_player.current_animation != target_anim:
			anim_player.play(target_anim, 0.16)


func _step_contact_shadow() -> void:
	if _contact_shadow == null or not is_inside_tree():
		return
	var alt := maxf(0.0, global_position.y)
	_contact_shadow.global_position = Vector3(global_position.x, 0.018, global_position.z)
	var sc := clampf(1.0 - alt * 0.11, 0.42, 1.0)
	_contact_shadow.scale = Vector3.ONE * sc
	if _contact_shadow_mat != null:
		_contact_shadow_mat.albedo_color = Color(1.0, 1.0, 1.0, clampf(1.0 - alt * 0.16, 0.22, 1.0))


func _update_world_velocity(dt: float) -> void:
	if not is_inside_tree():
		return
	var cur_pos := global_position
	var cur_yaw := global_rotation.y
	var world_vel := Vector3.ZERO
	var yaw_rate := 0.0
	if _world_track_init:
		world_vel = (cur_pos - _prev_world_pos) / maxf(0.004, dt)
		yaw_rate = wrapf(cur_yaw - _prev_world_yaw, -PI, PI) / maxf(0.004, dt)
	_prev_world_pos = cur_pos
	_prev_world_yaw = cur_yaw
	_world_track_init = true

	var fwd := Vector3(sin(cur_yaw), 0.0, cos(cur_yaw))
	var right := Vector3(cos(cur_yaw), 0.0, -sin(cur_yaw))
	_frame_fwd_spd = world_vel.dot(fwd)
	_frame_lat_spd = world_vel.dot(right)
	_frame_vert_spd = world_vel.y
	_frame_yaw_rate = yaw_rate


func _step_cloth_physics(dt: float) -> void:
	if _scarf_pivots.is_empty() or not is_inside_tree():
		return
	for i in range(_scarf_pivots.size()):
		var piv := _scarf_pivots[i]
		if not is_instance_valid(piv):
			continue
		var phase := _elapsed_time * 4.2 - float(i) * 0.9
		var breeze := 0.14 + sin(phase) * (0.06 + float(i) * 0.03)
		var target_pitch := clampf(breeze + maxf(0.0, _frame_fwd_spd) * 0.085 - _frame_vert_spd * 0.035 + absf(_frame_yaw_rate) * 0.04, -0.35, 1.25)
		var s := CombatAnatomy.step_damped_spring_scalar(_scarf_angles[i], _scarf_vels[i], target_pitch, 4.5 - float(i) * 0.45, 0.62, dt)
		_scarf_angles[i] = s.x
		_scarf_vels[i] = s.y
		var sway_z := clampf(-_frame_lat_spd * 0.055 + _frame_yaw_rate * 0.065 + cos(phase * 0.85) * 0.05, -0.68, 0.68)
		piv.rotation = Vector3(_scarf_angles[i], 0.0, sway_z)


func _step_spring_bones(dt: float) -> void:
	if _spring_bones.is_empty() or skeleton == null:
		return
	if GraphicsSettings.is_mobile and GraphicsSettings.preset == GraphicsSettings.Preset.LOW:
		return
	for i in range(_spring_bones.size()):
		var entry: Dictionary = _spring_bones[i]
		var bi: int = int(entry["idx"])
		var is_hair: bool = bool(entry["is_hair"])
		var depth: float = float(entry["depth"])
		var phase := _elapsed_time * (3.6 if is_hair else 3.0) - depth * 0.85 + float(i) * 0.37
		var breeze := (0.035 + sin(phase) * 0.032) * (1.0 + depth * 0.18)
		var gain := 1.0 if is_hair else 0.78
		var target_x := clampf(
			(breeze + maxf(0.0, _frame_fwd_spd) * 0.045 - _frame_vert_spd * 0.025 + absf(_frame_yaw_rate) * 0.03) * gain,
			-0.35,
			0.55
		)
		var target_z := clampf(
			(-_frame_lat_spd * 0.04 + _frame_yaw_rate * 0.045 + cos(phase * 0.85) * 0.04) * gain,
			-0.38,
			0.38
		)
		var freq := (5.2 if is_hair else 4.4) - minf(1.2, depth * 0.25)
		var sx := CombatAnatomy.step_damped_spring_scalar(float(entry["angle_x"]), float(entry["vel_x"]), target_x, freq, 0.68, dt)
		var sz := CombatAnatomy.step_damped_spring_scalar(float(entry["angle_z"]), float(entry["vel_z"]), target_z, freq, 0.68, dt)
		entry["angle_x"] = sx.x
		entry["vel_x"] = sx.y
		entry["angle_z"] = sz.x
		entry["vel_z"] = sz.y
		_spring_bones[i] = entry
		var rest_q: Quaternion = entry["rest_q"]
		var swing_q := Basis.from_euler(Vector3(sx.x, 0.0, sz.x)).get_rotation_quaternion()
		skeleton.set_bone_pose_rotation(bi, (rest_q * swing_q).normalized())


func _step_facial_expressions(dt: float, mode: String) -> void:
	if _face_mesh == null or not is_instance_valid(_face_mesh):
		return
	if _face_bs_blink >= 0:
		var blink_val := 0.0
		if _blink_phase >= 0.0:
			_blink_phase += dt
			var blink_dur := 0.15
			if _blink_phase >= blink_dur:
				_blink_phase = -1.0
				_blink_timer = randf_range(3.4, 4.8)
			else:
				blink_val = sin((_blink_phase / blink_dur) * PI)
		else:
			_blink_timer -= dt
			if _blink_timer <= 0.0:
				_blink_phase = 0.0
		_face_mesh.set_blend_shape_value(_face_bs_blink, blink_val)

	if _face_bs_angry >= 0:
		var tgt_angry := 0.85 if (mode in ["attack", "parry", "guard", "dash"] or _is_awakened) else 0.12
		var cur_a := _face_mesh.get_blend_shape_value(_face_bs_angry)
		_face_mesh.set_blend_shape_value(_face_bs_angry, lerpf(cur_a, tgt_angry, 1.0 - exp(-10.0 * dt)))

	if _face_bs_shout >= 0:
		var atk_p := float(_pose_input.get("attack_progress", 0.0))
		var a_start := float(_pose_input.get("active_start_frac", 0.2))
		var a_end := float(_pose_input.get("active_end_frac", 0.58))
		var is_active_atk := (mode == "attack" and atk_p >= a_start and atk_p <= a_end)
		var tgt_shout := 0.65 if (is_active_atk or mode in ["hit", "guard_break"]) else 0.0
		var cur_s := _face_mesh.get_blend_shape_value(_face_bs_shout)
		_face_mesh.set_blend_shape_value(_face_bs_shout, lerpf(cur_s, tgt_shout, 1.0 - exp(-14.0 * dt)))


# ==============================================================================
# ROOT-SPACE BIOMECHANICAL SOLVER (runs at process_priority=100 after AnimPlayer)
# ==============================================================================

func _sk_to_root() -> Transform3D:
	return visual_pivot.transform * model_root.transform * _sk_in_model_xf


func _bone_pos_in_root(sk_xf: Transform3D, idx: int) -> Vector3:
	return sk_xf * skeleton.get_bone_global_pose(idx).origin


func _add_root_space_quat(sk_xf: Transform3D, idx: int, delta_in_root: Quaternion) -> void:
	if idx < 0:
		return
	var sk_q := sk_xf.basis.orthonormalized().get_rotation_quaternion()
	var pidx := skeleton.get_bone_parent(idx)
	var parent_in_root_q := sk_q
	if pidx >= 0:
		parent_in_root_q = (sk_q * skeleton.get_bone_global_pose(pidx).basis.orthonormalized().get_rotation_quaternion()).normalized()
	var local_delta := (parent_in_root_q.inverse() * delta_in_root * parent_in_root_q).normalized()
	var cur_q := skeleton.get_bone_pose_rotation(idx)
	skeleton.set_bone_pose_rotation(idx, (local_delta * cur_q).normalized())


func _add_root_space_delta(sk_xf: Transform3D, key: String, rx: float, ry: float, rz: float) -> void:
	if not _bones.has(key):
		return
	if absf(rx) + absf(ry) + absf(rz) < 0.0005:
		return
	var dq := Basis.from_euler(Vector3(rx, ry, rz), EULER_ORDER_YXZ).get_rotation_quaternion()
	_add_root_space_quat(sk_xf, _bones[key], dq)


func _add_bone_local_delta(idx: int, rx: float, ry: float, rz: float) -> void:
	if idx < 0:
		return
	var dq := Basis.from_euler(Vector3(rx, ry, rz), EULER_ORDER_XYZ).get_rotation_quaternion()
	var cur := skeleton.get_bone_pose_rotation(idx)
	skeleton.set_bone_pose_rotation(idx, (cur * dq).normalized())


static func _quat_from_unit_vectors(from_v: Vector3, to_v: Vector3) -> Quaternion:
	var a := from_v.normalized()
	var b := to_v.normalized()
	var d := a.dot(b)
	if d > 0.99999:
		return Quaternion.IDENTITY
	if d < -0.999:
		var ortho := Vector3.UP if absf(a.y) <= 0.9 else Vector3.RIGHT
		return Quaternion(ortho.cross(a).normalized(), PI)
	return Quaternion(a, b)


func _orient_segment_in_root(sk_xf: Transform3D, bone_key: String, origin_key: String, end_key: String, target_dir: Vector3, blend: float = 1.0) -> void:
	if not (_bones.has(bone_key) and _bones.has(origin_key) and _bones.has(end_key)):
		return
	var cur_dir := _bone_pos_in_root(sk_xf, _bones[end_key]) - _bone_pos_in_root(sk_xf, _bones[origin_key])
	if cur_dir.length_squared() < 1e-6 or target_dir.length_squared() < 1e-6:
		return
	var swing := _quat_from_unit_vectors(cur_dir, target_dir)
	if blend < 0.999:
		swing = Quaternion.IDENTITY.slerp(swing, blend)
	_add_root_space_quat(sk_xf, _bones[bone_key], swing)


func _align_humeral_pole_in_root(sk_xf: Transform3D, upper_key: String, elbow_key: String, hand_key: String, upper_dir: Vector3, fore_dir: Vector3, fallback_pole: Vector3, blend: float = 0.85) -> void:
	if not (_bones.has(upper_key) and _bones.has(elbow_key) and _bones.has(hand_key)):
		return
	var cur_fore := _bone_pos_in_root(sk_xf, _bones[hand_key]) - _bone_pos_in_root(sk_xf, _bones[elbow_key])
	if cur_fore.length_squared() < 1e-6:
		return
	cur_fore = cur_fore.normalized()
	var u := upper_dir.normalized()
	var cur_perp := cur_fore - u * cur_fore.dot(u)
	if cur_perp.length_squared() < 0.015:
		var ub := (sk_xf * skeleton.get_bone_global_pose(_bones[upper_key])).basis.orthonormalized()
		var flex_axis := (-ub.z) if rig_kind == "vrm_anime" else ub.z
		cur_perp = flex_axis - u * flex_axis.dot(u)
		if cur_perp.length_squared() < 1e-4:
			return
	cur_perp = cur_perp.normalized()

	var tgt_perp := fore_dir.normalized() - u * fore_dir.normalized().dot(u)
	if tgt_perp.length_squared() < 0.02:
		tgt_perp = fallback_pole.normalized() - u * fallback_pole.normalized().dot(u)
	if tgt_perp.length_squared() < 1e-4:
		return
	tgt_perp = tgt_perp.normalized()

	var cos_a := clampf(cur_perp.dot(tgt_perp), -1.0, 1.0)
	var sin_a := cur_perp.cross(tgt_perp).dot(u)
	var roll_ang := atan2(sin_a, cos_a) * blend
	if absf(roll_ang) < 0.005:
		return
	_add_root_space_quat(sk_xf, _bones[upper_key], Quaternion(u, roll_ang))


func _solve_two_bone_arm_ik_in_root(sk_xf: Transform3D, sh_key: String, el_key: String, ha_key: String, target_in_root: Vector3, pole_in_root: Vector3) -> Dictionary:
	if not (_bones.has(sh_key) and _bones.has(el_key) and _bones.has(ha_key)):
		return {}
	var p_sh := _bone_pos_in_root(sk_xf, _bones[sh_key])
	var p_el := _bone_pos_in_root(sk_xf, _bones[el_key])
	var p_ha := _bone_pos_in_root(sk_xf, _bones[ha_key])
	var l1 := p_sh.distance_to(p_el)
	var l2 := p_el.distance_to(p_ha)
	if l1 < 0.05 or l2 < 0.05:
		return {}

	var ik_vec := target_in_root - p_sh
	var raw_d := ik_vec.length()
	if raw_d < 1e-4:
		return {}
	var ik_dir := ik_vec / raw_d
	var d := clampf(raw_d, absf(l1 - l2) + 0.04, (l1 + l2) * 0.975)

	var pole := pole_in_root.normalized()
	var bend_perp := pole - ik_dir * pole.dot(ik_dir)
	if bend_perp.length_squared() < 1e-4:
		bend_perp = Vector3(0.6, -0.6, 0.0) - ik_dir * (0.6 * ik_dir.y)
	bend_perp = bend_perp.normalized()

	var cos_a := clampf((l1 * l1 + d * d - l2 * l2) / (2.0 * l1 * d), -1.0, 1.0)
	var sin_a := sqrt(maxf(0.0, 1.0 - cos_a * cos_a))
	var elbow_pos := p_sh + ik_dir * (l1 * cos_a) + bend_perp * (l1 * sin_a)
	var clamped_tgt := p_sh + ik_dir * d

	return {
		"upper": (elbow_pos - p_sh).normalized(),
		"fore": (clamped_tgt - elbow_pos).normalized(),
	}


static func _arc_dir(sx: float, sy: float, sz: float, mx: float, my: float, mz: float, ex: float, ey: float, ez: float, t: float) -> Vector3:
	var c := clampf(t, 0.0, 1.0)
	var inv := 1.0 - c
	var w0 := inv * inv
	var w1 := 2.0 * inv * c
	var w2 := c * c
	var v := Vector3(w0 * sx + w1 * mx + w2 * ex, w0 * sy + w1 * my + w2 * ey, w0 * sz + w1 * mz + w2 * ez)
	return v.normalized() if v.length_squared() > 1e-6 else Vector3.BACK


func _weapon_marker_in_root(sk_xf: Transform3D, local_pos: Vector3) -> Vector3:
	if not _bones.has("r_hand") or weapon_pivot == null or weapon_flip_pivot == null:
		return Vector3(0.0, 1.1, 0.4)
	var hand_in_root := sk_xf * skeleton.get_bone_global_pose(_bones["r_hand"])
	return hand_in_root * (weapon_pivot.transform * (weapon_flip_pivot.transform * local_pos))


func _process(delta: float) -> void:
	var dt := clampf(delta, 0.001, 0.06)
	_elapsed_time += dt
	_step_contact_shadow()

	if _shudder_timer > 0.0:
		_shudder_timer = maxf(0.0, _shudder_timer - dt)
		if _shudder_timer <= 0.0:
			_shudder_amp = 0.0

	if local_hitlag_timer > 0.0:
		local_hitlag_timer = maxf(0.0, local_hitlag_timer - dt)
		if anim_player != null:
			anim_player.speed_scale = 0.0
		if visual_pivot != null:
			var sh_off := _shudder_dir * (sin(_elapsed_time * 115.0) * _shudder_amp) if _shudder_timer > 0.0 else Vector3.ZERO
			visual_pivot.position = Vector3(_smoothed_com_x, _smoothed_visual_y + _smoothed_foot_fix, _smoothed_com_z) + sh_off
		return
	elif anim_player != null and not is_equal_approx(anim_player.speed_scale, 1.0):
		anim_player.speed_scale = 1.0

	_update_world_velocity(dt)
	_step_cloth_physics(dt)

	if skeleton == null or not (_bones.has("r_upper_arm") or _bones.has("spine")):
		return

	if anim_player == null or _anim_cache.is_empty():
		skeleton.reset_bone_poses()

	var mode: String = str(_pose_input.get("mode", "idle"))
	var stance: String = str(_pose_input.get("stance", stance_profile))
	var is_h2h: bool = bool(_pose_input.get("is_hand_to_hand", false))
	var pose_style: String = str(_pose_input.get("pose_style", ""))
	var attack_id: String = str(_pose_input.get("attack_id", ""))
	var sub_p: float = clampf(float(_pose_input.get("sub_progress", 0.5)), 0.0, 1.0)
	var speed_ratio: float = clampf(float(_pose_input.get("move_speed_ratio", 0.0)), 0.0, 1.35)
	var turn_lean: float = clampf(float(_pose_input.get("turn_lean", 0.0)), -0.35, 0.35)
	var air_flip_p: float = clampf(float(_pose_input.get("air_flip_progress", 0.0)), 0.0, 1.0)
	var breathe := sin(_elapsed_time * 2.2) * 0.024 + sin(_elapsed_time * 1.1 + 0.6) * 0.010
	var neck_yaw_add := 0.0
	var neck_pitch_add := 0.0

	var grip_flip_target := PI if (not is_h2h and stance == "phantom") else 0.0
	var kick_pose: Dictionary = {}

	var hip_splay := 0.095 if stance == "colossus" else (0.065 if stance == "greatsword" else (0.045 if stance == "phantom" else (0.042 if stance == "valkyrie" else 0.028)))
	var sh_roll_posture := 0.10 if stance == "colossus" else (0.06 if stance == "phantom" else (-0.06 if stance == "valkyrie" else 0.0))
	var sh_hunch := 0.065 if stance == "colossus" else (-0.035 if stance == "valkyrie" else (0.03 if stance == "phantom" else 0.0))

	# Whole-body footwork & martial stance (+Z forward, +Y up, +X left, -X right)
	var stance_drop := 0.0
	var hover_lift := 0.0
	var body_yaw := 0.0
	var lunge_factor := 0.0
	var side_step := 0.0

	var spine_twist := 0.0
	var spine_lean := 0.0
	var spine_roll := 0.0

	var r_upper := Vector3(-0.34, -0.78, 0.52).normalized()
	var r_fore := Vector3(0.14, 0.08, 0.98).normalized()
	var blade_tgt := Vector3(-0.18, 0.62, 0.76).normalized()
	var l_upper := Vector3(0.36, -0.78, 0.51).normalized()
	var l_fore := Vector3(-0.28, 0.14, 0.95).normalized()
	var r_pole := Vector3(-0.65, -0.70, -0.25).normalized()
	var l_pole := Vector3(0.65, -0.70, -0.25).normalized()

	var clav_yaw := 0.0
	var clav_lift := 0.0
	var l_clav_yaw := 0.0
	var two_hand_lower := 0.0
	var two_hand_mid := 0.0
	var l_brace := 0.0
	var hip_drop_bias := 0.0
	var pelvis_twist_lead := 0.0
	var com_fwd := 0.0
	var com_lat := 0.0
	var rear_heel_lift := 0.0
	var rear_foot_pivot := 0.0
	var lead_foot_pivot := 0.0
	var left_hand_saya := 0.0
	var stance_width := 0.0
	var knee_coil := 0.0
	var hips_pitch_bias := 0.0
	var hips_roll_bias := 0.0
	var lead_turnout := 0.0
	var rear_turnout := 0.0
	var head_tilt_bias := 0.0
	var left_curl := 0.36
	var active_hit: Dictionary = {}
	var last_biomech: Dictionary = {}
	var last_sword_bio: Dictionary = {}

	var run_freq_scale := 0.88 if stance == "colossus" else (0.94 if stance == "greatsword" else (1.06 if stance == "phantom" else 1.0))
	var tgt_run_freq := lerpf(7.2, 11.2, minf(1.0, CombatAnatomy.smoothstep_range(0.15, 1.05, speed_ratio))) * run_freq_scale
	if mode == "run":
		_smoothed_run_freq = lerpf(_smoothed_run_freq, tgt_run_freq, 1.0 - exp(-10.0 * dt))
		_stride_phase += dt * _smoothed_run_freq
	else:
		_smoothed_run_freq = lerpf(_smoothed_run_freq, 7.2 * run_freq_scale, 1.0 - exp(-6.0 * dt))

	# Multi-harmonic organic breathing & non-harmonic contrapposto weight drift
	var breath_phase := _elapsed_time * 1.95
	var breath_wave := pow(0.5 - 0.5 * cos(breath_phase), 1.45) * 2.0 - 1.0
	var clav_breath := sin(breath_phase - 0.40) * 0.032
	var arm_breath := sin(breath_phase - 0.85) * 0.028
	var blade_breath := sin(breath_phase - 1.25) * 0.036
	var wd := sin(_elapsed_time * 0.82) * 0.65 + sin(_elapsed_time * 0.47 + 1.3) * 0.35

	# ==========================================================================
	# MODE STATE MACHINE (1:1 port of Combat Gods `applyKatanaCombatPose`)
	# ==========================================================================
	if mode == "title":
		if stance == "aegis":
			body_yaw = -0.66 + wd * 0.04
			spine_twist = -0.26 + wd * 0.03
			spine_lean = 0.15 - breath_wave * 0.022
			spine_roll = 0.065 - wd * 0.018
			hips_pitch_bias = 0.05
			hips_roll_bias = -0.055 + wd * 0.018
			head_tilt_bias = -0.06
			com_lat = -0.028 + wd * 0.020
			lunge_factor = 0.68 + wd * 0.05
			stance_width = 0.16
			knee_coil = 0.26
			lead_turnout = 0.12
			rear_turnout = 0.44
			stance_drop = 0.105
			clav_lift = clav_breath
			r_upper = Vector3(-0.36, -0.82 + arm_breath, 0.44).normalized()
			r_fore = Vector3(-0.20, -0.28 + arm_breath, 0.94).normalized()
			r_pole = Vector3(-0.76, -0.56, -0.32).normalized()
			blade_tgt = Vector3(-0.42, -0.14 + blade_breath, 0.90).normalized()
			l_upper = Vector3(0.36, -0.78, 0.50).normalized()
			l_fore = Vector3(-0.12, -0.08, 0.99).normalized()
			l_pole = Vector3(0.78, -0.44, -0.44).normalized()
			left_hand_saya = 0.92
			left_curl = 0.48
		elif stance == "phantom":
			grip_flip_target = PI
			body_yaw = 0.48 + wd * 0.045
			spine_twist = 0.32 + wd * 0.03
			spine_lean = 0.32 - breath_wave * 0.028
			spine_roll = -0.075 + wd * 0.02
			hips_pitch_bias = 0.11
			hips_roll_bias = 0.065 - wd * 0.02
			head_tilt_bias = 0.075
			com_lat = 0.032 + wd * 0.022
			lunge_factor = 0.80 + wd * 0.06
			stance_width = 0.20
			knee_coil = 0.36 + wd * 0.03
			lead_turnout = 0.14
			rear_turnout = 0.46
			rear_heel_lift = 0.22
			stance_drop = 0.165
			clav_lift = clav_breath
			r_upper = Vector3(-0.36, -0.80 + arm_breath, 0.48).normalized()
			r_fore = Vector3(-0.26, -0.34 + arm_breath, 0.90).normalized()
			r_pole = Vector3(-0.78, -0.44, -0.44).normalized()
			blade_tgt = Vector3(-0.40, -0.24 + blade_breath, -0.88).normalized()
			l_upper = Vector3(0.34, -0.56 + arm_breath, 0.75).normalized()
			l_fore = Vector3(-0.18, 0.12 + arm_breath, 0.98).normalized()
			l_pole = Vector3(0.76, -0.58, -0.28).normalized()
			left_curl = 0.18
		elif stance == "valkyrie":
			body_yaw = -0.42 + wd * 0.04
			spine_twist = -0.20 + wd * 0.025
			spine_lean = 0.11 - breath_wave * 0.022
			spine_roll = 0.065 - wd * 0.016
			hips_roll_bias = -0.055 + wd * 0.018
			head_tilt_bias = -0.05
			com_lat = -0.024 + wd * 0.018
			lunge_factor = 0.64 + wd * 0.05
			stance_width = 0.16
			knee_coil = 0.26
			lead_turnout = 0.12
			rear_turnout = 0.40
			stance_drop = 0.095
			clav_lift = clav_breath
			r_upper = Vector3(-0.26, -0.74 + arm_breath, 0.62).normalized()
			r_fore = Vector3(0.28, 0.08 + arm_breath, 0.95).normalized()
			r_pole = Vector3(-0.74, -0.60, -0.30).normalized()
			blade_tgt = Vector3(-0.28, 0.68 + blade_breath, 0.68).normalized()
			l_upper = Vector3(0.32, -0.68, 0.66).normalized()
			l_fore = Vector3(-0.34, 0.12, 0.93).normalized()
			l_pole = Vector3(0.74, -0.60, -0.30).normalized()
			two_hand_lower = 0.96
			two_hand_mid = 0.52
			left_curl = 0.88
		elif stance == "greatsword":
			body_yaw = -0.46 + wd * 0.04
			spine_twist = -0.24 + wd * 0.03
			spine_lean = 0.17 - breath_wave * 0.026
			spine_roll = 0.072 - wd * 0.018
			hips_pitch_bias = 0.08
			hips_roll_bias = -0.06 + wd * 0.02
			head_tilt_bias = -0.06
			com_lat = -0.028 + wd * 0.024
			lunge_factor = 0.70 + wd * 0.06
			stance_width = 0.18
			knee_coil = 0.30 + wd * 0.03
			lead_turnout = 0.14
			rear_turnout = 0.44
			stance_drop = 0.118
			clav_lift = clav_breath
			r_upper = Vector3(-0.22, -0.74 + arm_breath, 0.63).normalized()
			r_fore = Vector3(0.38, 0.04 + arm_breath, 0.92).normalized()
			r_pole = Vector3(-0.74, -0.60, -0.30).normalized()
			blade_tgt = Vector3(-0.42, 0.64 + blade_breath, 0.64).normalized()
			l_upper = Vector3(0.30, -0.68, 0.66).normalized()
			l_fore = Vector3(-0.38, 0.06, 0.92).normalized()
			l_pole = Vector3(0.72, -0.62, -0.30).normalized()
			two_hand_lower = 0.98
			left_curl = 0.90
		elif stance == "colossus":
			body_yaw = -0.36 + wd * 0.035
			spine_twist = -0.22 + wd * 0.025
			spine_lean = 0.15 - breath_wave * 0.024
			spine_roll = 0.06 - wd * 0.016
			hips_roll_bias = -0.05 + wd * 0.018
			com_lat = -0.022 + wd * 0.020
			lunge_factor = 0.58 + wd * 0.04
			stance_width = 0.20
			knee_coil = 0.28
			lead_turnout = 0.14
			rear_turnout = 0.36
			stance_drop = 0.105
			clav_lift = clav_breath
			r_upper = Vector3(-0.62, 0.22 + arm_breath, 0.75).normalized()
			r_fore = Vector3(0.18, 0.74 + arm_breath * 0.6, -0.65).normalized()
			blade_tgt = Vector3(-0.28, 0.44 + blade_breath, -0.85).normalized()
			l_upper = Vector3(0.48, -0.68 + arm_breath, 0.55).normalized()
			l_fore = Vector3(-0.24, 0.18, 0.95).normalized()
			left_curl = 0.92
		else:
			# RAIKIRI-01: Composed low-diagonal Iaido showcase with left hand resting on hip saya koiguchi
			body_yaw = -0.46 + wd * 0.04
			spine_twist = -0.22 + wd * 0.03
			spine_lean = 0.09 - breath_wave * 0.022
			spine_roll = 0.075 - wd * 0.018
			hips_pitch_bias = 0.04
			hips_roll_bias = -0.065 + wd * 0.018
			head_tilt_bias = -0.055
			com_lat = -0.032 + wd * 0.020
			lunge_factor = 0.54 + wd * 0.05
			stance_width = 0.15
			knee_coil = 0.18
			lead_turnout = 0.12
			rear_turnout = 0.38
			stance_drop = 0.075
			clav_lift = clav_breath
			r_upper = Vector3(-0.34, -0.86 + arm_breath, 0.38).normalized()
			r_fore = Vector3(-0.18, -0.42 + arm_breath, 0.89).normalized()
			r_pole = Vector3(-0.76, -0.56, -0.32).normalized()
			blade_tgt = Vector3(-0.44, -0.26 + blade_breath, 0.86).normalized()
			l_upper = Vector3(0.36, -0.78, 0.50).normalized()
			l_fore = Vector3(-0.12, -0.08, 0.99).normalized()
			l_pole = Vector3(0.78, -0.44, -0.44).normalized()
			left_hand_saya = 0.94
			left_curl = 0.46

	elif mode == "idle":
		if is_h2h:
			# Asymmetric coiled Combat Gods martial guard: fists staggered, rhythmic boxer bounce & live heel pulse
			var bw := sin(_elapsed_time * 3.6)
			var bounce := (sqrt(bw * bw + 0.12) - sqrt(0.12)) * 0.022
			var sc := cos(_elapsed_time * 1.8) * 0.024
			body_yaw = -0.50 + wd * 0.05
			spine_twist = -0.26 + wd * 0.035
			spine_lean = 0.20 - breath_wave * 0.022
			spine_roll = 0.065 + sc * 0.4
			hips_pitch_bias = 0.08
			hips_roll_bias = -0.055 + wd * 0.02
			head_tilt_bias = -0.06
			com_lat = -0.022 + wd * 0.024
			lunge_factor = 0.74 + wd * 0.05
			stance_width = 0.18
			knee_coil = 0.32
			lead_turnout = 0.12
			rear_turnout = 0.44
			stance_drop = 0.12 + bounce
			rear_heel_lift = 0.18 + bounce * 2.4
			clav_lift = maxf(0.0, clav_breath * 0.9)
			r_upper = Vector3(-0.34, -0.56 + arm_breath + sc * 0.5, 0.76).normalized()
			r_fore = Vector3(0.30, 0.68 + sc * 0.4, 0.67).normalized()
			r_pole = Vector3(-0.72, -0.64, -0.26).normalized()
			l_upper = Vector3(0.26, -0.44 + arm_breath - sc * 0.5, 0.86).normalized()
			l_fore = Vector3(-0.18, 0.42 - sc * 0.4, 0.89).normalized()
			l_pole = Vector3(0.72, -0.64, -0.26).normalized()
			left_curl = 0.96
		elif stance == "aegis":
			body_yaw = -0.66 + wd * 0.04
			spine_twist = -0.26 + wd * 0.03
			spine_lean = 0.15 - breath_wave * 0.022
			spine_roll = 0.065 - wd * 0.018
			hips_pitch_bias = 0.05
			hips_roll_bias = -0.055 + wd * 0.018
			head_tilt_bias = -0.06
			com_lat = -0.028 + wd * 0.020
			lunge_factor = 0.68 + wd * 0.05
			stance_width = 0.16
			knee_coil = 0.26
			lead_turnout = 0.12
			rear_turnout = 0.44
			stance_drop = 0.105
			clav_lift = clav_breath
			r_upper = Vector3(-0.36, -0.82 + arm_breath, 0.44).normalized()
			r_fore = Vector3(-0.20, -0.28 + arm_breath, 0.94).normalized()
			r_pole = Vector3(-0.76, -0.56, -0.32).normalized()
			blade_tgt = Vector3(-0.42, -0.14 + blade_breath, 0.90).normalized()
			l_upper = Vector3(0.36, -0.78, 0.50).normalized()
			l_fore = Vector3(-0.12, -0.08, 0.99).normalized()
			l_pole = Vector3(0.78, -0.44, -0.44).normalized()
			left_hand_saya = 0.92
			left_curl = 0.48
		elif stance == "phantom":
			grip_flip_target = PI
			body_yaw = 0.48 + wd * 0.045
			spine_twist = 0.32 + wd * 0.03
			spine_lean = 0.32 - breath_wave * 0.028
			spine_roll = -0.075 + wd * 0.02
			hips_pitch_bias = 0.11
			hips_roll_bias = 0.065 - wd * 0.02
			head_tilt_bias = 0.075
			com_lat = 0.032 + wd * 0.022
			lunge_factor = 0.80 + wd * 0.06
			stance_width = 0.20
			knee_coil = 0.36 + wd * 0.03
			lead_turnout = 0.14
			rear_turnout = 0.46
			rear_heel_lift = 0.22
			stance_drop = 0.165
			clav_lift = clav_breath
			r_upper = Vector3(-0.36, -0.80 + arm_breath, 0.48).normalized()
			r_fore = Vector3(-0.26, -0.34 + arm_breath, 0.90).normalized()
			r_pole = Vector3(-0.78, -0.44, -0.44).normalized()
			blade_tgt = Vector3(-0.40, -0.24 + blade_breath, -0.88).normalized()
			l_upper = Vector3(0.34, -0.56 + arm_breath, 0.75).normalized()
			l_fore = Vector3(-0.18, 0.12 + arm_breath, 0.98).normalized()
			l_pole = Vector3(0.76, -0.58, -0.28).normalized()
			left_curl = 0.18
		elif stance == "valkyrie":
			body_yaw = -0.42 + wd * 0.04
			spine_twist = -0.20 + wd * 0.025
			spine_lean = 0.11 - breath_wave * 0.022
			spine_roll = 0.065 - wd * 0.016
			hips_roll_bias = -0.055 + wd * 0.018
			head_tilt_bias = -0.05
			com_lat = -0.024 + wd * 0.018
			lunge_factor = 0.64 + wd * 0.05
			stance_width = 0.16
			knee_coil = 0.26
			lead_turnout = 0.12
			rear_turnout = 0.40
			stance_drop = 0.095
			clav_lift = clav_breath
			r_upper = Vector3(-0.26, -0.74 + arm_breath, 0.62).normalized()
			r_fore = Vector3(0.28, 0.08 + arm_breath, 0.95).normalized()
			r_pole = Vector3(-0.74, -0.60, -0.30).normalized()
			blade_tgt = Vector3(-0.28, 0.68 + blade_breath, 0.68).normalized()
			l_upper = Vector3(0.32, -0.68, 0.66).normalized()
			l_fore = Vector3(-0.34, 0.12, 0.93).normalized()
			l_pole = Vector3(0.74, -0.60, -0.30).normalized()
			two_hand_lower = 0.96
			two_hand_mid = 0.52
			left_curl = 0.88
		elif stance == "greatsword":
			body_yaw = -0.46 + wd * 0.04
			spine_twist = -0.24 + wd * 0.03
			spine_lean = 0.17 - breath_wave * 0.026
			spine_roll = 0.072 - wd * 0.018
			hips_pitch_bias = 0.08
			hips_roll_bias = -0.06 + wd * 0.02
			head_tilt_bias = -0.06
			com_lat = -0.028 + wd * 0.024
			lunge_factor = 0.70 + wd * 0.06
			stance_width = 0.18
			knee_coil = 0.30 + wd * 0.03
			lead_turnout = 0.14
			rear_turnout = 0.44
			stance_drop = 0.118
			clav_lift = clav_breath
			r_upper = Vector3(-0.22, -0.74 + arm_breath, 0.63).normalized()
			r_fore = Vector3(0.38, 0.04 + arm_breath, 0.92).normalized()
			r_pole = Vector3(-0.74, -0.60, -0.30).normalized()
			blade_tgt = Vector3(-0.42, 0.64 + blade_breath, 0.64).normalized()
			l_upper = Vector3(0.30, -0.68, 0.66).normalized()
			l_fore = Vector3(-0.38, 0.06, 0.92).normalized()
			l_pole = Vector3(0.72, -0.62, -0.30).normalized()
			two_hand_lower = 0.98
			left_curl = 0.90
		elif stance == "colossus":
			body_yaw = -0.36 + wd * 0.035
			spine_twist = -0.22 + wd * 0.025
			spine_lean = 0.15 - breath_wave * 0.024
			spine_roll = 0.06 - wd * 0.016
			hips_roll_bias = -0.05 + wd * 0.018
			com_lat = -0.022 + wd * 0.020
			lunge_factor = 0.58 + wd * 0.04
			stance_width = 0.20
			knee_coil = 0.28
			lead_turnout = 0.14
			rear_turnout = 0.36
			stance_drop = 0.105
			clav_lift = clav_breath
			r_upper = Vector3(-0.60, 0.18 + arm_breath, 0.78).normalized()
			r_fore = Vector3(0.16, 0.72 + arm_breath * 0.6, -0.67).normalized()
			blade_tgt = Vector3(-0.26, 0.42 + blade_breath, -0.87).normalized()
			l_upper = Vector3(0.48, -0.68 + arm_breath, 0.55).normalized()
			l_fore = Vector3(-0.24, 0.18, 0.95).normalized()
			left_curl = 0.92
		else:
			# Coiled bladed 2H Chudan-no-Kamae (Sekiro / Wuthering Waves readiness)
			body_yaw = -0.56 + wd * 0.045
			spine_twist = -0.24 + wd * 0.035
			spine_lean = 0.21 - breath_wave * 0.026
			spine_roll = 0.068 - wd * 0.020
			hips_pitch_bias = 0.08
			hips_roll_bias = -0.055 + wd * 0.022
			head_tilt_bias = -0.065
			com_lat = -0.025 + wd * 0.026
			lunge_factor = 0.72 + wd * 0.065
			stance_width = 0.16
			knee_coil = 0.30 + wd * 0.03
			lead_turnout = 0.12
			rear_turnout = 0.42
			rear_heel_lift = 0.16 + maxf(0.0, wd) * 0.05
			stance_drop = 0.125
			clav_lift = clav_breath
			clav_yaw = 0.06
			r_upper = Vector3(-0.28, -0.76 + arm_breath, 0.58).normalized()
			r_fore = Vector3(0.34, 0.02 + arm_breath * 0.8, 0.94).normalized()
			r_pole = Vector3(-0.76, -0.58, -0.28).normalized()
			blade_tgt = Vector3(-0.18 + blade_breath * 0.35, 0.40 + blade_breath, 0.90).normalized()
			l_upper = Vector3(0.30, -0.72 + arm_breath, 0.62).normalized()
			l_fore = Vector3(-0.34, 0.04 + arm_breath * 0.8, 0.94).normalized()
			l_pole = Vector3(0.76, -0.58, -0.28).normalized()
			two_hand_lower = 0.96
			left_curl = 0.86

	elif mode == "zanshin":
		var hold := (1.0 - CombatAnatomy.smoother_step_01(sub_p / 0.44) * 0.14) if sub_p < 0.44 else (0.86 * (1.0 - CombatAnatomy.smoother_step_01((sub_p - 0.44) / 0.56)))
		var chiburi := sin(((sub_p - 0.18) / 0.44) * PI) if (sub_p > 0.18 and sub_p < 0.62) else 0.0
		var last_id: String = str(_pose_input.get("last_attack_id", ""))
		if is_h2h:
			lunge_factor = lerpf(0.34, 0.68, hold)
			stance_drop = lerpf(0.048, 0.092, hold)
			body_yaw = lerpf(-0.22, 0.30, hold)
			spine_twist = lerpf(-0.14, 0.32, hold)
			spine_lean = lerpf(0.08, 0.18, hold) + breathe * 0.35
			r_upper = Vector3(-0.36, -0.36 + breathe * 0.4, 0.84).normalized()
			r_fore = Vector3(0.24, 0.62, 0.74).normalized()
			l_upper = Vector3(0.38, -0.32 + breathe * 0.4, 0.86).normalized()
			l_fore = Vector3(-0.22, 0.64, 0.72).normalized()
			left_curl = 0.92
		else:
			stance_width = 0.13
			knee_coil = 0.18
			lead_turnout = 0.10
			rear_turnout = 0.30
			hips_pitch_bias = 0.05
			var end_left := last_id in ["combo_1", "combo_3"]
			var end_high_r := last_id in ["combo_2", "rising_slash"]
			var end_thrust := last_id in ["combo_4", "counter_strike"]
			var end_jodan := last_id == "combo_5"
			var end_heavy := last_id in ["combo_6", "helm_breaker", "counter_3"]
			lunge_factor = lerpf(0.34, 0.84 if end_heavy else (0.86 if end_thrust else (0.30 if (end_high_r or end_jodan) else 0.78)), hold)
			stance_drop = lerpf(0.056, 0.150 if end_heavy else (0.132 if end_thrust else (0.068 if (end_high_r or end_jodan) else 0.112)), hold)
			body_yaw = lerpf(-0.30, 0.40 if end_left else (-0.40 if end_high_r else (0.24 if end_thrust else (-0.24 if end_jodan else (0.16 if end_heavy else 0.30)))), hold)
			spine_twist = lerpf(-0.18, 0.42 if end_left else (-0.42 if end_high_r else (0.28 if end_thrust else (-0.24 if end_jodan else (0.20 if end_heavy else 0.30)))), hold)
			spine_lean = lerpf(0.10, 0.30 if end_heavy else (0.26 if end_thrust else (-0.06 if end_jodan else (0.08 if end_high_r else 0.20))), hold)
			spine_roll = lerpf(0.0, -0.08 if end_left else (0.09 if end_high_r else 0.0), hold)
			if end_left:
				r_upper = Vector3(lerpf(-0.42, 0.46, hold), lerpf(-0.58, -0.34 + chiburi * 0.14, hold), lerpf(0.68, 0.78, hold)).normalized()
				r_fore = Vector3(lerpf(-0.08, 0.66 - chiburi * 0.22, hold), lerpf(0.06, -0.22 + chiburi * 0.12, hold), lerpf(0.99, 0.66, hold)).normalized()
				blade_tgt = Vector3(lerpf(-0.10, 0.76 - chiburi * 0.26, hold), lerpf(0.44, -0.22 + chiburi * 0.16, hold), lerpf(0.89, 0.61, hold)).normalized()
				l_upper = Vector3(0.42, -0.54, 0.73).normalized()
				l_fore = Vector3(lerpf(-0.28, 0.12, hold), lerpf(0.12, -0.18, hold), 0.96).normalized()
				if sub_p < 0.45:
					two_hand_lower = (1.0 - sub_p / 0.45) * 0.56
					left_curl = 0.70
			elif end_high_r:
				r_upper = Vector3(lerpf(-0.42, -0.62, hold), lerpf(-0.58, 0.40 + chiburi * 0.10, hold), lerpf(0.68, 0.62, hold)).normalized()
				r_fore = Vector3(lerpf(-0.08, -0.62 - chiburi * 0.16, hold), lerpf(0.06, 0.46 + chiburi * 0.10, hold), lerpf(0.99, 0.56, hold)).normalized()
				blade_tgt = Vector3(lerpf(-0.10, -0.72 - chiburi * 0.18, hold), lerpf(0.44, 0.44 + chiburi * 0.12, hold), lerpf(0.89, 0.53, hold)).normalized()
				l_upper = Vector3(0.48, -0.54, lerpf(0.68, -0.32, hold)).normalized()
				l_fore = Vector3(lerpf(-0.28, 0.34, hold), -0.16, lerpf(0.95, -0.52, hold)).normalized()
				left_curl = 0.48
			elif end_thrust:
				r_upper = Vector3(lerpf(-0.42, -0.06, hold), lerpf(-0.58, -0.04, hold), lerpf(0.68, 0.995, hold)).normalized()
				r_fore = Vector3(lerpf(-0.08, 0.0, hold), lerpf(0.06, 0.04, hold), 0.999).normalized()
				blade_tgt = Vector3(lerpf(-0.10, 0.0, hold), lerpf(0.44, 0.08, hold), lerpf(0.89, 0.99, hold)).normalized()
				l_upper = Vector3(0.34, -0.46, 0.82).normalized()
				l_fore = Vector3(-0.54, 0.12, 0.83).normalized()
				l_brace = 0.72 * hold
				left_curl = 0.70
			elif end_jodan:
				r_upper = Vector3(lerpf(-0.42, -0.26, hold), lerpf(-0.58, 0.72, hold), lerpf(0.68, 0.60, hold)).normalized()
				r_fore = Vector3(lerpf(-0.08, -0.12, hold), lerpf(0.06, 0.80, hold), lerpf(0.99, 0.56, hold)).normalized()
				blade_tgt = Vector3(lerpf(-0.10, -0.18, hold), lerpf(0.44, 0.78, hold), lerpf(0.89, 0.60, hold)).normalized()
				l_upper = Vector3(0.30, lerpf(-0.56, 0.62, hold), lerpf(0.76, 0.70, hold)).normalized()
				l_fore = Vector3(-0.18, lerpf(0.12, 0.76, hold), lerpf(0.96, 0.62, hold)).normalized()
				two_hand_lower = 0.85 * hold
				left_curl = 0.84
			elif end_heavy:
				var rec := sin(minf(1.0, sub_p * 1.45) * PI) * 0.04
				stance_drop += rec
				r_upper = Vector3(lerpf(-0.42, -0.08, hold), lerpf(-0.58, -0.54, hold), lerpf(0.68, 0.82, hold)).normalized()
				r_fore = Vector3(lerpf(-0.08, 0.10, hold), lerpf(0.06, -0.60, hold), lerpf(0.99, 0.78, hold)).normalized()
				blade_tgt = Vector3(lerpf(-0.10, 0.08, hold), lerpf(0.44, -0.52, hold), lerpf(0.89, 0.85, hold)).normalized()
				l_upper = Vector3(0.28, -0.52, 0.80).normalized()
				l_fore = Vector3(-0.12, lerpf(0.12, -0.52, hold), lerpf(0.96, 0.84, hold)).normalized()
				if sub_p < 0.45:
					two_hand_lower = (1.0 - sub_p / 0.45) * 0.85
					left_curl = 0.78
			else:
				r_upper = Vector3(lerpf(-0.42, -0.44, hold), lerpf(-0.58, -0.38 + chiburi * 0.14, hold), lerpf(0.68, 0.76, hold)).normalized()
				r_fore = Vector3(lerpf(-0.08, 0.20 - chiburi * 0.24, hold), lerpf(0.06, 0.04 + chiburi * 0.10, hold), lerpf(0.99, 0.88, hold)).normalized()
				blade_tgt = Vector3(lerpf(-0.10, 0.16 - chiburi * 0.36, hold), lerpf(0.44, 0.28 + chiburi * 0.14, hold), lerpf(0.89, 0.78, hold)).normalized()
				l_upper = Vector3(0.40, -0.58, 0.68).normalized()
				l_fore = Vector3(-0.24, 0.14, 0.96).normalized()


	elif mode == "land":
		var absorb := sin(minf(1.0, sub_p * 1.1) * PI)
		lunge_factor = lerpf(0.64, 0.34, sub_p)
		stance_drop = 0.04 + 0.115 * absorb
		body_yaw = lerpf(-0.14, -0.22, sub_p)
		spine_twist = -0.18 * absorb
		spine_lean = 0.08 + 0.22 * absorb
		spine_roll = 0.06 * absorb
		r_upper = Vector3(-0.56, -0.58, 0.58).normalized()
		r_fore = Vector3(-0.24, -0.06, 0.97).normalized()
		blade_tgt = Vector3(-0.58, 0.26, 0.77).normalized()
		l_upper = Vector3(0.58, -0.44, 0.68).normalized()
		l_fore = Vector3(0.28, 0.18, 0.94).normalized()

	elif mode == "parry":
		# EXACT COMBAT GODS PARRY DEFLECTION ANATOMY!
		var snap := 1.0 - pow(1.0 - minf(1.0, sub_p / 0.30), 3.0)
		var settle := (sub_p - 0.44) / 0.56 if sub_p > 0.44 else 0.0
		lunge_factor = lerpf(0.62, 0.92, snap) - settle * 0.24
		stance_drop = 0.095 * (1.0 - settle * 0.38)
		body_yaw = lerpf(-0.24, 0.40, snap) - settle * 0.16
		spine_twist = lerpf(-0.28, 0.46, snap) - settle * 0.18
		spine_lean = lerpf(0.18, 0.06, snap)
		spine_roll = -0.15 * snap
		clav_yaw = lerpf(-0.16, 0.28, snap)
		clav_lift = 0.18 * snap
		if is_h2h:
			# Iron-forearm / open knife-hand cross-deflection sweeping strike off-line while coiling rear fist!
			r_upper = _arc_dir(-0.42, -0.34, 0.84, -0.16, 0.08, 0.98, 0.42, 0.26, 0.87, snap)
			r_fore = _arc_dir(-0.10, 0.36, 0.93, 0.28, 0.52, 0.81, 0.62, 0.46, 0.63, snap)
			r_pole = Vector3(-0.68, -0.44, -0.58).normalized()
			l_upper = _arc_dir(0.42, -0.36, 0.83, 0.62, -0.42, 0.66, 0.68, -0.46, -0.57, snap)
			l_fore = _arc_dir(-0.46, 0.44, 0.77, 0.18, 0.08, 0.98, 0.44, -0.22, -0.87, snap)
			l_pole = Vector3(0.74, -0.32, -0.59).normalized()
			left_curl = 0.96
		else:
			# Razor diagonal sword cross-deflection sweeping incoming blade across centerline!
			r_upper = _arc_dir(-0.34, -0.36, 0.87, 0.08, 0.14, 0.98, 0.46, 0.32, 0.83, snap)
			r_fore = _arc_dir(0.12, 0.26, 0.96, 0.36, 0.48, 0.80, 0.64, 0.52, 0.56, snap)
			blade_tgt = _arc_dir(-0.64, 0.54, 0.55, 0.08, 0.72, 0.69, 0.68, 0.58, 0.45, snap)
			l_upper = _arc_dir(0.36, -0.34, 0.87, 0.64, -0.44, 0.63, 0.68, -0.48, -0.55, snap)
			l_fore = _arc_dir(-0.42, 0.42, 0.80, 0.24, 0.04, 0.97, 0.56, -0.26, -0.78, snap)
			left_curl = 0.62

	elif mode == "weave":
		# EXACT COMBAT GODS MICRO-WEAVE / HEAD SLIP!
		var wp := clampf(float(_pose_input.get("weave_progress", sub_p)), 0.0, 1.0)
		var dir: int = int(_pose_input.get("weave_dir", 1))
		var slip_arc := sin((wp / 0.36) * PI * 0.5) if wp < 0.36 else cos(((wp - 0.36) / 0.64) * PI * 0.5)
		var is_duck := (dir == 0)
		side_step = 0.0 if is_duck else float(dir) * 0.82 * slip_arc
		lunge_factor = (0.68 * slip_arc) if is_duck else (0.48 + 0.34 * slip_arc)
		stance_drop = (0.21 if is_duck else 0.145) * slip_arc + 0.045
		body_yaw = (-0.18 * slip_arc) if is_duck else (float(dir) * 0.42 * slip_arc)
		spine_twist = (0.16 * slip_arc) if is_duck else (-float(dir) * 0.48 * slip_arc)
		spine_lean = (0.56 if is_duck else 0.38) * slip_arc + 0.12
		spine_roll = (0.08 * slip_arc) if is_duck else (-float(dir) * 0.44 * slip_arc)
		pelvis_twist_lead = 0.0 if is_duck else float(dir) * 0.24 * slip_arc
		r_upper = Vector3(-0.34, -0.42, 0.84).normalized()
		r_fore = Vector3(0.34, 0.66, 0.67).normalized()
		r_pole = Vector3(-0.76, -0.58, -0.28).normalized()
		l_upper = Vector3(0.36, -0.44, 0.82).normalized()
		l_fore = Vector3(-0.32, 0.68, 0.66).normalized()
		l_pole = Vector3(0.76, -0.58, -0.28).normalized()
		left_curl = 0.96

	elif mode == "guard_break":
		# Shattered Guard-Break stagger: arms blown wide open, chest exposed, arched back!
		var shock := sin(minf(1.0, sub_p * 1.15) * PI)
		var wobble := sin(sub_p * PI * 3.0) * (1.0 - sub_p) * 0.14
		lunge_factor = lerpf(-0.48, 0.18, sub_p)
		stance_drop = 0.06 + 0.09 * shock
		body_yaw = -0.32 * shock + wobble
		spine_twist = -0.38 * shock + wobble
		spine_lean = -0.34 * shock + 0.04
		spine_roll = 0.22 * shock + wobble
		r_upper = Vector3(-0.88, -0.06, -0.47).normalized()
		r_fore = Vector3(-0.72, 0.28, -0.63).normalized()
		r_pole = Vector3(-0.52, -0.42, -0.74).normalized()
		l_upper = Vector3(0.88, -0.04, -0.47).normalized()
		l_fore = Vector3(0.70, 0.30, -0.65).normalized()
		l_pole = Vector3(0.52, -0.42, -0.74).normalized()
		left_curl = 0.28

	elif mode == "hit":
		active_hit = CombatAnatomy.compute_hit_reaction_anatomy(
			str(_pose_input.get("hit_zone", "jaw_head")),
			int(_pose_input.get("hit_side_sign", -1)),
			float(_pose_input.get("hit_force", 0.72)),
			sub_p, 0.0, -1.0, false,
			bool(_pose_input.get("hit_is_ko", false)),
			float(_pose_input.get("hit_skid_speed", 0.0))
		)
		lunge_factor = float(active_hit["lunge_factor"])
		stance_drop = float(active_hit["stance_drop"]) + float(active_hit["floor_drop"]) * 0.72
		hip_drop_bias = float(active_hit["hip_drop"])
		com_lat = float(active_hit["com_shift_x"])
		com_fwd = float(active_hit["com_shift_z"])
		pelvis_twist_lead = float(active_hit["pelvis_yaw"])
		body_yaw = -0.18 + float(active_hit["pelvis_yaw"]) * 0.45
		spine_twist = float(active_hit["spine_twist"])
		spine_lean = float(active_hit["spine_lean"])
		spine_roll = float(active_hit["spine_roll"])
		clav_yaw = float(active_hit["r_sh_twist"])
		l_clav_yaw = float(active_hit["l_sh_twist"])
		var flail: float = float(active_hit["arm_flail"])
		var clutch: float = float(active_hit["arm_clutch"])
		if str(active_hit["zone"]) == "gut_solar" and float(active_hit["ragdoll"]) < 0.45:
			r_upper = Vector3(-0.22 + clutch * 0.14, -0.58, 0.78).normalized()
			r_fore = Vector3(0.68, 0.22, 0.70).normalized()
			l_upper = Vector3(0.22 - clutch * 0.14, -0.56, 0.80).normalized()
			l_fore = Vector3(-0.68, 0.24, 0.69).normalized()
		else:
			r_upper = Vector3(-0.74 - flail * 0.18, -0.18 + flail * 0.36, 0.48 - flail * 0.68).normalized()
			r_fore = Vector3(-0.48, 0.46, 0.62 - flail * 0.72).normalized()
			l_upper = Vector3(0.74 + flail * 0.18, -0.16 + flail * 0.36, 0.48 - flail * 0.68).normalized()
			l_fore = Vector3(0.48, 0.46, 0.62 - flail * 0.72).normalized()
		blade_tgt = Vector3(-0.62, 0.44, 0.65).normalized()
		left_curl = maxf(0.18, 0.65 - flail * 0.45)

	elif mode == "guard":
		# EXACT COMBAT GODS GUARD + REACTIVE IMPACT ABSORPTION FLEX!
		var recoil := clampf(float(_pose_input.get("guard_recoil", 0.0)), 0.0, 1.0)
		var flex := sin(recoil * PI)
		stance_width = 0.18
		knee_coil = 0.32
		hips_pitch_bias = 0.09
		hips_roll_bias = -0.04
		rear_turnout = 0.44
		head_tilt_bias = -0.05
		if is_h2h:
			body_yaw = -0.22 - 0.12 * flex
			spine_twist = -0.14 - 0.14 * flex
			spine_lean = 0.16 - 0.18 * flex
			spine_roll = 0.09 * flex
			lunge_factor = 0.68 + 0.26 * flex
			stance_drop = 0.092 + 0.075 * flex
			clav_lift = 0.14 + 0.10 * flex
			r_upper = Vector3(-0.28, -0.30 + 0.08 * flex, 0.91).normalized()
			r_fore = Vector3(0.32 + 0.12 * flex, 0.68, 0.65).normalized()
			r_pole = Vector3(-0.72, -0.64, -0.26).normalized()
			l_upper = Vector3(0.28, -0.32 + 0.08 * flex, 0.90).normalized()
			l_fore = Vector3(-0.34 - 0.12 * flex, 0.66, 0.67).normalized()
			l_pole = Vector3(0.72, -0.64, -0.26).normalized()
			left_curl = 0.96
		elif stance == "phantom":
			grip_flip_target = PI
			body_yaw = 0.12 - 0.10 * flex
			spine_twist = 0.14 - 0.12 * flex
			spine_lean = 0.16 - 0.14 * flex
			lunge_factor = 0.64 + 0.22 * flex
			stance_drop = 0.092 + 0.06 * flex
			r_upper = Vector3(-0.32, -0.18, 0.93).normalized()
			r_fore = Vector3(0.32, 0.42, 0.85).normalized()
			blade_tgt = Vector3(-0.56, -0.64, 0.52).normalized()
			l_upper = Vector3(0.40, -0.30, 0.87).normalized()
			l_fore = Vector3(-0.46, 0.36, 0.81).normalized()
			l_brace = 0.78
			left_curl = 0.58
		else:
			# Disciplined Two-Handed Diagonal Parry Guard (left hand grips lower hilt via 2-bone IK!)
			body_yaw = 0.12 - 0.10 * flex
			spine_twist = 0.14 - 0.12 * flex
			spine_lean = 0.11 - 0.14 * flex
			lunge_factor = (0.48 if stance == "colossus" else 0.58) + 0.22 * flex
			stance_drop = (0.095 if stance == "colossus" else 0.06) + 0.06 * flex
			r_upper = Vector3(-0.32, -0.26, 0.91).normalized()
			r_fore = Vector3(0.28, 0.34, 0.90).normalized()
			blade_tgt = Vector3(-0.48, 0.76 if stance == "valkyrie" else 0.68, 0.52).normalized()
			l_upper = Vector3(0.38, -0.30, 0.87).normalized()
			l_fore = Vector3(-0.42, 0.44, 0.79).normalized()
			two_hand_lower = 0.94
			two_hand_mid = 0.72 if stance == "valkyrie" else 0.0
			left_curl = 0.78

	elif mode == "run":
		var sb := CombatAnatomy.smoothstep_range(0.22, 0.82, speed_ratio)
		var pb := CombatAnatomy.smoothstep_range(0.86, 1.18, speed_ratio)
		var swing := sin(_stride_phase)
		var bc := cos(_stride_phase)
		var bounce := sqrt(bc * bc + 0.10) - sqrt(0.10)
		var mlx := clampf(float(_pose_input.get("move_local_x", 0.0)), -1.0, 1.0)
		var mlz := clampf(float(_pose_input.get("move_local_z", 1.0)), -1.0, 1.0)
		var strafe_amt := clampf(absf(mlx) * (1.0 - maxf(0.0, mlz) * 0.45), 0.0, 1.0)
		var base_lean := 0.34 if stance == "phantom" else (0.22 if stance == "valkyrie" else (0.26 if stance == "colossus" else 0.28))
		body_yaw = lerpf(-0.14, -0.03, sb) - mlx * 0.18 * strafe_amt
		spine_twist = -0.08 + swing * (0.09 + 0.14 * sb) * (1.0 - pb * 0.35) + mlx * 0.14 * strafe_amt
		spine_lean = lerpf(0.18 if stance == "phantom" else 0.11, base_lean, sb) + pb * 0.06
		if mlz < -0.25:
			spine_lean *= lerpf(1.0, 0.45, clampf((-mlz - 0.25) / 0.75, 0.0, 1.0))
		spine_roll = -swing * 0.055 * sb + turn_lean * 0.55 - mlx * 0.16 * strafe_amt
		side_step = mlx * 0.26 * strafe_amt
		neck_yaw_add = -turn_lean * 0.85
		stance_drop = (0.056 if stance == "phantom" else 0.042) + 0.048 * sb + 0.028 * pb + bounce * 0.020
		pelvis_twist_lead = swing * (0.14 + 0.06 * pb) * sb
		if is_h2h:
			var sweep := minf(1.0, pb * 0.85)
			var pump_amp := lerpf(0.68, 1.05, sb) * (1.0 - sweep * 0.62)
			var rp := -swing * pump_amp
			var lp := swing * pump_amp
			r_upper = Vector3(lerpf(-0.44 + maxf(0.0, rp) * 0.08, -0.58, sweep), lerpf(-0.62 + absf(rp) * 0.12, -0.34, sweep), lerpf(0.14 + rp * 0.72, -0.74, sweep)).normalized()
			r_fore = Vector3(lerpf(0.18 + maxf(0.0, rp) * 0.12, -0.44, sweep), lerpf(0.28 + maxf(0.0, rp) * 0.42, -0.22, sweep), lerpf(0.84 + rp * 0.18, -0.87, sweep)).normalized()
			r_pole = Vector3(-0.76, lerpf(-0.34, 0.36, sweep), -0.56).normalized()
			l_upper = Vector3(lerpf(0.44 - maxf(0.0, lp) * 0.08, 0.58, sweep), lerpf(-0.62 + absf(lp) * 0.12, -0.34, sweep), lerpf(0.14 + lp * 0.72, -0.74, sweep)).normalized()
			l_fore = Vector3(lerpf(-0.18 - maxf(0.0, lp) * 0.12, 0.44, sweep), lerpf(0.28 + maxf(0.0, lp) * 0.42, -0.22, sweep), lerpf(0.84 + lp * 0.18, -0.87, sweep)).normalized()
			l_pole = Vector3(0.76, lerpf(-0.34, 0.36, sweep), -0.56).normalized()
			left_curl = 0.94
		else:
			r_upper = Vector3(lerpf(-0.44, -0.60, sb), lerpf(-0.72, -0.56, sb) + 0.06 * swing, lerpf(0.24, -0.58, sb) - 0.10 * swing * sb).normalized()
			r_fore = Vector3(lerpf(-0.08, -0.48, sb), lerpf(-0.08, -0.22, sb) + 0.08 * swing, lerpf(0.55, -0.88, sb)).normalized()
			blade_tgt = Vector3(lerpf(-0.32, -0.56, sb), lerpf(0.42, 0.06, sb) + 0.08 * swing, lerpf(0.48, -0.84, sb)).normalized()
			r_pole = Vector3(-0.72, 0.34, -0.60).normalized()
			var arm_amp := lerpf(0.46, 1.06, sb)
			var ls := swing * arm_amp
			l_upper = Vector3(0.44 - maxf(0.0, ls) * 0.08, -0.72 + absf(ls) * 0.10, 0.18 + ls * 0.66).normalized()
			l_fore = Vector3(-0.14 - maxf(0.0, ls) * 0.12, 0.24 + maxf(0.0, ls) * 0.48, 0.86 + ls * 0.14).normalized()
			l_pole = Vector3(0.74, -0.40, -0.54).normalized()
			left_curl = lerpf(0.34, 0.48, sb)

	elif mode == "stop":
		var brake := sin(minf(1.0, sub_p * 1.15) * PI)
		var ease_out := CombatAnatomy.smoother_step_01(sub_p)
		lunge_factor = lerpf(0.88, 0.36, ease_out)
		stance_drop = 0.046 + 0.074 * brake
		body_yaw = lerpf(-0.36, -0.18, ease_out)
		spine_twist = lerpf(0.24, -0.12, ease_out)
		spine_lean = lerpf(-0.14, 0.08, ease_out)
		spine_roll = 0.08 * brake
		neck_pitch_add = 0.06 * brake
		if is_h2h:
			r_upper = Vector3(-0.46, -0.42, lerpf(-0.42, 0.36, ease_out)).normalized()
			r_fore = Vector3(-0.18, 0.12, lerpf(-0.44, 0.86, ease_out)).normalized()
			l_upper = Vector3(0.42, -0.48, 0.72).normalized()
			l_fore = Vector3(-0.34, 0.36, 0.86).normalized()
			left_curl = 0.92
		else:
			r_upper = Vector3(-0.44, -0.64, lerpf(-0.28, 0.56, ease_out)).normalized()
			r_fore = Vector3(-0.12, 0.02, lerpf(-0.36, 0.92, ease_out)).normalized()
			blade_tgt = Vector3(-0.34, lerpf(0.18, 0.54, ease_out), lerpf(-0.42, 0.80, ease_out)).normalized()
			l_upper = Vector3(0.42, -0.66, 0.58).normalized()
			l_fore = Vector3(-0.26, 0.20, 0.94).normalized()
			left_curl = 0.58

	elif mode == "air":
		var vy: float = float(_pose_input.get("vertical_vel", 0.0))
		if air_flip_p > 0.01 and air_flip_p < 0.99:
			var tuck_arc := sin(air_flip_p * PI)
			body_yaw = air_flip_p * TAU
			lunge_factor = 0.65 * tuck_arc
			spine_twist = 0.28 * tuck_arc
			spine_lean = 0.28 * tuck_arc
			spine_roll = 0.16 * tuck_arc
			r_upper = Vector3(-0.54, -0.18, -0.82).normalized()
			r_fore = Vector3(-0.32, 0.22, -0.92).normalized()
			blade_tgt = Vector3(-0.46, 0.38, -0.80).normalized()
			l_upper = Vector3(0.54, 0.12, 0.83).normalized()
			l_fore = Vector3(-0.22, 0.56, 0.80).normalized()
		elif vy > 1.5:
			lunge_factor = 0.52
			spine_twist = -0.18
			spine_lean = 0.14
			r_upper = Vector3(-0.48, -0.25, -0.84).normalized()
			r_fore = Vector3(-0.28, 0.15, -0.95).normalized()
			blade_tgt = Vector3(-0.42, 0.34, -0.84).normalized()
			l_upper = Vector3(0.46, 0.14, 0.88).normalized()
			l_fore = Vector3(-0.24, 0.68, 0.69).normalized()
		else:
			lunge_factor = 0.28
			spine_twist = -0.14
			spine_lean = 0.12
			r_upper = Vector3(-0.52, 0.38, 0.76).normalized()
			r_fore = Vector3(-0.22, 0.62, 0.75).normalized()
			blade_tgt = Vector3(-0.42, 0.72, 0.55).normalized()
			l_upper = Vector3(0.58, -0.28, 0.76).normalized()
			l_fore = Vector3(0.38, 0.22, 0.90).normalized()

	elif mode == "dash":
		var p := clampf(float(_pose_input.get("dash_progress", 0.5)), 0.0, 1.0)
		var dlx: float = float(_pose_input.get("dash_local_x", 0.0))
		var dlz: float = float(_pose_input.get("dash_local_z", 1.0))
		var arc := sin(p * PI)
		if absf(dlx) > 0.48 and absf(dlx) >= absf(dlz):
			var d_sign := 1.0 if dlx >= 0.0 else -1.0
			side_step = d_sign * arc
			lunge_factor = lerpf(0.32, 0.74 * d_sign, arc)
			stance_drop = 0.056 + 0.115 * arc
			body_yaw = d_sign * 0.26 * arc
			spine_twist = -d_sign * 0.22 * arc
			spine_lean = 0.18 + 0.16 * arc
			spine_roll = -d_sign * 0.26 * arc
			r_upper = Vector3(-0.36, -0.62, 0.70).normalized()
			r_fore = Vector3(0.28, 0.04, 0.96).normalized()
			blade_tgt = Vector3(-0.42, 0.42, 0.80).normalized()
			l_upper = Vector3(0.44 + d_sign * 0.18 * arc, -0.52, 0.73).normalized()
			l_fore = Vector3(-0.24, 0.28, 0.93).normalized()
		else:
			var stride := (-0.3 + (p / 0.2) * 1.2) if p < 0.2 else lerpf(0.92, 0.48, (p - 0.2) / 0.8)
			lunge_factor = stride
			stance_drop = 0.068 + 0.130 * arc
			body_yaw = lerpf(-0.28, -0.14, p)
			spine_twist = lerpf(-0.38, -0.18, p)
			spine_lean = 0.22 + 0.32 * arc
			r_upper = Vector3(-0.44, -0.68, lerpf(-0.54, 0.22, p)).normalized()
			r_fore = Vector3(-0.22, -0.22, lerpf(-0.92, 0.65, p)).normalized()
			blade_tgt = Vector3(-0.30, -0.06, lerpf(-0.94, 0.72, p)).normalized()
			l_upper = Vector3(0.34, -0.42, 0.84).normalized()
			l_fore = Vector3(-0.20, 0.34, 0.92).normalized()

	elif mode == "attack":
		var p := clampf(float(_pose_input.get("attack_progress", 0.5)), 0.0, 1.0)
		var a_start: float = float(_pose_input.get("active_start_frac", 0.2))
		var a_end: float = float(_pose_input.get("active_end_frac", 0.58))
		var style := pose_style if pose_style != "" else "sword_draw_cut"
		var arch := "blade_slash"
		if style in ["cg_jab", "cg_air_flurry"]: arch = "jab_cross"
		elif style == "cg_hook": arch = "hook_whip"
		elif style == "cg_flurry": arch = "flurry_barrage"
		elif style in ["cg_palm_cannon", "cg_counter_palm", "cg_shockwave", "cg_dash_through"]: arch = "palm_thrust"
		elif style == "cg_knee": arch = "rising_knee"
		elif style in ["cg_spinkick", "cg_roundhouse", "cg_air_kick"]: arch = "roundhouse_spin"
		elif style == "cg_axekick": arch = "axe_slam"
		elif style == "cg_ground_slam": arch = "ground_slam"

		last_biomech = CombatAnatomy.compute_ground_up_kinetic_chain(p, a_start, a_end, arch)
		if not is_h2h:
			var sdir := CombatAnatomy.resolve_sword_slash_direction(attack_id, style)
			last_sword_bio = CombatAnatomy.compute_sword_slash_biomechanics(p, a_start, a_end, sdir)

		hip_drop_bias = float(last_biomech["com_vertical_drop_m"])
		pelvis_twist_lead = float(last_biomech["pelvis_whip_lead_rad"])
		com_fwd = float(last_biomech["com_forward_shift_m"])
		com_lat = float(last_biomech["com_lateral_shift_m"])
		rear_heel_lift = float(last_biomech["rear_heel_lift_rad"])
		rear_foot_pivot = maxf(float(last_biomech["rear_foot_pivot_yaw_rad"]), float(last_sword_bio.get("pivot_torque_yaw_rad", 0.0)))
		lead_foot_pivot = float(last_biomech["lead_foot_pivot_yaw_rad"])

		if not is_h2h:
			stance_width = 0.11
			knee_coil = 0.14
			lead_turnout = 0.08
			rear_turnout = 0.28
			hips_pitch_bias = 0.04

		match style:
			"sword_draw_cut", "cg_sword_draw_cut":
				# Hit 1 — 2H Kesa-Giri Diagonal Cut (HIGH-RIGHT -> LOW-LEFT)
				grip_flip_target = 0.0
				if p < 0.18:
					var w := CombatAnatomy.smoother_step_01(p / 0.18)
					two_hand_lower = 0.94
					left_curl = 0.88
					lunge_factor = lerpf(0.34, 0.14, w)
					stance_drop = lerpf(0.058, 0.072, w)
					body_yaw = lerpf(-0.32, -0.44, w)
					spine_twist = lerpf(-0.18, -0.46, w)
					spine_lean = lerpf(0.10, 0.14, w)
					spine_roll = lerpf(0.0, 0.10, w)
					clav_yaw = lerpf(0.0, -0.22, w)
					clav_lift = lerpf(0.04, 0.18, w)
					r_upper = _arc_dir(-0.42, -0.58, 0.68, -0.56, -0.06, 0.82, -0.64, 0.44, 0.62, w)
					r_fore = _arc_dir(-0.08, 0.06, 0.99, -0.32, 0.34, 0.88, -0.46, 0.56, 0.69, w)
					blade_tgt = _arc_dir(-0.10, 0.44, 0.89, -0.40, 0.58, 0.71, -0.62, 0.62, 0.48, w)
					l_upper = _arc_dir(0.38, -0.56, 0.73, 0.34, -0.22, 0.91, 0.30, 0.22, 0.93, w)
					l_fore = _arc_dir(-0.28, 0.12, 0.95, -0.34, 0.36, 0.87, -0.42, 0.52, 0.74, w)
				elif p < 0.46:
					var raw := clampf((p - 0.18) / 0.28, 0.0, 1.0)
					var hip_w := 1.0 - pow(1.0 - minf(1.0, raw * 1.18), 3.6)
					var arm_w := 1.0 - pow(1.0 - clampf((raw - 0.05) / 0.95, 0.0, 1.0), 3.8)
					two_hand_lower = 0.94
					left_curl = 0.88
					lunge_factor = lerpf(0.14, 0.88, hip_w)
					stance_drop = lerpf(0.072, 0.130, hip_w)
					body_yaw = lerpf(-0.44, 0.42, hip_w)
					spine_twist = lerpf(-0.46, 0.48, hip_w)
					spine_lean = lerpf(0.14, 0.24, hip_w)
					spine_roll = lerpf(0.10, -0.12, hip_w)
					clav_yaw = lerpf(-0.22, 0.28, hip_w)
					clav_lift = lerpf(0.18, 0.0, arm_w)
					r_upper = _arc_dir(-0.64, 0.44, 0.62, -0.08, 0.06, 0.995, 0.48, -0.40, 0.78, arm_w)
					r_fore = _arc_dir(-0.46, 0.56, 0.69, 0.04, 0.04, 0.998, 0.70, -0.32, 0.64, arm_w)
					blade_tgt = _arc_dir(-0.62, 0.62, 0.48, 0.02, 0.08, 0.996, 0.78, -0.36, 0.51, arm_w)
					l_upper = _arc_dir(0.30, 0.22, 0.93, 0.36, -0.24, 0.90, 0.42, -0.52, 0.74, arm_w)
					l_fore = _arc_dir(-0.42, 0.52, 0.74, -0.18, 0.08, 0.98, 0.14, -0.20, 0.97, arm_w)
				else:
					var ft := CombatAnatomy.smoother_step_01((p - 0.46) / 0.54)
					var ov := sin(ft * PI) * 0.06
					two_hand_lower = lerpf(0.94, 0.55, ft)
					left_curl = lerpf(0.88, 0.64, ft)
					lunge_factor = 0.88 - ft * 0.10
					stance_drop = 0.130 - ft * 0.014
					body_yaw = 0.42 + ov * 0.45 - ft * 0.02
					spine_twist = 0.48 + ov * 0.45 - ft * 0.04
					spine_lean = 0.24 - ft * 0.04
					spine_roll = -0.12 + ft * 0.02
					clav_yaw = 0.28 - ft * 0.04
					r_upper = Vector3(0.48 + ov * 0.18, -0.40 - ov * 0.14, 0.78).normalized()
					r_fore = Vector3(0.70 + ov * 0.16, -0.32 - ov * 0.14, 0.64).normalized()
					blade_tgt = Vector3(0.78 + ov * 0.20, -0.36 - ov * 0.20, 0.51).normalized()
					l_upper = Vector3(0.42, -0.52, 0.74).normalized()
					l_fore = Vector3(0.14, -0.20, 0.97).normalized()

			"sword_horiz_diag", "cg_sword_horiz_diag":
				# Hit 2 — 1H Gyaku-Kesa Rising Reverse Cut (LOW-LEFT -> HIGH-RIGHT)
				grip_flip_target = 0.0
				if p < 0.16:
					var w := CombatAnatomy.smoother_step_01(p / 0.16)
					two_hand_lower = lerpf(0.55, 0.0, w)
					left_curl = lerpf(0.64, 0.42, w)
					lunge_factor = lerpf(0.78, 0.64, w)
					stance_drop = lerpf(0.116, 0.136, w)
					body_yaw = lerpf(0.40, 0.48, w)
					spine_twist = lerpf(0.44, 0.52, w)
					spine_lean = lerpf(0.20, 0.25, w)
					spine_roll = lerpf(-0.10, -0.14, w)
					clav_yaw = lerpf(0.24, 0.24, w)
					r_upper = _arc_dir(0.48, -0.40, 0.78, 0.50, -0.44, 0.74, 0.52, -0.48, 0.70, w)
					r_fore = _arc_dir(0.70, -0.32, 0.64, 0.72, -0.36, 0.59, 0.74, -0.40, 0.54, w)
					blade_tgt = _arc_dir(0.78, -0.36, 0.51, 0.80, -0.40, 0.44, 0.82, -0.44, 0.36, w)
					l_upper = _arc_dir(0.42, -0.52, 0.74, 0.52, -0.52, 0.68, 0.58, -0.52, 0.62, w)
					l_fore = _arc_dir(0.14, -0.20, 0.97, 0.24, -0.16, 0.96, 0.34, -0.14, 0.93, w)
				elif p < 0.46:
					var raw := clampf((p - 0.16) / 0.30, 0.0, 1.0)
					var hip_w := 1.0 - pow(1.0 - minf(1.0, raw * 1.18), 3.6)
					var arm_w := 1.0 - pow(1.0 - clampf((raw - 0.05) / 0.95, 0.0, 1.0), 3.8)
					two_hand_lower = 0.0
					left_curl = 0.40
					lunge_factor = lerpf(0.64, 0.30, hip_w)
					stance_drop = lerpf(0.136, 0.068, hip_w)
					body_yaw = lerpf(0.48, -0.44, hip_w)
					spine_twist = lerpf(0.52, -0.48, hip_w)
					spine_lean = lerpf(0.25, 0.06, hip_w)
					spine_roll = lerpf(-0.14, 0.12, hip_w)
					clav_yaw = lerpf(0.24, -0.26, hip_w)
					clav_lift = lerpf(0.0, 0.22, arm_w)
					r_upper = _arc_dir(0.52, -0.48, 0.70, -0.08, 0.14, 0.987, -0.66, 0.46, 0.59, arm_w)
					r_fore = _arc_dir(0.74, -0.40, 0.54, -0.12, 0.24, 0.963, -0.68, 0.52, 0.52, arm_w)
					blade_tgt = _arc_dir(0.82, -0.44, 0.36, -0.10, 0.34, 0.935, -0.78, 0.52, 0.35, arm_w)
					l_upper = _arc_dir(0.58, -0.52, 0.62, 0.66, -0.46, 0.08, 0.58, -0.48, -0.66, arm_w)
					l_fore = _arc_dir(0.34, -0.14, 0.93, 0.52, -0.18, 0.10, 0.48, -0.22, -0.85, arm_w)
				else:
					var ft := CombatAnatomy.smoother_step_01((p - 0.46) / 0.54)
					var ov := sin(ft * PI) * 0.06
					var catch_prep := CombatAnatomy.smoothstep_range(0.72, 1.0, p)
					two_hand_lower = catch_prep * 0.40
					left_curl = lerpf(0.40, 0.72, catch_prep)
					lunge_factor = lerpf(0.30, 0.32, ft)
					stance_drop = lerpf(0.068, 0.072, ft)
					body_yaw = -0.44 - ov * 0.40 + ft * 0.02
					spine_twist = -0.48 - ov * 0.40 + ft * 0.04
					spine_lean = lerpf(0.06, 0.08, ft)
					spine_roll = lerpf(0.12, 0.10, ft)
					clav_yaw = lerpf(-0.26, -0.22, ft)
					clav_lift = lerpf(0.22, 0.16, ft)
					r_upper = Vector3(-0.66 - ov * 0.14, 0.46 + ov * 0.12, 0.59).normalized()
					r_fore = Vector3(-0.68 - ov * 0.14, 0.52 + ov * 0.12, 0.52).normalized()
					blade_tgt = Vector3(-0.78 - ov * 0.16, 0.50 + ov * 0.14, 0.37).normalized()
					l_upper = _arc_dir(0.58, -0.48, -0.66, 0.62, -0.46, 0.08, 0.42, -0.46, 0.78, catch_prep)
					l_fore = _arc_dir(0.48, -0.22, -0.85, 0.34, -0.06, 0.16, -0.22, 0.18, 0.96, catch_prep)

			"sword_cross_cleave", "cg_sword_cross_cleave", "sword_sakate_spin", "cg_sword_sakate_spin":
				# Hit 3 — Heavy 2H Horizontal Yokogiri Waist Cleave (FAR-RIGHT -> FAR-LEFT, zero spin!)
				grip_flip_target = 0.0
				two_hand_lower = 0.94
				left_curl = 0.88
				if p < 0.18:
					var w := CombatAnatomy.smoother_step_01(p / 0.18)
					lunge_factor = lerpf(0.32, 0.16, w)
					stance_drop = lerpf(0.072, 0.095, w)
					body_yaw = lerpf(-0.42, -0.48, w)
					spine_twist = lerpf(-0.44, -0.52, w)
					spine_lean = lerpf(0.08, 0.16, w)
					spine_roll = lerpf(0.10, 0.08, w)
					clav_yaw = lerpf(-0.22, -0.28, w)
					clav_lift = lerpf(0.16, 0.02, w)
					r_upper = _arc_dir(-0.66, 0.46, 0.59, -0.70, 0.18, 0.69, -0.70, -0.06, 0.71, w)
					r_fore = _arc_dir(-0.68, 0.52, 0.52, -0.70, 0.24, 0.67, -0.68, 0.04, 0.73, w)
					blade_tgt = _arc_dir(-0.78, 0.50, 0.37, -0.82, 0.26, 0.51, -0.84, 0.06, 0.54, w)
					l_upper = _arc_dir(0.42, -0.46, 0.78, 0.34, -0.32, 0.88, 0.28, -0.22, 0.93, w)
					l_fore = _arc_dir(-0.22, 0.18, 0.96, -0.36, 0.14, 0.92, -0.50, 0.10, 0.86, w)
				elif p < 0.46:
					var raw := clampf((p - 0.18) / 0.28, 0.0, 1.0)
					var hip_w := 1.0 - pow(1.0 - minf(1.0, raw * 1.18), 3.6)
					var arm_w := 1.0 - pow(1.0 - clampf((raw - 0.05) / 0.95, 0.0, 1.0), 3.8)
					lunge_factor = lerpf(0.16, 0.92, hip_w)
					stance_drop = lerpf(0.095, 0.140, hip_w)
					body_yaw = lerpf(-0.48, 0.46, hip_w)
					spine_twist = lerpf(-0.52, 0.54, hip_w)
					spine_lean = lerpf(0.16, 0.25, hip_w)
					spine_roll = lerpf(0.08, -0.10, hip_w)
					clav_yaw = lerpf(-0.28, 0.30, hip_w)
					clav_lift = 0.02
					r_upper = _arc_dir(-0.70, -0.06, 0.71, -0.08, 0.0, 0.997, 0.52, -0.08, 0.85, arm_w)
					r_fore = _arc_dir(-0.68, 0.04, 0.73, 0.06, 0.02, 0.998, 0.76, -0.02, 0.65, arm_w)
					blade_tgt = _arc_dir(-0.84, 0.06, 0.54, 0.04, 0.04, 0.998, 0.86, 0.02, 0.51, arm_w)
					l_upper = _arc_dir(0.28, -0.22, 0.93, 0.34, -0.30, 0.89, 0.44, -0.40, 0.80, arm_w)
					l_fore = _arc_dir(-0.50, 0.10, 0.86, -0.16, 0.04, 0.99, 0.22, -0.02, 0.97, arm_w)
				else:
					var ft := CombatAnatomy.smoother_step_01((p - 0.46) / 0.54)
					var ov := sin(ft * PI) * 0.06
					lunge_factor = 0.92 - ft * 0.10
					stance_drop = 0.140 - ft * 0.015
					body_yaw = 0.46 + ov * 0.40 - ft * 0.04
					spine_twist = 0.54 + ov * 0.40 - ft * 0.06
					spine_lean = 0.25 - ft * 0.03
					spine_roll = -0.10 + ft * 0.02
					clav_yaw = 0.30 - ft * 0.04
					r_upper = Vector3(0.52 + ov * 0.16, -0.08, 0.85).normalized()
					r_fore = Vector3(0.76 + ov * 0.14, -0.02, 0.65).normalized()
					blade_tgt = Vector3(0.86 + ov * 0.16, 0.0, 0.51).normalized()
					l_upper = Vector3(0.44, -0.40, 0.80).normalized()
					l_fore = Vector3(0.22, -0.02, 0.97).normalized()

			"sword_lunge_thrust", "cg_sword_lunge_thrust":
				# Hit 4 — Chambered Advancing Tsuki Piercing Thrust (Forearm-Braced)
				grip_flip_target = 0.0
				if p < 0.20:
					var w := CombatAnatomy.smoother_step_01(p / 0.20)
					two_hand_lower = lerpf(0.85, 0.0, w)
					left_curl = lerpf(0.80, 0.72, w)
					lunge_factor = lerpf(0.82, -0.36, w)
					stance_drop = lerpf(0.125, 0.084, w)
					body_yaw = lerpf(0.42, -0.44, w)
					spine_twist = lerpf(0.48, -0.48, w)
					spine_lean = lerpf(0.22, 0.14, w)
					spine_roll = lerpf(-0.08, 0.06, w)
					r_upper = _arc_dir(0.52, -0.08, 0.85, -0.18, -0.46, 0.87, -0.48, -0.50, -0.72, w)
					r_fore = _arc_dir(0.76, -0.02, 0.65, 0.12, -0.10, 0.99, 0.18, -0.08, 0.98, w)
					blade_tgt = _arc_dir(0.86, 0.0, 0.51, 0.26, 0.04, 0.96, -0.06, 0.04, 0.997, w)
					l_upper = _arc_dir(0.44, -0.40, 0.80, 0.38, -0.44, 0.81, 0.32, -0.44, 0.84, w)
					l_fore = _arc_dir(0.22, -0.02, 0.97, -0.24, 0.08, 0.97, -0.60, 0.12, 0.79, w)
				elif p < 0.48:
					var raw := clampf((p - 0.20) / 0.28, 0.0, 1.0)
					var hip_w := 1.0 - pow(1.0 - minf(1.0, raw * 1.18), 3.6)
					var arm_w := 1.0 - pow(1.0 - clampf((raw - 0.05) / 0.95, 0.0, 1.0), 3.8)
					l_brace = 0.92 * arm_w
					left_curl = 0.72
					lunge_factor = lerpf(-0.36, 0.99, hip_w)
					stance_drop = lerpf(0.084, 0.150, hip_w)
					body_yaw = lerpf(-0.44, 0.26, hip_w)
					spine_twist = lerpf(-0.48, 0.34, hip_w)
					spine_lean = lerpf(0.14, 0.30, hip_w)
					spine_roll = lerpf(0.06, -0.04, hip_w)
					r_upper = _arc_dir(-0.48, -0.50, -0.72, -0.20, -0.12, 0.97, -0.04, -0.02, 0.999, arm_w)
					r_fore = _arc_dir(0.18, -0.08, 0.98, 0.04, 0.02, 0.999, 0.0, 0.03, 0.999, arm_w)
					blade_tgt = _arc_dir(-0.06, 0.04, 0.997, 0.0, 0.03, 0.999, 0.0, 0.04, 0.999, arm_w)
					l_upper = Vector3(0.32, -0.44, 0.84).normalized()
					l_fore = Vector3(-0.60, 0.12, 0.79).normalized()
				else:
					var ft := CombatAnatomy.smoother_step_01((p - 0.48) / 0.52)
					l_brace = 0.92 * (1.0 - ft * 0.35)
					left_curl = 0.72
					lunge_factor = 0.99 - ft * 0.10
					stance_drop = 0.150 - ft * 0.015
					body_yaw = 0.26
					spine_twist = 0.34
					spine_lean = 0.30 - ft * 0.04
					r_upper = Vector3(-0.04, -0.02, 0.999).normalized()
					r_fore = Vector3(0.0, 0.03, 0.999).normalized()
					blade_tgt = Vector3(0.0, 0.04, 0.999).normalized()
					l_upper = Vector3(0.32, -0.44, 0.84).normalized()
					l_fore = Vector3(-0.60, 0.12, 0.79).normalized()

			"sword_iaido_flurry", "cg_sword_iaido_flurry":
				# Hit 5 — Kiri-Age Rising Diagonal Sweep (LOW-LEFT -> HIGH OVERHEAD 2H JODAN CHAMBER)
				grip_flip_target = 0.0
				if p < 0.18:
					var w := CombatAnatomy.smoother_step_01(p / 0.18)
					left_curl = 0.46
					lunge_factor = lerpf(0.88, 0.76, w)
					stance_drop = lerpf(0.135, 0.148, w)
					body_yaw = lerpf(0.26, 0.44, w)
					spine_twist = lerpf(0.34, 0.48, w)
					spine_lean = lerpf(0.26, 0.28, w)
					spine_roll = lerpf(0.0, -0.10, w)
					r_upper = _arc_dir(-0.04, -0.02, 0.999, 0.26, -0.34, 0.90, 0.46, -0.52, 0.72, w)
					r_fore = _arc_dir(0.0, 0.03, 0.999, 0.42, -0.24, 0.87, 0.70, -0.42, 0.58, w)
					blade_tgt = _arc_dir(0.0, 0.04, 0.999, 0.46, -0.26, 0.85, 0.78, -0.50, 0.38, w)
					l_upper = _arc_dir(0.32, -0.44, 0.84, 0.46, -0.48, 0.75, 0.56, -0.50, 0.66, w)
					l_fore = _arc_dir(-0.60, 0.12, 0.79, -0.08, -0.04, 0.99, 0.34, -0.16, 0.93, w)
				elif p < 0.48:
					var raw := clampf((p - 0.18) / 0.30, 0.0, 1.0)
					var hip_w := 1.0 - pow(1.0 - minf(1.0, raw * 1.18), 3.6)
					var arm_w := 1.0 - pow(1.0 - clampf((raw - 0.05) / 0.95, 0.0, 1.0), 3.8)
					var catch_w := CombatAnatomy.smoothstep_range(0.34, 0.72, p)
					two_hand_lower = catch_w * 0.95
					left_curl = lerpf(0.46, 0.88, catch_w)
					lunge_factor = lerpf(0.76, 0.24, hip_w)
					stance_drop = lerpf(0.148, 0.054, hip_w)
					body_yaw = lerpf(0.44, -0.32, hip_w)
					spine_twist = lerpf(0.48, -0.36, hip_w)
					spine_lean = lerpf(0.28, -0.08, hip_w)
					spine_roll = lerpf(-0.10, 0.08, hip_w)
					clav_lift = lerpf(0.0, 0.26, arm_w)
					r_upper = _arc_dir(0.46, -0.52, 0.72, -0.08, 0.20, 0.976, -0.32, 0.78, 0.54, arm_w)
					r_fore = _arc_dir(0.70, -0.42, 0.58, -0.08, 0.38, 0.922, -0.18, 0.88, 0.44, arm_w)
					blade_tgt = _arc_dir(0.78, -0.50, 0.38, -0.08, 0.54, 0.838, -0.22, 0.88, 0.42, arm_w)
					l_upper = _arc_dir(0.56, -0.50, 0.66, 0.58, -0.22, 0.78, 0.32, 0.66, 0.68, arm_w)
					l_fore = _arc_dir(0.34, -0.16, 0.93, 0.12, 0.24, 0.96, -0.16, 0.82, 0.55, arm_w)
				else:
					var ft := CombatAnatomy.smoother_step_01((p - 0.48) / 0.52)
					var catch_t := CombatAnatomy.smoothstep_range(0.34, 0.72, p)
					two_hand_lower = maxf(catch_t * 0.95, float(last_sword_bio.get("two_handed_grip_blend", 0.0)))
					left_curl = lerpf(0.46, 0.88, catch_t)
					lunge_factor = lerpf(0.24, 0.24, ft)
					stance_drop = lerpf(0.054, 0.054, ft)
					body_yaw = lerpf(-0.32, -0.22, ft)
					spine_twist = lerpf(-0.36, -0.24, ft)
					spine_lean = lerpf(-0.08, -0.08, ft)
					spine_roll = lerpf(0.08, 0.02, ft)
					clav_lift = lerpf(0.26, 0.24, ft)
					r_upper = _arc_dir(-0.32, 0.78, 0.54, -0.27, 0.82, 0.50, -0.22, 0.86, 0.46, ft)
					r_fore = _arc_dir(-0.18, 0.88, 0.44, -0.08, 0.90, 0.42, 0.02, 0.92, 0.39, ft)
					blade_tgt = _arc_dir(-0.22, 0.88, 0.42, -0.14, 0.92, -0.08, -0.08, 0.84, -0.54, ft)
					l_upper = _arc_dir(0.32, 0.66, 0.68, 0.29, 0.74, 0.60, 0.26, 0.82, 0.51, ft)
					l_fore = _arc_dir(-0.16, 0.82, 0.55, -0.15, 0.85, 0.50, -0.14, 0.88, 0.45, ft)

			"sword_guard_breaker", "cg_sword_guard_breaker":
				# Hit 6 — Heavy 2H Kabuto-Wari Overhead Guillotine Slam
				grip_flip_target = 0.0
				two_hand_lower = maxf(0.96, float(last_sword_bio.get("two_handed_grip_blend", 0.96)))
				left_curl = 0.90
				if p < 0.26:
					var w := CombatAnatomy.smoother_step_01(p / 0.26)
					lunge_factor = lerpf(0.24, -0.34, w)
					stance_drop = lerpf(0.054, 0.046, w)
					body_yaw = lerpf(-0.22, -0.24, w)
					spine_twist = lerpf(-0.24, -0.26, w)
					spine_lean = lerpf(-0.08, -0.18, w)
					clav_lift = lerpf(0.24, 0.30, w)
					r_upper = _arc_dir(-0.22, 0.86, 0.46, -0.22, 0.86, 0.46, -0.22, 0.86, 0.46, w)
					r_fore = _arc_dir(0.02, 0.92, 0.39, 0.03, 0.92, 0.39, 0.04, 0.92, 0.39, w)
					blade_tgt = _arc_dir(-0.14, 0.84, 0.52, -0.06, 0.94, -0.06, 0.0, 0.72, -0.69, w)
					l_upper = _arc_dir(0.26, 0.82, 0.51, 0.26, 0.82, 0.51, 0.26, 0.82, 0.51, w)
					l_fore = _arc_dir(-0.14, 0.88, 0.45, -0.14, 0.88, 0.45, -0.14, 0.88, 0.45, w)
				elif p < 0.58:
					var raw := clampf((p - 0.26) / 0.32, 0.0, 1.0)
					var hip_w := 1.0 - pow(1.0 - minf(1.0, raw * 1.18), 3.6)
					var arm_w := 1.0 - pow(1.0 - clampf((raw - 0.05) / 0.95, 0.0, 1.0), 3.6)
					lunge_factor = lerpf(-0.34, 0.98, hip_w)
					stance_drop = lerpf(0.046, 0.162, hip_w)
					body_yaw = lerpf(-0.24, 0.20, hip_w)
					spine_twist = lerpf(-0.26, 0.24, hip_w)
					spine_lean = lerpf(-0.18, 0.36, hip_w)
					clav_lift = lerpf(0.30, -0.08, arm_w)
					r_upper = _arc_dir(-0.22, 0.86, 0.46, -0.14, 0.20, 0.97, -0.08, -0.60, 0.79, arm_w)
					r_fore = _arc_dir(0.04, 0.92, 0.39, 0.04, 0.10, 0.994, 0.10, -0.68, 0.73, arm_w)
					blade_tgt = _arc_dir(0.0, 0.72, -0.69, 0.02, 0.28, 0.96, 0.08, -0.62, 0.78, arm_w)
					l_upper = _arc_dir(0.26, 0.82, 0.51, 0.22, 0.16, 0.97, 0.26, -0.54, 0.80, arm_w)
					l_fore = _arc_dir(-0.14, 0.88, 0.45, -0.12, 0.06, 0.99, -0.08, -0.60, 0.79, arm_w)
				else:
					var rec_p := (p - 0.58) / 0.42
					var recoil: float = float(last_sword_bio.get("heavy_recovery_recoil", sin(rec_p * PI)))
					lunge_factor = lerpf(0.98, 0.84, CombatAnatomy.smoother_step_01(rec_p))
					stance_drop = 0.162 + recoil * 0.032
					body_yaw = lerpf(0.20, 0.14, rec_p)
					spine_twist = lerpf(0.24, 0.16, rec_p)
					spine_lean = 0.36 - recoil * 0.14
					r_upper = Vector3(-0.08, -0.60 + recoil * 0.12, 0.79).normalized()
					r_fore = Vector3(0.10, -0.68 + recoil * 0.14, 0.73).normalized()
					blade_tgt = Vector3(0.08, -0.62 + recoil * 0.16, 0.78).normalized()
					l_upper = Vector3(0.26, -0.54 + recoil * 0.10, 0.80).normalized()
					l_fore = Vector3(-0.08, -0.60 + recoil * 0.12, 0.79).normalized()

			"sword_rising_uppercut":
				grip_flip_target = 0.0
				two_hand_lower = 0.84
				left_curl = 0.86
				var crouch := CombatAnatomy.smoother_step_01(p / 0.24) if p < 0.24 else 1.0
				var launch := 0.0 if p < 0.24 else (1.0 - pow(1.0 - minf(1.0, (p - 0.24) / 0.42), 3.1))
				hover_lift = 0.32 * sin(clampf((p - 0.24) / 0.72, 0.0, 1.0) * PI) if p >= 0.24 else 0.0
				lunge_factor = lerpf(0.46, 0.78, launch)
				stance_drop = lerpf(0.068, 0.152, crouch) if p < 0.24 else lerpf(0.152, 0.025, launch)
				body_yaw = lerpf(-0.22, 0.34, crouch) if p < 0.24 else lerpf(0.34, -0.36, launch)
				spine_twist = lerpf(-0.18, 0.38, crouch) if p < 0.24 else lerpf(0.38, -0.38, launch)
				spine_lean = lerpf(0.28, -0.18, launch)
				clav_lift = lerpf(-0.04, 0.28, launch)
				if p < 0.24:
					r_upper = _arc_dir(-0.36, -0.68, 0.62, 0.08, -0.78, 0.62, 0.38, -0.74, 0.55, crouch)
					r_fore = _arc_dir(-0.12, -0.22, 0.96, 0.28, -0.44, 0.85, 0.54, -0.58, 0.61, crouch)
					blade_tgt = _arc_dir(-0.28, -0.18, 0.94, 0.22, -0.48, 0.85, 0.56, -0.56, 0.61, crouch)
					l_upper = _arc_dir(0.38, -0.62, 0.68, 0.42, -0.72, 0.56, 0.44, -0.74, 0.50, crouch)
					l_fore = _arc_dir(-0.22, 0.06, 0.97, -0.14, -0.36, 0.92, -0.06, -0.56, 0.82, crouch)
				else:
					r_upper = _arc_dir(0.38, -0.74, 0.55, -0.16, 0.14, 0.98, -0.26, 0.86, 0.44, launch)
					r_fore = _arc_dir(0.54, -0.58, 0.61, -0.06, 0.26, 0.96, -0.10, 0.92, 0.38, launch)
					blade_tgt = _arc_dir(0.56, -0.56, 0.61, -0.08, 0.52, 0.85, -0.16, 0.94, 0.30, launch)
					l_upper = _arc_dir(0.44, -0.74, 0.50, 0.36, 0.18, 0.92, 0.28, 0.78, 0.56, launch)
					l_fore = _arc_dir(-0.06, -0.56, 0.82, -0.12, 0.28, 0.95, -0.18, 0.86, 0.48, launch)

			"sword_dodge_rip":
				grip_flip_target = 0.0
				var slip := CombatAnatomy.smoother_step_01(p / 0.22) if p < 0.22 else 1.0
				var rip := 0.0 if p < 0.22 else (1.0 - pow(1.0 - minf(1.0, (p - 0.22) / 0.34), 3.6))
				side_step = lerpf(-0.36, 0.12, rip)
				lunge_factor = lerpf(0.28, 0.96, rip)
				stance_drop = lerpf(0.118, 0.095, rip)
				body_yaw = lerpf(-0.18, -0.46, slip) if p < 0.22 else lerpf(-0.46, 0.42, rip)
				spine_twist = lerpf(-0.22, -0.48, slip) if p < 0.22 else lerpf(-0.48, 0.48, rip)
				spine_lean = lerpf(0.26, 0.16, rip)
				spine_roll = lerpf(0.18, -0.14, rip)
				if p < 0.22:
					r_upper = _arc_dir(-0.46, -0.60, 0.65, -0.64, -0.34, 0.69, -0.74, -0.12, 0.66, slip)
					r_fore = _arc_dir(-0.24, -0.12, 0.96, -0.54, 0.0, 0.84, -0.76, 0.08, 0.64, slip)
					blade_tgt = _arc_dir(-0.42, 0.16, 0.89, -0.70, 0.10, 0.70, -0.84, 0.06, 0.54, slip)
					l_upper = _arc_dir(0.42, -0.56, 0.71, 0.56, -0.46, 0.69, 0.64, -0.38, 0.66, slip)
					l_fore = _arc_dir(-0.26, 0.18, 0.95, 0.08, 0.16, 0.98, 0.26, 0.10, 0.96, slip)
				else:
					r_upper = _arc_dir(-0.74, -0.12, 0.66, -0.06, 0.02, 0.998, 0.56, -0.18, 0.81, rip)
					r_fore = _arc_dir(-0.76, 0.08, 0.64, 0.08, 0.04, 0.996, 0.78, -0.08, 0.62, rip)
					blade_tgt = _arc_dir(-0.84, 0.06, 0.54, 0.06, 0.06, 0.996, 0.88, -0.14, 0.45, rip)
					l_upper = _arc_dir(0.64, -0.38, 0.66, 0.66, -0.48, 0.0, 0.52, -0.52, -0.68, rip)
					l_fore = _arc_dir(0.26, 0.10, 0.96, 0.48, -0.16, 0.04, 0.42, -0.24, -0.88, rip)
				left_curl = lerpf(0.32, 0.58, rip)

			"sword_helm_dive":
				grip_flip_target = 0.0
				two_hand_lower = 0.92
				left_curl = 0.88
				var dive := 0.0 if p < 0.26 else (1.0 - pow(1.0 - minf(1.0, (p - 0.26) / 0.36), 3.0))
				hover_lift = lerpf(0.26, 0.02, dive)
				lunge_factor = lerpf(-0.18, 0.86, dive)
				stance_drop = lerpf(0.03, 0.14, dive)
				body_yaw = lerpf(-0.20, 0.16, dive)
				spine_twist = lerpf(-0.22, 0.20, dive)
				spine_lean = lerpf(-0.22, 0.44, dive)
				clav_lift = lerpf(0.28, -0.10, dive)
				r_upper = _arc_dir(-0.22, 0.88, 0.42, -0.14, 0.24, 0.96, -0.12, -0.66, 0.74, dive)
				r_fore = _arc_dir(0.04, 0.94, 0.34, 0.02, 0.12, 0.99, 0.08, -0.74, 0.67, dive)
				blade_tgt = _arc_dir(0.0, 0.76, -0.65, 0.0, 0.18, 0.98, 0.0, -0.72, 0.69, dive)
				l_upper = _arc_dir(0.24, 0.84, 0.48, 0.20, 0.20, 0.96, 0.22, -0.62, 0.75, dive)
				l_fore = _arc_dir(-0.14, 0.90, 0.41, -0.10, 0.08, 0.99, -0.10, -0.68, 0.73, dive)

			"sword_execution_sever":
				grip_flip_target = 0.0
				two_hand_lower = 0.95
				left_curl = 0.90
				if p < 0.28:
					var wind := CombatAnatomy.smoother_step_01(p / 0.28)
					lunge_factor = lerpf(0.40, -0.44, wind)
					stance_drop = lerpf(0.072, 0.145, wind)
					body_yaw = lerpf(-0.22, 0.46, wind)
					spine_twist = lerpf(-0.24, 0.50, wind)
					spine_lean = lerpf(0.14, 0.22, wind)
					spine_roll = lerpf(0.0, -0.14, wind)
					clav_yaw = lerpf(0.0, 0.30, wind)
					r_upper = _arc_dir(-0.36, -0.58, 0.73, 0.08, -0.44, 0.89, 0.42, -0.26, 0.87, wind)
					r_fore = _arc_dir(-0.08, 0.04, 0.99, 0.32, -0.12, 0.94, 0.66, -0.14, 0.74, wind)
					blade_tgt = _arc_dir(-0.28, 0.40, 0.87, 0.28, 0.14, 0.95, 0.82, -0.18, 0.54, wind)
					l_upper = _arc_dir(0.36, -0.56, 0.74, 0.36, -0.46, 0.81, 0.44, -0.42, 0.79, wind)
					l_fore = _arc_dir(-0.26, 0.18, 0.95, -0.10, 0.06, 0.99, 0.14, -0.06, 0.99, wind)
				else:
					var cut := 1.0 - pow(1.0 - minf(1.0, (p - 0.28) / 0.36), 3.4)
					var hold_ft := CombatAnatomy.smoother_step_01(maxf(0.0, (p - 0.64) / 0.36))
					lunge_factor = lerpf(-0.44, 0.99, cut) - hold_ft * 0.08
					stance_drop = lerpf(0.145, 0.175, cut)
					body_yaw = lerpf(0.46, -0.44, cut)
					spine_twist = lerpf(0.50, -0.48, cut)
					spine_lean = lerpf(0.22, 0.34, cut) - hold_ft * 0.08
					spine_roll = lerpf(-0.14, 0.12, cut)
					clav_yaw = lerpf(0.30, -0.28, cut)
					r_upper = _arc_dir(0.42, -0.26, 0.87, -0.12, -0.02, 0.99, -0.76, 0.02, 0.65, cut)
					r_fore = _arc_dir(0.66, -0.14, 0.74, -0.06, 0.06, 0.99, -0.82, 0.14, 0.55, cut)
					blade_tgt = _arc_dir(0.82, -0.18, 0.54, -0.08, 0.12, 0.99, -0.88, 0.20, 0.43, cut)
					l_upper = _arc_dir(0.44, -0.42, 0.79, 0.36, -0.46, 0.81, 0.38, -0.48, 0.79, cut)
					l_fore = _arc_dir(0.14, -0.06, 0.99, -0.16, 0.14, 0.98, -0.34, 0.22, 0.91, cut)

			"cg_jab":
				var beat2 := CombatAnatomy.smoothstep_range(0.36, 0.72, p)
				var coil: float = float(last_biomech["anticipation_coil"])
				var snap1 := sin(minf(1.0, p / 0.48) * PI)
				var snap2 := sin(clampf((p - 0.34) / 0.54, 0.0, 1.0) * PI)
				var ft: float = float(last_biomech["follow_through_momentum"])
				lunge_factor = lerpf(0.56 - coil * 0.18, 0.96 + ft * 0.04, beat2)
				stance_drop = 0.082 + coil * 0.028 + snap2 * 0.038
				body_yaw = lerpf(-0.48 - coil * 0.14, 0.48 + ft * 0.08, beat2)
				spine_twist = lerpf(-0.42 - coil * 0.12, 0.54 + ft * 0.08, beat2)
				spine_lean = 0.20 - coil * 0.06 + (snap1 + snap2) * 0.09 + ft * 0.05
				spine_roll = lerpf(0.12, -0.15, beat2)
				clav_yaw = lerpf(-0.22, 0.40, snap2)
				clav_lift = snap2 * 0.12
				l_clav_yaw = lerpf(0.38, -0.22, beat2)
				l_upper = Vector3(0.20 - snap1 * 0.16, -0.24 + snap1 * 0.30, 0.84 + snap1 * 0.16 - coil * 0.12).normalized()
				l_fore = Vector3(-0.18 + snap1 * 0.15, 0.60 - snap1 * 0.46, 0.76 + snap1 * 0.24).normalized()
				l_pole = Vector3(0.52 + snap1 * 0.32, -0.72 + snap1 * 0.68, -0.24).normalized()
				r_upper = Vector3(-0.28 + snap2 * 0.24, -0.36 + snap2 * 0.44, 0.74 + snap2 * 0.26 - coil * 0.14).normalized()
				r_fore = Vector3(0.26 - snap2 * 0.22, 0.56 - snap2 * 0.44, 0.76 + snap2 * 0.24).normalized()
				r_pole = Vector3(-0.54 - snap2 * 0.34, -0.70 + snap2 * 0.68, -0.24).normalized()
				left_curl = 0.98

			"cg_hook":
				var coil: float = float(last_biomech["anticipation_coil"])
				var hd: float = float(last_biomech["hip_rotation_drive"])
				var td: float = float(last_biomech["torso_rotation_drive"])
				var ft: float = float(last_biomech["follow_through_momentum"])
				lunge_factor = lerpf(0.32 - coil * 0.24, 0.98, hd)
				stance_drop = 0.082 + coil * 0.045 + td * 0.052
				body_yaw = lerpf(-0.68 - coil * 0.16, 0.72 + ft * 0.10, hd)
				spine_twist = lerpf(-0.62 - coil * 0.14, 0.70 + ft * 0.12, td)
				spine_lean = 0.22 - coil * 0.08 + td * 0.08
				spine_roll = lerpf(0.20 + coil * 0.06, -0.24, td)
				clav_yaw = lerpf(-0.30, 0.44, td)
				lead_foot_pivot = maxf(lead_foot_pivot, 0.34 * hd)
				var ext: float = float(last_biomech["distal_extension_snap"])
				r_upper = _arc_dir(-0.88, -0.20, -0.48, -0.56, 0.04, 0.82, 0.66, 0.12, 0.74, ext)
				r_fore = _arc_dir(-0.44, 0.06, 0.89, 0.48, 0.14, 0.87, 0.88, 0.18, 0.44, ext)
				r_pole = Vector3(-0.94, 0.28, -0.22).normalized()
				l_upper = Vector3(0.32, -0.34, 0.88).normalized()
				l_fore = Vector3(-0.38, 0.72, 0.58).normalized()
				l_pole = Vector3(0.76, -0.52, -0.38).normalized()
				left_curl = 0.98

			"cg_flurry", "cg_air_flurry":
				var is_air := (style == "cg_air_flurry")
				var osc := sin(p * PI * (6.0 if is_air else 8.0))
				var rp := maxf(0.0, osc)
				var lp := maxf(0.0, -osc)
				hover_lift = 0.24 if is_air else 0.0
				lunge_factor = 0.48 if is_air else (0.84 + osc * 0.14)
				stance_drop = 0.03 if is_air else (0.115 + absf(osc) * 0.022)
				pelvis_twist_lead = osc * (0.14 if is_air else 0.24)
				rear_heel_lift = 0.0 if is_air else absf(osc) * 0.35
				body_yaw = osc * 0.42
				spine_twist = osc * 0.50
				spine_lean = 0.22 if is_air else 0.28
				spine_roll = -osc * 0.18
				com_lat = -osc * 0.038
				clav_yaw = rp * 0.42 - lp * 0.18
				l_clav_yaw = lp * 0.42 - rp * 0.18
				r_upper = Vector3(-0.28 + rp * 0.24, -0.28 + rp * 0.34, 0.76 + rp * 0.24).normalized()
				r_fore = Vector3(0.22 - rp * 0.18, 0.56 - rp * 0.46, 0.76 + rp * 0.24).normalized()
				r_pole = Vector3(-0.56 - rp * 0.26, -0.68 + rp * 0.56, -0.28).normalized()
				l_upper = Vector3(0.28 - lp * 0.24, -0.28 + lp * 0.34, 0.76 + lp * 0.24).normalized()
				l_fore = Vector3(-0.22 + lp * 0.18, 0.56 - lp * 0.46, 0.76 + lp * 0.24).normalized()
				l_pole = Vector3(0.56 + lp * 0.26, -0.68 + lp * 0.56, -0.28).normalized()
				left_curl = 0.98

			"cg_knee":
				var coil: float = float(last_biomech["anticipation_coil"])
				var lift := sin(clampf((p - 0.08) / 0.82, 0.0, 1.0) * PI)
				hover_lift = 0.38 * lift
				stance_drop = 0.02 + coil * 0.095
				body_yaw = lerpf(-0.34 - coil * 0.12, 0.28, float(last_biomech["hip_rotation_drive"]))
				spine_twist = lerpf(-0.30, 0.32, float(last_biomech["torso_rotation_drive"]))
				spine_lean = lerpf(0.28 + coil * 0.12, -0.22, lift)
				spine_roll = -0.14 * lift
				r_upper = Vector3(-0.34, -0.18 + coil * 0.26 - lift * 0.48, 0.88).normalized()
				r_fore = Vector3(0.22, 0.24 * coil - 0.35 * lift, 0.91).normalized()
				l_upper = Vector3(0.36, -0.16 + coil * 0.26 - lift * 0.46, 0.88).normalized()
				l_fore = Vector3(-0.24, 0.24 * coil - 0.35 * lift, 0.90).normalized()
				kick_pose = {
					"r_hip": -1.48 * lift - 0.18 + coil * 0.25, "r_knee": 1.72 * lift + 0.28 + coil * 0.22,
					"l_hip": 0.26 * lift - coil * 0.28, "l_knee": 0.24 * lift + coil * 0.48,
					"hip_roll": 0.16 * lift, "r_ankle": 0.46 * lift, "r_toe": 0.34 * lift, "l_ankle": -0.32 - lift * 0.14,
				}
				left_curl = 0.96

			"cg_spinkick", "cg_roundhouse", "cg_air_kick":
				var is_spin := style in ["cg_spinkick", "cg_air_kick"]
				var coil: float = float(last_biomech["anticipation_coil"])
				var ka := sin(clampf((p - 0.08) / 0.72, 0.0, 1.0) * PI)
				var whip: float = float(last_biomech["distal_extension_snap"])
				hover_lift = 0.34 if style == "cg_air_kick" else ((0.28 if is_spin else 0.12) * ka)
				stance_drop = (0.03 if is_spin else 0.065) + coil * 0.055
				body_yaw = (-0.42 - coil * 0.22 + p * PI * 2.15) if is_spin else lerpf(-0.62 - coil * 0.18, 1.48, float(last_biomech["hip_rotation_drive"]))
				spine_twist = lerpf(-0.44 - coil * 0.12, 0.58, float(last_biomech["torso_rotation_drive"]))
				spine_lean = 0.16 * coil - 0.26 * ka
				spine_roll = 0.46 * ka
				r_upper = Vector3(-0.48, -0.42, 0.77).normalized()
				r_fore = Vector3(0.38, 0.56, 0.74).normalized()
				l_upper = Vector3(0.56, -0.36, 0.74).normalized()
				l_fore = Vector3(-0.34, 0.52, 0.78).normalized()
				var chamber_flex := coil * 0.85 + maxf(0.0, 1.0 - whip * 1.25) * 0.92
				kick_pose = {
					"r_hip": -1.56 * ka - 0.14, "r_knee": maxf(0.12, chamber_flex + 0.16 * (1.0 - ka * 0.65)),
					"l_hip": 0.16 * ka - coil * 0.18, "l_knee": 0.26 * ka + coil * 0.32,
					"hip_roll": -0.50 * ka, "r_hip_yaw": -0.24 * ka, "r_hip_roll": -0.44 * ka,
					"r_ankle": 0.42 * ka, "r_toe": 0.32 * ka, "l_ankle": -0.28 - 0.12 * ka,
				}
				left_curl = 0.96

			"cg_ground_slam":
				var coil := CombatAnatomy.smoother_step_01(p / 0.26) if p < 0.26 else 1.0
				var slam := CombatAnatomy.smoother_step_01(minf(1.0, (p - 0.26) / 0.42)) if p >= 0.26 else 0.0
				hover_lift = (1.0 - slam) * 0.36 * coil
				lunge_factor = lerpf(-0.24, 0.96, slam)
				stance_drop = slam * 0.19
				body_yaw = lerpf(-0.24 * coil, 0.22, slam)
				spine_twist = lerpf(-0.22 * coil, 0.28, slam)
				spine_lean = lerpf(-0.26 * coil, 0.54, slam)
				clav_lift = lerpf(0.26 * coil, -0.08, slam)
				r_upper = _arc_dir(-0.32, 0.84, 0.42, -0.18, 0.18, 0.96, -0.16, -0.68, 0.71, slam)
				r_fore = _arc_dir(0.12, 0.90, 0.42, 0.04, 0.12, 0.99, 0.08, -0.74, 0.67, slam)
				l_upper = _arc_dir(0.32, 0.84, 0.42, 0.18, 0.18, 0.96, 0.16, -0.68, 0.71, slam)
				l_fore = _arc_dir(-0.12, 0.90, 0.42, -0.04, 0.12, 0.99, -0.08, -0.74, 0.67, slam)
				left_curl = 0.98

			"cg_shockwave":
				var coil := CombatAnatomy.smoother_step_01(p / 0.28) if p < 0.28 else maxf(0.0, 1.0 - CombatAnatomy.smoother_step_01((p - 0.28) / 0.22))
				var blast := CombatAnatomy.smoother_step_01(minf(1.0, (p - 0.28) / 0.34)) if p >= 0.28 else 0.0
				lunge_factor = lerpf(0.45 - coil * 0.25, 0.88, blast)
				stance_drop = 0.085 + coil * 0.08 + blast * 0.05
				body_yaw = -0.14 * coil + 0.08 * blast
				spine_twist = -0.16 * coil + 0.12 * blast
				spine_lean = lerpf(0.34 * coil, -0.22, blast)
				clav_lift = 0.22 * blast
				r_upper = Vector3(lerpf(0.28, -0.88, blast), lerpf(-0.42, -0.14, blast), lerpf(0.86, 0.44, blast)).normalized()
				r_fore = Vector3(lerpf(0.62, -0.76, blast), lerpf(0.46, 0.08, blast), lerpf(0.63, 0.64, blast)).normalized()
				l_upper = Vector3(lerpf(-0.28, 0.88, blast), lerpf(-0.42, -0.14, blast), lerpf(0.86, 0.44, blast)).normalized()
				l_fore = Vector3(lerpf(-0.62, 0.76, blast), lerpf(0.46, 0.08, blast), lerpf(0.63, 0.64, blast)).normalized()
				left_curl = 0.15 if blast > 0.2 else 0.96

			"cg_palm_cannon", "cg_counter_palm":
				var is_cnt := (style == "cg_counter_palm")
				var coil: float = float(last_biomech["anticipation_coil"])
				var thrust: float = float(last_biomech["distal_extension_snap"])
				var ft: float = float(last_biomech["follow_through_momentum"])
				lunge_factor = lerpf(0.36 - coil * 0.24, 1.0, float(last_biomech["hip_rotation_drive"]))
				stance_drop = lerpf(0.085 + coil * 0.04, 0.165, thrust)
				body_yaw = lerpf(-0.58 - coil * 0.14, 0.52 + ft * 0.10, float(last_biomech["hip_rotation_drive"]))
				spine_twist = lerpf(-0.54 - coil * 0.12, 0.60 + ft * 0.10, float(last_biomech["torso_rotation_drive"]))
				spine_lean = lerpf(0.10 - coil * 0.06, 0.34 + ft * 0.05, thrust)
				spine_roll = -0.15 * thrust
				clav_yaw = lerpf(-0.28, 0.46, thrust)
				r_upper = Vector3(lerpf(-0.52, 0.04, thrust), lerpf(-0.44, 0.08, thrust), lerpf(0.36, 0.98, thrust)).normalized()
				r_fore = Vector3(lerpf(-0.16, 0.08, thrust), lerpf(0.22, 0.14, thrust), lerpf(0.84, 0.98, thrust)).normalized()
				if is_cnt:
					l_upper = Vector3(lerpf(0.52, -0.04, thrust), lerpf(-0.38, 0.08, thrust), lerpf(0.42, 0.98, thrust)).normalized()
					l_fore = Vector3(lerpf(0.16, -0.08, thrust), lerpf(0.22, 0.14, thrust), lerpf(0.84, 0.98, thrust)).normalized()
				else:
					l_upper = Vector3(0.56, -0.62, -0.55).normalized()
					l_fore = Vector3(-0.20, -0.14, 0.97).normalized()
				left_curl = 0.12 if is_cnt else 0.98

			_:
				# Grounded Rapid Cross-Slash fallback (zero unnatural spin)
				var osc_fb := sin(p * PI * 2.0)
				grip_flip_target = 0.0
				lunge_factor = 0.68
				stance_drop = 0.095
				body_yaw = osc_fb * 0.38
				spine_twist = osc_fb * 0.44
				spine_lean = 0.22
				spine_roll = -osc_fb * 0.10
				r_upper = Vector3(osc_fb * 0.48, -0.10 + osc_fb * 0.14, 0.86).normalized()
				r_fore = Vector3(osc_fb * 0.56, 0.06 + osc_fb * 0.16, 0.82).normalized()
				blade_tgt = Vector3(osc_fb * 0.64, 0.12 + osc_fb * 0.18, 0.76).normalized()
				l_upper = Vector3(0.56, -0.48, -0.62).normalized()
				l_fore = Vector3(0.46, -0.24, -0.85).normalized()

	# ==========================================================================
	# C1/C2 DAMPED SPRINGS FOR VISUAL ROOT, CoM WEIGHT SHIFT & GRIP FLIP
	# ==========================================================================
	var abs_lunge := minf(1.0, absf(lunge_factor))
	var geo_drop := 0.0 if _has_rest_foot_min else ((0.072 * abs_lunge * abs_lunge + absf(side_step) * 0.045) if (abs_lunge > 0.02 or absf(side_step) > 0.02) else 0.0)
	var total_drop := (stance_drop * 0.25) if hover_lift > 0.04 else (maxf(stance_drop, geo_drop) + hip_drop_bias)
	var target_vis_y := hover_lift - total_drop

	var is_spinning := (mode == "attack" and pose_style in ["cg_spinkick", "cg_roundhouse", "cg_air_kick"]) or (mode == "air" and air_flip_p > 0.01 and air_flip_p < 0.99)
	var atk_key := "%s:%s" % [attack_id, pose_style] if mode == "attack" else ""
	if _prev_mode != mode:
		_prev_mode = mode
		_prev_attack_key = atk_key
		_mode_age = 0.0
		_trans_age = 0.0
		_trans_dur = 0.20 if mode in ["zanshin", "idle", "guard", "land"] else (0.14 if mode == "stop" else (0.16 if mode == "run" else (0.085 if mode in ["parry", "dash", "weave"] else 0.105)))
	elif mode == "attack" and _prev_attack_key != atk_key:
		_prev_attack_key = atk_key
		_mode_age += dt
		_trans_age = 0.0
		_trans_dur = 0.095
	else:
		_mode_age += dt
		_trans_age += dt

	var rates := CombatAnatomy.compute_pose_blend_rates(mode, _mode_age, _trans_age, _trans_dur, str(last_biomech.get("phase", "")), is_spinning)
	var target_com_x := side_step * 0.075 + com_lat
	var target_com_z := com_fwd
	var tgt_turn_bank := (turn_lean * 0.45) if mode == "run" else 0.0

	if not _ps_init:
		_smoothed_visual_y = target_vis_y
		_smoothed_body_yaw = body_yaw
		_smoothed_grip_flip = grip_flip_target
		_smoothed_com_x = target_com_x
		_smoothed_com_z = target_com_z
		_smoothed_turn_bank = tgt_turn_bank
	else:
		if _was_spinning and not is_spinning:
			_smoothed_body_yaw = atan2(sin(_smoothed_body_yaw), cos(_smoothed_body_yaw))
			_body_yaw_vel *= 0.25
		var root_freq := clampf(float(rates["root"]) / 4.2, 1.8, 4.8)
		var com_freq := clampf(float(rates["com"]) / 4.2, 1.8, 4.4)
		var ys := CombatAnatomy.step_damped_spring_scalar(_smoothed_visual_y, _visual_y_vel, target_vis_y, root_freq, 0.92, dt)
		_smoothed_visual_y = ys.x; _visual_y_vel = ys.y
		var xs := CombatAnatomy.step_damped_spring_scalar(_smoothed_com_x, _com_x_vel, target_com_x, com_freq, 0.90, dt)
		_smoothed_com_x = xs.x; _com_x_vel = xs.y
		var zs := CombatAnatomy.step_damped_spring_scalar(_smoothed_com_z, _com_z_vel, target_com_z, com_freq, 0.90, dt)
		_smoothed_com_z = zs.x; _com_z_vel = zs.y
		_smoothed_turn_bank = lerpf(_smoothed_turn_bank, tgt_turn_bank, 1.0 - exp(-10.5 * dt))
		if is_spinning:
			_smoothed_body_yaw = lerpf(_smoothed_body_yaw, body_yaw, 1.0 - exp(-float(rates["root"]) * dt))
			_body_yaw_vel = 0.0
		else:
			var yaws := CombatAnatomy.step_damped_spring_angle(_smoothed_body_yaw, _body_yaw_vel, body_yaw, root_freq, 0.94, dt)
			_smoothed_body_yaw = yaws.x; _body_yaw_vel = yaws.y
		var fls := CombatAnatomy.step_damped_spring_scalar(_smoothed_grip_flip, _grip_flip_vel, grip_flip_target, 4.2, 0.92, dt)
		_smoothed_grip_flip = fls.x; _grip_flip_vel = fls.y
	_was_spinning = is_spinning

	if weapon_flip_pivot != null:
		weapon_flip_pivot.rotation.x = _smoothed_grip_flip

	var shudder_off := _shudder_dir * (sin(_elapsed_time * 115.0) * _shudder_amp * clampf(_shudder_timer / 0.06, 0.0, 1.0)) if _shudder_timer > 0.0 else Vector3.ZERO
	visual_pivot.position = Vector3(_smoothed_com_x, _smoothed_visual_y, _smoothed_com_z) + shudder_off
	visual_pivot.rotation = Vector3(float(active_hit.get("kb_tilt_x", 0.0)), _smoothed_body_yaw, float(active_hit.get("kb_tilt_z", 0.0)) + _smoothed_turn_bank)

	# ==========================================================================
	# ENFORCE HUMAN PHYSIOLOGICAL ROM CONSTRAINTS
	# ==========================================================================
	var raw_r_flex := acos(clampf(r_upper.dot(r_fore), -0.999, 0.999))
	var raw_l_flex := acos(clampf(l_upper.dot(l_fore), -0.999, 0.999))
	var lf_c := clampf(lunge_factor, -1.0, 1.0)
	var abs_lc := absf(lf_c)
	var raw_lead_k := float(kick_pose["l_knee"]) if not kick_pose.is_empty() else (0.62 * abs_lc + knee_coil + absf(side_step) * 0.24 + maxf(0.0, com_fwd) * 0.85)
	var raw_trail_k := float(kick_pose["r_knee"]) if not kick_pose.is_empty() else (0.34 * abs_lc + knee_coil * 0.78 + absf(side_step) * 0.16 + maxf(0.0, -com_fwd) * 1.1)

	if mode in ["idle", "run", "zanshin", "guard", "stop", "title"]:
		var tgt_ly := clampf(float(_pose_input.get("target_local_yaw", 0.0)), -0.92, 0.92)
		var tgt_lp := clampf(float(_pose_input.get("target_local_pitch", 0.0)), -0.40, 0.40)
		neck_yaw_add += tgt_ly * (0.78 if mode != "run" else 0.62)
		neck_pitch_add += tgt_lp * 0.72

	var chin_tuck := 0.09 if mode in ["attack", "guard", "parry", "weave"] else (0.095 if mode == "idle" else (0.04 if mode == "title" else 0.0))
	var eye_lock := 0.82 if mode in ["attack", "guard", "parry", "weave"] else 0.72
	var raw_neck_yaw := float(active_hit["head_yaw"]) if not active_hit.is_empty() else (-(spine_twist * eye_lock + body_yaw * 0.22) + neck_yaw_add + (sin(_elapsed_time * 0.7) * 0.055 if mode == "idle" else 0.0))
	var raw_neck_pitch := float(active_hit["head_pitch"]) if not active_hit.is_empty() else (-spine_lean * 0.78 + chin_tuck + neck_pitch_add)
	var auto_rc_lift := clampf(r_upper.y * 0.24 + 0.04, -0.06, 0.22)
	var auto_rc_yaw := clampf(r_upper.x * 0.18 + maxf(0.0, r_upper.z) * 0.12, -0.22, 0.28)

	var c := CombatAnatomy.enforce_anatomical_joint_constraints({
		"r_elbow_flex": raw_r_flex, "l_elbow_flex": raw_l_flex,
		"r_knee_flex": float(kick_pose["r_knee"]) if not kick_pose.is_empty() else (raw_trail_k if lf_c >= 0.0 else raw_lead_k),
		"l_knee_flex": float(kick_pose["l_knee"]) if not kick_pose.is_empty() else (raw_lead_k if lf_c >= 0.0 else raw_trail_k),
		"pelvis_yaw": float(active_hit["pelvis_yaw"]) if not active_hit.is_empty() else (spine_twist * 0.18 + pelvis_twist_lead),
		"thorax_twist": spine_twist, "spine_lean": spine_lean, "spine_roll": spine_roll,
		"neck_yaw": raw_neck_yaw, "neck_pitch": raw_neck_pitch,
		"r_clav_protract": clav_yaw + auto_rc_yaw + sh_roll_posture,
		"r_clav_lift": clav_lift + auto_rc_lift + sh_hunch,
		"l_clav_protract": l_clav_yaw - sh_roll_posture,
		"l_clav_lift": maxf(0.0, clav_lift * 0.6) + sh_hunch,
	})

	if raw_r_flex < CombatAnatomy.ELBOW_MIN_FLEX_RAD:
		r_fore = (r_fore - r_pole * 0.14).normalized()
	if raw_l_flex < CombatAnatomy.ELBOW_MIN_FLEX_RAD:
		l_fore = (l_fore - l_pole * 0.14).normalized()

	var sk_xf := _sk_to_root()

	# 1. GROUNDED MARTIAL FOOTWORK, HEEL PIVOTING & KICK LEGS
	if not kick_pose.is_empty():
		var hroll: float = float(kick_pose["hip_roll"])
		_add_root_space_delta(sk_xf, "hips", 0.05, float(c["pelvis_yaw"]), hroll)
		_add_root_space_delta(sk_xf, "r_up_leg", float(kick_pose["r_hip"]), float(kick_pose.get("r_hip_yaw", -0.18)), float(kick_pose.get("r_hip_roll", hroll * 0.4)))
		_add_root_space_delta(sk_xf, "r_leg", float(c["r_knee_flex"]), 0.0, 0.0)
		_add_root_space_delta(sk_xf, "r_foot", float(kick_pose.get("r_ankle", -0.25)), 0.0, 0.0)
		if kick_pose.has("r_toe"):
			_add_root_space_delta(sk_xf, "r_toe", float(kick_pose["r_toe"]), 0.0, 0.0)
		var sup_yaw := 0.10 + rear_foot_pivot * 0.85
		var sup_heel := rear_heel_lift * 0.55
		_add_root_space_delta(sk_xf, "l_up_leg", float(kick_pose["l_hip"]), sup_yaw, -hroll * 0.2)
		_add_root_space_delta(sk_xf, "l_leg", float(c["l_knee_flex"]), 0.0, 0.0)
		var sup_fp := clampf(float(kick_pose.get("l_ankle", -(float(kick_pose["l_hip"]) + float(c["l_knee_flex"])) * 0.8 - sup_heel)), CombatAnatomy.ANKLE_MIN_PITCH_RAD, CombatAnatomy.ANKLE_MAX_PITCH_RAD)
		_add_root_space_delta(sk_xf, "l_foot", sup_fp, sup_yaw * 0.45, 0.0)
		_add_root_space_delta(sk_xf, "l_toe", sup_heel * 0.9, 0.0, 0.0)
	elif abs_lc > 0.02 or absf(side_step) > 0.02 or stance_width > 0.02 or knee_coil > 0.02:
		_add_root_space_delta(sk_xf, "hips", 0.06 * abs_lc + hip_drop_bias * 0.8 + hips_pitch_bias, float(c["pelvis_yaw"]), side_step * 0.08 + hips_roll_bias)
		var is_l_lead := (lf_c >= 0.0)
		var l_sign := 1.0 if is_l_lead else -1.0
		var lu := "l_up_leg" if is_l_lead else "r_up_leg"
		var lk := "l_leg" if is_l_lead else "r_leg"
		var lf := "l_foot" if is_l_lead else "r_foot"
		var lt := "l_toe" if is_l_lead else "r_toe"
		var tu := "r_up_leg" if is_l_lead else "l_up_leg"
		var tk := "r_leg" if is_l_lead else "l_leg"
		var tf := "r_foot" if is_l_lead else "l_foot"
		var tt := "r_toe" if is_l_lead else "l_toe"
		var lead_kf: float = float(c["l_knee_flex"]) if is_l_lead else float(c["r_knee_flex"])
		var trail_kf: float = float(c["r_knee_flex"]) if is_l_lead else float(c["l_knee_flex"])
		var stumb: float = float(active_hit.get("stumble_phase", 0.0)) * 0.28
		var skid_d: float = float(active_hit.get("skid_intensity", 0.0)) * 0.24
		var ko_b: float = float(active_hit.get("floor_drop", 0.0)) * 1.35
		var l_hp := -0.44 * abs_lc - knee_coil * 0.56 - maxf(0.0, com_fwd) * 0.55 + stumb - ko_b * 0.55
		var t_hp := 0.30 * abs_lc - knee_coil * 0.18 + maxf(0.0, com_fwd) * 0.45 - stumb - ko_b * 0.35
		var lead_spread := (0.10 * abs_lc + stance_width + hip_splay) * l_sign
		var trail_spread := -(0.10 * abs_lc + stance_width * 1.05 + hip_splay) * l_sign

		_add_root_space_delta(sk_xf, lu, l_hp, (0.12 * abs_lc + lead_turnout + lead_foot_pivot) * l_sign, lead_spread + side_step * 0.36)
		_add_root_space_delta(sk_xf, lk, lead_kf + ko_b * 0.9 + maxf(0.0, stumb) * 0.4, 0.0, 0.0)
		var l_ap := clampf(-(l_hp + lead_kf) * 0.92 + skid_d, CombatAnatomy.ANKLE_MIN_PITCH_RAD, CombatAnatomy.ANKLE_MAX_PITCH_RAD)
		_add_root_space_delta(sk_xf, lf, l_ap, lead_foot_pivot * 0.5 * l_sign, -lead_spread * 0.78 - side_step * 0.18)
		_add_root_space_delta(sk_xf, lt, 0.04 * abs_lc + skid_d * 0.5, 0.0, 0.0)

		var rear_piv := (-0.14 * abs_lc - rear_turnout + rear_foot_pivot) * l_sign
		_add_root_space_delta(sk_xf, tu, t_hp, rear_piv, trail_spread - side_step * 0.22)
		_add_root_space_delta(sk_xf, tk, trail_kf + ko_b * 0.95 + maxf(0.0, -stumb) * 0.4, 0.0, 0.0)
		var r_ap := clampf(-minf(0.45, (t_hp + trail_kf) * 0.56) - rear_heel_lift + skid_d * 0.6, CombatAnatomy.ANKLE_MIN_PITCH_RAD, CombatAnatomy.ANKLE_MAX_PITCH_RAD)
		_add_root_space_delta(sk_xf, tf, r_ap, (rear_foot_pivot * 0.55 - rear_turnout * 0.25) * l_sign, -trail_spread * 0.78 + side_step * 0.12)
		_add_root_space_delta(sk_xf, tt, -r_ap * 0.88, 0.0, 0.0)
	elif mode == "air":
		var vy: float = float(_pose_input.get("vertical_vel", 0.0))
		var tuck := 0.72 if air_flip_p > 0.01 else (0.55 if vy > 1.0 else 0.28)
		_add_root_space_delta(sk_xf, "l_up_leg", -tuck, 0.08, 0.08)
		_add_root_space_delta(sk_xf, "l_leg", tuck * 1.45, 0.0, 0.0)
		_add_root_space_delta(sk_xf, "l_foot", -0.25, 0.0, 0.0)
		_add_root_space_delta(sk_xf, "r_up_leg", -tuck * 0.55, -0.06, -0.08)
		_add_root_space_delta(sk_xf, "r_leg", tuck * 1.15, 0.0, 0.0)
		_add_root_space_delta(sk_xf, "r_foot", -0.22, 0.0, 0.0)
	elif mode == "run" and (anim_player == null or _anim_cache.is_empty()):
		var sb_r := CombatAnatomy.smoothstep_range(0.22, 0.82, speed_ratio)
		var pb_r := CombatAnatomy.smoothstep_range(0.86, 1.18, speed_ratio)
		var l_sin := sin(_stride_phase)
		var r_sin := sin(_stride_phase + PI)
		var hip_amp := lerpf(0.52, 1.04, minf(1.0, sb_r + pb_r * 0.2))
		var knee_base := lerpf(0.20, 0.38, sb_r)
		var knee_swing := lerpf(0.62, 1.18, minf(1.0, sb_r + pb_r * 0.2))
		var l_hip_p := -l_sin * hip_amp - 0.14 * sb_r
		var l_knee_f := knee_base + maxf(0.0, -l_sin) * knee_swing + maxf(0.0, l_sin) * 0.24
		var r_hip_p := -r_sin * hip_amp - 0.14 * sb_r
		var r_knee_f := knee_base + maxf(0.0, -r_sin) * knee_swing + maxf(0.0, r_sin) * 0.24
		_add_root_space_delta(sk_xf, "hips", 0.12 * sb_r, l_sin * 0.16 * sb_r, -turn_lean * 0.18)
		_add_root_space_delta(sk_xf, "l_up_leg", l_hip_p, 0.0, 0.03 + hip_splay * 0.35)
		_add_root_space_delta(sk_xf, "l_leg", l_knee_f, 0.0, 0.0)
		_add_root_space_delta(sk_xf, "l_foot", -(l_hip_p + l_knee_f) * 0.45 + maxf(0.0, -l_sin) * 0.28, 0.0, 0.0)
		_add_root_space_delta(sk_xf, "l_toe", maxf(0.0, l_sin) * 0.36, 0.0, 0.0)
		_add_root_space_delta(sk_xf, "r_up_leg", r_hip_p, 0.0, -0.03 - hip_splay * 0.35)
		_add_root_space_delta(sk_xf, "r_leg", r_knee_f, 0.0, 0.0)
		_add_root_space_delta(sk_xf, "r_foot", -(r_hip_p + r_knee_f) * 0.45 + maxf(0.0, -r_sin) * 0.28, 0.0, 0.0)
		_add_root_space_delta(sk_xf, "r_toe", maxf(0.0, r_sin) * 0.36, 0.0, 0.0)

	# 2. PROGRESSIVE 3-VERTEBRA SPINE CHAIN (LUMBAR -> THORACIC)
	var cl: float = float(c["spine_lean"])
	var ct: float = float(c["thorax_twist"])
	var cr: float = float(c["spine_roll"])
	_add_root_space_delta(sk_xf, "spine", cl * 0.30, ct * 0.24, cr * 0.28)
	_add_root_space_delta(sk_xf, "spine1", cl * 0.36, ct * 0.36, cr * 0.36)
	_add_root_space_delta(sk_xf, "spine2", cl * 0.34, ct * 0.40, cr * 0.36)

	# 3. CERVICAL NECK + HEAD VESTIBULO-OCULAR LOCK (keeps eyes locked onto opponent!)
	var h_yaw: float = float(c["neck_yaw"])
	var h_pit: float = float(c["neck_pitch"])
	var idle_tilt := sin(_elapsed_time * 0.63 + 0.7) * 0.028 if mode in ["idle", "title"] else 0.0
	var h_rol: float = float(active_hit["head_roll"]) if not active_hit.is_empty() else (-cr * 0.62 + head_tilt_bias + idle_tilt)
	if _bones.has("neck"):
		var np := float(active_hit["neck_pitch"]) * 0.65 if not active_hit.is_empty() else (h_pit * 0.42)
		var hp := h_pit * 0.75 if not active_hit.is_empty() else (h_pit * 0.58)
		_add_root_space_delta(sk_xf, "neck", np, h_yaw * 0.45, h_rol * 0.42)
		_add_root_space_delta(sk_xf, "head", hp, h_yaw * 0.65, h_rol * 0.58)
	else:
		_add_root_space_delta(sk_xf, "head", h_pit, h_yaw, h_rol)

	# 4. RIGHT ARM KINETIC CHAIN: CLAVICLE -> UPPER ARM + HUMERAL POLE -> FOREARM -> BLADE/WRIST
	_add_root_space_delta(sk_xf, "r_shoulder", 0.0, float(c["r_clav_protract"]), -float(c["r_clav_lift"]))
	_orient_segment_in_root(sk_xf, "r_upper_arm", "r_upper_arm", "r_forearm", r_upper, 1.0)
	_align_humeral_pole_in_root(sk_xf, "r_upper_arm", "r_forearm", "r_hand", r_upper, r_fore, r_pole, 0.85)
	_orient_segment_in_root(sk_xf, "r_forearm", "r_forearm", "r_hand", r_fore, 1.0)

	var is_sakate := _smoothed_grip_flip > PI * 0.5
	var hand_d := CombatAnatomy.compute_martial_hand_wrist_detail(
		mode, is_h2h, pose_style,
		float(_pose_input.get("attack_progress", 0.5)),
		float(_pose_input.get("active_start_frac", 0.18)),
		float(_pose_input.get("active_end_frac", 0.58)),
		is_sakate
	)

	if not is_h2h and weapon_node != null and weapon_node.visible and _bones.has("r_forearm") and _bones.has("r_hand"):
		# Align forearm longitudinal roll & wrist so blade hilt->tip vector locks EXACTLY onto blade_tgt!
		var p_hilt := _weapon_marker_in_root(sk_xf, blade_hilt_marker.position)
		var p_tip := _weapon_marker_in_root(sk_xf, blade_tip_marker.position)
		var cur_blade := p_tip - p_hilt
		if cur_blade.length_squared() > 1e-6:
			cur_blade = cur_blade.normalized()
			var cur_p := cur_blade - r_fore * cur_blade.dot(r_fore)
			var tgt_p := blade_tgt - r_fore * blade_tgt.dot(r_fore)
			if cur_p.length_squared() > 1e-4 and tgt_p.length_squared() > 1e-4:
				cur_p = cur_p.normalized()
				tgt_p = tgt_p.normalized()
				var ra := atan2(cur_p.cross(tgt_p).dot(r_fore), clampf(cur_p.dot(tgt_p), -1.0, 1.0))
				_add_root_space_quat(sk_xf, _bones["r_forearm"], Quaternion(r_fore, ra))

		p_hilt = _weapon_marker_in_root(sk_xf, blade_hilt_marker.position)
		p_tip = _weapon_marker_in_root(sk_xf, blade_tip_marker.position)
		var cur_b2 := p_tip - p_hilt
		if cur_b2.length_squared() > 1e-6:
			var swing := Quaternion.IDENTITY.slerp(_quat_from_unit_vectors(cur_b2, blade_tgt), 0.92)
			_add_root_space_quat(sk_xf, _bones["r_hand"], swing)
		if not last_sword_bio.is_empty():
			_add_root_space_delta(sk_xf, "r_hand", float(last_sword_bio["wrist_snap_rad"]) * 0.34, 0.0, float(last_sword_bio["forearm_pronation_rad"]) * 0.24)
	elif is_h2h and _bones.has("r_forearm"):
		var r_pron: float = float(hand_d["r_pron"])
		if absf(r_pron) > 0.01:
			_add_root_space_quat(sk_xf, _bones["r_forearm"], Quaternion(r_fore, r_pron))
		if _bones.has("r_hand") and absf(float(hand_d["r_wrist"])) > 0.01:
			_add_bone_local_delta(_bones["r_hand"], float(hand_d["r_wrist"]), 0.0, 0.0)

	# 5. LEFT ARM WITH ANALYTICAL 2-BONE IK (Two-Handed Lower Hilt / Halberd Shaft / Forearm Brace)
	if not is_h2h and two_hand_lower > 0.05 and weapon_node != null and weapon_node.visible:
		var grip_pos := _weapon_marker_in_root(sk_xf, blade_lower_grip_marker.position)
		if two_hand_mid > 0.02:
			grip_pos = grip_pos.lerp(_weapon_marker_in_root(sk_xf, blade_mid_grip_marker.position), two_hand_mid)
		var ik := _solve_two_bone_arm_ik_in_root(sk_xf, "l_upper_arm", "l_forearm", "l_hand", grip_pos, l_pole)
		if not ik.is_empty():
			l_upper = l_upper.lerp(ik["upper"], two_hand_lower).normalized()
			l_fore = l_fore.lerp(ik["fore"], two_hand_lower).normalized()
	elif l_brace > 0.05 and _bones.has("r_forearm") and _bones.has("r_hand"):
		var brace_pt := _bone_pos_in_root(sk_xf, _bones["r_forearm"]).lerp(_bone_pos_in_root(sk_xf, _bones["r_hand"]), 0.62)
		var ik2 := _solve_two_bone_arm_ik_in_root(sk_xf, "l_upper_arm", "l_forearm", "l_hand", brace_pt, l_pole)
		if not ik2.is_empty():
			l_upper = l_upper.lerp(ik2["upper"], l_brace).normalized()
			l_fore = l_fore.lerp(ik2["fore"], l_brace).normalized()
	elif not is_h2h and left_hand_saya > 0.05 and _bones.has("hips"):
		var hs := clampf(_target_height / 1.85, 0.78, 1.18)
		var saya_pt := _bone_pos_in_root(sk_xf, _bones["hips"]) + Vector3(0.155 * hs, 0.055 * hs, 0.145 * hs)
		var ik_saya := _solve_two_bone_arm_ik_in_root(sk_xf, "l_upper_arm", "l_forearm", "l_hand", saya_pt, l_pole)
		if not ik_saya.is_empty():
			l_upper = l_upper.lerp(ik_saya["upper"], left_hand_saya).normalized()
			l_fore = l_fore.lerp(ik_saya["fore"], left_hand_saya).normalized()

	var auto_lc_lift := clampf(l_upper.y * 0.24 + 0.04, -0.06, 0.22)
	var auto_lc_yaw := clampf(-l_upper.x * 0.16, -0.18, 0.20)
	_add_root_space_delta(sk_xf, "l_shoulder", 0.0, l_clav_yaw - auto_lc_yaw - sh_roll_posture, maxf(0.0, clav_lift * 0.6) + auto_lc_lift + sh_hunch)
	_orient_segment_in_root(sk_xf, "l_upper_arm", "l_upper_arm", "l_forearm", l_upper, 1.0)
	_align_humeral_pole_in_root(sk_xf, "l_upper_arm", "l_forearm", "l_hand", l_upper, l_fore, l_pole, 0.85)
	_orient_segment_in_root(sk_xf, "l_forearm", "l_forearm", "l_hand", l_fore, 1.0)

	if is_h2h and _bones.has("l_forearm"):
		var l_pron: float = float(hand_d["l_pron"])
		if absf(l_pron) > 0.01:
			_add_root_space_quat(sk_xf, _bones["l_forearm"], Quaternion(l_fore, l_pron))
		if _bones.has("l_hand") and absf(float(hand_d["l_wrist"])) > 0.01:
			_add_bone_local_delta(_bones["l_hand"], float(hand_d["l_wrist"]), 0.0, 0.0)

	# 6. EXPRESSIVE GRADUATED PHALANX TENOUCHI FIST & TRUE THUMB OPPOSITION (skipped on Mobile LOW)
	var do_fingers := not (GraphicsSettings.is_mobile and GraphicsSettings.preset == GraphicsSettings.Preset.LOW)
	if do_fingers:
		var r_curl_tgt: float = float(hand_d["r_curl"]) if is_h2h else (0.98 if is_sakate else 0.94)
		var l_curl_tgt: float = float(hand_d["l_curl"]) if is_h2h else left_curl
		if not _ps_init:
			_smoothed_r_curl = r_curl_tgt
			_smoothed_l_curl = l_curl_tgt
		else:
			var curl_a := 1.0 - exp(-18.0 * dt)
			_smoothed_r_curl = lerpf(_smoothed_r_curl, r_curl_tgt, curl_a)
			_smoothed_l_curl = lerpf(_smoothed_l_curl, l_curl_tgt, curl_a)
		var r_curl: float = _smoothed_r_curl
		var l_curl_eff: float = _smoothed_l_curl
		var r_sign := -1.0 if rig_kind == "vrm_anime" else 1.0
		var l_sign := -1.0 if rig_kind == "xbot" else 1.0
		var phalanx_w: Array[float] = [0.0, 1.12, 1.40, 0.96]
		var finger_w: Array[float] = [1.14, 1.07, 1.00, 0.90]
		for fd in _r_fingers:
			var fi: int = int(fd["idx"])
			var pi: int = int(fd["phalanx"])
			var fj: int = int(fd["finger"])
			var cm: float = (r_curl * phalanx_w[pi] * finger_w[fj]) if rig_kind == "vrm_anime" else r_curl
			_add_bone_local_delta(fi, 0.0, 0.0, cm * r_sign)
		for td in _r_thumbs:
			var ti: int = int(td["idx"])
			var tp: int = int(td["phalanx"])
			if rig_kind == "vrm_anime":
				if tp == 1:
					_add_bone_local_delta(ti, -0.78 * r_curl, -0.68 * r_curl, -0.18 * r_curl)
				elif tp == 2:
					_add_bone_local_delta(ti, -0.46 * r_curl, -0.22 * r_curl, -0.24 * r_curl)
				else:
					_add_bone_local_delta(ti, -0.38 * r_curl, -0.10 * r_curl, -0.18 * r_curl)
			else:
				_add_bone_local_delta(ti, 0.0, (-0.35 if rig_kind == "xbot" else 0.30) * r_curl, 0.42 * r_curl)
		for fd in _l_fingers:
			var fi: int = int(fd["idx"])
			var pi: int = int(fd["phalanx"])
			var fj: int = int(fd["finger"])
			var cm: float = (l_curl_eff * phalanx_w[pi] * finger_w[fj]) if rig_kind == "vrm_anime" else l_curl_eff
			_add_bone_local_delta(fi, 0.0, 0.0, cm * l_sign)
		for td in _l_thumbs:
			var ti: int = int(td["idx"])
			var tp: int = int(td["phalanx"])
			if rig_kind == "vrm_anime":
				if tp == 1:
					_add_bone_local_delta(ti, -0.78 * l_curl_eff, 0.68 * l_curl_eff, 0.18 * l_curl_eff)
				elif tp == 2:
					_add_bone_local_delta(ti, -0.46 * l_curl_eff, 0.22 * l_curl_eff, 0.24 * l_curl_eff)
				else:
					_add_bone_local_delta(ti, -0.38 * l_curl_eff, 0.10 * l_curl_eff, 0.18 * l_curl_eff)
			else:
				_add_bone_local_delta(ti, 0.0, (0.38 if rig_kind == "xbot" else -0.28) * l_curl_eff, (-0.50 if rig_kind == "xbot" else 0.50) * l_curl_eff)

	# 7. ZERO-POP EXPONENTIAL QUATERNION SLERP WITH DISTAL FOLLOW-THROUGH LAG
	var upper_alpha := 1.0 - exp(-float(rates["upper"]) * dt)
	var distal_lag := 0.82 if mode in ["zanshin", "idle", "land"] else (0.86 if (mode == "attack" and str(last_biomech.get("phase", "")) == "follow_through") else 1.0)
	var distal_alpha := 1.0 - exp(-float(rates["upper"]) * distal_lag * dt)
	var leg_rate: float = lerpf(float(rates["leg"]), 32.0, CombatAnatomy.smoother_step_01(minf(1.0, _mode_age / 0.28))) if mode == "run" else float(rates["leg"])
	var leg_alpha := 1.0 - exp(-leg_rate * dt)

	for key in _bones.keys():
		var idx: int = _bones[key]
		var target_q := skeleton.get_bone_pose_rotation(idx)
		if not _ps_init or not _prev_bone_quats.has(idx):
			_prev_bone_quats[idx] = target_q
		else:
			var prev_q: Quaternion = _prev_bone_quats[idx]
			if prev_q.dot(target_q) < 0.0:
				target_q = -target_q
			var is_leg: bool = key in ["hips", "l_up_leg", "l_leg", "l_foot", "l_toe", "r_up_leg", "r_leg", "r_foot", "r_toe"]
			var is_distal: bool = key in ["r_forearm", "r_hand", "l_forearm", "l_hand"]
			var a := leg_alpha if is_leg else (distal_alpha if is_distal else upper_alpha)
			var smoothed := prev_q.slerp(target_q, a).normalized()
			_prev_bone_quats[idx] = smoothed
			skeleton.set_bone_pose_rotation(idx, smoothed)

	# 8. EXACT GROUND-CONTACT FOOT PLANTING SOLVER (eliminates floating & sinking during stances/lunges!)
	var is_ko := bool(_pose_input.get("hit_is_ko", false))
	if _has_rest_foot_min and hover_lift < 0.02 and mode != "air" and not is_ko:
		var sk_post := _sk_to_root()
		var cur_min_y := INF
		for fk in ["l_foot", "r_foot", "l_toe", "r_toe"]:
			if _bones.has(fk):
				cur_min_y = minf(cur_min_y, _bone_pos_in_root(sk_post, _bones[fk]).y)
		if cur_min_y < INF:
			var foot_fix := clampf(_rest_foot_min_y - cur_min_y, -0.24, 0.24)
			_smoothed_foot_fix = lerpf(_smoothed_foot_fix, foot_fix, 1.0 - exp(-18.0 * dt)) if _ps_init else foot_fix
	else:
		_smoothed_foot_fix = lerpf(_smoothed_foot_fix, 0.0, 1.0 - exp(-12.0 * dt)) if _ps_init else 0.0
	visual_pivot.position.y += _smoothed_foot_fix

	_step_spring_bones(dt)
	_step_facial_expressions(dt, mode)

	_ps_init = true
