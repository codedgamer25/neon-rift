extends Node3D

## Ancient Forest Clearing Arena Builder (Blender-authored modular GLBs):
## - Golden-hour / twilight / autumn / moonlit ProceduralSkyMaterial + ACES Tonemap + SSAO + Mist/Volumetric Fog
## - Mossy ashlar stone dueling courtyard (cyber_deck.gdshader) blending seamlessly into rolling hillside & layered ridges
## - Hero Torii Shrine Arch (-Z vista), 4 Blossom Trees, 6 Stone Lanterns (warm OmniLight3Ds), 6 Broken Ruin Pillars
## - MultiMeshInstance3D scatter for Cedar Forest (3 rings with open vista gap), Moss Boulders, and Fern Clusters
## - Matte painterly foliage/stone roughness + rich vermilion shrine arch + analytic upward terrain normals
## - Slanted golden god-ray shafts (forest_sunbeam.gdshader) + drifting fireflies & sakura/forest leaves (GPUParticles3D)
## - Preserves gameplay contracts: barrels (5 ExplodingBarrel.glb), Dojo target.glb beacons, and apply_graphics_settings()

const ENV_DIR := "res://assets/models/environment/"

var barrels: Array[Dictionary] = []
var _time: float = 0.0
var _env: Environment
var _key_light: DirectionalLight3D
var _omni_lights: Array[OmniLight3D] = []
var _embers: GPUParticles3D
var _leaves: GPUParticles3D
var _deck_smat: ShaderMaterial
var _sunbeams: Array[MeshInstance3D] = []


func _ready() -> void:
	add_to_group("graphics_listeners")


## Re-applies GraphicsSettings (SSAO / fog / shadows / shader / lights / particles)
## to the live arena without rebuilding it. Called on build and whenever F3 is pressed.
func apply_graphics_settings() -> void:
	if _env != null:
		_env.ssr_enabled = false
		_env.ssr_max_steps = maxi(8, GraphicsSettings.ssr_steps())
		_env.ssao_enabled = GraphicsSettings.use_ssao()
		_env.volumetric_fog_enabled = GraphicsSettings.use_volumetric_fog()
		_env.fog_enabled = not GraphicsSettings.use_volumetric_fog()
		_env.glow_enabled = GraphicsSettings.use_glow()
		var fast_glow := GraphicsSettings.glow_levels_fast()
		_env.set_glow_level(0, true)
		_env.set_glow_level(1, true)
		_env.set_glow_level(2, false)
		_env.set_glow_level(4, false)
		_env.glow_bloom = 0.03 if fast_glow else 0.05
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
	var pmul := GraphicsSettings.particle_mul()
	if is_instance_valid(_embers):
		_embers.amount = maxi(10, int(52.0 * pmul))
	if is_instance_valid(_leaves):
		_leaves.amount = maxi(10, int(44.0 * pmul))


func _terrain_height(x: float, z: float, radius: float) -> float:
	var r := sqrt(x * x + z * z)
	var edge := radius + 0.45
	if r <= edge:
		return 0.0
	var t := clampf((r - edge) / (125.0 - edge), 0.0, 1.0)
	var base_rise := pow(t, 1.24) * 14.0
	var ang := atan2(x, -z)
	# Carve a gentle valley pass directly behind the -Z shrine arch so the mountain vista breathes
	var vista_gap := exp(-pow(ang / 0.36, 2.0))
	base_rise *= (1.0 - 0.55 * vista_gap)
	var undul := (sin(x * 0.092 + z * 0.068) * 1.15 + cos(x * 0.052 - z * 0.105) * 0.90) * smoothstep(0.03, 0.38, t)
	return maxf(-0.02, base_rise + undul)


func _terrain_normal(x: float, z: float, radius: float) -> Vector3:
	var e := 0.8
	var hl := _terrain_height(x - e, z, radius)
	var hr := _terrain_height(x + e, z, radius)
	var hd := _terrain_height(x, z - e, radius)
	var hu := _terrain_height(x, z + e, radius)
	return Vector3(hl - hr, 2.0 * e, hd - hu).normalized()


