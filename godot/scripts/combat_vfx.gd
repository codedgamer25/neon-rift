extends Node3D

## Next-Gen Godot 4 Kinetic Combat VFX:
## - Dual Real-Time 3D Bone-Swept Katana Blade Ribbons (ImmediateMesh + blade_trail.gdshader)
## - Hologram Afterimage Dash/Weave Ghosts
## - Anime Space-Cut Slash Lines (Pierce-Through & Overdrive)
## - GPUParticles3D Metallic Sparks, Ground Dust Puffs & Barrel Fireballs
## - Oriented 3D Shock-Rings, 4-Point Specular Cross-Flashes & RigidBody3D Dropped Weapons with Pickup Beacons

const MAX_TRAIL_SAMPLES: int = 16
const TRAIL_MAX_AGE: float = 0.14

var _spark_mat: ParticleProcessMaterial
var _spark_mesh: BoxMesh
var _dust_mat: ParticleProcessMaterial
var _dust_mesh: SphereMesh
var _ring_mesh: TorusMesh
var _flash_mesh: QuadMesh
var _afterimage_mesh: CapsuleMesh
var _cut_line_mesh: BoxMesh

var _blade_channels: Dictionary = {}


func _ready() -> void:
	# 1. High-velocity metallic spark needles
	_spark_mat = ParticleProcessMaterial.new()
	_spark_mat.direction = Vector3(0, 1, 0)
	_spark_mat.spread = 78.0
	_spark_mat.initial_velocity_min = 8.0
	_spark_mat.initial_velocity_max = 18.5
	_spark_mat.gravity = Vector3(0, -20.0, 0)
	_spark_mat.particle_flag_align_y = true
	_spark_mat.scale_min = 0.65
	_spark_mat.scale_max = 1.45

	_spark_mesh = BoxMesh.new()
	_spark_mesh.size = Vector3(0.028, 0.28, 0.028)
	var sm := StandardMaterial3D.new()
	sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sm.vertex_color_use_as_albedo = true
	sm.albedo_color = Color(1.0, 1.0, 1.0)
	_spark_mesh.material = sm

	# 2. Matte ground dust puffs
	_dust_mat = ParticleProcessMaterial.new()
	_dust_mat.direction = Vector3(0, 0.45, 0)
	_dust_mat.spread = 82.0
	_dust_mat.initial_velocity_min = 2.0
	_dust_mat.initial_velocity_max = 5.5
	_dust_mat.gravity = Vector3(0, -2.5, 0)
	_dust_mat.damping_min = 4.0
	_dust_mat.damping_max = 7.0
	_dust_mat.scale_min = 0.7
	_dust_mat.scale_max = 1.5

	_dust_mesh = SphereMesh.new()
	_dust_mesh.radius = 0.16
	_dust_mesh.height = 0.28
	_dust_mesh.radial_segments = 8
	_dust_mesh.rings = 4
	var dm := StandardMaterial3D.new()
	dm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	dm.albedo_color = Color(0.76, 0.82, 0.90, 0.34)
	dm.roughness = 0.95
	_dust_mesh.material = dm

	# 3. Shared shock-ring, cross-flash, afterimage & cut-line primitives
	_ring_mesh = TorusMesh.new()
	_ring_mesh.inner_radius = 0.90
	_ring_mesh.outer_radius = 1.0
	_ring_mesh.rings = 32
	_ring_mesh.ring_segments = 8

	_flash_mesh = QuadMesh.new()
	_flash_mesh.size = Vector2(1.5, 0.14)

	_afterimage_mesh = CapsuleMesh.new()
	_afterimage_mesh.radius = 0.34
	_afterimage_mesh.height = 1.78

	_cut_line_mesh = BoxMesh.new()
	_cut_line_mesh.size = Vector3(0.035, 0.035, 4.6)

	# 4. Dual 3D Blade Trail Ribbon Channels
	var trail_shader: Shader = load("res://shaders/blade_trail.gdshader")
	for key in ["player", "rival"]:
		var im := ImmediateMesh.new()
		var mi := MeshInstance3D.new()
		mi.mesh = im
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var smat := ShaderMaterial.new()
		smat.shader = trail_shader
		mi.material_override = smat
		add_child(mi)
		_blade_channels[key] = {"samples": [], "mesh": im, "instance": mi}


