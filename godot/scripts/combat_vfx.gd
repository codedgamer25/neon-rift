extends Node3D

## Combat Gods / ZZZ Sakuga Kinetic Combat VFX Engine (Godot 4.3)
## Pre-warmed zero-allocation VFX pools tuned for both PC (60–240 FPS) and Android Mobile (60 FPS):
## - Dual Real-Time 3D Sumi-Ink Bordered Katana Blade Ribbons (blade_trail.gdshader)
## - 3D Inked Crescent Slash Arcs with Ben-Day Halftones & RGB Chromatic Fringe (slash_crescent.gdshader)
## - Billboard Asymmetric 4-Point Comic Cross-Star Impacts (impact_star.gdshader)
## - Stencil-Segmented 4-Quadrant Shockwave Rings with Tech Ticks (shockwave_ring.gdshader)
## - Calligraphic Pitch-Ink Core Space-Cut Tears (space_cut.gdshader)
## - Snapping Gold/Crimson Anime Parry Telegraph Crosshair Glints (telegraph_glint.gdshader)
## - Vital-View Multi-Ribbon Chromatic Speed-Chevron Dash Wakes (speed_chevron.gdshader)
## - Jagged 3D Electric Lightning Arcs with HDR Core & Ink Edge (lightning_arc.gdshader)
## - Single-Draw-Call MultiMesh Comic Poly-Shards, Sumi-Ink Flecks & Cross-Ticks (comic_shard.gdshader)
## - Metallic Spark Needles, Ground Dust Puffs & RigidBody3D Dropped Weapons with Pickup Beacons

const MAX_TRAIL_SAMPLES: int = 18
const TRAIL_MAX_AGE: float = 0.17

var _max_slashes: int = 12
var _max_rings: int = 16
var _max_impacts: int = 14
var _max_telegraphs: int = 6
var _max_cutlines: int = 14
var _max_afterimages: int = 8
var _max_lightning: int = 14
var _max_shards: int = 96
const LIGHTNING_SEGMENTS: int = 9

var _elapsed: float = 0.0
var _active_bursts: int = 0
var _tinted_spark_cache: Dictionary = {}

# Shared geometry resources
var _crescent_mesh: ArrayMesh
var _quad_mesh: QuadMesh
var _unit_quad_mesh: QuadMesh
var _chevron_wake_mesh: ArrayMesh
var _spark_mat: ParticleProcessMaterial
var _spark_mesh: QuadMesh
var _dust_mat: ParticleProcessMaterial
var _dust_mesh: QuadMesh

# Hand-authored VFX drawings (Blender frame-by-frame flipbooks, see art/vfx/author_vfx_blender.py)
const SLASH_FRAMES: float = 8.0
var _tex_slash: Texture2D
var _tex_impact: Texture2D
var _tex_ring: Texture2D
var _tex_halo: Texture2D
var _tex_dust: Texture2D
var _tex_spark: Texture2D
var _tex_trail: Texture2D

# Pooled effect channels
var _blade_channels: Dictionary = {}
var _slashes: Array[Dictionary] = []
var _slash_cursor: int = 0
var _rings: Array[Dictionary] = []
var _ring_cursor: int = 0
var _impacts: Array[Dictionary] = []
var _impact_cursor: int = 0
var _telegraphs: Array[Dictionary] = []
var _telegraph_cursor: int = 0
var _cutlines: Array[Dictionary] = []
var _cutline_cursor: int = 0
var _afterimages: Array[Dictionary] = []
var _afterimage_cursor: int = 0
var _lightning: Array[Dictionary] = []
var _lightning_cursor: int = 0

# Single-draw-call MultiMesh for Comic Poly-Shards, Ink Flecks & Cross-Ticks
var _shard_mmi: MultiMeshInstance3D
var _shard_mm: MultiMesh
var _shards: Array[Dictionary] = []
var _shard_cursor: int = 0
var _shards_dirty: bool = false


func _ready() -> void:
	if GraphicsSettings.is_mobile:
		_max_slashes = 7
		_max_rings = 10
		_max_impacts = 9
		_max_telegraphs = 4
		_max_cutlines = 8
		_max_afterimages = 5
		_max_lightning = 8
		_max_shards = 48

	_load_vfx_textures()
	_build_shared_meshes()
	_build_particle_materials()
	_build_blade_trails()
	_build_pools()
	_build_shard_multimesh()
	call_deferred("warm_up_shaders")


func _load_vfx_textures() -> void:
	_tex_slash = load("res://assets/vfx/slash_swoosh.png") as Texture2D
	_tex_impact = load("res://assets/vfx/impact_star.png") as Texture2D
	_tex_ring = load("res://assets/vfx/shock_ring.png") as Texture2D
	_tex_halo = load("res://assets/vfx/halo_glint.png") as Texture2D
	_tex_dust = load("res://assets/vfx/dust_puff.png") as Texture2D
	_tex_spark = load("res://assets/vfx/spark_streak.png") as Texture2D
	_tex_trail = load("res://assets/vfx/trail_streak.png") as Texture2D


func _build_shared_meshes() -> void:
	var segs := 24 if GraphicsSettings.is_mobile else 40
	_crescent_mesh = _build_crescent_mesh(0.92, 2.74, PI * 1.32, segs)

	_quad_mesh = QuadMesh.new()
	_quad_mesh.size = Vector2(2.0, 2.0)

	_unit_quad_mesh = QuadMesh.new()
	_unit_quad_mesh.size = Vector2(1.0, 1.0)

	_chevron_wake_mesh = _build_chevron_wake_mesh()


func _build_crescent_mesh(inner_r: float, outer_r: float, arc_span: float, segments: int) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var verts: PackedVector3Array = []
	var uvs: PackedVector2Array = []
	var start_ang := -arc_span * 0.5

	for i in range(segments + 1):
		var u := float(i) / float(segments)
		var angle := start_ang + u * arc_span
		var taper := pow(maxf(sin(u * PI), 0.0), 0.55)
		var r_out := inner_r + (outer_r - inner_r) * (0.26 + 0.74 * taper)
		var r_in := maxf(0.45, r_out - (outer_r - inner_r) * (0.06 + 0.94 * taper))
		var y_lift := sin(u * PI) * 0.22 - sin(u * PI * 2.0) * 0.06
		var sin_a := sin(angle)
		var cos_a := cos(angle)

		verts.append(Vector3(sin_a * r_in, -y_lift * 0.25, cos_a * r_in))
		uvs.append(Vector2(u, 0.0))
		verts.append(Vector3(sin_a * r_out, y_lift, cos_a * r_out))
		uvs.append(Vector2(u, 1.0))

	for i in range(segments):
		var a := i * 2
		var b := a + 1
		var c := a + 2
		var d := a + 3
		for idx in [a, c, b, b, c, d]:
			st.set_uv(uvs[idx])
			st.add_vertex(verts[idx])

	st.generate_normals()
	return st.commit()


