extends Node3D

## Upgraded Godot 4 Actor Rig & Weapon Alignment Controller:
## - Normalizes GLB characters (Soldier, Xbot, RobotExpressive, DamagedHelmet, BrainStem)
##   so EVERY actor uniformly faces +Z (matching yaw = atan2(x, z)), stands at exact
##   target_height, and plants its feet cleanly at y = 0.
## - Aligns 3D GLB weapons into right hand in character space with exact world-space
##   hilt/tip markers for 3D blade ribbons.
## - Drives white-hot hit-flash materials, ground stencil telegraph rings, and
##   character-space biomechanics combat poses layered cleanly over Skeleton3D animations.

var model_root: Node3D
var skeleton: Skeleton3D
var anim_player: AnimationPlayer
var weapon_attach: Node3D
var weapon_pivot: Node3D
var weapon_node: Node3D
var weapon_scene: PackedScene
var blade_hilt_marker: Node3D
var blade_tip_marker: Node3D

var telegraph_disc: MeshInstance3D
var telegraph_mat: ShaderMaterial

var _bone_indices: Dictionary = {}
var _rest_poses: Dictionary = {}
var _parent_char_q: Dictionary = {}
var _current_offsets: Dictionary = {}
var _meshes: Array[MeshInstance3D] = []
var _flash_mat: StandardMaterial3D
var _hit_flash_timer: float = 0.0
var _accent_color: Color = Color(0.76, 0.33, 1.0)
var _combat_pose_weight: float = 0.0
var _anim_cache: Dictionary = {}
var _pose_attack: String = ""
var _pose_progress: float = 0.0
var _pose_guard: bool = false
var _pose_stagger: bool = false


func _ready() -> void:
	# Run after AnimationPlayer (priority 0) so combat bone poses cleanly layer
	# on top of locomotion clips instead of being overwritten before rendering.
	process_priority = 100

const BONE_ALIASES := {
	"hips": ["mixamorig_Hips", "Hips", "hips", "Bone"],
	"spine": ["mixamorig_Spine", "Spine", "spine", "Torso"],
	"chest": ["mixamorig_Spine2", "Spine2", "UpperChest", "Torso_2", "Chest"],
	"head": ["mixamorig_Head", "Head", "head"],
	"l_upper_arm": ["mixamorig_LeftArm", "LeftUpperArm", "UpperArm.L"],
	"l_forearm": ["mixamorig_LeftForeArm", "LeftLowerArm", "LowerArm.L"],
	"r_upper_arm": ["mixamorig_RightArm", "RightUpperArm", "UpperArm.R"],
	"r_forearm": ["mixamorig_RightForeArm", "RightLowerArm", "LowerArm.R"],
	"r_hand": ["mixamorig_RightHand", "RightHand", "Hand.R", "Palm2.R"],
	"l_thigh": ["mixamorig_LeftUpLeg", "LeftUpperLeg", "UpperLeg.L"],
	"r_thigh": ["mixamorig_RightUpLeg", "RightUpperLeg", "UpperLeg.R"],
}