func clear_all() -> void:
	for key in _blade_channels.keys():
		_blade_channels[key]["samples"].clear()
		var im: ImmediateMesh = _blade_channels[key]["mesh"]
		im.clear_surfaces()


func sample_blade_trail(channel_key: String, hilt: Vector3, tip: Vector3, active: bool, color: Color, delta: float) -> void:
	if not _blade_channels.has(channel_key):
		return
	var ch: Dictionary = _blade_channels[channel_key]
	var samples: Array = ch["samples"]

	for i in range(samples.size() - 1, -1, -1):
		samples[i]["age"] += delta
		if samples[i]["age"] >= TRAIL_MAX_AGE:
			samples.remove_at(i)

	if active:
		var inner_hilt := hilt.lerp(tip, 0.18)
		samples.push_front({"h": inner_hilt, "t": tip, "age": 0.0, "col": color})
		var max_s := mini(MAX_TRAIL_SAMPLES, GraphicsSettings.trail_samples())
		while samples.size() > max_s:
			samples.pop_back()

	var im: ImmediateMesh = ch["mesh"]
	im.clear_surfaces()
	if samples.size() < 2:
		return

	im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	var count := samples.size()
	for i in range(count):
		var s: Dictionary = samples[i]
		var u := float(i) / float(maxi(1, count - 1))
		var c: Color = s["col"]
		im.surface_set_color(Color(c.r, c.g, c.b, 0.88))
		im.surface_set_uv(Vector2(u, 0.0))
		im.surface_add_vertex(s["h"])
		im.surface_set_color(Color(c.r, c.g, c.b, 0.96))
		im.surface_set_uv(Vector2(u, 1.0))
		im.surface_add_vertex(s["t"])
	im.surface_end()


func emit_impact(pos: Vector3, normal: Vector3, color: Color, scale_mul: float = 1.0, spark_count: int = 18) -> void:
	_spawn_sparks(pos, color, spark_count)
	_spawn_shock_ring(pos, normal, color, 0.24 * scale_mul, 1.65 * scale_mul, 0.17)
	if scale_mul >= 1.15:
		_spawn_shock_ring(pos, normal, Color.WHITE, 0.14 * scale_mul, 0.95 * scale_mul, 0.12)
	_spawn_cross_flash(pos, color, 0.95 * scale_mul, 0.12)


func emit_blade_clash(pos: Vector3, normal: Vector3) -> void:
	_spawn_sparks(pos, Color(1.0, 0.90, 0.32), 36)
	_spawn_shock_ring(pos, normal, Color(1.0, 0.86, 0.25), 0.30, 2.5, 0.22)
	_spawn_shock_ring(pos, Vector3.UP, Color(0.25, 0.95, 1.0), 0.25, 2.1, 0.18)
	_spawn_cross_flash(pos, Color(1.0, 0.95, 0.55), 1.65, 0.16)
	spawn_cut_lines(pos, Color(1.0, 0.92, 0.45), 3)


func emit_wall_bounce(pos: Vector3, normal: Vector3) -> void:
	_spawn_sparks(pos, Color(1.0, 0.72, 0.25), 30)
	emit_dust(Vector3(pos.x, 0.1, pos.z), 10)
	_spawn_shock_ring(pos + normal * 0.1, normal, Color(1.0, 0.82, 0.35), 0.35, 2.45, 0.23)
	_spawn_shock_ring(pos + normal * 0.14, normal, Color.WHITE, 0.20, 1.50, 0.15)
	_spawn_cross_flash(pos + normal * 0.1, Color(1.0, 0.65, 0.2), 1.55, 0.16)


func emit_shockwave(pos: Vector3, color: Color, radius: float = 3.8) -> void:
	_spawn_sparks(pos + Vector3(0, 0.35, 0), color, 32)
	emit_dust(pos, 14)
	_spawn_shock_ring(pos + Vector3(0, 0.08, 0), Vector3.UP, color, 0.45, radius, 0.26)
	_spawn_shock_ring(pos + Vector3(0, 0.14, 0), Vector3.UP, Color.WHITE, 0.25, radius * 0.68, 0.18)