func _sector_mood(sector_id: String) -> Dictionary:
	match sector_id:
		"neon_city":
			return {
				"sun_color": Color(0.84, 0.96, 0.92), "sun_energy": 1.24, "sun_rot": Vector3(-34.0, -28.0, 0.0),
				"fill_color": Color(0.36, 0.62, 0.68), "fill_energy": 0.52,
				"ambient_energy": 0.72,
				"grass_inner": Color(0.055, 0.135, 0.072), "grass_outer": Color(0.035, 0.092, 0.062),
				"foothill_col": Color(0.075, 0.155, 0.145), "mountain_col": Color(0.11, 0.21, 0.23),
				"deck_base": Color(0.20, 0.22, 0.21), "seam_col": Color(0.04, 0.08, 0.05),
				"curb_col": Color(0.18, 0.22, 0.20),
				"beam_col": Color(0.68, 0.96, 0.86), "beam_opacity": 0.10,
				"leaf_col": Color(0.58, 0.92, 0.72, 0.80), "firefly_col": Color(0.56, 1.0, 0.84, 0.84),
				"lantern_col": Color(1.0, 0.78, 0.44),
				"fog_density": 0.0056, "exposure": 0.98,
			}
		"reactor":
			return {
				"sun_color": Color(1.0, 0.74, 0.48), "sun_energy": 1.48, "sun_rot": Vector3(-26.0, -40.0, 0.0),
				"fill_color": Color(0.54, 0.44, 0.62), "fill_energy": 0.48,
				"ambient_energy": 0.76,
				"grass_inner": Color(0.14, 0.14, 0.05), "grass_outer": Color(0.11, 0.09, 0.04),
				"foothill_col": Color(0.18, 0.12, 0.11), "mountain_col": Color(0.25, 0.17, 0.20),
				"deck_base": Color(0.26, 0.22, 0.19), "seam_col": Color(0.08, 0.06, 0.04),
				"curb_col": Color(0.24, 0.20, 0.16),
				"beam_col": Color(1.0, 0.72, 0.40), "beam_opacity": 0.13,
				"leaf_col": Color(0.98, 0.42, 0.18, 0.86), "firefly_col": Color(1.0, 0.80, 0.36, 0.84),
				"lantern_col": Color(1.0, 0.68, 0.34),
				"fog_density": 0.0054, "exposure": 0.96,
			}
		"sky_tower", "boss_rush":
			return {
				"sun_color": Color(0.76, 0.83, 1.0), "sun_energy": 1.18, "sun_rot": Vector3(-38.0, -18.0, 0.0),
				"fill_color": Color(0.38, 0.44, 0.74), "fill_energy": 0.56,
				"ambient_energy": 0.72,
				"grass_inner": Color(0.045, 0.105, 0.095), "grass_outer": Color(0.032, 0.068, 0.095),
				"foothill_col": Color(0.08, 0.10, 0.19), "mountain_col": Color(0.13, 0.15, 0.28),
				"deck_base": Color(0.19, 0.20, 0.24), "seam_col": Color(0.05, 0.06, 0.09),
				"curb_col": Color(0.18, 0.19, 0.24),
				"beam_col": Color(0.70, 0.78, 1.0), "beam_opacity": 0.10,
				"leaf_col": Color(0.86, 0.74, 1.0, 0.78), "firefly_col": Color(0.80, 0.88, 1.0, 0.86),
				"lantern_col": Color(1.0, 0.78, 0.48),
				"fog_density": 0.0058, "exposure": 1.00,
			}
		_:
			# duel_1v1 & dojo: sunlit golden-hour ancient shrine glade
			return {
				"sun_color": Color(1.0, 0.88, 0.70), "sun_energy": 1.44, "sun_rot": Vector3(-30.0, -32.0, 0.0),
				"fill_color": Color(0.50, 0.70, 0.92), "fill_energy": 0.50,
				"ambient_energy": 0.78,
				"grass_inner": Color(0.062, 0.145, 0.050), "grass_outer": Color(0.040, 0.095, 0.042),
				"foothill_col": Color(0.11, 0.18, 0.14), "mountain_col": Color(0.18, 0.26, 0.34),
				"deck_base": Color(0.25, 0.24, 0.21), "seam_col": Color(0.05, 0.08, 0.04),
				"curb_col": Color(0.22, 0.23, 0.19),
				"beam_col": Color(1.0, 0.86, 0.56), "beam_opacity": 0.11,
				"leaf_col": Color(1.0, 0.70, 0.78, 0.88), "firefly_col": Color(1.0, 0.88, 0.46, 0.86),
				"lantern_col": Color(1.0, 0.72, 0.36),
				"fog_density": 0.0046, "exposure": 0.94,
			}