func _build_chevron_wake_mesh() -> ArrayMesh:
	# 3 sleek aerodynamic Genshin wind-slip dash ribbons trailing cleanly behind the body
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var streaks := [
		[Vector3(-0.24, 1.18, -0.55), 1.45, 0.075, 0.16],
		[Vector3(0.24, 1.06, -0.52), 1.40, 0.070, -0.16],
		[Vector3(0.0, 0.62, -0.62), 1.65, 0.085, PI * 0.5],
	]

	for item in streaks:
		var offset: Vector3 = item[0]
		var length: float = item[1]
		var height: float = item[2]
		var rot_z: float = item[3]

		var basis := Basis.from_euler(Vector3(0.0, -PI * 0.5, rot_z))
		var hl := length * 0.5
		var hh := height * 0.5
		var p0 := offset + basis * Vector3(-hl, -hh, 0.0)
		var p1 := offset + basis * Vector3(hl, -hh, 0.0)
		var p2 := offset + basis * Vector3(hl, hh, 0.0)
		var p3 := offset + basis * Vector3(-hl, hh, 0.0)

		st.set_uv(Vector2(0.0, 0.0)); st.add_vertex(p0)
		st.set_uv(Vector2(1.0, 0.0)); st.add_vertex(p1)
		st.set_uv(Vector2(1.0, 1.0)); st.add_vertex(p2)

		st.set_uv(Vector2(0.0, 0.0)); st.add_vertex(p0)
		st.set_uv(Vector2(1.0, 1.0)); st.add_vertex(p2)
		st.set_uv(Vector2(0.0, 1.0)); st.add_vertex(p3)

	st.generate_normals()
	return st.commit()


func _build_particle_materials() -> void:
	# 1. Hand-painted spark needles (Blender spark_streak.png), velocity-aligned camera-facing quads
	_spark_mat = ParticleProcessMaterial.new()
	_spark_mat.direction = Vector3(0, 0.8, 0)
	_spark_mat.spread = 72.0
	_spark_mat.initial_velocity_min = 6.5
	_spark_mat.initial_velocity_max = 15.0
	_spark_mat.gravity = Vector3(0, -18.0, 0)
	_spark_mat.particle_flag_align_y = true
	_spark_mat.scale_min = 0.55
	_spark_mat.scale_max = 1.15

	_spark_mesh = QuadMesh.new()
	_spark_mesh.size = Vector2(0.07, 0.34)
	var sm := ShaderMaterial.new()
	sm.shader = load("res://shaders/spark_streak.gdshader")
	if _tex_spark != null:
		sm.set_shader_parameter("u_streak", _tex_spark)
	_spark_mesh.material = sm

	# 2. Cel-painted ground dust puffs (Blender dust_puff.png flipbook, 8 drawings over the particle life)
	_dust_mat = ParticleProcessMaterial.new()
	_dust_mat.direction = Vector3(0, 0.45, 0)
	_dust_mat.spread = 82.0
	_dust_mat.initial_velocity_min = 1.6
	_dust_mat.initial_velocity_max = 4.4
	_dust_mat.gravity = Vector3(0, -1.2, 0)
	_dust_mat.damping_min = 4.0
	_dust_mat.damping_max = 7.0
	_dust_mat.scale_min = 0.55
	_dust_mat.scale_max = 1.0
	_dust_mat.angle_min = -180.0
	_dust_mat.angle_max = 180.0

	_dust_mesh = QuadMesh.new()
	_dust_mesh.size = Vector2(0.62, 0.62)
	var dm := ShaderMaterial.new()
	dm.shader = load("res://shaders/dust_puff.gdshader")
	if _tex_dust != null:
		dm.set_shader_parameter("u_flipbook", _tex_dust)
	_dust_mesh.material = dm


func _build_blade_trails() -> void:
	var trail_shader: Shader = load("res://shaders/blade_trail.gdshader")
	for key in ["player", "rival"]:
		var im := ImmediateMesh.new()
		var mi := MeshInstance3D.new()
		mi.mesh = im
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var smat := ShaderMaterial.new()
		smat.shader = trail_shader
		if _tex_trail != null:
			smat.set_shader_parameter("u_streak", _tex_trail)
		mi.material_override = smat
		add_child(mi)
		_blade_channels[key] = {"samples": [], "mesh": im, "instance": mi}


func _build_pools() -> void:
	var slash_sh: Shader = load("res://shaders/slash_crescent.gdshader")
	for _i in range(_max_slashes):
		var mi := MeshInstance3D.new()
		mi.mesh = _crescent_mesh
		mi.rotation_order = EULER_ORDER_YXZ
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		var mat := ShaderMaterial.new()
		mat.shader = slash_sh
		if _tex_slash != null:
			mat.set_shader_parameter("u_flipbook", _tex_slash)
		mat.set_shader_parameter("u_frame", 0.0)
		mi.material_override = mat
		add_child(mi)
		_slashes.append({
			"mesh": mi, "mat": mat, "active": false,
			"age": 0.0, "life": 0.22, "base_scale": 1.15,
			"spin_speed": 6.0, "reverse": false,
		})

	var ring_sh: Shader = load("res://shaders/shockwave_ring.gdshader")
	for _i in range(_max_rings):
		var mi := MeshInstance3D.new()
		mi.mesh = _quad_mesh
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		var mat := ShaderMaterial.new()
		mat.shader = ring_sh
		if _tex_ring != null:
			mat.set_shader_parameter("u_flipbook", _tex_ring)
		mi.material_override = mat
		add_child(mi)
		_rings.append({
			"mesh": mi, "mat": mat, "active": false,
			"age": 0.0, "life": 0.24, "start_scale": 0.3, "end_scale": 2.4,
		})

	var impact_sh: Shader = load("res://shaders/impact_star.gdshader")
	for _i in range(_max_impacts):
		var mi := MeshInstance3D.new()
		mi.mesh = _quad_mesh
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		var mat := ShaderMaterial.new()
		mat.shader = impact_sh
		if _tex_impact != null:
			mat.set_shader_parameter("u_flipbook", _tex_impact)
		mi.material_override = mat
		add_child(mi)
		_impacts.append({
			"mesh": mi, "mat": mat, "active": false,
			"age": 0.0, "life": 0.17, "base_scale": 1.2,
		})

	var tele_sh: Shader = load("res://shaders/telegraph_glint.gdshader")
	for _i in range(_max_telegraphs):
		var mi := MeshInstance3D.new()
		mi.mesh = _quad_mesh
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		var mat := ShaderMaterial.new()
		mat.shader = tele_sh
		if _tex_halo != null:
			mat.set_shader_parameter("u_flipbook", _tex_halo)
		mi.material_override = mat
		add_child(mi)
		_telegraphs.append({
			"mesh": mi, "mat": mat, "active": false,
			"age": 0.0, "life": 0.36, "base_scale": 1.35,
			"follow_node": null, "follow_offset": Vector3(0, 1.45, 0),
		})

	var cut_sh: Shader = load("res://shaders/space_cut.gdshader")
	for _i in range(_max_cutlines):
		var mi := MeshInstance3D.new()
		mi.mesh = _unit_quad_mesh
		mi.rotation_order = EULER_ORDER_YXZ
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		var mat := ShaderMaterial.new()
		mat.shader = cut_sh
		mi.material_override = mat
		add_child(mi)
		_cutlines.append({
			"mesh": mi, "mat": mat, "active": false,
			"age": 0.0, "life": 0.24, "base_len": 5.2, "base_w": 0.44,
		})

	var chev_sh: Shader = load("res://shaders/speed_chevron.gdshader")
	for _i in range(_max_afterimages):
		var mi := MeshInstance3D.new()
		mi.mesh = _chevron_wake_mesh
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		var mat := ShaderMaterial.new()
		mat.shader = chev_sh
		mi.material_override = mat
		add_child(mi)
		_afterimages.append({
			"mesh": mi, "mat": mat, "active": false,
			"age": 0.0, "life": 0.24,
		})

	var bolt_sh: Shader = load("res://shaders/lightning_arc.gdshader")
	for _i in range(_max_lightning):
		var im := ImmediateMesh.new()
		var mi := MeshInstance3D.new()
		mi.mesh = im
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		var mat := ShaderMaterial.new()
		mat.shader = bolt_sh
		mi.material_override = mat
		add_child(mi)
		_lightning.append({
			"mesh": mi, "im": im, "mat": mat, "active": false,
			"age": 0.0, "life": 0.19, "jitter_timer": 0.0,
			"start": Vector3.ZERO, "end": Vector3.UP,
			"width": 0.09, "jaggedness": 0.34,
		})


