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
var _spark_mesh: BoxMesh
var _dust_mat: ParticleProcessMaterial
var _dust_mesh: SphereMesh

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

	_build_shared_meshes()
	_build_particle_materials()
	_build_blade_trails()
	_build_pools()
	_build_shard_multimesh()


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
	# Combines the 7 Vital-View speed chevron wake ribbons into 1 single-draw-call ArrayMesh
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var streaks := [
		[Vector3(0.0, 1.44, -0.35), 1.65, 0.14, 0.0],
		[Vector3(0.0, 1.44, -0.35), 1.65, 0.14, PI * 0.5],
		[Vector3(-0.28, 1.12, -0.45), 1.85, 0.22, 0.28],
		[Vector3(0.26, 1.08, -0.42), 1.75, 0.20, -0.28],
		[Vector3(0.0, 0.88, -0.50), 2.00, 0.30, PI * 0.5],
		[Vector3(-0.22, 0.32, -0.55), 2.10, 0.18, 0.12],
		[Vector3(0.22, 0.32, -0.55), 2.10, 0.18, -0.12],
	]

	for item in streaks:
		var offset: Vector3 = item[0]
		var length: float = item[1]
		var height: float = item[2]
		var rot_z: float = item[3]

		# Plane lying along Z (tail at -Z, head at +Z) rotated around Z by rot_z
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
	# 1. Razor-sharp high-velocity metallic spark needles
	_spark_mat = ParticleProcessMaterial.new()
	_spark_mat.direction = Vector3(0, 1, 0)
	_spark_mat.spread = 82.0
	_spark_mat.initial_velocity_min = 9.0
	_spark_mat.initial_velocity_max = 21.0
	_spark_mat.gravity = Vector3(0, -22.0, 0)
	_spark_mat.particle_flag_align_y = true
	_spark_mat.scale_min = 0.65
	_spark_mat.scale_max = 1.55

	_spark_mesh = BoxMesh.new()
	_spark_mesh.size = Vector3(0.026, 0.34, 0.026)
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


func _build_blade_trails() -> void:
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
	q.size = Vector2(0.34, 0.34)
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
		var mi: MeshInstance3D = s["mesh"]
		mi.rotation.y += float(s["spin_speed"]) * dt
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
	scale_mul: float = 1.18,
	tilt_z_deg: float = 0.0,
	tilt_x_deg: float = 0.0,
	reverse: bool = false,
	dual_layer: bool = true,
	life: float = 0.22,
	spin_speed: float = 6.2,
	aura_col: Color = Color(0.09, 0.22, 0.72),
) -> void:
	_spawn_single_slash(pos, yaw, color, scale_mul, deg_to_rad(tilt_z_deg), deg_to_rad(tilt_x_deg), reverse, life, spin_speed, aura_col)
	if dual_layer and not GraphicsSettings.is_mobile:
		_spawn_single_slash(pos, yaw, color, scale_mul * 0.90, deg_to_rad(tilt_z_deg) + 0.14, deg_to_rad(tilt_x_deg) + 0.07, reverse, life * 0.90, spin_speed, Color(0.05, 0.10, 0.28))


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
	mat.set_shader_parameter("u_dissolve", -0.22)
	mat.set_shader_parameter("u_reverse", 1.0 if reverse else 0.0)
	mat.set_shader_parameter("u_color_core", Color.WHITE)
	mat.set_shader_parameter("u_color_edge", color)
	mat.set_shader_parameter("u_color_aura", aura_col)

	var mi: MeshInstance3D = slot["mesh"]
	mi.position = pos
	mi.rotation = Vector3(tilt_x, yaw + (0.35 if reverse else -0.35), tilt_z)
	mi.scale = Vector3.ONE * (scale_mul * 0.90)
	mi.visible = true