func build_arena(sector_id: String) -> void:
	for c in get_children():
		remove_child(c)
		c.queue_free()
	barrels.clear()
	_omni_lights.clear()
	_sunbeams.clear()
	_embers = null
	_leaves = null

	var cfg: Dictionary = CombatData.sectors.get(sector_id, CombatData.sectors["neon_city"])
	var mood := _sector_mood(sector_id)
	var radius: float = float(cfg["arena_radius"])
	var accent: Color = cfg["accent"]
	var secondary: Color = cfg["secondary"]
	var sky_top: Color = cfg["sky_top"]
	var sky_horizon: Color = cfg["sky_horizon"]

	# 1. Atmospheric Procedural Sky + Mist / Volumetric Fog + Soft Bloom
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = sky_top
	sky_mat.sky_horizon_color = sky_horizon
	sky_mat.sky_curve = 0.20
	sky_mat.ground_bottom_color = mood["grass_outer"]
	sky_mat.ground_horizon_color = sky_horizon.lerp(mood["grass_inner"], 0.45)
	sky_mat.sun_angle_max = 18.0
	sky_mat.sun_curve = 0.14

	var sky := Sky.new()
	sky.sky_material = sky_mat

	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.72
	env.ambient_light_energy = float(mood["ambient_energy"])
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = float(mood["exposure"])

	env.ssr_enabled = false
	env.ssao_enabled = true
	env.ssao_radius = 1.05
	env.ssao_intensity = 1.30

	env.glow_enabled = true
	env.set_glow_level(0, true)
	env.set_glow_level(1, true)
	env.set_glow_level(2, false)
	env.set_glow_level(4, false)
	env.glow_intensity = 0.28
	env.glow_bloom = 0.04
	env.glow_hdr_threshold = 1.35
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT

	env.volumetric_fog_enabled = GraphicsSettings.use_volumetric_fog()
	env.volumetric_fog_density = float(mood["fog_density"]) * 0.65
	env.volumetric_fog_albedo = sky_horizon.lerp(mood["sun_color"], 0.18)
	env.volumetric_fog_emission = sky_horizon * 0.22
	env.volumetric_fog_emission_energy = 0.16

	env.fog_enabled = not env.volumetric_fog_enabled
	env.fog_light_color = sky_horizon.lerp(mood["sun_color"], 0.15)
	env.fog_density = float(mood["fog_density"])
	env.fog_sky_affect = 0.08

	env.adjustment_enabled = true
	env.adjustment_contrast = 1.08
	env.adjustment_saturation = 1.12
	_env = env

	var world_env := WorldEnvironment.new()
	world_env.environment = env
	add_child(world_env)

	# 2. Warm Key Sun & Cool Canopy Bounce Fill Light
	var key_light := DirectionalLight3D.new()
	key_light.rotation_degrees = mood["sun_rot"]
	key_light.light_color = mood["sun_color"]
	key_light.light_energy = float(mood["sun_energy"])
	key_light.shadow_enabled = true
	key_light.directional_shadow_max_distance = 52.0
	add_child(key_light)
	_key_light = key_light

	var fill_light := DirectionalLight3D.new()
	fill_light.rotation_degrees = Vector3(-28.0, 142.0, 0.0)
	fill_light.light_color = mood["fill_color"]
	fill_light.light_energy = float(mood["fill_energy"])
	add_child(fill_light)

	# 3. Mossy Sandstone Courtyard Deck (StaticBody3D + cyber_deck.gdshader)
	var deck := StaticBody3D.new()
	var col := CollisionShape3D.new()
	var cyl_shape := CylinderShape3D.new()
	cyl_shape.radius = radius + 2.6
	cyl_shape.height = 2.4
	col.shape = cyl_shape
	col.position.y = -1.2
	deck.add_child(col)

	var deck_mi := MeshInstance3D.new()
	var cyl_mesh := CylinderMesh.new()
	cyl_mesh.top_radius = radius + 0.85
	cyl_mesh.bottom_radius = radius + 1.8
	cyl_mesh.height = 2.4
	cyl_mesh.radial_segments = 48
	var deck_shader: Shader = load("res://shaders/cyber_deck.gdshader")
	var deck_smat := ShaderMaterial.new()
	deck_smat.shader = deck_shader
	deck_smat.set_shader_parameter("base_color", mood["deck_base"])
	deck_smat.set_shader_parameter("seam_color", mood["seam_col"])
	deck_smat.set_shader_parameter("accent_color", accent.lerp(Color(0.28, 0.44, 0.22), 0.65))
	deck_smat.set_shader_parameter("secondary_color", secondary.lerp(Color(0.76, 0.62, 0.36), 0.68))
	deck_smat.set_shader_parameter("arena_radius", radius)
	deck_smat.set_shader_parameter("mobile_fast", GraphicsSettings.use_fast_deck_shader())
	_deck_smat = deck_smat
	deck_mi.mesh = cyl_mesh
	deck_mi.material_override = deck_smat
	deck_mi.position.y = -1.2
	deck_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	deck.add_child(deck_mi)
	add_child(deck)

	# 4. Seamless Rolling Hillside Skirt & 2-Layer Continuous Mountain Ridge Silhouettes
	_build_hillside_skirt(radius, mood["grass_inner"], mood["grass_outer"])
	_build_mountain_ridge(68.0, 2.0, 12.0, 14.0, 1.3, mood["foothill_col"], sky_horizon, 0.14)
	_build_mountain_ridge(108.0, 3.0, 24.0, 21.0, 2.9, mood["mountain_col"], sky_horizon, 0.34)

	# 5. Subtle Mossy Carved Stone Perimeter Curb (marks the wall-bounce radius cleanly)
	var curb_mi := MeshInstance3D.new()
	var curb_mesh := TorusMesh.new()
	curb_mesh.outer_radius = radius - 0.66
	curb_mesh.inner_radius = radius - 1.00
	curb_mesh.rings = 64
	curb_mesh.ring_segments = 12
	var curb_mat := StandardMaterial3D.new()
	curb_mat.albedo_color = mood["curb_col"]
	curb_mat.metallic = 0.04
	curb_mat.metallic_specular = 0.14
	curb_mat.roughness = 0.92
	curb_mesh.material = curb_mat
	curb_mi.mesh = curb_mesh
	curb_mi.position.y = 0.07
	add_child(curb_mi)

	# 6. Hero Ancient Shrine Arch (-Z vista, directly facing the player spawn at +Z)
	_place_glb("forest_shrine_arch.glb", Vector3(0.0, -0.05, -(radius + 0.9)), 0.0, Vector3.ONE * 1.24, true)

	# 7. Four Flanking Blossom Trees Framing the Dueling Glade
	var blossom_specs := [
		{"pos": Vector2(-radius - 3.0, -radius * 0.56), "rot": 0.45, "scale": 1.15},
		{"pos": Vector2(radius + 3.0, -radius * 0.56), "rot": -0.62, "scale": 1.10},
		{"pos": Vector2(-radius - 4.4, radius * 0.34), "rot": 1.25, "scale": 1.00},
		{"pos": Vector2(radius + 4.4, radius * 0.34), "rot": -1.35, "scale": 1.06},
	]
	for bs in blossom_specs:
		var bp: Vector2 = bs["pos"]
		var by := _terrain_height(bp.x, bp.y, radius) - 0.16
		_place_glb("forest_blossom_tree.glb", Vector3(bp.x, by, bp.y), float(bs["rot"]), Vector3.ONE * float(bs["scale"]), true)

	# 8. Six Stone Lanterns with Warm Pools of Light Around the Courtyard Rim
	var lantern_angles_deg := [-32.0, 32.0, -92.0, 92.0, -148.0, 148.0]
	var lantern_r := radius + 0.35
	for i in range(lantern_angles_deg.size()):
		var ang := deg_to_rad(lantern_angles_deg[i])
		var lx := sin(ang) * lantern_r
		var lz := -cos(ang) * lantern_r
		var ly := _terrain_height(lx, lz, radius) - 0.04
		_place_glb("forest_stone_lantern.glb", Vector3(lx, ly, lz), -ang, Vector3.ONE * 1.08, true)

		var omni := OmniLight3D.new()
		omni.light_color = mood["lantern_col"]
		omni.light_energy = 1.45
		omni.omni_range = 10.0
		omni.omni_attenuation = 1.35
		omni.position = Vector3(lx, ly + 1.85, lz)
		add_child(omni)
		_omni_lights.append(omni)

	# 9. Six Weathered Broken Ruin Pillars
	var pillar_angles_deg := [-56.0, 56.0, -118.0, 118.0, -168.0, 168.0]
	for i in range(pillar_angles_deg.size()):
		var ang := deg_to_rad(pillar_angles_deg[i])
		var pr := radius + 2.8 + float(i % 2) * 1.1
		var px := sin(ang) * pr
		var pz := -cos(ang) * pr
		var py := _terrain_height(px, pz, radius) - 0.14
		var p_node := _place_glb("forest_ruin_pillar.glb", Vector3(px, py, pz), float(i) * 1.15, Vector3.ONE * (0.95 + float(i % 3) * 0.16), true)
		if p_node != null:
			p_node.rotation.z = (0.04 if i % 2 == 0 else -0.03)

	# 10. MultiMeshInstance3D Scatter: Towering Cedar Forest, Moss Boulders & Fern Undergrowth
	_build_forest_scatter(radius)

	# 11. Slanted Golden Sunbeam Shafts Filtering Through the Canopy
	_build_sunbeams(radius, mood["beam_col"], float(mood["beam_opacity"]))

	# 12. Dojo Tactical Target Beacons (target.glb)
	if sector_id == "dojo" and ResourceLoader.exists("res://assets/models/props/target.glb"):
		var target_scene: PackedScene = load("res://assets/models/props/target.glb")
		if target_scene != null:
			for ang_deg in [-135.0, -45.0, 0.0, 45.0, 135.0]:
				var rad := deg_to_rad(ang_deg)
				var t_inst := target_scene.instantiate() as Node3D
				_fit_prop_scale(t_inst, 1.55, 20.0, true)
				var pos := Vector3(sin(rad) * (radius - 1.5), 0.05, -cos(rad) * (radius - 1.5))
				t_inst.position = pos
				t_inst.look_at_from_position(pos, Vector3(0, 0.9, 0), Vector3.UP)
				add_child(t_inst)

	# 13. Campaign Interactive Exploding Barrels (ExplodingBarrel.glb)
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
				var b_inst := barrel_scene.instantiate() as Node3D
				_fit_prop_scale(b_inst, 1.35, 72.105, false)
				b_inst.position = c_pos
				add_child(b_inst)
				barrels.append({
					"node": b_inst,
					"pos": c_pos,
					"alive": true,
					"respawn": 0.0,
				})

	# 14. Ambient Golden Fireflies & Drifting Forest Petals/Leaves
	_build_ambient_particles(radius, mood["firefly_col"], mood["leaf_col"])

	apply_graphics_settings()