func _build_shard_multimesh() -> void:
	_shard_mm = MultiMesh.new()
	_shard_mm.transform_format = MultiMesh.TRANSFORM_3D
	_shard_mm.use_colors = true
	_shard_mm.use_custom_data = true
	_shard_mm.instance_count = _max_shards

	var q := QuadMesh.new()
	q.size = Vector2(0.14, 0.14)
	_shard_mm.mesh = q

	_shard_mmi = MultiMeshInstance3D.new()
	_shard_mmi.multimesh = _shard_mm
	_shard_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_shard_mmi.extra_cull_margin = 32.0
	var sh_mat := ShaderMaterial.new()
	sh_mat.shader = load("res://shaders/comic_shard.gdshader")
	_shard_mmi.material_override = sh_mat
	add_child(_shard_mmi)

	var hidden_xf := Transform3D(Basis.from_scale(Vector3.ONE * 0.0001), Vector3(0, -999, 0))
	for i in range(_max_shards):
		_shard_mm.set_instance_transform(i, hidden_xf)
		_shard_mm.set_instance_color(i, Color(1, 1, 1, 0))
		_shard_mm.set_instance_custom_data(i, Color(0, 0, 0, 0))
		_shards.append({
			"active": false, "shape": 0,
			"pos": Vector3(0, -999, 0), "vel": Vector3.ZERO,
			"rot": Vector3.ZERO, "vrot": Vector3.ZERO,
			"age": 0.0, "life": 0.5, "scale": 1.0,
			"gravity": 5.0, "col": Color.WHITE,
		})


func clear_all() -> void:
	for key in _blade_channels.keys():
		_blade_channels[key]["samples"].clear()
		var im: ImmediateMesh = _blade_channels[key]["mesh"]
		im.clear_surfaces()

	for pool in [_slashes, _rings, _impacts, _telegraphs, _cutlines, _afterimages]:
		for slot in pool:
			slot["active"] = false
			slot["mesh"].visible = false

	for bolt in _lightning:
		bolt["active"] = false
		bolt["mesh"].visible = false
		bolt["im"].clear_surfaces()

	var hidden_xf := Transform3D(Basis.from_scale(Vector3.ONE * 0.0001), Vector3(0, -999, 0))
	for i in range(_shards.size()):
		_shards[i]["active"] = false
		_shard_mm.set_instance_transform(i, hidden_xf)
		_shard_mm.set_instance_color(i, Color(1, 1, 1, 0))


func warm_up_shaders() -> void:
	if RenderingServer.get_rendering_device() == null and DisplayServer.get_name() == "headless":
		return
	var touched: Array[MeshInstance3D] = []
	for pool in [_slashes, _rings, _impacts, _telegraphs, _cutlines, _afterimages]:
		if not pool.is_empty():
			var slot: Dictionary = pool[0]
			if not slot["active"]:
				var mi: MeshInstance3D = slot["mesh"]
				mi.global_position = Vector3(0.0, -50.0, 0.0)
				mi.scale = Vector3.ONE * 0.001
				mi.visible = true
				touched.append(mi)
	if not touched.is_empty() and is_inside_tree():
		get_tree().process_frame.connect(func():
			for mi in touched:
				if is_instance_valid(mi):
					mi.visible = false
					mi.scale = Vector3.ONE
		, CONNECT_ONE_SHOT)