## Automatically matches every Combat Gods attack pose to its signature 3D crescent slash plane,
## kinetic punch ring, or space-cut tear!
func emit_attack_slash(pos: Vector3, yaw: float, pose: String, color: Color, is_heavy: bool = false) -> void:
	var fwd := Vector3(sin(yaw), 0.0, cos(yaw))
	var center := pos + Vector3(0, 1.18, 0) + fwd * 0.42
	var sc := 1.32 if is_heavy else 1.12

	match pose:
		"sword_draw_cut":
			emit_slash_arc(center, yaw, color, sc * 1.12, -16.0, 4.0, false, true, 0.22, 6.8)
			emit_comic_shards(center + fwd * 1.1, 9, color, 6.5, 2.8, 0.92, 0.42)
		"sword_horiz_diag":
			emit_slash_arc(center + Vector3(0, 0.08, 0), yaw, color, sc * 1.10, 26.0, -6.0, true, true, 0.23, 6.4)
			emit_slash_arc(center - Vector3(0, 0.06, 0), yaw, color.lightened(0.25), sc * 0.96, -24.0, 5.0, false, false, 0.20, 7.2)
		"sword_sakate_spin":
			emit_slash_arc(center, yaw, color, sc * 1.22, 8.0, 0.0, false, true, 0.26, 9.5)
			emit_slash_arc(center + Vector3(0, 0.14, 0), yaw + PI * 0.6, Color(0.22, 0.97, 1.0), sc * 1.05, -14.0, 0.0, true, false, 0.24, 9.5)
		"sword_lunge_thrust":
			emit_space_cut(center + fwd * 1.45, yaw + PI * 0.5, randf_range(-0.18, 0.18), color, 5.4, 0.48, 0.22, 0.0)
			emit_punch_ring(center + fwd * 1.1, fwd, color, 0.95)
			emit_lightning_arc(center + fwd * 0.2, center + fwd * 3.4, color, 0.09, 0.28, 0.18)
		"sword_iaido_flurry":
			emit_slash_arc(center, yaw, color, sc * 1.28, -30.0, 6.0, false, true, 0.24, 8.0)
			emit_slash_arc(center + Vector3(0, 0.12, 0), yaw, Color(0.22, 0.97, 1.0), sc * 1.16, 32.0, -6.0, true, false, 0.24, 8.0)
			emit_space_cut(center + fwd * 1.2, yaw, 0.52, color, 5.6, 0.48, 0.22, 0.0)
		"sword_guard_breaker":
			emit_slash_arc(center + Vector3(0, 0.15, 0), yaw, color, sc * 1.38, 78.0, 12.0, false, true, 0.28, 5.8, Color(0.55, 0.08, 0.28))
			emit_space_cut(center + fwd * 1.5, yaw, 1.25, color, 6.2, 0.54, 0.26, 0.0)
			emit_lightning_arc(center + Vector3(0, 1.4, 0), center + fwd * 2.8 + Vector3(0, -0.7, 0), color, 0.12, 0.38, 0.22)
		"cg_jab", "cg_flurry":
			emit_punch_ring(center + fwd * 0.95, fwd, color, 0.65)
			emit_comic_shards(center + fwd * 0.95, 6, color, 6.0, 2.2, 0.80, 0.34)
		"cg_hook", "cg_counter_palm":
			emit_slash_arc(center, yaw, color, sc * 0.88, -10.0, 0.0, false, false, 0.19, 7.6)
			emit_punch_ring(center + fwd * 1.05, fwd, color, 0.82)
		"cg_knee":
			emit_slash_arc(center + Vector3(0, 0.10, 0), yaw, color, sc * 0.92, 72.0, -10.0, false, false, 0.21, 6.8)
			emit_punch_ring(center + fwd * 0.85 + Vector3(0, 0.25, 0), (fwd + Vector3(0, 0.7, 0)).normalized(), color, 0.80)
		"cg_spinkick":
			emit_slash_arc(center + Vector3(0, 0.08, 0), yaw, color, sc * 1.06, 18.0, 0.0, true, true, 0.23, 8.8)
			emit_comic_shards(center + fwd * 1.0, 10, color, 7.2, 2.6, 0.92, 0.40)
		"cg_palm_cannon":
			emit_punch_ring(center + fwd * 1.15, fwd, color, 1.18)
			emit_punch_ring(center + fwd * 1.55, fwd, Color.WHITE, 0.85)
			emit_space_cut(center + fwd * 1.4, yaw, 0.0, color, 5.8, 0.52, 0.24, 0.0)
			emit_lightning_arc(center + fwd * 0.4, center + fwd * 3.0, color, 0.11, 0.34, 0.20)
		"cg_shockwave":
			emit_shockwave(pos, color, 5.2)
		_:
			emit_slash_arc(center, yaw, color, sc, -18.0, 0.0, false, is_heavy, 0.21, 6.5)


