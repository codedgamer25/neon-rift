extends Node3D

## Upgraded Godot 4 Actor Rig & Weapon Alignment Controller:
## - Normalizes GLB characters (Soldier, Xbot, RobotExpressive, DamagedHelmet, BrainStem)
## - Aligns 3D GLB weapons into right hand with exact world-space hilt/tip markers for 3D blade ribbons
## - Drives white-hot hit-flash materials, telegraph rim highlights, and ground stencil telegraph rings
## - Layers ground-up biomechanics combat poses onto Skeleton3D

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
var _current_offsets: Dictionary = {}
var _meshes: Array[MeshInstance3D] = []
var _flash_mat: StandardMaterial3D
var _hit_flash_timer: float = 0.0
var _accent_color: Color = Color(0.76, 0.33, 1.0)

const BONE_ALIASES := {
	"hips": ["mixamorig_Hips", "Hips", "hips", "Bone"],
	"spine": ["mixamorig_Spine", "Spine", "spine", "Torso"],
	"chest": ["mixamorig_Spine2", "Spine2", "UpperChest", "Chest"],
	"head": ["mixamorig_Head", "Head", "head"],
	"l_upper_arm": ["mixamorig_LeftArm", "LeftUpperArm", "UpperArm.L"],
	"l_forearm": ["mixamorig_LeftForeArm", "LeftLowerArm", "LowerArm.L"],
	"r_upper_arm": ["mixamorig_RightArm", "RightUpperArm", "UpperArm.R"],
	"r_forearm": ["mixamorig_RightForeArm", "RightLowerArm", "LowerArm.R"],
	"r_hand": ["mixamorig_RightHand", "RightHand", "Hand.R"],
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
	_meshes.clear()
	_bone_indices.clear()
	_rest_poses.clear()
	_current_offsets.clear()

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

	_normalize_height(target_height)
	_collect_nodes(model_root)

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


## Accumulates the transform of `n` relative to `model_root` (works before the
## node enters the tree, unlike global_transform).
func _transform_to_root(n: Node) -> Transform3D:
	var xf := Transform3D.IDENTITY
	var cur: Node = n
	while cur != null and cur != model_root:
		if cur is Node3D:
			xf = (cur as Node3D).transform * xf
		cur = cur.get_parent()
	return xf


## Rescales the model so its real rendered height equals `target_height` and
## its feet sit on y = 0. Mixamo GLBs (Soldier/Xbot) store vertices in
## centimetres under an Armature node scaled 0.01, so node transforms MUST be
## included or the model gets shrunk twice (the old "invisible model" bug).
func _normalize_height(target_height: float) -> void:
	model_root.scale = Vector3.ONE
	model_root.position = Vector3.ZERO
	var has_box := false
	var bounds := AABB()
	var stack: Array[Node] = [model_root]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is MeshInstance3D and n.mesh != null:
			var box: AABB = _transform_to_root(n) * n.mesh.get_aabb()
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
	# Plant feet on the floor and centre the body over the collision capsule.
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


func _attach_weapon(scene: PackedScene, path: String, tint: Color) -> void:
	weapon_pivot = Node3D.new()
	weapon_node = scene.instantiate()

	# Align raw weapon GLB axis so blade extends cleanly forward/upward from right palm
	var blade_len := 1.35
	if path.contains("mistsplitter"):
		weapon_node.scale = Vector3.ONE * 0.88
		weapon_node.rotation_degrees = Vector3(0.0, 90.0, -90.0)
		blade_len = 1.42
	elif path.contains("katana_sasuke") or path.contains("katana_boruto"):
		weapon_node.scale = Vector3.ONE * 0.90
		weapon_node.rotation_degrees = Vector3(0.0, -90.0, 90.0)
		blade_len = 1.36
	elif path.contains("greatsword"):
		weapon_node.scale = Vector3.ONE * 0.95
		weapon_node.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
		blade_len = 1.65
	elif path.contains("halberd"):
		weapon_node.scale = Vector3.ONE * 0.92
		weapon_node.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
		blade_len = 1.95
	else:
		weapon_node.scale = Vector3.ONE * 0.88
		blade_len = 1.35

	# Size the weapon so its longest dimension matches the intended blade length
	# (source GLBs come in at arbitrary scales, e.g. mistsplitter is ~0.8 m).
	var w_len := _measure_longest_extent(weapon_node)
	if w_len > 0.0001:
		weapon_node.scale = Vector3.ONE * (blade_len * 1.08 / w_len)

	weapon_pivot.add_child(weapon_node)
	weapon_pivot.add_child(blade_hilt_marker)
	weapon_pivot.add_child(blade_tip_marker)
	blade_hilt_marker.position = Vector3(0.0, 0.08, 0.0)
	blade_tip_marker.position = Vector3(0.0, blade_len, 0.0)

	if skeleton != null and _bone_indices.has("r_hand"):
		var attach := BoneAttachment3D.new()
		attach.bone_idx = _bone_indices["r_hand"]
		skeleton.add_child(attach)
		weapon_attach = attach
		attach.add_child(weapon_pivot)
		# Mixamo armatures carry a 0.01 scale (cm units) that the bone attachment
		# inherits; cancel it so weapons keep their real-world metre size.
		var bone_xf: Transform3D = model_root.transform * _transform_to_root(skeleton) * skeleton.get_bone_global_rest(_bone_indices["r_hand"])
		var chain_scale: float = bone_xf.basis.get_scale().x
		if chain_scale > 0.00001:
			weapon_pivot.scale = Vector3.ONE / chain_scale
		_fix_weapon_world_scale.call_deferred()
	else:
		weapon_attach = Node3D.new()
		weapon_attach.position = Vector3(0.42, 1.08, 0.38)
		weapon_attach.rotation_degrees = Vector3(65.0, 0.0, 0.0)
		model_root.add_child(weapon_attach)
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


## Longest AABB axis of all meshes under `root`, in root's local space
## (ignores root's own transform).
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
		weapon_pivot.scale = Vector3.ONE / parent_scale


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
		var target_anim := "Idle"
		if not grounded:
			target_anim = "Jump" if anim_player.has_animation("Jump") else "Idle"
		elif move_speed > 5.0 and anim_player.has_animation("Run"):
			target_anim = "Run"
		elif move_speed > 0.5 and anim_player.has_animation("Walk"):
			target_anim = "Walk"
		if anim_player.has_animation(target_anim) and anim_player.current_animation != target_anim:
			anim_player.play(target_anim, 0.12)

	if skeleton == null:
		return

	var targets := _compute_pose_targets(attack_pose, attack_progress, is_guarding, is_staggered)
	var blend_rate := 32.0 if attack_pose != "" else 16.0
	var alpha := 1.0 - exp(-blend_rate * delta)

	for key in _bone_indices.keys():
		var idx: int = _bone_indices[key]
		var target_euler: Vector3 = targets.get(key, Vector3.ZERO)
		var target_q := Quaternion.from_euler(target_euler)
		var cur_q: Quaternion = _current_offsets[key]
		cur_q = cur_q.slerp(target_q, alpha)
		_current_offsets[key] = cur_q
		var rest_q: Quaternion = _rest_poses[key]
		skeleton.set_bone_pose_rotation(idx, rest_q * cur_q)


func _compute_pose_targets(pose: String, p: float, is_guarding: bool, is_staggered: bool) -> Dictionary:
	if is_staggered:
		return {
			"hips": Vector3(0.08, -0.15, 0.0),
			"spine": Vector3(0.36, 0.12, 0.0),
			"head": Vector3(-0.38, 0.22, 0.0),
			"l_upper_arm": Vector3(0.25, 0.0, 0.55),
			"r_upper_arm": Vector3(0.25, 0.0, -0.55),
		}

	if is_guarding and pose == "":
		return {
			"hips": Vector3(0.0, 0.28, 0.0),
			"spine": Vector3(0.16, -0.28, 0.0),
			"l_upper_arm": Vector3(-1.05, 0.48, 0.25),
			"l_forearm": Vector3(-1.20, 0.0, 0.0),
			"r_upper_arm": Vector3(-1.05, -0.48, -0.25),
			"r_forearm": Vector3(-1.20, 0.0, 0.0),
		}

	if pose == "":
		return {}

	var drive := sin(clampf(p, 0.0, 1.0) * PI)
	match pose:
		"cg_jab", "sword_lunge_thrust":
			return {
				"hips": Vector3(0.0, -0.35 * drive, 0.0),
				"spine": Vector3(0.24 * drive, -0.56 * drive, 0.0),
				"r_upper_arm": Vector3(-1.42 * drive, 0.12 * drive, -0.12),
				"r_forearm": Vector3(-0.12 * drive, 0.0, 0.0),
				"l_upper_arm": Vector3(-0.72, 0.42, 0.32),
			}
		"sword_draw_cut":
			var iai := lerpf(-1.35, 1.35, clampf(p * 1.45, 0.0, 1.0))
			return {
				"hips": Vector3(0.06, iai * 0.35, 0.0),
				"spine": Vector3(0.22, iai * 0.55, -0.12),
				"r_upper_arm": Vector3(-1.18, iai, -0.48),
				"r_forearm": Vector3(-0.35, 0.0, 0.0),
			}
		"cg_hook", "sword_horiz_diag":
			var sweep := lerpf(1.25, -1.25, clampf(p * 1.4, 0.0, 1.0))
			return {
				"hips": Vector3(0.0, sweep * 0.32, 0.0),
				"spine": Vector3(0.18, sweep * 0.58, 0.1),
				"r_upper_arm": Vector3(-1.15, sweep, -0.42),
				"r_forearm": Vector3(-0.48, 0.0, 0.0),
			}
		"cg_flurry", "sword_iaido_flurry":
			var rapid := sin(p * PI * 5.0)
			return {
				"hips": Vector3(0.0, rapid * 0.25, 0.0),
				"spine": Vector3(0.28, rapid * 0.42, 0.0),
				"l_upper_arm": Vector3(-1.32, rapid * 0.45, 0.18),
				"r_upper_arm": Vector3(-1.32, -rapid * 0.45, -0.18),
			}
		"cg_knee":
			return {
				"spine": Vector3(-0.20 * drive, 0.26 * drive, 0.0),
				"r_thigh": Vector3(-1.52 * drive, 0.0, 0.0),
				"l_upper_arm": Vector3(-0.65, 0.32, 0.3),
				"r_upper_arm": Vector3(-0.65, -0.32, -0.3),
			}
		"cg_spinkick", "sword_sakate_spin":
			return {
				"hips": Vector3(0.0, p * TAU, 0.0),
				"spine": Vector3(0.16, 0.42, 0.24 * drive),
				"r_thigh": Vector3(-1.38 * drive, 0.0, -0.68 * drive),
				"r_upper_arm": Vector3(-1.05 * drive, 0.65, -0.4),
			}
		"cg_palm_cannon", "sword_guard_breaker":
			var smash := lerpf(-1.45, 0.65, clampf(p * 1.35, 0.0, 1.0))
			return {
				"hips": Vector3(0.12 * drive, -0.32 * drive, 0.0),
				"spine": Vector3(0.38 * drive, -0.52 * drive, 0.0),
				"r_upper_arm": Vector3(smash - 0.85, 0.0, -0.12),
				"l_upper_arm": Vector3(-1.18 * drive, 0.36, 0.15),
			}
		"cg_ground_slam":
			return {
				"spine": Vector3(0.50 * drive, 0.0, 0.0),
				"l_upper_arm": Vector3(-1.60 * drive, 0.22, 0.2),
				"r_upper_arm": Vector3(-1.60 * drive, -0.22, -0.2),
			}
	return {}