func _process(delta: float) -> void:
	var dt := minf(delta, 0.05)
	_elapsed += dt

	# 1. 3D Inked Crescent Slashes
	for s in _slashes:
		if not s["active"]:
			continue
		s["age"] += dt
		if s["age"] >= s["life"]:
			s["active"] = false
			s["mesh"].visible = false
			continue
		var p: float = clampf(s["age"] / s["life"], 0.0, 1.0)
		var sweep_ease: float = 1.0 - pow(1.0 - minf(1.0, p * 1.65), 3.0)
		var mat: ShaderMaterial = s["mat"]
		mat.set_shader_parameter("u_time", _elapsed)
		mat.set_shader_parameter("u_progress", lerpf(0.28, 1.36, sweep_ease))
		mat.set_shader_parameter("u_dissolve", lerpf(-0.22, 1.08, pow(p, 1.1)))
		mat.set_shader_parameter("u_frame", floor(clampf(p, 0.0, 0.9999) * SLASH_FRAMES))
		var mi: MeshInstance3D = s["mesh"]
		mi.rotation.y += float(s["spin_speed"]) * 0.35 * dt
		mi.scale = Vector3.ONE * (float(s["base_scale"]) * (0.90 + sweep_ease * 0.28))

	# 2. Stencil-Segmented Graphic Shockwave Rings
	for r in _rings:
		if not r["active"]:
			continue
		r["age"] += dt
		if r["age"] >= r["life"]:
			r["active"] = false
			r["mesh"].visible = false
			continue
		var p: float = clampf(r["age"] / r["life"], 0.0, 1.0)
		var eased: float = 1.0 - pow(1.0 - p, 2.4)
		var sc: float = lerpf(float(r["start_scale"]), float(r["end_scale"]), eased)
		r["mesh"].scale = Vector3.ONE * sc
		var mat: ShaderMaterial = r["mat"]
		mat.set_shader_parameter("u_time", _elapsed)
		mat.set_shader_parameter("u_progress", p)

	# 3. Billboard Asymmetric 4-Point Comic Impact Cross-Stars
	for imp in _impacts:
		if not imp["active"]:
			continue
		imp["age"] += dt
		if imp["age"] >= imp["life"]:
			imp["active"] = false
			imp["mesh"].visible = false
			continue
		var p: float = clampf(imp["age"] / imp["life"], 0.0, 1.0)
		imp["mat"].set_shader_parameter("u_progress", p)
		var pop: float = (0.82 + (p / 0.20) * 0.48) if p < 0.20 else (1.30 - (p - 0.20) * 0.38)
		imp["mesh"].scale = Vector3.ONE * (float(imp["base_scale"]) * pop)

	# 4. Gold / Crimson Parry Telegraph Crosshair Glints
	for gl in _telegraphs:
		if not gl["active"]:
			continue
		gl["age"] += dt
		if gl["age"] >= gl["life"]:
			gl["active"] = false
			gl["mesh"].visible = false
			gl["follow_node"] = null
			continue
		var p: float = clampf(gl["age"] / gl["life"], 0.0, 1.0)
		gl["mat"].set_shader_parameter("u_progress", p)
		var sc_mul: float = (0.76 + p * 1.40) if p < 0.25 else (1.11 - (p - 0.25) * 0.20)
		gl["mesh"].scale = Vector3.ONE * (float(gl["base_scale"]) * sc_mul)
		var fn = gl["follow_node"]
		if fn != null and is_instance_valid(fn):
			gl["mesh"].position = fn.global_position + Vector3(gl["follow_offset"])

	# 5. Calligraphic Space-Cut Tears
	for c in _cutlines:
		if not c["active"]:
			continue
		c["age"] += dt
		if c["age"] >= c["life"]:
			c["active"] = false
			c["mesh"].visible = false
			continue
		var p: float = clampf(c["age"] / c["life"], 0.0, 1.0)
		var prog: float = lerpf(0.14, 1.0, p)
		c["mat"].set_shader_parameter("u_progress", prog)
		var expand: float = minf(1.0, p * 5.0 + 0.35)
		var len_s: float = float(c["base_len"]) * (0.55 + 0.60 * expand)
		var w_s: float = float(c["base_w"]) * (1.28 - p * 0.62)
		c["mesh"].scale = Vector3(len_s, w_s, 1.0)

	# 6. Vital-View Chromatic Speed-Chevron Wakes
	for a in _afterimages:
		if not a["active"]:
			continue
		a["age"] += dt
		if a["age"] >= a["life"]:
			a["active"] = false
			a["mesh"].visible = false
			continue
		var p: float = clampf(a["age"] / a["life"], 0.0, 1.0)
		a["mat"].set_shader_parameter("u_opacity", pow(1.0 - p, 1.35) * 0.90)

	# 7. Jagged 3D Electric Lightning Arcs
	for bolt in _lightning:
		if not bolt["active"]:
			continue
		bolt["age"] += dt
		if bolt["age"] >= bolt["life"]:
			bolt["active"] = false
			bolt["mesh"].visible = false
			bolt["im"].clear_surfaces()
			continue
		bolt["jitter_timer"] += dt
		if bolt["jitter_timer"] >= 0.038:
			bolt["jitter_timer"] = 0.0
			_rebuild_lightning_bolt(bolt)
		var p: float = clampf(bolt["age"] / bolt["life"], 0.0, 1.0)
		bolt["mat"].set_shader_parameter("u_opacity", (1.0 - p) * 0.98)

	# 8. Single-Draw-Call MultiMesh Comic Poly-Shards, Ink Flecks & Cross-Ticks
	if _shards_dirty:
		var any_alive := false
		var drag := exp(-3.4 * dt)
		var hidden_xf := Transform3D(Basis.from_scale(Vector3.ONE * 0.0001), Vector3(0, -999, 0))
		for i in range(_shards.size()):
			var sh: Dictionary = _shards[i]
			if not sh["active"]:
				continue
			sh["age"] += dt
			if sh["age"] >= sh["life"]:
				sh["active"] = false
				_shard_mm.set_instance_transform(i, hidden_xf)
				_shard_mm.set_instance_color(i, Color(1, 1, 1, 0))
				continue
			any_alive = true
			var p: float = clampf(sh["age"] / sh["life"], 0.0, 1.0)
			var vel: Vector3 = sh["vel"]
			vel.y -= float(sh["gravity"]) * dt
			vel.x *= drag
			vel.z *= drag
			var pos: Vector3 = sh["pos"] + vel * dt
			if pos.y < 0.08:
				pos.y = 0.08
				vel.y = absf(vel.y) * 0.30
			sh["vel"] = vel
			sh["pos"] = pos
			var rot: Vector3 = sh["rot"] + Vector3(sh["vrot"]) * dt
			sh["rot"] = rot

			var pop_in := minf(1.0, p * 7.0 + 0.3)
			var fade_out := 1.0 - pow(p, 1.75)
			var sc := maxf(0.01, float(sh["scale"]) * pop_in * (0.42 + 0.58 * fade_out))
			var b := Basis.from_euler(rot).scaled(Vector3.ONE * sc)
			_shard_mm.set_instance_transform(i, Transform3D(b, pos))
			var col: Color = sh["col"]
			_shard_mm.set_instance_color(i, Color(col.r, col.g, col.b, minf(1.0, pop_in * fade_out * 1.15)))
			_shard_mm.set_instance_custom_data(i, Color(float(sh["shape"]), rot.z, 0.0, 0.0))
		_shards_dirty = any_alive


# =========================================================================
# REAL-TIME 3D SUMI-INK BORDERED KATANA BLADE RIBBON TRAIL
# =========================================================================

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
		var inner_hilt := hilt.lerp(tip, 0.16)
		# Subdivide large per-frame blade arcs for silky smooth curved katana ink ribbons
		if not samples.is_empty():
			var prev_tip: Vector3 = samples[0]["t"]
			if prev_tip.distance_to(tip) > 0.55 and samples.size() < GraphicsSettings.trail_samples() - 1:
				var prev_h: Vector3 = samples[0]["h"]
				var mid_h := prev_h.lerp(inner_hilt, 0.5)
				var mid_t := prev_tip.lerp(tip, 0.5)
				var blade_len := inner_hilt.distance_to(tip)
				var mid_dir := (mid_t - mid_h)
				if mid_dir.length_squared() > 0.01:
					mid_t = mid_h + mid_dir.normalized() * blade_len
				samples.push_front({"h": mid_h, "t": mid_t, "age": delta * 0.5, "col": color})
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
		im.surface_set_color(Color(c.r, c.g, c.b, 0.94))
		im.surface_set_uv(Vector2(u, 0.0))
		im.surface_add_vertex(s["h"])
		im.surface_set_color(Color(c.r, c.g, c.b, 0.98))
		im.surface_set_uv(Vector2(u, 1.0))
		im.surface_add_vertex(s["t"])
	im.surface_end()


# =========================================================================
# SIGNATURE COMBAT GODS / ZZZ VFX EMITTERS
# =========================================================================

## Spawns a 3D Inked Crescent Slash Arc with Ben-Day halftones, speed-slits,
## dark sumi-ink borders, white razor edge, and optional offset shadow layer.
func emit_slash_arc(
	pos: Vector3,
	yaw: float,
	color: Color,
	scale_mul: float = 0.96,
	tilt_z_deg: float = 0.0,
	tilt_x_deg: float = 0.0,
	reverse: bool = false,
	dual_layer: bool = false,
	life: float = 0.19,
	spin_speed: float = 5.8,
	aura_col: Color = Color(0.16, 0.28, 0.72),
) -> void:
	_spawn_single_slash(pos, yaw, color, scale_mul, deg_to_rad(tilt_z_deg), deg_to_rad(tilt_x_deg), reverse, life, spin_speed, aura_col)
	if dual_layer:
		_spawn_single_slash(
			pos + Vector3(0.0, 0.015, 0.0),
			yaw,
			color.lightened(0.18),
			scale_mul * 1.045,
			deg_to_rad(tilt_z_deg + 3.5),
			deg_to_rad(tilt_x_deg + 2.0),
			reverse,
			life * 0.88,
			spin_speed * 1.06,
			aura_col.darkened(0.25),
		)