## Snapping Gold (Parryable) / Crimson (Unblockable) Anime Telegraph Crosshair Glint
func emit_telegraph_glint(pos: Vector3, is_unblockable: bool = false, scale_mul: float = 1.18, life: float = 0.38, follow_node: Node3D = null, follow_offset: Vector3 = Vector3(0, 1.48, 0)) -> void:
	var slot: Dictionary = _telegraphs[_telegraph_cursor]
	_telegraph_cursor = (_telegraph_cursor + 1) % _max_telegraphs

	var col := Color(1.0, 0.14, 0.34) if is_unblockable else Color(1.0, 0.86, 0.16)
	slot["active"] = true
	slot["age"] = 0.0
	slot["life"] = life
	slot["base_scale"] = scale_mul
	slot["follow_node"] = follow_node
	slot["follow_offset"] = follow_offset

	slot["mat"].set_shader_parameter("u_progress", 0.0)
	slot["mat"].set_shader_parameter("u_color_edge", col)

	var mi: MeshInstance3D = slot["mesh"]
	mi.position = pos
	mi.scale = Vector3.ONE * (scale_mul * 0.78)
	mi.visible = true


## Tight Kinetic Punch / Kick / Thrust Stencil Ring
func emit_punch_ring(pos: Vector3, normal: Vector3, color: Color, scale_mul: float = 1.0) -> void:
	_spawn_shock_ring(pos, normal, color, 0.18 * scale_mul, 1.08 * scale_mul, 0.16)


## Signature Combat Gods Perfect Parry Explosion!
func emit_parry_burst(pos: Vector3, normal: Vector3, is_rival: bool = false) -> void:
	var primary := Color(1.0, 0.88, 0.22)
	var accent := Color(1.0, 0.22, 0.45) if is_rival else Color(0.18, 0.96, 1.0)

	_spawn_impact_star(pos, primary, 1.38, 0.20)
	_spawn_impact_star(pos + Vector3(0, 0.05, 0), accent, 0.92, 0.15)
	_spawn_shock_ring(pos, normal, primary, 0.22, 1.55, 0.24)
	_spawn_shock_ring(Vector3(pos.x, 0.10, pos.z), Vector3.UP, accent, 0.30, 2.05, 0.26)
	spawn_cut_lines(pos, primary, 3)

	var bolt_count := 2 if GraphicsSettings.is_mobile else 4
	for i in range(bolt_count):
		var a := (float(i) / float(bolt_count)) * TAU + randf_range(-0.35, 0.35)
		var end_p := pos + Vector3(cos(a) * randf_range(1.7, 2.9), randf_range(-0.5, 1.3), sin(a) * randf_range(1.7, 2.9))
		emit_lightning_arc(pos, end_p, primary if i % 2 == 0 else accent, 0.12, 0.42, 0.24)

	emit_comic_shards(pos, 22, primary, 9.5, 4.5, 1.15, 0.52)
	_spawn_sparks(pos, primary, 30)