func _fit_prop_scale(inst: Node3D, target_dim: float, fallback_raw_dim: float, use_max_dim: bool = false) -> void:
	var has_bounds := false
	var bounds := AABB()
	var stack: Array[Array] = [[inst, Transform3D.IDENTITY]]
	while not stack.is_empty():
		var item: Array = stack.pop_back()
		var n: Node = item[0]
		var xf: Transform3D = item[1]
		var cur_xf: Transform3D = xf
		if n != inst and n is Node3D:
			cur_xf = xf * (n as Node3D).transform
		if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
			var local_aabb: AABB = (n as MeshInstance3D).mesh.get_aabb()
			for i in range(8):
				var corner: Vector3 = cur_xf * local_aabb.get_endpoint(i)
				if not has_bounds:
					bounds = AABB(corner, Vector3.ZERO)
					has_bounds = true
				else:
					bounds = bounds.expand(corner)
		for c in n.get_children():
			stack.append([c, cur_xf])

	var raw_dim := fallback_raw_dim
	if has_bounds:
		var sz := bounds.size
		var measured := maxf(sz.x, maxf(sz.y, sz.z)) if use_max_dim else sz.y
		if measured >= 0.001:
			raw_dim = measured
	var s := target_dim / maxf(raw_dim, 0.001)
	inst.scale = Vector3.ONE * s