func _spawn_single_slash(
	pos: Vector3,
	yaw: float,
	color: Color,
	scale_mul: float,
	tilt_z: float,
	tilt_x: float,
	reverse: bool,
	life: float,
	spin_speed: float,
	aura_col: Color,
) -> void:
	var slot: Dictionary = _slashes[_slash_cursor]
	_slash_cursor = (_slash_cursor + 1) % _max_slashes

	slot["active"] = true
	slot["age"] = 0.0
	slot["life"] = life
	slot["base_scale"] = scale_mul
	slot["spin_speed"] = spin_speed * (-1.0 if reverse else 1.0)
	slot["reverse"] = reverse

	var mat: ShaderMaterial = slot["mat"]
	mat.set_shader_parameter("u_time", _elapsed)
	mat.set_shader_parameter("u_progress", 0.28)
	mat.set_shader_parameter("u_dissolve", -0.18)
	mat.set_shader_parameter("u_reverse", 1.0 if reverse else 0.0)
	mat.set_shader_parameter("u_frame", 0.0)
	mat.set_shader_parameter("u_color_core", Color.WHITE)
	mat.set_shader_parameter("u_color_edge", color)
	mat.set_shader_parameter("u_color_aura", aura_col)

	var mi: MeshInstance3D = slot["mesh"]
	mi.position = pos
	mi.rotation = Vector3(tilt_x, yaw + (0.35 if reverse else -0.35), tilt_z)
	mi.scale = Vector3.ONE * (scale_mul * 0.88)
	mi.visible = true


## Roblox Battlegrounds / Genshin dual-layer slash arcs locked 1:1 to physical katana blade trajectory
func emit_attack_slash(pos: Vector3, yaw: float, pose: String, color: Color, is_heavy: bool = false) -> void:
	var fwd := Vector3(sin(yaw), 0.0, cos(yaw))
	var center := pos + Vector3(0, 1.14, 0) + fwd * 0.32
	var sc := 1.04 if is_heavy else 0.88
	var aura := color.darkened(0.45)

	match pose:
		"sword_draw_cut":
			# Hit 1 — High-Right -> Low-Left Kesa-Giri
			emit_slash_arc(center + Vector3(0, 0.04, 0), yaw, color, sc * 0.88, -32.0, 2.0, false, true, 0.18, 7.6, aura)
			emit_space_cut(center + fwd * 1.05, yaw, -0.56, color, 2.9, 0.15, 0.16, 0.0)
		"sword_horiz_diag":
			# Hit 2 — Low-Left -> High-Right Gyaku-Kesa
			emit_slash_arc(center + Vector3(0, 0.06, 0), yaw, color, sc * 0.90, -32.0, -2.0, true, true, 0.18, 7.8, aura)
			emit_space_cut(center + fwd * 1.05, yaw, -0.56, color, 3.0, 0.15, 0.16, 0.0)
		"sword_cross_cleave", "sword_sakate_spin":
			# Hit 3 — Far-Right -> Far-Left level 2H Yokogiri
			emit_slash_arc(center + Vector3(0, 0.02, 0), yaw, color, sc * 0.94, -4.0, 2.0, false, true, 0.19, 8.2, aura)
			emit_space_cut(center + fwd * 1.12, yaw, -0.07, color, 3.3, 0.17, 0.17, 0.0)
		"sword_lunge_thrust":
			# Hit 4 — Straight-forward Tsuki piercing thrust
			emit_space_cut(center + fwd * 1.25, yaw + PI * 0.5, 0.0, color, 3.4, 0.20, 0.17, 0.0)
			emit_punch_ring(center + fwd * 1.0, fwd, color, 0.78)
		"sword_iaido_flurry":
			# Hit 5 — Low-Left -> High-Overhead Kiri-Age rising sweep
			emit_slash_arc(center + Vector3(0, 0.14, 0), yaw, color, sc * 0.94, -56.0, -4.0, true, true, 0.19, 8.0, aura)
			emit_space_cut(center + fwd * 1.08 + Vector3(0, 0.14, 0), yaw, -0.98, color, 3.3, 0.18, 0.17, 0.0)
		"sword_guard_breaker":
			# Hit 6 — Top -> Bottom 2H Kabuto-Wari guillotine slam
			emit_slash_arc(center + Vector3(0, 0.12, 0), yaw, color, sc * 1.04, -82.0, 6.0, false, true, 0.22, 6.8, aura)
			emit_space_cut(center + fwd * 1.18, yaw, -1.43, color, 3.8, 0.24, 0.20, 0.0)
			emit_shockwave(pos + fwd * 1.4, color, 3.2)
		"sword_rising_uppercut":
			emit_slash_arc(center + Vector3(0, 0.18, 0), yaw, color, sc * 0.92, -76.0, -6.0, true, true, 0.20, 6.8, aura)
			emit_space_cut(center + fwd * 0.95 + Vector3(0, 0.26, 0), yaw, -1.33, color, 3.0, 0.17, 0.16, 0.0)
		"sword_dodge_rip":
			emit_slash_arc(center + Vector3(0, 0.04, 0), yaw, color, sc * 0.92, -12.0, 3.0, false, true, 0.17, 8.2, aura)
			emit_space_cut(center + fwd * 1.08, yaw, -0.21, color, 3.2, 0.17, 0.16, 0.0)
		"sword_helm_dive":
			emit_slash_arc(center + Vector3(0, 0.06, 0), yaw, color, sc * 1.00, -82.0, 10.0, false, true, 0.21, 6.6, aura)
			emit_punch_ring(center + fwd * 0.6 + Vector3(0, -0.35, 0), Vector3.UP, color, 0.90)
		"sword_execution_sever":
			emit_slash_arc(center + Vector3(0, 0.06, 0), yaw, color, sc * 1.04, -14.0, 2.0, true, true, 0.24, 6.4, aura)
			emit_space_cut(center + fwd * 1.15, yaw, -0.24, color, 3.9, 0.22, 0.20, 0.0)
			emit_punch_ring(center + fwd * 0.90, fwd, color, 0.95)
		"cg_jab", "cg_flurry":
			emit_punch_ring(center + fwd * 0.85, fwd, color, 0.48)
		"cg_hook", "cg_counter_palm":
			emit_slash_arc(center, yaw, color, sc * 0.72, -10.0, 0.0, false, false, 0.16, 7.0, aura)
		"cg_knee":
			emit_slash_arc(center + Vector3(0, 0.08, 0), yaw, color, sc * 0.76, 72.0, -8.0, false, false, 0.17, 6.2, aura)
		"cg_spinkick":
			emit_slash_arc(center + Vector3(0, 0.06, 0), yaw, color, sc * 0.88, 16.0, 0.0, true, false, 0.19, 8.0, aura)
		"cg_palm_cannon":
			emit_punch_ring(center + fwd * 0.95, fwd, color, 0.82)
			emit_space_cut(center + fwd * 1.1, yaw, 0.0, color, 2.8, 0.18, 0.16, 0.0)
		"cg_shockwave":
			emit_shockwave(pos, color, 3.6)
		_:
			emit_slash_arc(center, yaw, color, sc * 0.92, -16.0, 0.0, false, false, 0.18, 6.0, aura)