func setup(actor_glb_path: String, weapon_glb_path: String = "", target_height: float = 1.92, tint: Color = Color.WHITE, with_telegraph: bool = false) -> void:
	_accent_color = tint
	for c in get_children():
		c.queue_free()
	model_root = null
	skeleton = null
	anim_player = null
	weapon_attach = null
	weapon_pivot = null
	weapon_node = null
	_meshes.clear()
	_bone_indices.clear()
	_rest_poses.clear()
	_parent_char_q.clear()
	_current_offsets.clear()
	_anim_cache.clear()
	_combat_pose_weight = 0.0

	_flash_mat = StandardMaterial3D.new()
	_flash_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_flash_mat.albedo_color = Color(1.0, 0.98, 0.92)

	if ResourceLoader.exists(actor_glb_path):
		var scene: PackedScene = load(actor_glb_path)
		if scene != null:
			model_root = scene.instantiate()
			add_child(model_root)

	if model_root == null:
		model_root = Node3D.new()
		var mi := MeshInstance3D.new()
		var cap := CapsuleMesh.new()
		cap.radius = 0.34
		cap.height = 1.75
		mi.mesh = cap
		mi.position.y = 0.9
		model_root.add_child(mi)
		add_child(model_root)

	_collect_nodes(model_root)
	_configure_animations()

	# Soldier.glb faces -Z in glTF space; flip 180 deg so every actor faces +Z
	# (matching forward = Vector3(sin(yaw), 0, cos(yaw)) across combat & AI).
	var flip_y: float = PI if actor_glb_path.contains("Soldier") else 0.0
	_normalize_height(target_height, flip_y)
	_cache_bone_char_frames()

	blade_hilt_marker = Node3D.new()
	blade_tip_marker = Node3D.new()

	if weapon_glb_path != "" and ResourceLoader.exists(weapon_glb_path):
		weapon_scene = load(weapon_glb_path)
		if weapon_scene != null:
			_attach_weapon(weapon_scene, weapon_glb_path, tint)
	else:
		add_child(blade_hilt_marker)
		add_child(blade_tip_marker)
		blade_hilt_marker.position = Vector3(0.35, 1.1, 0.35)
		blade_tip_marker.position = Vector3(0.35, 1.1, 1.35)

	if with_telegraph:
		_build_telegraph_ring()


func _build_telegraph_ring() -> void:
	var quad := QuadMesh.new()
	quad.size = Vector2(2.6, 2.6)
	telegraph_disc = MeshInstance3D.new()
	telegraph_disc.mesh = quad
	telegraph_disc.rotation.x = -PI * 0.5
	telegraph_disc.position.y = 0.04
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
	telegraph_disc.visible = active
	if active:
		var col := Color(1.0, 0.20, 0.36, 1.0) if is_unblockable else Color(1.0, 0.84, 0.18, 1.0)
		telegraph_mat.set_shader_parameter("ring_color", col)
		telegraph_mat.set_shader_parameter("progress", clampf(progress, 0.0, 1.0))


## Accumulates the transform of `n` relative to `model_root` before scene entry.
## Handles BoneAttachment3D children (e.g. RobotExpressive.glb) using skeleton rest poses.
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


## Computes the true rendered local AABB of a MeshInstance3D relative to `model_root`,
## applying the full Skin rest*bind_pose transform (fixes Xbot's 100x bind scale
## AND BrainStem's 90-degree upright bind rotation).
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


## Rescales `model_root` so its real rendered height equals `target_height`,
## rotates it to face +Z, centres X/Z over the capsule, and plants feet at y = 0.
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


func _collect_nodes(root: Node) -> void:
	var stack: Array[Node] = [root]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is Skeleton3D and skeleton == null:
			skeleton = n
		elif n is AnimationPlayer and anim_player == null:
			anim_player = n
		elif n is MeshInstance3D:
			_meshes.append(n)
		for c in n.get_children():
			stack.append(c)

	if skeleton != null:
		for key in BONE_ALIASES.keys():
			for alias in BONE_ALIASES[key]:
				var idx := skeleton.find_bone(alias)
				if idx != -1:
					_bone_indices[key] = idx
					_rest_poses[key] = skeleton.get_bone_rest(idx).basis.get_rotation_quaternion()
					_current_offsets[key] = Quaternion.IDENTITY
					break


