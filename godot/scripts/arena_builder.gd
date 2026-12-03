extends Node3D

## Next-Gen Godot 4 Cyberpunk Arena Builder:
## - ProceduralSkyMaterial + ACES Tonemap + SSR (Wet Deck Reflections!) + SSAO + Volumetric Fog + HDR Bloom
## - Custom Spatial Shader Deck (cyber_deck.gdshader)
## - 8 Perimeter Neon Pylons with OmniLight3D pools
## - MultiMeshInstance3D 36-Tower Cyberpunk Skyline + Floating HexTile Islands
## - Ambient Drifting Neon Embers (GPUParticles3D)
## - Interactive Exploding Barrels (ExplodingBarrel.glb) in Campaign Arenas

var barrels: Array[Dictionary] = []
var _floating_props: Array[Dictionary] = []
var _time: float = 0.0
var _env: Environment
var _key_light: DirectionalLight3D
var _omni_lights: Array[OmniLight3D] = []
var _embers: GPUParticles3D
var _deck_smat: ShaderMaterial


func _ready() -> void:
	add_to_group("graphics_listeners")


## Re-applies GraphicsSettings (SSR / SSAO / fog / shadows / shader / lights / particles)
## to the live arena without rebuilding it. Called on build and whenever F3 is pressed.
func apply_graphics_settings() -> void:
	if _env != null:
		_env.ssr_enabled = GraphicsSettings.use_ssr()
		_env.ssr_max_steps = maxi(8, GraphicsSettings.ssr_steps())
		_env.ssao_enabled = GraphicsSettings.use_ssao()
		_env.volumetric_fog_enabled = GraphicsSettings.use_volumetric_fog()
		_env.fog_enabled = not GraphicsSettings.use_volumetric_fog()
		_env.glow_enabled = GraphicsSettings.use_glow()
		var fast_glow := GraphicsSettings.glow_levels_fast()
		_env.set_glow_level(0, true)
		_env.set_glow_level(1, true)
		_env.set_glow_level(2, not fast_glow)
		_env.set_glow_level(4, not fast_glow)
		_env.glow_bloom = 0.12 if fast_glow else 0.20
	if not GraphicsSettings.is_mobile:
		RenderingServer.environment_set_ssao_quality(
			RenderingServer.ENV_SSAO_QUALITY_LOW if GraphicsSettings.ssao_quality_low() else RenderingServer.ENV_SSAO_QUALITY_HIGH,
			true, 0.5, 2, 50.0, 300.0)
	if _deck_smat != null:
		_deck_smat.set_shader_parameter("mobile_fast", GraphicsSettings.use_fast_deck_shader())
	if _key_light != null:
		_key_light.directional_shadow_max_distance = GraphicsSettings.shadow_distance()
		_key_light.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if (GraphicsSettings.is_mobile or GraphicsSettings.preset <= 1) else DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	var show_omnis := GraphicsSettings.use_omni_lights()
	for o in _omni_lights:
		if is_instance_valid(o):
			o.visible = show_omnis
			o.shadow_enabled = GraphicsSettings.omni_shadows()
	if is_instance_valid(_embers):
		_embers.amount = maxi(8, int(64.0 * GraphicsSettings.particle_mul()))