## Compact Crisp Gold (Parryable) / Crimson (Unblockable) Blade-Hilt Telegraph Glint
func emit_telegraph_glint(pos: Vector3, is_unblockable: bool = false, scale_mul: float = 0.62, life: float = 0.34, follow_node: Node3D = null, follow_offset: Vector3 = Vector3(0, 1.48, 0)) -> void:
	var slot: Dictionary = _telegraphs[_telegraph_cursor]
	_telegraph_cursor = (_telegraph_cursor + 1) % _max_telegraphs

	var col := Color(1.0, 0.22, 0.34) if is_unblockable else Color(1.0, 0.88, 0.28)
	var clamped_scale := clampf(scale_mul * 0.60, 0.54, 0.94)
	slot["active"] = true
	slot["age"] = 0.0
	slot["life"] = life
	slot["base_scale"] = clamped_scale
	slot["follow_node"] = follow_node
	slot["follow_offset"] = follow_offset

	slot["mat"].set_shader_parameter("u_progress", 0.0)
	slot["mat"].set_shader_parameter("u_color_edge", col)

	var mi: MeshInstance3D = slot["mesh"]
	mi.position = pos
	mi.scale = Vector3.ONE * (clamped_scale * 0.80)
	mi.visible = true


## Compact Kinetic Air Pressure Ripple
func emit_punch_ring(pos: Vector3, normal: Vector3, color: Color, scale_mul: float = 0.8) -> void:
	_spawn_shock_ring(pos, normal, color, 0.14 * scale_mul, 0.78 * scale_mul, 0.14)


## Crisp Genshin/Sekiro Steel-On-Steel Perfect Parry Flash (centered cleanly at crossed blades!)
func emit_parry_burst(pos: Vector3, normal: Vector3, is_rival: bool = false) -> void:
	var primary := Color(1.0, 0.90, 0.34)
	var accent := Color(1.0, 0.32, 0.46) if is_rival else Color(0.38, 0.92, 1.0)

	_spawn_impact_star(pos, primary, 0.76, 0.16)
	_spawn_shock_ring(pos, normal, primary, 0.18, 1.18, 0.20)
	emit_space_cut(pos, randf() * TAU, 0.35, primary, 2.2, 0.14, 0.16, 0.0)
	emit_lightning_arc(pos + Vector3(-0.3, -0.2, 0), pos + Vector3(0.4, 0.55, 0.25), accent, 0.036, 0.14, 0.14)
	emit_comic_shards(pos, 10, primary, 6.2, 3.2, 0.75, 0.36)
	_spawn_sparks(pos, primary, 18)


## Guard-Break Shatter Flash
func emit_guard_break(pos: Vector3, normal: Vector3) -> void:
	var crimson := Color(1.0, 0.26, 0.40)
	var gold := Color(1.0, 0.84, 0.28)
	_spawn_impact_star(pos, crimson, 0.82, 0.18)
	_spawn_shock_ring(pos, normal, crimson, 0.22, 1.38, 0.22)
	emit_space_cut(pos, randf() * TAU, -0.45, crimson, 2.5, 0.16, 0.18, 0.0)
	emit_comic_shards(pos, 12, gold, 6.8, 3.4, 0.80, 0.38)
	_spawn_sparks(pos, gold, 18)


## Crisp Localized Blade-Contact Hit Spark (zero screen-obscuring rings on normal hits!)
func emit_impact(pos: Vector3, normal: Vector3, color: Color, scale_mul: float = 1.0, spark_count: int = 10) -> void:
	_spawn_sparks(pos, color, mini(spark_count, 16))
	_spawn_impact_star(pos, color, clampf(0.46 * scale_mul, 0.36, 0.76), 0.13)
	emit_comic_shards(pos, maxi(3, int(5.0 * scale_mul)), color, 5.2 * scale_mul, 2.6, 0.65 * scale_mul, 0.30)

	if scale_mul >= 1.15:
		_spawn_shock_ring(pos, normal, color, 0.16 * scale_mul, 0.92 * scale_mul, 0.16)
		emit_space_cut(pos, randf() * TAU, randf_range(-0.45, 0.45), color, 2.2 * scale_mul, 0.15, 0.15, 0.0)


## Blade Clash — Crisp Golden Steel Spark Ignition Between Both Blades
func emit_blade_clash(pos: Vector3, normal: Vector3) -> void:
	var gold := Color(1.0, 0.90, 0.32)
	var cyan := Color(0.36, 0.92, 1.0)
	_spawn_sparks(pos, gold, 22)
	_spawn_impact_star(pos, gold, 0.84, 0.17)
	_spawn_shock_ring(pos, normal, gold, 0.20, 1.28, 0.20)
	emit_space_cut(pos, randf() * TAU, 0.55, gold, 2.4, 0.15, 0.17, 0.0)
	emit_lightning_arc(pos + Vector3(-0.4, 0.1, 0), pos + Vector3(0.4, 0.5, 0.2), cyan, 0.036, 0.16, 0.15)
	emit_comic_shards(pos, 12, gold, 6.8, 3.4, 0.80, 0.38)


## Arena Wall-Bounce Impact Burst
func emit_wall_bounce(pos: Vector3, normal: Vector3) -> void:
	var amber := Color(1.0, 0.78, 0.28)
	var p_wall := pos + normal * 0.14
	_spawn_sparks(p_wall, amber, 18)
	emit_dust(Vector3(pos.x, 0.1, pos.z), 8)
	_spawn_impact_star(p_wall, amber, 0.78, 0.17)
	_spawn_shock_ring(p_wall, normal, amber, 0.24, 1.48, 0.22)
	emit_comic_shards(p_wall, 12, amber, 6.6, 3.2, 0.80, 0.38)


## Ground Shockwave / Meteor Slam Ripple
func emit_shockwave(pos: Vector3, color: Color, radius: float = 3.2) -> void:
	var floor_p := Vector3(pos.x, 0.08, pos.z)
	_spawn_sparks(pos + Vector3(0, 0.25, 0), color, 16)
	emit_dust(pos, 10)
	_spawn_shock_ring(floor_p, Vector3.UP, color, 0.28, minf(2.9, radius * 0.65), 0.24)
	_spawn_impact_star(pos + Vector3(0, 0.55, 0), color, 0.72, 0.16)
	emit_comic_shards(pos + Vector3(0, 0.35, 0), 10, color, 6.0, 3.2, 0.72, 0.38)