func emit_barrel_explosion(pos: Vector3) -> void:
	_spawn_sparks(pos + Vector3(0, 0.7, 0), Color(1.0, 0.48, 0.12), 44)
	emit_dust(pos, 18)
	_spawn_shock_ring(pos + Vector3(0, 0.15, 0), Vector3.UP, Color(1.0, 0.42, 0.10), 0.5, 5.2, 0.32)
	_spawn_shock_ring(pos + Vector3(0, 0.6, 0), Vector3.FORWARD, Color(1.0, 0.85, 0.28), 0.35, 3.8, 0.24)
	_spawn_cross_flash(pos + Vector3(0, 0.9, 0), Color(1.0, 0.55, 0.15), 2.2, 0.22)


var _active_bursts: int = 0


func emit_dust(pos: Vector3, count: int = 6) -> void:
	if _active_bursts >= GraphicsSettings.max_active_vfx():
		return
	_active_bursts += 1
	var p := GPUParticles3D.new()
	p.position = pos + Vector3(0, 0.08, 0)
	p.amount = maxi(3, int(count * GraphicsSettings.particle_mul()))
	p.lifetime = 0.36
	p.one_shot = true
	p.explosiveness = 0.95
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	p.process_material = _dust_mat
	p.draw_pass_1 = _dust_mesh
	add_child(p)
	p.emitting = true
	get_tree().create_timer(0.55).timeout.connect(func():
		_active_bursts = maxi(0, _active_bursts - 1)
		if is_instance_valid(p):
			p.queue_free()
	)


func spawn_afterimage(pos: Vector3, yaw: float, color: Color) -> void:
	var mi := MeshInstance3D.new()
	mi.mesh = _afterimage_mesh
	mi.position = pos + Vector3(0, 0.92, 0)
	mi.rotation.y = yaw
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.albedo_color = Color(color.r, color.g, color.b, 0.44)
	mi.material_override = mat
	add_child(mi)

	var tw := create_tween().set_parallel(true)
	tw.tween_property(mi, "scale", Vector3(1.12, 1.04, 1.12), 0.22)
	tw.tween_property(mat, "albedo_color:a", 0.0, 0.22)
	tw.chain().tween_callback(mi.queue_free)


func spawn_cut_lines(center: Vector3, color: Color, count: int = 4) -> void:
	for i in range(count):
		var mi := MeshInstance3D.new()
		mi.mesh = _cut_line_mesh
		mi.position = center + Vector3(randf_range(-0.6, 0.6), randf_range(-0.3, 0.5), randf_range(-0.6, 0.6))
		mi.rotation = Vector3(randf_range(-0.8, 0.8), randf_range(0, TAU), randf_range(-0.8, 0.8))
		var mat := StandardMaterial3D.new()
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		mat.albedo_color = Color(1.0, 1.0, 1.0, 0.95)
		mat.emission_enabled = true
		mat.emission = color
		mat.emission_energy_multiplier = 3.2
		mi.material_override = mat
		add_child(mi)

		var tw := create_tween().set_parallel(true)
		tw.tween_property(mi, "scale", Vector3(0.1, 0.1, 1.45), 0.20)
		tw.tween_property(mat, "albedo_color:a", 0.0, 0.20)
		tw.chain().tween_callback(mi.queue_free)


func spawn_dropped_weapon(pos: Vector3, impulse: Vector3, weapon_scene: PackedScene, owner_tag: String = "player", beacon_color: Color = Color(0.22, 0.97, 1.0)) -> RigidBody3D:
	var body := RigidBody3D.new()
	body.position = pos + Vector3(0, 1.15, 0)
	body.mass = 1.6
	body.set_meta("owner_tag", owner_tag)
	var phys := PhysicsMaterial.new()
	phys.bounce = 0.46
	phys.friction = 0.68
	body.physics_material_override = phys

	var col := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(0.18, 1.15, 0.18)
	col.shape = box
	body.add_child(col)

	if weapon_scene != null:
		var inst := weapon_scene.instantiate()
		inst.scale = Vector3.ONE * 0.85
		body.add_child(inst)

	# Glowing pickup beacon beam
	var beam := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.04
	cyl.bottom_radius = 0.14
	cyl.height = 2.6
	var bmat := StandardMaterial3D.new()
	bmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	bmat.albedo_color = Color(beacon_color.r, beacon_color.g, beacon_color.b, 0.45)
	cyl.material = bmat
	beam.mesh = cyl
	beam.position.y = 1.0
	body.add_child(beam)

	add_child(body)
	body.apply_central_impulse(impulse + Vector3(0, 5.8, 0))
	body.apply_torque_impulse(Vector3(randf_range(-9, 9), randf_range(-12, 12), randf_range(-9, 9)))
	return body