func _build_hillside_skirt(radius: float, inner_col: Color, outer_col: Color) -> void:
	var rings := 22
	var segs := 72
	var r_start := radius + 0.45
	var r_end := 125.0

	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var grid: Array[Array] = []
	var ngrid: Array[Array] = []
	for ri in range(rings + 1):
		var rt := float(ri) / float(rings)
		var r := lerpf(r_start, r_end, pow(rt, 1.35))
		var row: Array[Vector3] = []
		var nrow: Array[Vector3] = []
		for si in range(segs + 1):
			var ang := (float(si) / float(segs)) * TAU
			var x := sin(ang) * r
			var z := cos(ang) * r
			var y := _terrain_height(x, z, radius) - (0.025 if ri == 0 else 0.0)
			row.append(Vector3(x, y, z))
			nrow.append(_terrain_normal(x, z, radius))
		grid.append(row)
		ngrid.append(nrow)

	for ri in range(rings):
		var t0 := float(ri) / float(rings)
		var t1 := float(ri + 1) / float(rings)
		var c0 := inner_col.lerp(outer_col, t0)
		var c1 := inner_col.lerp(outer_col, t1)
		for si in range(segs):
			var p00: Vector3 = grid[ri][si]
			var p01: Vector3 = grid[ri][si + 1]
			var p10: Vector3 = grid[ri + 1][si]
			var p11: Vector3 = grid[ri + 1][si + 1]
			var n00: Vector3 = ngrid[ri][si]
			var n01: Vector3 = ngrid[ri][si + 1]
			var n10: Vector3 = ngrid[ri + 1][si]
			var n11: Vector3 = ngrid[ri + 1][si + 1]
			var col00 := c0.darkened(0.10 * (0.5 + 0.5 * sin(p00.x * 0.14) * cos(p00.z * 0.14)))
			var col01 := c0.darkened(0.10 * (0.5 + 0.5 * sin(p01.x * 0.14) * cos(p01.z * 0.14)))
			var col10 := c1.darkened(0.10 * (0.5 + 0.5 * sin(p10.x * 0.14) * cos(p10.z * 0.14)))
			var col11 := c1.darkened(0.10 * (0.5 + 0.5 * sin(p11.x * 0.14) * cos(p11.z * 0.14)))

			st.set_color(col00); st.set_normal(n00); st.add_vertex(p00)
			st.set_color(col01); st.set_normal(n01); st.add_vertex(p01)
			st.set_color(col11); st.set_normal(n11); st.add_vertex(p11)

			st.set_color(col00); st.set_normal(n00); st.add_vertex(p00)
			st.set_color(col11); st.set_normal(n11); st.add_vertex(p11)
			st.set_color(col10); st.set_normal(n10); st.add_vertex(p10)

	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 1.0
	mat.metallic = 0.0
	mat.metallic_specular = 0.0
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED

	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)