## Explosive Hazard Barrel Detonation
func emit_barrel_explosion(pos: Vector3) -> void:
	var fire := Color(1.0, 0.50, 0.14)
	var gold := Color(1.0, 0.88, 0.32)
	_spawn_sparks(pos + Vector3(0, 0.7, 0), fire, 26)
	emit_dust(pos, 12)
	_spawn_shock_ring(Vector3(pos.x, 0.10, pos.z), Vector3.UP, fire, 0.35, 2.8, 0.28)
	_spawn_impact_star(pos + Vector3(0, 0.85, 0), gold, 1.05, 0.20)
	emit_comic_shards(pos + Vector3(0, 0.7, 0), 16, fire, 8.2, 4.5, 0.90, 0.44)


## Refined Genshin-Style Awakening / Elemental Burst Release (100% character readability!)
func emit_awakening_burst(pos: Vector3, primary_col: Color, secondary_col: Color) -> void:
	var floor_p := Vector3(pos.x, 0.08, pos.z)
	var mid_p := pos + Vector3(0, 1.10, 0)
	_spawn_shock_ring(floor_p, Vector3.UP, primary_col, 0.28, 2.85, 0.30)
	_spawn_impact_star(mid_p, primary_col, 0.92, 0.20)
	emit_space_cut(mid_p, randf() * TAU, 0.18, primary_col, 2.6, 0.15, 0.20, 0.0)

	var bolts := 2 if GraphicsSettings.is_mobile else 3
	for i in range(bolts):
		var a := (float(i) / float(bolts)) * TAU + randf_range(-0.25, 0.25)
		var out_r := randf_range(1.2, 2.0)
		var top_y := randf_range(1.8, 2.9)
		emit_lightning_arc(
			pos + Vector3(cos(a) * 0.32, 0.25, sin(a) * 0.32),
			pos + Vector3(cos(a) * out_r, top_y, sin(a) * out_r),
			primary_col if i % 2 == 0 else secondary_col,
			0.042,
			0.18,
			0.20,
		)
	emit_comic_shards(mid_p, 14, primary_col, 5.2, 5.0, 0.75, 0.48)
	_spawn_sparks(mid_p, primary_col, 16)
	emit_dust(pos, 8)


## Subtle Delicate Elemental Wisp / Electro Filament while Awakened
func emit_awakened_crackle(pos: Vector3, primary_col: Color, secondary_col: Color) -> void:
	var a1 := randf() * TAU
	var a2 := a1 + randf_range(0.9, 2.4)
	var p1 := pos + Vector3(cos(a1) * 0.42, randf_range(0.30, 0.95), sin(a1) * 0.42)
	var p2 := pos + Vector3(cos(a2) * 0.48, randf_range(1.15, 1.85), sin(a2) * 0.48)
	emit_lightning_arc(p1, p2, primary_col if randf() > 0.4 else secondary_col, 0.026, 0.11, 0.11)
	if not GraphicsSettings.is_mobile or randf() < 0.4:
		emit_comic_shards(pos + Vector3(0, 0.75, 0), 2, primary_col, 1.8, 3.2, 0.50, 0.32)


## Jagged 3D Electric Lightning Arc Ribbon (auto-jitters every 38ms!)
func emit_lightning_arc(from_pos: Vector3, to_pos: Vector3, color: Color, width: float = 0.09, jaggedness: float = 0.34, life: float = 0.19) -> void:
	var bolt: Dictionary = _lightning[_lightning_cursor]
	_lightning_cursor = (_lightning_cursor + 1) % _max_lightning

	bolt["active"] = true
	bolt["age"] = 0.0
	bolt["life"] = life
	bolt["jitter_timer"] = 0.0
	bolt["start"] = from_pos
	bolt["end"] = to_pos
	bolt["width"] = width
	bolt["jaggedness"] = jaggedness
	bolt["mat"].set_shader_parameter("u_color", color)
	bolt["mat"].set_shader_parameter("u_opacity", 0.98)
	bolt["mesh"].visible = true
	_rebuild_lightning_bolt(bolt)


func _rebuild_lightning_bolt(bolt: Dictionary) -> void:
	var start: Vector3 = bolt["start"]
	var end: Vector3 = bolt["end"]
	var diff := end - start
	var length := maxf(0.08, diff.length())
	var dir := diff / length

	var side: Vector3
	if absf(dir.y) > 0.92:
		side = Vector3.RIGHT
	else:
		side = dir.cross(Vector3.UP).normalized()
	var ortho_b := dir.cross(side).normalized()

	var width: float = float(bolt["width"])
	var jag: float = float(bolt["jaggedness"])
	var im: ImmediateMesh = bolt["im"]
	im.clear_surfaces()
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)

	for i in range(LIGHTNING_SEGMENTS + 1):
		var t := float(i) / float(LIGHTNING_SEGMENTS)
		var env := sin(t * PI)
		var j_a := randf_range(-1.0, 1.0) * jag * env
		var j_b := randf_range(-1.0, 1.0) * jag * env
		var half_w := width * (0.45 + 0.55 * env)

		var pt := start.lerp(end, t) + side * j_a + ortho_b * j_b
		im.surface_set_uv(Vector2(t, 0.0))
		im.surface_add_vertex(pt - side * half_w)
		im.surface_set_uv(Vector2(t, 1.0))
		im.surface_add_vertex(pt + side * half_w)

	im.surface_end()


## Single-Draw-Call Comic Hollow Poly-Shards, Sumi-Ink Flecks & 4-Point Cross-Ticks
func emit_comic_shards(pos: Vector3, count: int, color: Color, speed: float = 7.8, spread_y: float = 3.8, scale_mul: float = 1.0, life: float = 0.48) -> void:
	var scaled_count := maxi(3, int(round(float(count) * GraphicsSettings.particle_mul())))
	for i in range(scaled_count):
		var idx := _shard_cursor
		_shard_cursor = (_shard_cursor + 1) % _max_shards
		var sh: Dictionary = _shards[idx]

		var ang := randf() * TAU
		var r_off := randf() * 0.45
		var roll := randf()
		# 30% 4-point cross-ticks (2), 32% sumi-ink splinters (1), 38% hollow poly-shards (0)
		var shape := 2 if roll < 0.30 else (1 if roll < 0.62 else 0)

		sh["active"] = true
		sh["shape"] = shape
		sh["pos"] = pos + Vector3(cos(ang) * r_off, randf_range(-0.25, 0.38), sin(ang) * r_off)
		var spd := speed * randf_range(0.45, 1.25)
		sh["vel"] = Vector3(cos(ang) * spd, randf_range(0.18, 1.0) * spread_y, sin(ang) * spd)
		sh["rot"] = Vector3(randf() * TAU, randf() * TAU, randf() * TAU)
		sh["vrot"] = Vector3(randf_range(-11.0, 11.0), randf_range(-11.0, 11.0), randf_range(-9.0, 9.0))
		sh["age"] = 0.0
		sh["life"] = life * randf_range(0.70, 1.25)
		sh["scale"] = scale_mul * (randf_range(0.95, 1.45) if shape == 2 else randf_range(0.75, 1.30))
		sh["gravity"] = 4.6

		var c := color
		if shape == 1:
			c = Color(0.06, 0.09, 0.18).lerp(color, 0.32)
		elif shape == 2 and i % 2 == 0:
			c = Color(1.0, 0.92, 0.24)
		sh["col"] = c

		var b := Basis.from_euler(sh["rot"]).scaled(Vector3.ONE * float(sh["scale"]))
		_shard_mm.set_instance_transform(idx, Transform3D(b, sh["pos"]))
		_shard_mm.set_instance_color(idx, Color(c.r, c.g, c.b, 1.0))
		_shard_mm.set_instance_custom_data(idx, Color(float(shape), sh["rot"].z, 0.0, 0.0))

	_shards_dirty = true