## Precomputes each controlled bone's parent orientation in character space (+Z fwd, +Y up)
## so procedural combat poses swing in the exact same world direction on Soldier, Xbot, & Robot.
func _cache_bone_char_frames() -> void:
	if skeleton == null:
		return
	var sk_char_basis := (model_root.transform * _transform_to_root(skeleton)).basis.orthonormalized()
	for key in _bone_indices.keys():
		var idx: int = _bone_indices[key]
		var pidx: int = skeleton.get_bone_parent(idx)
		var p_basis := sk_char_basis
		if pidx >= 0:
			p_basis = (sk_char_basis * skeleton.get_bone_global_rest(pidx).basis).orthonormalized()
		_parent_char_q[key] = p_basis.get_rotation_quaternion()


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
	weapon_node = scene.instantiate()

	# Align raw weapon GLB axis so the hilt sits at origin and blade extends along +Y.
	var blade_len := 1.35
	var shift_along_blade := 0.36
	if path.contains("mistsplitter"):
		# Mistsplitter's guard/hilt is on the -X side, tip on +X -> -90 deg Z maps +X to -Y, +90 maps +X to +Y;
		# verified visually: -90 puts hilt at origin and blade tip extending cleanly outward!
		weapon_node.rotation_degrees = Vector3(0.0, 0.0, -90.0)
		blade_len = 1.38
		shift_along_blade = 0.36
	elif path.contains("katana_sasuke") or path.contains("katana_boruto"):
		weapon_node.rotation_degrees = Vector3(0.0, 0.0, 90.0)
		blade_len = 1.34
		shift_along_blade = 0.36
	elif path.contains("greatsword"):
		weapon_node.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
		blade_len = 1.62
		shift_along_blade = 0.38
	elif path.contains("halberd"):
		weapon_node.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
		blade_len = 1.88
		shift_along_blade = 0.30
	else:
		# kanabo_mace: already Y-up with grip near y=0
		weapon_node.rotation_degrees = Vector3.ZERO
		blade_len = 1.32
		shift_along_blade = 0.04

	var w_len := _measure_longest_extent(weapon_node)
	if w_len > 0.0001:
		var ws := (blade_len * 1.04) / w_len
		weapon_node.scale = Vector3.ONE * ws
	weapon_node.position = Vector3(0.0, blade_len * shift_along_blade, 0.0)

	weapon_pivot.add_child(weapon_node)
	weapon_pivot.add_child(blade_hilt_marker)
	weapon_pivot.add_child(blade_tip_marker)
	blade_hilt_marker.position = Vector3(0.0, 0.06, 0.0)
	blade_tip_marker.position = Vector3(0.0, blade_len, 0.0)

	# Desired blade direction in character T-pose space so once the arm lowers
	# into Idle (~75 deg down from T-pose), the sword points forward & slightly down.
	var desired_char_basis := Basis.from_euler(Vector3(deg_to_rad(82.0), deg_to_rad(28.0), deg_to_rad(68.0)))

	if skeleton != null and _bone_indices.has("r_hand"):
		var attach := BoneAttachment3D.new()
		attach.bone_idx = _bone_indices["r_hand"]
		skeleton.add_child(attach)
		weapon_attach = attach
		attach.add_child(weapon_pivot)

		var bone_xf: Transform3D = model_root.transform * _transform_to_root(skeleton) * skeleton.get_bone_global_rest(_bone_indices["r_hand"])
		var hand_char_basis := bone_xf.basis.orthonormalized()
		weapon_pivot.basis = hand_char_basis.inverse() * desired_char_basis
		var chain_scale: float = bone_xf.basis.get_scale().x
		if chain_scale > 0.00001:
			weapon_pivot.scale = Vector3.ONE / chain_scale
		_fix_weapon_world_scale.call_deferred()
	else:
		weapon_attach = Node3D.new()
		weapon_attach.position = Vector3(-0.36, 1.08, 0.34)
		add_child(weapon_attach)
		weapon_pivot.basis = desired_char_basis
		weapon_attach.add_child(weapon_pivot)

	# Glowing cyber-edge emission tint on weapon surfaces
	var stack: Array[Node] = [weapon_node]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is MeshInstance3D:
			var mat: Material = n.get_active_material(0)
			if mat is StandardMaterial3D:
				var dup := mat.duplicate() as StandardMaterial3D
				dup.emission_enabled = true
				dup.emission = tint
				dup.emission_energy_multiplier = 0.72
				n.set_surface_override_material(0, dup)
		for c in n.get_children():
			stack.append(c)


## Longest AABB axis of all meshes under `root`, in root's local space.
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
	if not has_box:
		return 0.0
	return maxf(bounds.size.x, maxf(bounds.size.y, bounds.size.z))


## Once the skeleton has posed, force the weapon pivot to world scale 1 so the
## blade is real-size regardless of any bone/armature scale in the GLB.
func _fix_weapon_world_scale() -> void:
	if weapon_pivot == null or not weapon_pivot.is_inside_tree():
		return
	var parent_scale: float = (weapon_pivot.get_parent() as Node3D).global_transform.basis.get_scale().x
	if parent_scale > 0.00001:
		var rot := weapon_pivot.basis.orthonormalized()
		weapon_pivot.basis = rot.scaled(Vector3.ONE / parent_scale)