func _build_mountain_ridge(r_base: float, y_base: float, min_h: float, amp_h: float, phase: float, base_col: Color, haze_col: Color, haze_mix: float) -> void:
	var segs := 96
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var bot_pts: Array[Vector3] = []
	var top_pts: Array[Vector3] = []
	var normals: Array[Vector3] = []
	for i in range(segs + 1):
		var ang := (float(i) / float(segs)) * TAU
		var r_wave := r_base + 5.0 * sin(ang * 4.0 + phase) + 3.0 * cos(ang * 9.0 - phase)
		var h := min_h + amp_h * (
			0.48 * (0.5 + 0.5 * sin(ang * 3.0 + phase))
			+ 0.30 * (0.5 + 0.5 * sin(ang * 7.0 + phase * 1.7))
			+ 0.22 * (0.5 + 0.5 * cos(ang * 12.0 - phase * 0.8))
		)
		# Gently lower the ridge right behind the -Z shrine arch to frame the sunlit sky gap
		var ang_back := absf(wrapf(ang - PI, -PI, PI))
		if ang_back < 0.50:
			h *= lerpf(0.58, 1.0, smoothstep(0.0, 0.50, ang_back))
		bot_pts.append(Vector3(sin(ang) * (r_wave - 3.0), y_base, cos(ang) * (r_wave - 3.0)))
		top_pts.append(Vector3(sin(ang) * r_wave, y_base + h, cos(ang) * r_wave))
		normals.append(Vector3(-sin(ang), 0.38, -cos(ang)).normalized())

	var col_bot := base_col.lerp(haze_col, haze_mix * 0.55)
	var col_top := base_col.lerp(haze_col, haze_mix)

	for i in range(segs):
		var b0: Vector3 = bot_pts[i]
		var b1: Vector3 = bot_pts[i + 1]
		var t0: Vector3 = top_pts[i]
		var t1: Vector3 = top_pts[i + 1]
		var n0: Vector3 = normals[i]
		var n1: Vector3 = normals[i + 1]

		st.set_color(col_bot); st.set_normal(n0); st.add_vertex(b0)
		st.set_color(col_bot); st.set_normal(n1); st.add_vertex(b1)
		st.set_color(col_top); st.set_normal(n1); st.add_vertex(t1)

		st.set_color(col_bot); st.set_normal(n0); st.add_vertex(b0)
		st.set_color(col_top); st.set_normal(n1); st.add_vertex(t1)
		st.set_color(col_top); st.set_normal(n0); st.add_vertex(t0)

	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 1.0
	mat.metallic = 0.0
	mat.metallic_specular = 0.0
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED

	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)


func _soften_material(mat: Material) -> Material:
	if mat is StandardMaterial3D:
		var sm := (mat as StandardMaterial3D).duplicate() as StandardMaterial3D
		var nm := sm.resource_name.to_lower()
		if nm.contains("lantern"):
			sm.emission_energy_multiplier = 2.6
			return sm
		if nm.contains("bronze"):
			sm.roughness = maxf(sm.roughness, 0.42)
			return sm
		if nm.contains("vermilion"):
			sm.albedo_color = Color(0.56, 0.11, 0.08)
			sm.roughness = 0.78
			sm.metallic_specular = 0.16
			return sm
		if nm.contains("blossom"):
			sm.roughness = 0.94
			sm.roughness_texture = null
			sm.metallic_specular = 0.08
			sm.emission_energy_multiplier = 0.18
			return sm
		if nm.contains("pine") or nm.contains("fern"):
			sm.roughness = 0.96
			sm.roughness_texture = null
			sm.metallic_specular = 0.06
			sm.normal_scale = 0.45
			return sm
		if nm.contains("bark"):
			sm.roughness = 0.94
			sm.roughness_texture = null
			sm.metallic_specular = 0.08
			sm.normal_scale = 0.65
			return sm
		if nm.contains("stone"):
			sm.roughness = 0.92
			sm.roughness_texture = null
			sm.metallic_specular = 0.10
			sm.emission_energy_multiplier = 0.22
			return sm
		sm.roughness = maxf(sm.roughness, 0.85)
		sm.metallic_specular = minf(sm.metallic_specular, 0.14)
		return sm
	return mat