## Vital-View Chromatic Speed-Chevron Dash / Micro-Weave Wake (replaces plain capsule)
func spawn_afterimage(pos: Vector3, yaw: float, color: Color) -> void:
	var slot: Dictionary = _afterimages[_afterimage_cursor]
	_afterimage_cursor = (_afterimage_cursor + 1) % _max_afterimages

	slot["active"] = true
	slot["age"] = 0.0
	slot["life"] = 0.24
	slot["mat"].set_shader_parameter("u_color", color)
	slot["mat"].set_shader_parameter("u_opacity", 0.90)

	var mi: MeshInstance3D = slot["mesh"]
	mi.position = pos
	mi.rotation = Vector3(0.0, yaw, 0.0)
	mi.visible = true


## Directed Calligraphic Space-Cut Tear (Pitch-Ink Core + White Split + RGB Fringe)
func emit_space_cut(pos: Vector3, yaw: float, tilt_z: float, color: Color, length: float = 5.2, width: float = 0.44, life: float = 0.24, pitch_x: float = 0.0) -> void:
	var slot: Dictionary = _cutlines[_cutline_cursor]
	_cutline_cursor = (_cutline_cursor + 1) % _max_cutlines

	slot["active"] = true
	slot["age"] = 0.0
	slot["life"] = life
	slot["base_len"] = length
	slot["base_w"] = width

	var mat: ShaderMaterial = slot["mat"]
	mat.set_shader_parameter("u_progress", 0.14)
	mat.set_shader_parameter("u_color_core", Color.WHITE)
	mat.set_shader_parameter("u_color_edge", color)

	var mi: MeshInstance3D = slot["mesh"]
	mi.position = pos
	mi.rotation = Vector3(pitch_x, yaw, tilt_z)
	mi.scale = Vector3(length * 0.78, width * 1.25, 1.0)
	mi.visible = true


## Cluster of Slender Pinpoint Slash Gleams (Finisher / Pierce / Overdrive)
func spawn_cut_lines(center: Vector3, color: Color, count: int = 2) -> void:
	var actual := mini(count, 2)
	for i in range(actual):
		var offset := Vector3(randf_range(-0.32, 0.32), randf_range(-0.18, 0.28), randf_range(-0.32, 0.32))
		var base_tilt := (-0.52 if i % 2 == 0 else 0.48) + randf_range(-0.18, 0.18)
		var yaw_a := randf_range(0.0, TAU)
		emit_space_cut(
			center + offset,
			yaw_a,
			base_tilt,
			color,
			randf_range(2.2, 3.1),
			randf_range(0.13, 0.19),
			randf_range(0.15, 0.20),
			randf_range(-0.24, 0.24),
		)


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
	cyl.top_radius = 0.03
	cyl.bottom_radius = 0.10
	cyl.height = 2.2
	var bmat := StandardMaterial3D.new()
	bmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	bmat.albedo_color = Color(beacon_color.r, beacon_color.g, beacon_color.b, 0.38)
	cyl.material = bmat
	beam.mesh = cyl
	beam.position.y = 0.95
	body.add_child(beam)

	add_child(body)
	body.apply_central_impulse(impulse + Vector3(0, 5.8, 0))
	body.apply_torque_impulse(Vector3(randf_range(-9, 9), randf_range(-12, 12), randf_range(-9, 9)))
	return body


# =========================================================================
# INTERNAL POOL SPAWNERS
# =========================================================================

func _spawn_shock_ring(pos: Vector3, normal: Vector3, color: Color, start_scale: float, end_scale: float, life: float) -> void:
	var slot: Dictionary = _rings[_ring_cursor]
	_ring_cursor = (_ring_cursor + 1) % _max_rings

	slot["active"] = true
	slot["age"] = 0.0
	slot["life"] = life
	slot["start_scale"] = start_scale
	slot["end_scale"] = end_scale

	var mat: ShaderMaterial = slot["mat"]
	mat.set_shader_parameter("u_time", _elapsed)
	mat.set_shader_parameter("u_progress", 0.0)
	mat.set_shader_parameter("u_color_core", Color.WHITE)
	mat.set_shader_parameter("u_color_edge", color)

	var mi: MeshInstance3D = slot["mesh"]
	mi.position = pos
	var n := normal.normalized() if normal.length_squared() > 0.001 else Vector3.UP
	if absf(n.dot(Vector3.UP)) > 0.98:
		mi.rotation = Vector3(-PI * 0.5, randf() * TAU, 0.0)
	else:
		mi.look_at_from_position(pos, pos + n, Vector3.UP)
	mi.scale = Vector3.ONE * start_scale
	mi.visible = true


func _spawn_impact_star(pos: Vector3, color: Color, base_scale: float, life: float) -> void:
	var slot: Dictionary = _impacts[_impact_cursor]
	_impact_cursor = (_impact_cursor + 1) % _max_impacts

	slot["active"] = true
	slot["age"] = 0.0
	slot["life"] = life
	slot["base_scale"] = base_scale

	var mat: ShaderMaterial = slot["mat"]
	mat.set_shader_parameter("u_progress", 0.04)
	mat.set_shader_parameter("u_roll", randf_range(0.0, PI))
	mat.set_shader_parameter("u_color_core", Color.WHITE)
	mat.set_shader_parameter("u_color_edge", color)

	var mi: MeshInstance3D = slot["mesh"]
	mi.position = pos
	mi.scale = Vector3.ONE * (base_scale * 0.88)
	mi.visible = true


func _spawn_sparks(pos: Vector3, color: Color, count: int) -> void:
	if _active_bursts >= GraphicsSettings.max_active_vfx():
		return
	_active_bursts += 1
	var p := GPUParticles3D.new()
	p.position = pos
	p.amount = maxi(4, int(count * GraphicsSettings.particle_mul()))
	p.lifetime = 0.24
	p.one_shot = true
	p.explosiveness = 1.0
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	p.process_material = _get_tinted_spark_mat(color)
	p.draw_pass_1 = _spark_mesh
	add_child(p)
	p.emitting = true
	get_tree().create_timer(0.40).timeout.connect(func():
		_active_bursts = maxi(0, _active_bursts - 1)
		if is_instance_valid(p):
			p.queue_free()
	)


func _get_tinted_spark_mat(color: Color) -> ParticleProcessMaterial:
	var key := color.to_html(false)
	if _tinted_spark_cache.has(key):
		return _tinted_spark_cache[key]
	var m := _spark_mat.duplicate() as ParticleProcessMaterial
	m.color = Color(color.r * 1.65, color.g * 1.65, color.b * 1.65, 1.0)
	_tinted_spark_cache[key] = m
	return m