func get_blade_points() -> Dictionary:
	if blade_hilt_marker != null and blade_tip_marker != null and is_inside_tree():
		return {
			"hilt": blade_hilt_marker.global_position,
			"tip": blade_tip_marker.global_position,
		}
	return {"hilt": global_position + Vector3(0, 1.1, 0), "tip": global_position + Vector3(0, 1.1, 1.2)}


func set_weapon_visible(vis: bool) -> void:
	if weapon_node != null:
		weapon_node.visible = vis


func trigger_hit_flash(duration: float = 0.09) -> void:
	_hit_flash_timer = duration
	for m in _meshes:
		if is_instance_valid(m):
			m.material_overlay = _flash_mat


func update_pose(delta: float, move_speed: float, grounded: bool, attack_pose: String, attack_progress: float, is_guarding: bool, is_staggered: bool) -> void:
	if _hit_flash_timer > 0.0:
		_hit_flash_timer -= delta
		if _hit_flash_timer <= 0.0:
			_hit_flash_timer = 0.0
			for m in _meshes:
				if is_instance_valid(m):
					m.material_overlay = null

	if anim_player != null:
		var anim_key := "idle"
		if not grounded:
			anim_key = "jump"
		elif move_speed > 5.0:
			anim_key = "run"
		elif move_speed > 0.5:
			anim_key = "walk"
		var target_anim: String = _anim_cache.get(anim_key, "")
		if target_anim != "" and anim_player.has_animation(target_anim) and anim_player.current_animation != target_anim:
			anim_player.play(target_anim, 0.14)

	_pose_attack = attack_pose
	_pose_progress = attack_progress
	_pose_guard = is_guarding
	_pose_stagger = is_staggered


func _process(delta: float) -> void:
	if skeleton == null:
		return

	var needs_combat_pose := (_pose_attack != "" or _pose_guard or _pose_stagger)
	var target_w := 1.0 if needs_combat_pose else 0.0
	var w_rate := 28.0 if needs_combat_pose else 12.0
	_combat_pose_weight = lerpf(_combat_pose_weight, target_w, 1.0 - exp(-w_rate * delta))

	if _combat_pose_weight <= 0.01:
		return

	var targets := _compute_pose_targets(_pose_attack, _pose_progress, _pose_guard, _pose_stagger)
	var blend_rate := 32.0 if _pose_attack != "" else 16.0
	var alpha := 1.0 - exp(-blend_rate * delta)

	for key in _bone_indices.keys():
		if not targets.has(key) and _current_offsets[key].is_equal_approx(Quaternion.IDENTITY):
			continue
		var idx: int = _bone_indices[key]
		var target_euler: Vector3 = targets.get(key, Vector3.ZERO)
		var char_q := Quaternion.from_euler(target_euler)
		var cur_q: Quaternion = _current_offsets[key]
		cur_q = cur_q.slerp(char_q, alpha)
		_current_offsets[key] = cur_q

		# Conjugate character-space rotation into the bone's parent local space so
		# forward (+Z) and up (+Y) swings match across Soldier, Xbot, & RobotExpressive.
		var p_q: Quaternion = _parent_char_q.get(key, Quaternion.IDENTITY)
		var local_delta := (p_q.inverse() * cur_q * p_q).normalized()
		var anim_q: Quaternion = skeleton.get_bone_pose_rotation(idx)
		var posed_q := (local_delta * anim_q).normalized()
		skeleton.set_bone_pose_rotation(idx, anim_q.slerp(posed_q, _combat_pose_weight))