func _build_forest_scatter(radius: float) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 20261220

	# 1. Cedar forest rings (28..52 trees scaled by GraphicsSettings.skyline_count())
	var cedar_mesh := _extract_mesh_from_glb(ENV_DIR + "forest_cedar_tree.glb")
	if cedar_mesh != null:
		var target_count := clampi(int(round(float(GraphicsSettings.skyline_count()) * 1.15)), 28, 52)
		var xforms: Array[Transform3D] = []
		var ring_defs := [
			{"r_min": radius + 4.8, "r_max": radius + 10.5, "frac": 0.34, "s_min": 0.92, "s_max": 1.24, "gap": 0.32},
			{"r_min": radius + 12.0, "r_max": radius + 22.0, "frac": 0.36, "s_min": 1.15, "s_max": 1.55, "gap": 0.28},
			{"r_min": radius + 24.0, "r_max": radius + 36.0, "frac": 0.30, "s_min": 1.35, "s_max": 1.85, "gap": 0.22},
		]
		for rd in ring_defs:
			var ring_n := maxi(6, int(round(float(target_count) * float(rd["frac"]))))
			for i in range(ring_n):
				var ang := (float(i) / float(ring_n)) * TAU + rng.randf_range(-0.14, 0.14)
				var ang_from_neg_z := absf(wrapf(ang, -PI, PI))
				if float(rd["gap"]) > 0.0 and ang_from_neg_z < float(rd["gap"]):
					continue
				var dist := rng.randf_range(float(rd["r_min"]), float(rd["r_max"]))
				var tx := sin(ang) * dist
				var tz := -cos(ang) * dist
				var ty := _terrain_height(tx, tz, radius) - 0.35
				var sc := rng.randf_range(float(rd["s_min"]), float(rd["s_max"]))
				var basis := Basis.from_euler(Vector3(rng.randf_range(-0.04, 0.04), rng.randf() * TAU, rng.randf_range(-0.04, 0.04))).scaled(Vector3.ONE * sc)
				xforms.append(Transform3D(basis, Vector3(tx, ty, tz)))
		_spawn_multimesh(cedar_mesh, xforms, false)

	# 2. Moss boulders framing the clearing edge & hillside
	var boulder_mesh := _extract_mesh_from_glb(ENV_DIR + "forest_moss_boulder.glb")
	if boulder_mesh != null:
		var bxforms: Array[Transform3D] = []
		for i in range(22):
			var ang := (float(i) / 22.0) * TAU + rng.randf_range(-0.16, 0.16)
			if absf(wrapf(ang, -PI, PI)) < 0.24:
				continue
			var dist := rng.randf_range(radius + 1.1, radius + 18.0)
			var bx := sin(ang) * dist
			var bz := -cos(ang) * dist
			var by := _terrain_height(bx, bz, radius) - 0.18
			var sc := rng.randf_range(0.72, 1.45)
			var basis := Basis.from_euler(Vector3(rng.randf_range(-0.08, 0.08), rng.randf() * TAU, rng.randf_range(-0.08, 0.08))).scaled(Vector3(sc * rng.randf_range(0.88, 1.25), sc * rng.randf_range(0.78, 1.15), sc))
			bxforms.append(Transform3D(basis, Vector3(bx, by, bz)))
		_spawn_multimesh(boulder_mesh, bxforms, false)

	# 3. Lush fern clusters around the courtyard stone rim & tree bases
	var fern_mesh := _extract_mesh_from_glb(ENV_DIR + "forest_fern_cluster.glb")
	if fern_mesh != null:
		var fxforms: Array[Transform3D] = []
		for i in range(44):
			var ang := (float(i) / 44.0) * TAU + rng.randf_range(-0.12, 0.12)
			if absf(wrapf(ang, -PI, PI)) < 0.16:
				continue
			var dist := rng.randf_range(radius + 0.55, radius + 13.5)
			var fx := sin(ang) * dist
			var fz := -cos(ang) * dist
			var fy := _terrain_height(fx, fz, radius) - 0.06
			var sc := rng.randf_range(0.88, 1.65)
			var basis := Basis.from_euler(Vector3(0.0, rng.randf() * TAU, 0.0)).scaled(Vector3.ONE * sc)
			fxforms.append(Transform3D(basis, Vector3(fx, fy, fz)))
		_spawn_multimesh(fern_mesh, fxforms, false)


func _spawn_multimesh(mesh: Mesh, xforms: Array[Transform3D], cast_shadow: bool) -> void:
	if xforms.is_empty():
		return
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.instance_count = xforms.size()
	mm.mesh = mesh
	for i in range(xforms.size()):
		mm.set_instance_transform(i, xforms[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)


func _extract_mesh_from_glb(res_path: String) -> Mesh:
	if not ResourceLoader.exists(res_path):
		return null
	var scene: PackedScene = load(res_path)
	if scene == null:
		return null
	var inst := scene.instantiate()
	var mesh_out: Mesh = null
	var stack: Array[Node] = [inst]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
			var src_mesh: Mesh = (n as MeshInstance3D).mesh
			var arr_mesh := ArrayMesh.new()
			for s in range(src_mesh.get_surface_count()):
				arr_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, src_mesh.surface_get_arrays(s))
				var mat: Material = (n as MeshInstance3D).get_surface_override_material(s)
				if mat == null:
					mat = src_mesh.surface_get_material(s)
				if mat != null:
					arr_mesh.surface_set_material(s, _soften_material(mat))
			mesh_out = arr_mesh
			break
		for c in n.get_children():
			stack.append(c)
	inst.free()
	return mesh_out