func build_arena(sector_id: String) -> void:
	for c in get_children():
		c.queue_free()
	barrels.clear()
	_floating_props.clear()
	_omni_lights.clear()

	var cfg: Dictionary = CombatData.sectors.get(sector_id, CombatData.sectors["neon_city"])
	var radius: float = float(cfg["arena_radius"])
	var accent: Color = cfg["accent"]
	var secondary: Color = cfg["secondary"]
	var sky_top: Color = cfg["sky_top"]
	var sky_horizon: Color = cfg["sky_horizon"]

	# 1. Procedural Sky + High-End Forward+ WorldEnvironment
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = sky_top
	sky_mat.sky_horizon_color = sky_horizon
	sky_mat.sky_curve = 0.12
	sky_mat.ground_bottom_color = Color(0.015, 0.015, 0.03)
	sky_mat.ground_horizon_color = sky_horizon.darkened(0.35)
	sky_mat.sun_angle_max = 18.0

	var sky := Sky.new()
	sky.sky_material = sky_mat

	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.72
	env.ambient_light_energy = 0.95
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.06

	env.ssr_enabled = true
	env.ssr_max_steps = 48
	env.ssr_fade_in = 0.15
	env.ssr_fade_out = 2.0

	env.ssao_enabled = true
	env.ssao_radius = 1.15
	env.ssao_intensity = 1.85

	env.glow_enabled = true
	env.set_glow_level(0, true)
	env.set_glow_level(1, true)
	env.set_glow_level(2, true)
	env.set_glow_level(4, true)
	env.glow_intensity = 0.92
	env.glow_bloom = 0.20
	env.glow_hdr_threshold = 0.92
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT

	env.volumetric_fog_enabled = true
	env.volumetric_fog_density = 0.010
	env.volumetric_fog_albedo = sky_horizon.lightened(0.15)
	env.volumetric_fog_emission = sky_top
	env.volumetric_fog_emission_energy = 0.35

	env.adjustment_enabled = true
	env.adjustment_contrast = 1.08
	env.adjustment_saturation = 1.14

	env.fog_light_color = sky_horizon.lightened(0.1)
	env.fog_density = 0.006
	env.fog_sky_affect = 0.0
	_env = env

	var world_env := WorldEnvironment.new()
	world_env.environment = env
	add_child(world_env)

	# 2. Dramatic Key, Rim & Fill Directional Lighting
	var key_light := DirectionalLight3D.new()
	key_light.rotation_degrees = Vector3(-52.0, -32.0, 0.0)
	key_light.light_color = Color(1.0, 0.94, 0.88)
	key_light.light_energy = 1.75
	key_light.shadow_enabled = true
	key_light.directional_shadow_max_distance = 55.0
	add_child(key_light)
	_key_light = key_light

	var rim_light := DirectionalLight3D.new()
	rim_light.rotation_degrees = Vector3(-24.0, 148.0, 0.0)
	rim_light.light_color = accent.lightened(0.2)
	rim_light.light_energy = 1.05
	add_child(rim_light)

	# 3. Rain-Slick Cyber-Slate Combat Deck (StaticBody3D + cyber_deck.gdshader)
	var deck := StaticBody3D.new()
	var col := CollisionShape3D.new()
	var cyl_shape := CylinderShape3D.new()
	cyl_shape.radius = radius + 2.2
	cyl_shape.height = 2.4
	col.shape = cyl_shape
	col.position.y = -1.2
	deck.add_child(col)

	var deck_mi := MeshInstance3D.new()
	var cyl_mesh := CylinderMesh.new()
	cyl_mesh.top_radius = radius + 1.4
	cyl_mesh.bottom_radius = radius + 2.8
	cyl_mesh.height = 2.4
	cyl_mesh.radial_segments = 24
	var deck_shader: Shader = load("res://shaders/cyber_deck.gdshader")
	var deck_smat := ShaderMaterial.new()
	deck_smat.shader = deck_shader
	deck_smat.set_shader_parameter("base_color", Color(0.06, 0.07, 0.105))
	deck_smat.set_shader_parameter("accent_color", accent)
	deck_smat.set_shader_parameter("secondary_color", secondary)
	deck_smat.set_shader_parameter("arena_radius", radius)
	deck_smat.set_shader_parameter("mobile_fast", GraphicsSettings.use_fast_deck_shader())
	_deck_smat = deck_smat
	deck_mi.mesh = cyl_mesh
	deck_mi.material_override = deck_smat
	deck_mi.position.y = -1.2
	deck.add_child(deck_mi)
	add_child(deck)

	# 4. Architectural Steel Wall-Bounce Perimeter Curb
	var curb_mi := MeshInstance3D.new()
	var curb_mesh := TorusMesh.new()
	curb_mesh.inner_radius = radius - 0.98
	curb_mesh.outer_radius = radius - 0.68
	curb_mesh.rings = 64
	curb_mesh.ring_segments = 12
	var curb_mat := StandardMaterial3D.new()
	curb_mat.albedo_color = Color(0.16, 0.20, 0.28)
	curb_mat.metallic = 0.80
	curb_mat.roughness = 0.36
	curb_mesh.material = curb_mat
	curb_mi.mesh = curb_mesh
	curb_mi.position.y = 0.10
	add_child(curb_mi)

	# 5. 8 Perimeter Neon Pylons + OmniLight3D Pools
	var pylon_mesh := BoxMesh.new()
	pylon_mesh.size = Vector3(1.15, 6.6, 1.15)
	var pylon_mat := StandardMaterial3D.new()
	pylon_mat.albedo_color = Color(0.08, 0.09, 0.15)
	pylon_mat.metallic = 0.68
	pylon_mat.roughness = 0.44

	var strip_mesh := BoxMesh.new()
	strip_mesh.size = Vector3(0.22, 5.8, 1.22)
	var strip_mat_a := StandardMaterial3D.new()
	strip_mat_a.albedo_color = accent
	strip_mat_a.emission_enabled = true
	strip_mat_a.emission = accent
	strip_mat_a.emission_energy_multiplier = 2.8

	var strip_mat_b := StandardMaterial3D.new()
	strip_mat_b.albedo_color = secondary
	strip_mat_b.emission_enabled = true
	strip_mat_b.emission = secondary
	strip_mat_b.emission_energy_multiplier = 2.5

	for i in range(8):
		var ang := (float(i) / 8.0) * TAU + PI / 8.0
		var p_root := Node3D.new()
		p_root.position = Vector3(sin(ang) * (radius + 0.95), 0.0, cos(ang) * (radius + 0.95))
		p_root.look_at_from_position(p_root.position, Vector3.ZERO, Vector3.UP)

		var body := MeshInstance3D.new()
		body.mesh = pylon_mesh
		body.material_override = pylon_mat
		body.position.y = 3.3
		p_root.add_child(body)

		var strip := MeshInstance3D.new()
		strip.mesh = strip_mesh
		strip.material_override = strip_mat_a if (i % 2 == 0) else strip_mat_b
		strip.position.y = 3.3
		p_root.add_child(strip)

		if i % 2 == 0:
			var omni := OmniLight3D.new()
			omni.light_color = accent
			omni.light_energy = 1.45
			omni.omni_range = 9.5
			omni.position = Vector3(0.0, 2.2, 1.2)
			p_root.add_child(omni)
			_omni_lights.append(omni)

		add_child(p_root)

	# 6. MultiMeshInstance3D 36-Skyscraper Cyberpunk Horizon Skyline
	_build_skyline(radius, accent, secondary)

	# 7. GLB HexTile Platforms & Floating Vista Islands
	if ResourceLoader.exists("res://assets/models/props/hexTile.glb"):
		var hex_scene: PackedScene = load("res://assets/models/props/hexTile.glb")
		if hex_scene != null:
			var center_hex := hex_scene.instantiate()
			center_hex.scale = Vector3(3.4, 0.16, 3.4)
			center_hex.position = Vector3(0, 0.01, 0)
			add_child(center_hex)
			_override_materials(center_hex, _make_hex_material(accent, 0.55))

			var float_coords := [
				Vector3(-radius - 11.0, 2.2, -16.0),
				Vector3(radius + 11.0, 3.0, -15.0),
				Vector3(0.0, 4.2, -radius - 14.0),
			]
			for idx in range(float_coords.size()):
				var fh := hex_scene.instantiate()
				fh.scale = Vector3(4.2, 0.35, 4.2)
				fh.position = float_coords[idx]
				add_child(fh)
				_override_materials(fh, _make_hex_material(secondary, 1.4))
				_floating_props.append({"node": fh, "base_y": float_coords[idx].y, "phase": float(idx) * 1.7})

	# 8. Dojo Tactical Target Beacons (target.glb)
	if sector_id == "dojo" and ResourceLoader.exists("res://assets/models/props/target.glb"):
		var target_scene: PackedScene = load("res://assets/models/props/target.glb")
		if target_scene != null:
			for ang_deg in [-135.0, -45.0, 0.0, 45.0, 135.0]:
				var rad := deg_to_rad(ang_deg)
				var t_inst := target_scene.instantiate()
				t_inst.scale = Vector3.ONE * 1.45
				var pos := Vector3(sin(rad) * (radius - 1.5), 0.05, -cos(rad) * (radius - 1.5))
				t_inst.position = pos
				t_inst.look_at_from_position(pos, Vector3(0, 0.9, 0), Vector3.UP)
				add_child(t_inst)

	# 9. Campaign Interactive Exploding Barrels (ExplodingBarrel.glb)
	if cfg.get("has_barrels", false) and ResourceLoader.exists("res://assets/models/props/ExplodingBarrel.glb"):
		var barrel_scene: PackedScene = load("res://assets/models/props/ExplodingBarrel.glb")
		if barrel_scene != null:
			var coords := [
				Vector3(-6.8, 0.0, -4.5),
				Vector3(6.8, 0.0, -4.5),
				Vector3(-7.2, 0.0, 5.0),
				Vector3(7.2, 0.0, 5.0),
				Vector3(0.0, 0.0, -9.2),
			]
			for c_pos in coords:
				var b_inst := barrel_scene.instantiate()
				b_inst.scale = Vector3.ONE * 1.35
				b_inst.position = c_pos
				add_child(b_inst)
				barrels.append({
					"node": b_inst,
					"pos": c_pos,
					"alive": true,
					"respawn": 0.0,
				})

	# 10. Ambient Drifting Cyber Embers
	_build_ambient_embers(radius, accent)

	apply_graphics_settings()