func _spawn_sparks(pos: Vector3, color: Color, count: int) -> void:
	if _active_bursts >= GraphicsSettings.max_active_vfx():
		return
	_active_bursts += 1
	var p := GPUParticles3D.new()
	p.position = pos
	p.amount = maxi(4, int(count * GraphicsSettings.particle_mul()))
	p.lifetime = 0.25
	p.one_shot = true
	p.explosiveness = 1.0
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	p.process_material = _get_tinted_spark_mat(color)
	p.draw_pass_1 = _spark_mesh
	add_child(p)
	p.emitting = true
	get_tree().create_timer(0.42).timeout.connect(func():
		_active_bursts = maxi(0, _active_bursts - 1)
		if is_instance_valid(p):
			p.queue_free()
	)


func _spawn_shock_ring(pos: Vector3, normal: Vector3, color: Color, start_scale: float, end_scale: float, life: float) -> void:
	var mesh_inst := MeshInstance3D.new()
	mesh_inst.mesh = _ring_mesh
	mesh_inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.albedo_color = Color(color.r, color.g, color.b, 0.9)
	mat.emission_enabled = true
	mat.emission = color
	mat.emission_energy_multiplier = 2.8
	mesh_inst.material_override = mat
	mesh_inst.position = pos

	var n := normal.normalized()
	if n.length_squared() > 0.01:
		if absf(n.dot(Vector3.UP)) > 0.99:
			mesh_inst.rotation = Vector3.ZERO
		else:
			mesh_inst.look_at_from_position(pos, pos + n, Vector3.UP)
			mesh_inst.rotate_object_local(Vector3.RIGHT, PI * 0.5)

	mesh_inst.scale = Vector3.ONE * start_scale
	add_child(mesh_inst)

	var tw := create_tween().set_parallel(true)
	tw.tween_property(mesh_inst, "scale", Vector3.ONE * end_scale, life).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
	tw.tween_property(mat, "albedo_color:a", 0.0, life)
	tw.chain().tween_callback(mesh_inst.queue_free)


func _spawn_cross_flash(pos: Vector3, color: Color, base_scale: float, life: float) -> void:
	var root := Node3D.new()
	root.position = pos
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.albedo_color = Color(1.0, 1.0, 1.0, 0.96)
	mat.emission_enabled = true
	mat.emission = color
	mat.emission_energy_multiplier = 3.6

	var h := MeshInstance3D.new()
	h.mesh = _flash_mesh
	h.material_override = mat
	root.add_child(h)

	var v := MeshInstance3D.new()
	v.mesh = _flash_mesh
	v.material_override = mat
	v.rotation.z = PI * 0.5
	v.scale = Vector3(0.82, 0.85, 1.0)
	root.add_child(v)

	root.scale = Vector3.ONE * (base_scale * 0.55)
	add_child(root)

	var tw := create_tween().set_parallel(true)
	tw.tween_property(root, "scale", Vector3.ONE * (base_scale * 1.28), life * 0.42).set_ease(Tween.EASE_OUT)
	tw.tween_property(mat, "albedo_color:a", 0.0, life)
	tw.chain().tween_callback(root.queue_free)


var _tinted_spark_cache: Dictionary = {}


## Returns a cached copy of the spark process material tinted to `color`
## (HDR-boosted so sparks still bloom). Cached by colour to avoid per-hit allocs.
func _get_tinted_spark_mat(color: Color) -> ParticleProcessMaterial:
	var key := color.to_html(false)
	if _tinted_spark_cache.has(key):
		return _tinted_spark_cache[key]
	var m := _spark_mat.duplicate() as ParticleProcessMaterial
	m.color = Color(color.r * 2.6, color.g * 2.6, color.b * 2.6, 1.0)
	_tinted_spark_cache[key] = m
	return m