## Pose offsets in character space (+Z forward, +Y up, +X character's left):
## - Pitch (-X) raises arm/leg forward toward +Z; (+X) leans torso forward toward +Z.
## - Yaw (+Y) twists toward character's left; (-Y) twists toward character's right.
func _compute_pose_targets(pose: String, p: float, is_guarding: bool, is_staggered: bool) -> Dictionary:
	if is_staggered:
		return {
			"spine": Vector3(-0.34, 0.14, 0.0),
			"head": Vector3(-0.32, 0.20, 0.0),
			"l_upper_arm": Vector3(0.22, 0.0, 0.45),
			"r_upper_arm": Vector3(0.22, 0.0, -0.45),
		}

	if is_guarding and pose == "":
		return {
			"spine": Vector3(0.16, -0.24, 0.0),
			"l_upper_arm": Vector3(-0.85, 0.45, 0.20),
			"l_forearm": Vector3(-0.95, 0.0, 0.0),
			"r_upper_arm": Vector3(-0.95, -0.35, -0.20),
			"r_forearm": Vector3(-0.85, 0.0, 0.0),
		}

	if pose == "":
		return {}

	var drive := sin(clampf(p, 0.0, 1.0) * PI)
	match pose:
		"cg_jab", "sword_lunge_thrust":
			return {
				"hips": Vector3(0.0, -0.32 * drive, 0.0),
				"spine": Vector3(0.24 * drive, -0.52 * drive, 0.0),
				"r_upper_arm": Vector3(-1.35 * drive, 0.20 * drive, 0.0),
				"r_forearm": Vector3(-0.18 * drive, 0.0, 0.0),
				"l_upper_arm": Vector3(-0.60, 0.40, 0.20),
			}
		"sword_draw_cut":
			var iai := lerpf(-1.25, 1.25, clampf(p * 1.45, 0.0, 1.0))
			return {
				"hips": Vector3(0.06, iai * 0.35, 0.0),
				"spine": Vector3(0.20, iai * 0.52, -0.10),
				"r_upper_arm": Vector3(-1.10, iai, -0.30),
				"r_forearm": Vector3(-0.35, 0.0, 0.0),
			}
		"cg_hook", "sword_horiz_diag":
			var sweep := lerpf(1.25, -1.25, clampf(p * 1.4, 0.0, 1.0))
			return {
				"hips": Vector3(0.0, sweep * 0.32, 0.0),
				"spine": Vector3(0.18, sweep * 0.55, 0.08),
				"r_upper_arm": Vector3(-1.08, sweep, -0.30),
				"r_forearm": Vector3(-0.42, 0.0, 0.0),
			}
		"cg_flurry", "sword_iaido_flurry":
			var rapid := sin(p * PI * 5.0)
			return {
				"hips": Vector3(0.0, rapid * 0.25, 0.0),
				"spine": Vector3(0.24, rapid * 0.42, 0.0),
				"l_upper_arm": Vector3(-1.20, rapid * 0.45, 0.15),
				"r_upper_arm": Vector3(-1.20, -rapid * 0.45, -0.15),
			}
		"cg_knee":
			return {
				"spine": Vector3(-0.18 * drive, 0.24 * drive, 0.0),
				"r_thigh": Vector3(-1.35 * drive, 0.0, 0.0),
				"l_upper_arm": Vector3(-0.55, 0.30, 0.25),
				"r_upper_arm": Vector3(-0.55, -0.30, -0.25),
			}
		"cg_spinkick", "sword_sakate_spin":
			return {
				"hips": Vector3(0.0, p * TAU, 0.0),
				"spine": Vector3(0.16, 0.42, 0.20 * drive),
				"r_thigh": Vector3(-1.25 * drive, 0.0, -0.50 * drive),
				"r_upper_arm": Vector3(-0.95 * drive, 0.55, -0.30),
			}
		"cg_palm_cannon", "sword_guard_breaker":
			var smash := lerpf(-1.65, -0.45, clampf(p * 1.35, 0.0, 1.0))
			return {
				"hips": Vector3(0.12 * drive, -0.30 * drive, 0.0),
				"spine": Vector3(0.36 * drive, -0.48 * drive, 0.0),
				"r_upper_arm": Vector3(smash, 0.0, -0.10),
				"l_upper_arm": Vector3(-1.05 * drive, 0.32, 0.12),
			}
		"cg_ground_slam":
			return {
				"spine": Vector3(0.48 * drive, 0.0, 0.0),
				"l_upper_arm": Vector3(-1.45 * drive, 0.20, 0.18),
				"r_upper_arm": Vector3(-1.45 * drive, -0.20, -0.18),
			}
	return {}