func _build_skyline(radius: float, accent: Color, secondary: Color) -> void:
	var count := GraphicsSettings.skyline_count()
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.instance_count = count
	var box := BoxMesh.new()
	box.size = Vector3.ONE
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.metallic = 0.55
	mat.roughness = 0.62
	box.material = mat
	mm.mesh = box

	var band_mm := MultiMesh.new()
	band_mm.transform_format = MultiMesh.TRANSFORM_3D
	band_mm.use_colors = true
	band_mm.instance_count = count
	var band_box := BoxMesh.new()
	band_box.size = Vector3(1.04, 0.06, 1.04)
	var band_mat := StandardMaterial3D.new()
	band_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	band_mat.vertex_color_use_as_albedo = true
	band_box.material = band_mat
	band_mm.mesh = band_box

	for i in range(count):
		var ang := (float(i) / float(count)) * TAU
		var dist := radius + 20.0 + float(i % 4) * 9.0
		var w := 4.8 + float(i % 5) * 1.8
		var h := 22.0 + float((i * 13) % 38)
		var pos := Vector3(sin(ang) * dist, h * 0.5 - 18.0, cos(ang) * dist)
		var basis := Basis.from_euler(Vector3(0.0, ang, 0.0)).scaled(Vector3(w, h, w))
		mm.set_instance_transform(i, Transform3D(basis, pos))
		mm.set_instance_color(i, Color(0.06, 0.07, 0.14).lightened(float(i % 3) * 0.03))

		var band_pos := Vector3(pos.x, h - 20.0, pos.z)
		var band_basis := Basis.from_euler(Vector3(0.0, ang, 0.0)).scaled(Vector3(w, 1.8, w))
		band_mm.set_instance_transform(i, Transform3D(band_basis, band_pos))
		var b_col := accent if (i % 2 == 0) else secondary
		band_mm.set_instance_color(i, b_col * 1.8)

	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)

	var band_mmi := MultiMeshInstance3D.new()
	band_mmi.multimesh = band_mm
	band_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(band_mmi)