## Guard-Break Shatter Explosion
func emit_guard_break(pos: Vector3, normal: Vector3) -> void:
	var crimson := Color(1.0, 0.18, 0.36)
	var gold := Color(1.0, 0.82, 0.22)
	_spawn_impact_star(pos, crimson, 1.48, 0.22)
	_spawn_shock_ring(pos, normal, crimson, 0.26, 1.85, 0.28)
	_spawn_shock_ring(Vector3(pos.x, 0.10, pos.z), Vector3.UP, gold, 0.35, 2.35, 0.30)
	spawn_cut_lines(pos, crimson, 3)
	for i in range(2 if GraphicsSettings.is_mobile else 3):
		var a := (float(i) / 3.0) * TAU + randf_range(-0.3, 0.3)
		emit_lightning_arc(pos, pos + Vector3(cos(a) * 2.5, randf_range(-0.5, 1.1), sin(a) * 2.5), crimson, 0.11, 0.40, 0.24)
	emit_comic_shards(pos, 24, crimson, 10.0, 4.8, 1.25, 0.55)
	_spawn_sparks(pos, gold, 32)


## Core Hit Impact (Asymmetric 4-Point Comic Cross-Star + Stencil Ring + Comic Shards + Sparks)
func emit_impact(pos: Vector3, normal: Vector3, color: Color, scale_mul: float = 1.0, spark_count: int = 18) -> void:
	_spawn_sparks(pos, color, spark_count)
	_spawn_impact_star(pos, color, 0.86 * scale_mul, 0.17)
	_spawn_shock_ring(pos, normal, color, 0.18 * scale_mul, 1.08 * scale_mul, 0.19)
	emit_comic_shards(pos, maxi(6, int(10.0 * scale_mul)), color, 7.8 * scale_mul, 3.8, 0.96 * scale_mul, 0.44)

	if scale_mul >= 1.15:
		_spawn_shock_ring(pos, normal, Color.WHITE, 0.14 * scale_mul, 0.72 * scale_mul, 0.13)
		emit_space_cut(pos, randf() * TAU, randf_range(-0.65, 0.65), color, 4.6 * scale_mul, 0.46, 0.21, randf_range(-0.25, 0.25))
		var dir_off := Vector3(randf_range(-1.8, 1.8), randf_range(-0.5, 1.1), randf_range(-1.8, 1.8))
		emit_lightning_arc(pos - dir_off * 0.35, pos + dir_off, color, 0.10, 0.36, 0.19)


## Blade Clash — Full Sakuga Gold/Cyan Steel-On-Steel Detonation
func emit_blade_clash(pos: Vector3, normal: Vector3) -> void:
	var gold := Color(1.0, 0.90, 0.26)
	var cyan := Color(0.18, 0.96, 1.0)
	_spawn_sparks(pos, gold, 38)
	_spawn_impact_star(pos, gold, 1.55, 0.22)
	_spawn_impact_star(pos, cyan, 1.08, 0.17)
	_spawn_shock_ring(pos, normal, gold, 0.26, 1.75, 0.25)
	_spawn_shock_ring(Vector3(pos.x, 0.10, pos.z), Vector3.UP, cyan, 0.28, 2.15, 0.24)
	spawn_cut_lines(pos, gold, 4)

	var bolts := 2 if GraphicsSettings.is_mobile else 4
	for i in range(bolts):
		var a := (float(i) / float(bolts)) * TAU + randf_range(-0.25, 0.25)
		var end_p := pos + Vector3(cos(a) * randf_range(1.8, 3.2), randf_range(-0.7, 1.4), sin(a) * randf_range(1.8, 3.2))
		emit_lightning_arc(pos, end_p, gold if i % 2 == 0 else cyan, 0.12, 0.44, 0.25)
	emit_comic_shards(pos, 26, gold, 10.5, 5.0, 1.22, 0.54)