func _place_glb(filename: String, pos: Vector3, rot_y: float, sc: Vector3, cast_shadow: bool) -> Node3D:
	var path := ENV_DIR + filename
	if not ResourceLoader.exists(path):
		return null
	var scene: PackedScene = load(path)
	if scene == null:
		return null
	var inst := scene.instantiate() as Node3D
	if inst == null:
		return null
	inst.position = pos
	inst.rotation.y = rot_y
	inst.scale = sc
	var stack: Array[Node] = [inst]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is MeshInstance3D:
			var mi := n as MeshInstance3D
			if not cast_shadow:
				mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			if mi.mesh != null:
				for s in range(mi.mesh.get_surface_count()):
					var mat: Material = mi.get_surface_override_material(s)
					if mat == null:
						mat = mi.mesh.surface_get_material(s)
					if mat != null:
						mi.set_surface_override_material(s, _soften_material(mat))
		for c in n.get_children():
			stack.append(c)
	add_child(inst)
	return inst


func _build_sunbeams(radius: float, beam_color: Color, opacity: float) -> void:
	var sh: Shader = load("res://shaders/forest_sunbeam.gdshader")
	if sh == null:
		return
	var mat := ShaderMaterial.new()
	mat.shader = sh
	mat.set_shader_parameter("u_color", beam_color)
	mat.set_shader_parameter("u_opacity", opacity)

	var specs := [
		{"pos": Vector3(-5.5, 9.5, -radius * 0.72), "rot": Vector3(-12.0, 22.0, -24.0), "size": Vector2(6.5, 22.0)},
		{"pos": Vector3(1.2, 10.2, -radius * 0.85), "rot": Vector3(-10.0, -14.0, -24.0), "size": Vector2(8.0, 24.0)},
		{"pos": Vector3(7.4, 9.2, -radius * 0.42), "rot": Vector3(-14.0, 34.0, -24.0), "size": Vector2(5.8, 21.0)},
		{"pos": Vector3(-8.2, 8.8, 1.5), "rot": Vector3(-8.0, 12.0, -24.0), "size": Vector2(5.4, 20.0)},
		{"pos": Vector3(4.5, 9.6, 3.8), "rot": Vector3(-12.0, -26.0, -24.0), "size": Vector2(6.2, 21.0)},
	]
	for sp in specs:
		var q := QuadMesh.new()
		q.size = sp["size"]
		var mi := MeshInstance3D.new()
		mi.mesh = q
		mi.material_override = mat
		mi.position = sp["pos"]
		mi.rotation_degrees = sp["rot"]
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)
		_sunbeams.append(mi)


func _build_ambient_particles(radius: float, firefly_col: Color, leaf_col: Color) -> void:
	# Golden drifting forest fireflies
	var p := GPUParticles3D.new()
	p.position = Vector3(0.0, 2.6, 0.0)
	p.amount = 52
	p.lifetime = 6.0
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(radius * 1.15, 3.6, radius * 1.15)
	pm.direction = Vector3(0.25, 0.85, -0.15)
	pm.spread = 55.0
	pm.initial_velocity_min = 0.25
	pm.initial_velocity_max = 0.85
	pm.gravity = Vector3(0.0, 0.05, 0.0)
	p.process_material = pm

	var q := QuadMesh.new()
	q.size = Vector2(0.09, 0.09)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.albedo_color = firefly_col
	q.material = m
	p.draw_pass_1 = q
	add_child(p)
	_embers = p

	# Drifting sakura blossoms / autumn maple / spirit leaves
	var lp := GPUParticles3D.new()
	lp.position = Vector3(-4.0, 8.2, -2.0)
	lp.amount = 44
	lp.lifetime = 7.5
	var lpm := ParticleProcessMaterial.new()
	lpm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	lpm.emission_box_extents = Vector3(radius * 1.25, 2.2, radius * 1.25)
	lpm.direction = Vector3(0.75, -0.55, 0.30)
	lpm.spread = 32.0
	lpm.initial_velocity_min = 0.8
	lpm.initial_velocity_max = 1.9
	lpm.gravity = Vector3(0.22, -0.35, 0.08)
	lpm.angular_velocity_min = -45.0
	lpm.angular_velocity_max = 45.0
	lp.process_material = lpm

	var lq := QuadMesh.new()
	lq.size = Vector2(0.16, 0.10)
	var lm := StandardMaterial3D.new()
	lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	lm.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	lm.cull_mode = BaseMaterial3D.CULL_DISABLED
	lm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	lm.albedo_color = leaf_col
	lq.material = lm
	lp.draw_pass_1 = lq
	add_child(lp)
	_leaves = lp


func _process(delta: float) -> void:
	_time += delta
	for b in barrels:
		if not b["alive"]:
			b["respawn"] -= delta
			if b["respawn"] <= 0.0:
				b["alive"] = true
				if is_instance_valid(b["node"]):
					b["node"].visible = true