func _build_ambient_embers(radius: float, accent: Color) -> void:
	var p := GPUParticles3D.new()
	p.position = Vector3(0.0, 2.5, 0.0)
	p.amount = 64
	p.lifetime = 5.5
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(radius * 1.2, 4.0, radius * 1.2)
	pm.direction = Vector3(0.2, 1.0, -0.1)
	pm.spread = 35.0
	pm.initial_velocity_min = 0.4
	pm.initial_velocity_max = 1.2
	pm.gravity = Vector3(0.0, 0.15, 0.0)
	p.process_material = pm

	var q := QuadMesh.new()
	q.size = Vector2(0.08, 0.08)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.albedo_color = Color(accent.r, accent.g, accent.b, 0.65)
	q.material = m
	p.draw_pass_1 = q
	add_child(p)
	_embers = p


func _process(delta: float) -> void:
	_time += delta
	for fp in _floating_props:
		var n: Node3D = fp["node"]
		if is_instance_valid(n):
			n.position.y = float(fp["base_y"]) + sin(_time * 1.1 + float(fp["phase"])) * 0.45
			n.rotation.y += 0.12 * delta

	for b in barrels:
		if not b["alive"]:
			b["respawn"] -= delta
			if b["respawn"] <= 0.0:
				b["alive"] = true
				if is_instance_valid(b["node"]):
					b["node"].visible = true


## Dark gunmetal hex plate with a faint neon tint (the raw GLB material is pure
## white and blows out under ACES + bloom).
func _make_hex_material(tint: Color, glow: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.07, 0.08, 0.12)
	m.metallic = 0.75
	m.roughness = 0.32
	m.emission_enabled = true
	m.emission = tint
	m.emission_energy_multiplier = glow * 0.12
	m.rim_enabled = true
	m.rim = 0.35
	return m


func _override_materials(root: Node, mat: Material) -> void:
	var stack: Array[Node] = [root]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is MeshInstance3D:
			(n as MeshInstance3D).material_override = mat
		for c in n.get_children():
			stack.append(c)