## Arena Wall-Bounce Impact Crater Burst
func emit_wall_bounce(pos: Vector3, normal: Vector3) -> void:
	var amber := Color(1.0, 0.76, 0.20)
	var p_wall := pos + normal * 0.14
	_spawn_sparks(p_wall, amber, 32)
	emit_dust(Vector3(pos.x, 0.1, pos.z), 10)
	_spawn_impact_star(p_wall, amber, 1.38, 0.21)
	_spawn_shock_ring(p_wall, normal, amber, 0.30, 1.95, 0.26)
	_spawn_shock_ring(p_wall + normal * 0.05, normal, Color.WHITE, 0.18, 1.25, 0.17)
	spawn_cut_lines(p_wall, amber, 2)

	var tangent := normal.cross(Vector3.UP).normalized()
	if tangent.length_squared() < 0.01:
		tangent = Vector3.RIGHT
	emit_lightning_arc(p_wall - tangent * 1.9 + Vector3(0, 0.7, 0), p_wall + tangent * 1.9 - Vector3(0, 0.6, 0), amber, 0.12, 0.38, 0.22)
	emit_lightning_arc(p_wall - Vector3(0, 1.0, 0), p_wall + Vector3(0, 1.5, 0) + tangent * 0.6, Color(0.22, 0.96, 1.0), 0.10, 0.34, 0.20)
	emit_comic_shards(p_wall, 22, amber, 9.8, 4.5, 1.18, 0.52)


## Ground Shockwave / Meteor Slam / Phase Transition
func emit_shockwave(pos: Vector3, color: Color, radius: float = 3.8) -> void:
	var floor_p := Vector3(pos.x, 0.10, pos.z)
	_spawn_sparks(pos + Vector3(0, 0.35, 0), color, 32)
	emit_dust(pos, 14)
	_spawn_shock_ring(floor_p, Vector3.UP, color, 0.35, radius * 0.76, 0.28)
	_spawn_shock_ring(floor_p + Vector3(0, 0.06, 0), Vector3.UP, Color.WHITE, 0.22, radius * 0.48, 0.20)
	_spawn_impact_star(pos + Vector3(0, 0.75, 0), color, minf(1.45, radius * 0.30), 0.20)

	var bolts := 2 if GraphicsSettings.is_mobile else 3
	for i in range(bolts):
		var a := (float(i) / float(bolts)) * TAU + randf_range(-0.3, 0.3)
		var out_p := floor_p + Vector3(cos(a) * radius * 0.78, randf_range(0.15, 1.0), sin(a) * radius * 0.78)
		emit_lightning_arc(pos + Vector3(0, 0.45, 0), out_p, color, 0.11, 0.38, 0.22)
	emit_comic_shards(pos + Vector3(0, 0.4, 0), 22, color, 9.2, 4.8, 1.15, 0.54)


## Explosive Hazard Barrel Detonation
func emit_barrel_explosion(pos: Vector3) -> void:
	var fire := Color(1.0, 0.46, 0.10)
	var gold := Color(1.0, 0.88, 0.24)
	_spawn_sparks(pos + Vector3(0, 0.7, 0), fire, 44)
	emit_dust(pos, 18)
	_spawn_shock_ring(Vector3(pos.x, 0.14, pos.z), Vector3.UP, fire, 0.45, 3.6, 0.34)
	_spawn_shock_ring(pos + Vector3(0, 0.75, 0), Vector3(0.4, 0.3, 0.86).normalized(), gold, 0.30, 2.5, 0.26)
	_spawn_impact_star(pos + Vector3(0, 0.95, 0), fire, 1.65, 0.24)
	spawn_cut_lines(pos + Vector3(0, 0.9, 0), gold, 3)
	for i in range(2 if GraphicsSettings.is_mobile else 3):
		var a := (float(i) / 3.0) * TAU + randf()
		emit_lightning_arc(pos + Vector3(0, 0.7, 0), pos + Vector3(cos(a) * 3.4, randf_range(0.2, 2.2), sin(a) * 3.4), gold, 0.12, 0.45, 0.25)
	emit_comic_shards(pos + Vector3(0, 0.8, 0), 28, fire, 11.5, 6.2, 1.35, 0.58)


## Combat Gods Awakening State Ascension Explosion (Dual Rings + Skyward Lightning Pillars + Space Cuts)
func emit_awakening_burst(pos: Vector3, primary_col: Color, secondary_col: Color) -> void:
	var floor_p := Vector3(pos.x, 0.12, pos.z)
	var mid_p := pos + Vector3(0, 1.15, 0)
	_spawn_shock_ring(floor_p, Vector3.UP, primary_col, 0.35, 5.2, 0.36)
	_spawn_shock_ring(floor_p + Vector3(0, 0.10, 0), Vector3.UP, secondary_col, 0.25, 3.6, 0.26)
	_spawn_shock_ring(mid_p, Vector3(0.35, 0.85, 0.38).normalized(), Color.WHITE, 0.30, 3.0, 0.24)
	_spawn_impact_star(mid_p, primary_col, 1.85, 0.26)
	_spawn_impact_star(mid_p + Vector3(0, 0.15, 0), secondary_col, 1.25, 0.20)
	spawn_cut_lines(mid_p, primary_col, 6)

	var bolts := 4 if GraphicsSettings.is_mobile else 6
	for i in range(bolts):
		var a := (float(i) / float(bolts)) * TAU + randf_range(-0.2, 0.2)
		var out_r := randf_range(2.2, 4.2)
		var top_y := randf_range(2.4, 4.8) if i % 2 == 0 else randf_range(0.3, 1.8)
		emit_lightning_arc(
			pos + Vector3(cos(a) * 0.35, 0.2, sin(a) * 0.35),
			pos + Vector3(cos(a) * out_r, top_y, sin(a) * out_r),
			primary_col if i % 2 == 0 else secondary_col,
			0.13,
			0.45,
			0.28,
		)
	emit_comic_shards(mid_p, 30, primary_col, 10.5, 6.8, 1.25, 0.60)
	_spawn_sparks(mid_p, primary_col, 42)
	emit_dust(pos, 18)


## Continuous Lightweight Body Lightning Crackle while in Awakened State
func emit_awakened_crackle(pos: Vector3, primary_col: Color, secondary_col: Color) -> void:
	var a1 := randf() * TAU
	var a2 := a1 + randf_range(1.2, 3.6)
	var p1 := pos + Vector3(cos(a1) * 0.55, randf_range(0.25, 0.95), sin(a1) * 0.55)
	var p2 := pos + Vector3(cos(a2) * 0.65, randf_range(1.15, 2.05), sin(a2) * 0.65)
	emit_lightning_arc(p1, p2, primary_col if randf() > 0.35 else secondary_col, 0.065, 0.22, 0.13)
	if not GraphicsSettings.is_mobile or randf() < 0.5:
		emit_comic_shards(pos + Vector3(0, 0.85, 0), 3, primary_col, 3.2, 4.2, 0.65, 0.32)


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


## Cluster of Intersecting Calligraphic Space-Cut Tears (Parry / Clash / Pierce / Overdrive)
func spawn_cut_lines(center: Vector3, color: Color, count: int = 4) -> void:
	var actual := mini(count, 3 if GraphicsSettings.is_mobile else count)
	for i in range(actual):
		var offset := Vector3(randf_range(-0.55, 0.55), randf_range(-0.28, 0.48), randf_range(-0.55, 0.55))
		var base_tilt := (-0.62 if i % 2 == 0 else 0.58) + randf_range(-0.22, 0.22)
		var yaw_a := randf_range(0.0, TAU)
		emit_space_cut(
			center + offset,
			yaw_a,
			base_tilt,
			color,
			randf_range(4.4, 6.2),
			randf_range(0.38, 0.54),
			randf_range(0.20, 0.28),
			randf_range(-0.35, 0.35),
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
	p.lifetime = 0.26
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


func _get_tinted_spark_mat(color: Color) -> ParticleProcessMaterial:
	var key := color.to_html(false)
	if _tinted_spark_cache.has(key):
		return _tinted_spark_cache[key]
	var m := _spark_mat.duplicate() as ParticleProcessMaterial
	m.color = Color(color.r * 2.8, color.g * 2.8, color.b * 2.8, 1.0)
	_tinted_spark_cache[key] = m
	return m
