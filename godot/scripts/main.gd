extends Node3D

@onready var arena_node: Node3D = $Arena
@onready var vfx_node: Node3D = $CombatVfx
@onready var camera: Camera3D = $Camera3D
@onready var ui: CanvasLayer = $CyberUI

var player: CharacterBody3D
var mobile_controls: CanvasLayer
var enemies: Array[Node3D] = []
var _projectiles: Array[Dictionary] = []
var _dropped_weapons: Array[RigidBody3D] = []

var game_state: String = "title"
var current_sector: String = "duel_1v1"
var current_operative: String = "raikiri"
var current_wave: int = 0
var ai_difficulty: String = "combat_god"
var hard_locked_enemy: Node3D = null
var elapsed_sec: float = 0.0
var last_player_stats: Dictionary = {}

var _cam_pos: Vector3 = Vector3(0.0, 2.8, 7.5)
var _cam_look: Vector3 = Vector3(0.0, 1.15, 0.0)
var _cam_yaw: float = 0.0
var _title_orbit_angle: float = 0.0
var _clash_cooldown: float = 0.0
var _proj_mesh: SphereMesh


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

	_proj_mesh = SphereMesh.new()
	_proj_mesh.radius = 0.20
	_proj_mesh.height = 0.40

	var player_script := preload("res://scripts/player_controller.gd")
	player = player_script.new()
	player.process_mode = Node.PROCESS_MODE_PAUSABLE
	player.vfx = vfx_node
	add_child(player)
	player.stats_changed.connect(_on_player_stats_changed)
	player.attack_started.connect(_on_player_attack_started)
	player.attack_impact_requested.connect(_on_player_attack_impact)
	player.callout_requested.connect(_on_callout_requested)
	player.weapon_disarmed.connect(_on_player_weapon_disarmed)
	player.died.connect(_on_player_died)

	var mc_script := preload("res://scripts/mobile_controls.gd")
	mobile_controls = mc_script.new()
	add_child(mobile_controls)

	arena_node.process_mode = Node.PROCESS_MODE_PAUSABLE
	vfx_node.process_mode = Node.PROCESS_MODE_PAUSABLE

	# Connect CyberUI signals
	ui.sector_selected.connect(_on_sector_selected)
	ui.operative_selected.connect(_on_operative_selected)
	ui.difficulty_selected.connect(_on_difficulty_selected)
	ui.start_requested.connect(func(): start_sector(current_sector))
	ui.resume_requested.connect(_resume_game)
	ui.restart_requested.connect(func(): start_sector(current_sector))
	ui.return_title_requested.connect(enter_title_showcase)
	ui.toggle_stance_requested.connect(func(): player.toggle_combat_style())
	ui.quit_requested.connect(func(): get_tree().quit())

	enter_title_showcase()


func enter_title_showcase() -> void:
	get_tree().paused = false
	HitstopManager.reset()
	game_state = "title"
	if mobile_controls != null:
		mobile_controls.set_gameplay_active(false)
	_clear_combat_entities()
	arena_node.build_arena(current_sector)
	var cfg: Dictionary = CombatData.sectors[current_sector]
	player.gameplay_active = false
	player.reset_for_sector(float(cfg["arena_radius"]), Vector3(0.9, 0.05, 0.6))
	player.yaw = 0.25
	player.rotation.y = player.yaw
	ui.set_screen_mode("title")
	ui.highlight_title_selections(current_sector, current_operative, ai_difficulty)


func start_sector(sector_id: String = "") -> void:
	if sector_id != "":
		current_sector = sector_id
	get_tree().paused = false
	HitstopManager.reset()
	game_state = "playing"
	current_wave = 0
	elapsed_sec = 0.0
	hard_locked_enemy = null
	_clear_combat_entities()

	arena_node.build_arena(current_sector)
	var cfg: Dictionary = CombatData.sectors[current_sector]
	player.gameplay_active = true
	player.reset_for_sector(float(cfg["arena_radius"]), Vector3(0.0, 0.1, 7.2))

	ui.set_screen_mode("playing")
	if mobile_controls != null:
		mobile_controls.set_gameplay_active(true)
	_spawn_wave(0)
	ui.show_announcement("%s · ENGAGE!" % str(cfg["name"]), 2.2)


func _clear_combat_entities() -> void:
	for e in enemies:
		if is_instance_valid(e):
			e.queue_free()
	enemies.clear()
	for p in _projectiles:
		if is_instance_valid(p["node"]):
			p["node"].queue_free()
	_projectiles.clear()
	for w in _dropped_weapons:
		if is_instance_valid(w):
			w.queue_free()
	_dropped_weapons.clear()
	vfx_node.clear_all()


func _spawn_wave(wave_idx: int) -> void:
	var cfg: Dictionary = CombatData.sectors[current_sector]
	var waves: Array = cfg["waves"]
	if wave_idx >= waves.size():
		_finish_run(true)
		return

	if wave_idx > 0:
		ui.show_announcement("WAVE %d / %d INCOMING!" % [wave_idx + 1, waves.size()], 2.0)

	var enemy_script := preload("res://scripts/enemy_controller.gd")
	var wave_groups: Array = waves[wave_idx]
	var spawn_idx := 0
	for grp in wave_groups:
		for _i in range(int(grp["count"])):
			var e: CharacterBody3D = enemy_script.new()
			e.process_mode = Node.PROCESS_MODE_PAUSABLE
			var ang := (float(spawn_idx) - 0.5) * 0.85
			var dist := 5.2 if current_sector == "duel_1v1" else 6.8
			var pos := Vector3(sin(ang) * dist, 0.15, -cos(ang) * dist)
			add_child(e)
			e.setup_archetype(grp["type"], pos, float(cfg["arena_radius"]), ai_difficulty, vfx_node, player)
			e.defeated.connect(_on_enemy_defeated)
			e.enemy_attack_landed.connect(_on_enemy_attack_landed)
			e.projectile_requested.connect(_spawn_projectile)
			e.wall_bounced.connect(_on_enemy_wall_bounced)
			e.rival_disarmed.connect(_on_rival_disarmed)
			e.callout_requested.connect(_on_callout_requested)
			enemies.append(e)
			spawn_idx += 1


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("toggle_fullscreen"):
		ui._toggle_fullscreen()
		return

	if event.is_action_pressed("pause"):
		if game_state == "playing":
			_pause_game()
		elif game_state == "paused":
			_resume_game()
		return

	if game_state != "playing":
		return

	if event.is_action_pressed("cycle_ai"):
		var keys := CombatData.ai_profiles.keys()
		var idx := (keys.find(ai_difficulty) + 1) % keys.size()
		ai_difficulty = keys[idx]
		for e in enemies:
			if is_instance_valid(e):
				e.ai_difficulty = ai_difficulty
		ui.show_announcement("AI DIFFICULTY: " + str(CombatData.ai_profiles[ai_difficulty]["label"]), 1.5)
	elif event.is_action_pressed("lock_target"):
		_cycle_hard_lock()
	elif event.is_action_pressed("toggle_stance") and not player.armed:
		_try_pickup_player_weapon(3.5)


func _pause_game() -> void:
	game_state = "paused"
	HitstopManager.reset()
	if mobile_controls != null:
		mobile_controls.set_gameplay_active(false)
	get_tree().paused = true
	ui.show_pause_modal()


func _resume_game() -> void:
	get_tree().paused = false
	game_state = "playing"
	ui.set_screen_mode("playing")
	if mobile_controls != null:
		mobile_controls.set_gameplay_active(true)


func _cycle_hard_lock() -> void:
	var valid_enemies: Array[Node3D] = []
	for e in enemies:
		if is_instance_valid(e) and e.state != e.State.KO:
			valid_enemies.append(e)
	if valid_enemies.is_empty():
		hard_locked_enemy = null
		return
	if hard_locked_enemy == null or not valid_enemies.has(hard_locked_enemy):
		hard_locked_enemy = valid_enemies[0]
	else:
		var next_i := (valid_enemies.find(hard_locked_enemy) + 1) % valid_enemies.size()
		hard_locked_enemy = valid_enemies[next_i]


func _resolve_active_target() -> Node3D:
	if is_instance_valid(hard_locked_enemy) and hard_locked_enemy.state != hard_locked_enemy.State.KO:
		return hard_locked_enemy
	hard_locked_enemy = null
	var best: Node3D = null
	var best_d := 13.5
	for e in enemies:
		if not is_instance_valid(e) or e.state == e.State.KO:
			continue
		var d := player.global_position.distance_to(e.global_position)
		if d < best_d:
			best_d = d
			best = e
	return best


func _physics_process(delta: float) -> void:
	if game_state != "playing" or get_tree().paused:
		return

	if mobile_controls != null:
		player.touch_move_vec = mobile_controls.move_vector

	elapsed_sec += delta
	_clash_cooldown = maxf(0.0, _clash_cooldown - delta)

	# 1. Update Player Target Lock
	var active_target := _resolve_active_target()
	player.locked_target = active_target
	ui.update_target_hud(active_target)

	# 2. Physical Actor-to-Actor Anti-Clip Separation (models NEVER clip inside each other!)
	_resolve_actor_separation(delta)

	# 3. Wuthering Waves Active-Attack Counter-Parries & Blade Clashes (steel-on-steel contact!)
	if _clash_cooldown <= 0.0 and player.clash_cooldown <= 0.0 and (player.is_swinging_blade() or player.is_active_melee_swing()):
		for e in enemies:
			if not is_instance_valid(e) or e.state == e.State.KO:
				continue
			var mutual_blade: bool = player.is_swinging_blade() and bool(e.is_swinging_blade())
			var counter_parry: bool = (not mutual_blade) and bool(e.is_in_counter_parry_window())
			if not mutual_blade and not counter_parry:
				continue
			var dist := player.global_position.distance_to(e.global_position)
			if dist <= 3.8:
				_clash_cooldown = 0.42
				var mid := player.global_position.lerp(e.global_position, 0.5) + Vector3(0, 1.16, 0)
				if player.rig != null and e.rig != null:
					var pb: Dictionary = player.rig.get_blade_points()
					var eb: Dictionary = e.rig.get_blade_points()
					var raw_mid := (pb["hilt"] as Vector3).lerp(pb["tip"] as Vector3, 0.55).lerp((eb["hilt"] as Vector3).lerp(eb["tip"] as Vector3, 0.55), 0.5)
					if raw_mid.distance_to(mid) <= 1.6:
						mid = raw_mid
				var push := (player.global_position - e.global_position)
				push.y = 0.0
				push = push.normalized() if push.length_squared() > 0.001 else Vector3.BACK
				if mutual_blade:
					player.cancel_swing_from_clash(push)
					e.on_blade_clashed(-push)
					vfx_node.emit_blade_clash(mid, push)
					HitstopManager.trigger_hitstop(CombatData.HitstopTier.HEAVY, Color(1.0, 0.92, 0.38))
					FoleyAudio.play_bank("parry", -0.5, 0.96, 1.08)
					ui.spawn_world_popup(mid + Vector3(0, 0.48, 0), "BLADE CLASH", Color(1.0, 0.90, 0.32), true)
				else:
					player.on_counter_parry_clash(push)
					e.on_blade_clashed(-push)
					vfx_node.emit_blade_clash(mid, push)
					vfx_node.emit_parry_burst(mid, -push, false)
					HitstopManager.trigger_hitstop(CombatData.HitstopTier.HEAVY, Color(1.0, 0.92, 0.38))
					FoleyAudio.play_bank("parry", -0.4, 1.02, 1.14)
					var broke: bool = (e.state == e.State.STAGGERED)
					ui.spawn_world_popup(mid + Vector3(0, 0.50, 0), "VIBRATION BROKEN!" if broke else "COUNTER PARRY!", Color(1.0, 0.90, 0.32), true)
				break

	# 4. Auto-pickup fallen player weapon when running over it (+ Rival weapon recovery!)
	if not player.armed:
		_try_pickup_player_weapon(1.75)
	_step_rival_weapon_pickup()

	# 5. Step Plasma Projectiles & Deflections
	_step_projectiles(delta)

	# 6. Check Enemy Collisions into Exploding Barrels
	for e in enemies:
		if is_instance_valid(e) and Vector2(e.velocity.x, e.velocity.z).length() > 7.5:
			_check_barrel_proximity(e.global_position, 1.85)


func _resolve_actor_separation(delta: float) -> void:
	var cfg: Dictionary = CombatData.sectors.get(current_sector, CombatData.sectors["duel_1v1"])
	var lim: float = float(cfg["arena_radius"]) - 0.90
	var blend := 1.0 - exp(-22.0 * delta)

	# Player <-> Enemy grounded body separation
	for e in enemies:
		if not is_instance_valid(e) or e.state == e.State.KO or e.is_drone:
			continue
		var min_sep := 1.32 if (e.is_boss and e.archetype != "martial_rival") else 1.14
		var push: Vector3 = CombatData.compute_actor_separation_push(player.global_position, e.global_position, min_sep)
		if push.length_squared() > 0.0001:
			var p_step := push * (0.48 * blend)
			var e_step := -push * (0.52 * blend)
			player.global_position += p_step
			e.global_position += e_step
			var ph := Vector2(player.global_position.x, player.global_position.z)
			if ph.length() > lim:
				ph = ph.normalized() * lim
				player.global_position.x = ph.x
				player.global_position.z = ph.y
			var eh := Vector2(e.global_position.x, e.global_position.z)
			if eh.length() > lim:
				eh = eh.normalized() * lim
				e.global_position.x = eh.x
				e.global_position.z = eh.y

	# Enemy <-> Enemy separation in multi-enemy arenas
	for i in range(enemies.size()):
		var a := enemies[i]
		if not is_instance_valid(a) or a.state == a.State.KO or a.is_drone:
			continue
		for j in range(i + 1, enemies.size()):
			var b := enemies[j]
			if not is_instance_valid(b) or b.state == b.State.KO or b.is_drone:
				continue
			var epush: Vector3 = CombatData.compute_actor_separation_push(a.global_position, b.global_position, 1.18)
			if epush.length_squared() > 0.0001:
				a.global_position += epush * (0.5 * blend)
				b.global_position -= epush * (0.5 * blend)


func _process(delta: float) -> void:
	_update_camera(delta)
	ui.update_overlays(delta, camera, player.locked_target if game_state == "playing" else null)
	if game_state == "playing" and not last_player_stats.is_empty():
		var is_dojo := (current_sector == "dojo")
		var dps := 0
		if is_dojo and not enemies.is_empty() and is_instance_valid(enemies[0]):
			dps = enemies[0].get_dojo_dps()
		var cfg: Dictionary = CombatData.sectors[current_sector]
		var prof: Dictionary = CombatData.ai_profiles[ai_difficulty]
		var tag := "%s · W%d/%d · AI: %s" % [cfg["name"], current_wave + 1, cfg["waves"].size(), prof["label"]]
		ui.update_player_hud(last_player_stats, is_dojo, dps, tag)


func _update_camera(delta: float) -> void:
	var real_dt := delta / maxf(0.005, Engine.time_scale)
	real_dt = minf(real_dt, 0.05)

	if game_state == "title":
		_title_orbit_angle += 0.24 * real_dt
		var center := player.global_position + Vector3(-0.75, 1.10, 0.0)
		var orbit_pos := player.global_position + Vector3(sin(_title_orbit_angle) * 3.8 - 0.65, 1.72, cos(_title_orbit_angle) * 3.8)
		_cam_pos = _cam_pos.lerp(orbit_pos, 1.0 - exp(-6.0 * real_dt))
		_cam_look = _cam_look.lerp(center, 1.0 - exp(-8.0 * real_dt))
		camera.fov = lerpf(camera.fov, 48.0, 1.0 - exp(-6.0 * real_dt))
		camera.global_position = _cam_pos
		camera.look_at(_cam_look, Vector3.UP)
		return

	# Genshin Impact Heroic Third-Person Action Camera:
	# Grounded lower elevation + dynamic 3/4 dueling offset so BOTH models & sword arcs stay crisp and prominent!
	var focus := player.global_position + Vector3(0.0, 1.18, 0.0)
	var dist_back := 5.65
	var height_up := 2.15
	var target_yaw := _cam_yaw

	if is_instance_valid(player.locked_target):
		var lt: Node3D = player.locked_target
		var t_pos: Vector3 = lt.global_position + Vector3(0.0, 1.14, 0.0)
		focus = focus.lerp(t_pos, 0.42)
		var to_t := Vector2(lt.global_position.x - player.global_position.x, lt.global_position.z - player.global_position.z)
		var sep := clampf(to_t.length(), 1.8, 12.0)
		dist_back = 5.15 + sep * 0.28
		height_up = 1.95 + sep * 0.09
		if sep > 0.35:
			# Frame both fighters at a clean 3/4 heroic duel angle (~32 deg off axis) so neither hides the other!
			var duel_yaw := atan2(to_t.x, to_t.y) + PI + 0.56
			target_yaw = duel_yaw

	_cam_yaw = lerp_angle(_cam_yaw, target_yaw, 1.0 - exp(-3.4 * real_dt))
	player.camera_yaw = _cam_yaw

	var cam_offset := Vector3(sin(_cam_yaw) * dist_back, height_up - 0.88, cos(_cam_yaw) * dist_back)
	var desired_pos := focus + cam_offset
	_cam_pos = _cam_pos.lerp(desired_pos, 1.0 - exp(-8.5 * real_dt))
	_cam_look = _cam_look.lerp(focus, 1.0 - exp(-12.5 * real_dt))

	var dyn_fov := 0.0
	if is_instance_valid(player):
		if player.dash_timer > 0.0:
			dyn_fov += 2.0
		elif not player.active_attack.is_empty():
			var atk_id := str(player.active_attack.get("id", ""))
			var atk_tier := int(player.active_attack.get("tier", 0))
			if atk_tier == CombatData.HitstopTier.FINISHER or atk_id in ["combo_heavy_finisher", "execution", "spin_slash"]:
				dyn_fov -= 2.4
		if is_instance_valid(player.locked_target) and player.locked_target.wall_bounce_count > 0:
			dyn_fov += 2.0

	var shake := HitstopManager.camera_trauma * HitstopManager.camera_trauma * 0.30
	var offset := Vector3(randf_range(-shake, shake), randf_range(-shake, shake), 0.0)
	camera.global_position = _cam_pos + offset
	camera.look_at(_cam_look, Vector3.UP)
	camera.fov = lerpf(camera.fov, 54.0 + dyn_fov + HitstopManager.fov_offset, 1.0 - exp(-12.0 * real_dt))


func _on_player_attack_started(spec: Dictionary) -> void:
	for e in enemies:
		if is_instance_valid(e) and e.has_method("on_player_attack_started"):
			if e.global_position.distance_to(player.global_position) <= 9.5:
				e.on_player_attack_started(spec)


func _on_player_attack_impact(spec: Dictionary, origin: Vector3, yaw: float) -> void:
	var eff_spec := spec.duplicate()
	if player.operative_id == "vanguard" and player.combat_style == CombatData.CombatStyle.WEAPON and player.armed:
		eff_spec["guard_damage"] = float(eff_spec.get("guard_damage", 16.0)) * 1.40
		eff_spec["daze"] = float(eff_spec.get("daze", 12.0)) * 1.40

	var reach: float = float(eff_spec["reach"])
	var half_arc: float = float(eff_spec["half_arc"])
	_check_barrel_proximity(origin + Vector3(sin(yaw), 0.0, cos(yaw)) * (reach * 0.55), reach * 0.65)

	var max_local_hitlag := 0.0
	for e in enemies:
		if not is_instance_valid(e):
			continue
		if CombatData.compute_arc_hit(origin, yaw, e.global_position, reach, half_arc):
			var target_spec := eff_spec.duplicate()
			if player.operative_id == "shibu":
				var e_fwd := Vector3(sin(e.yaw), 0.0, cos(e.yaw))
				var to_p := player.global_position - e.global_position
				to_p.y = 0.0
				if to_p.length_squared() > 0.01 and e_fwd.dot(to_p.normalized()) < -0.10:
					target_spec["damage"] = float(target_spec["damage"]) * 1.25
			var res: Dictionary = e.take_hit(target_spec, origin)
			max_local_hitlag = maxf(max_local_hitlag, float(res.get("local_hitlag", 0.0)))
			if res.get("hit", false):
				var dmg_int := int(round(float(res.get("damage", 20.0))))
				var is_crit := bool(res.get("crit", false))
				player.register_hit_success(false, int(res.get("points", 120)))
				var contact_pt := e.global_position + Vector3(0.0, 1.18, 0.0)
				if player.rig != null and player.combat_style == CombatData.CombatStyle.WEAPON and player.armed:
					var pb: Dictionary = player.rig.get_blade_points()
					var blade_mid := (pb["hilt"] as Vector3).lerp(pb["tip"] as Vector3, 0.55)
					contact_pt = blade_mid.lerp(e.global_position + Vector3(0.0, 1.18, 0.0), 0.55)
				var impact_dir := (origin - e.global_position)
				impact_dir.y = 0.0
				impact_dir = impact_dir.normalized() if impact_dir.length_squared() > 0.001 else Vector3.BACK
				vfx_node.emit_impact(contact_pt, impact_dir, target_spec.get("color", Color(1.0, 0.90, 0.36)), 0.72 if is_crit else 0.54, 7 if is_crit else 5)
				var txt := ("%d!" % dmg_int) if is_crit else str(dmg_int)
				var col := Color(1.0, 0.88, 0.34) if is_crit else Color(0.96, 0.98, 1.0)
				ui.spawn_world_popup(e.global_position + Vector3(randf_range(-0.35, 0.35), 1.48, randf_range(-0.25, 0.25)), txt, col, is_crit)

				if bool(target_spec.get("is_execution", false)):
					player.hp = minf(player.max_hp, player.hp + 18.0)
					ui.spawn_world_popup(player.global_position + Vector3(0, 2.0, 0), "RIFT EXECUTION · +18 HP", Color(1.0, 0.88, 0.28), true)

				if player.operative_id == "raikiri" and (int(target_spec.get("tier", 0)) in [CombatData.HitstopTier.FINISHER, CombatData.HitstopTier.PARRY] or bool(target_spec.get("is_execution", false))):
					var chain_tgt: Node3D = null
					var chain_d := 7.5
					for other in enemies:
						if is_instance_valid(other) and other != e and other.state != other.State.KO:
							var od := e.global_position.distance_to(other.global_position)
							if od <= chain_d:
								chain_d = od
								chain_tgt = other
					if chain_tgt != null:
						chain_tgt.take_hit({"damage": 18.0, "knockback": 3.5, "daze": 10.0, "tier": CombatData.HitstopTier.LIGHT, "color": Color(0.72, 0.42, 1.0)}, e.global_position)
						vfx_node.emit_lightning_arc(e.global_position + Vector3(0, 1.15, 0), chain_tgt.global_position + Vector3(0, 1.15, 0), Color(0.76, 0.42, 1.0), 0.045, 0.22, 0.20)
					else:
						vfx_node.emit_lightning_arc(e.global_position + Vector3(0.2, 3.4, 0.0), e.global_position + Vector3(0, 1.15, 0), Color(0.76, 0.42, 1.0), 0.045, 0.22, 0.20)
				elif player.operative_id == "automaton" and int(target_spec.get("tier", 0)) == CombatData.HitstopTier.FINISHER:
					vfx_node.emit_shockwave(e.global_position, Color(1.0, 0.72, 0.22), 2.8)

	if max_local_hitlag > 0.005:
		player.trigger_attacker_hitlag(max_local_hitlag)


func _check_barrel_proximity(center: Vector3, trigger_radius: float) -> void:
	for b in arena_node.barrels:
		if not b["alive"]:
			continue
		if Vector2(b["pos"].x - center.x, b["pos"].z - center.z).length() <= trigger_radius:
			b["alive"] = false
			b["respawn"] = 12.0
			if is_instance_valid(b["node"]):
				b["node"].visible = false
			var b_pos: Vector3 = b["pos"]
			vfx_node.emit_barrel_explosion(b_pos)
			FoleyAudio.play_bank("explosion", -0.5)
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.HEAVY, Color(1.0, 0.50, 0.14))
			ui.spawn_world_popup(b_pos + Vector3(0, 1.6, 0), "BARREL BLAST!!", Color(1.0, 0.55, 0.15), true)
			var blast_spec := {
				"damage": 65.0, "knockback": 22.0, "wall_send": true,
				"daze": 42.0, "tier": CombatData.HitstopTier.HEAVY,
				"color": Color(1.0, 0.48, 0.14),
			}
			for e in enemies:
				if is_instance_valid(e) and e.global_position.distance_to(b_pos) <= 5.4:
					e.take_hit(blast_spec, b_pos)


func _spawn_projectile(origin: Vector3, dir: Vector3, speed: float, dmg: float) -> void:
	var mi := MeshInstance3D.new()
	mi.mesh = _proj_mesh
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = Color(1.0, 0.24, 0.48)
	mat.emission_enabled = true
	mat.emission = Color(1.0, 0.20, 0.45)
	mat.emission_energy_multiplier = 3.2
	mi.material_override = mat
	mi.position = origin
	add_child(mi)
	_projectiles.append({
		"node": mi, "mat": mat, "vel": dir.normalized() * speed,
		"dmg": dmg, "from_player": false, "life": 4.0,
	})


func _step_projectiles(delta: float) -> void:
	for i in range(_projectiles.size() - 1, -1, -1):
		var p: Dictionary = _projectiles[i]
		p["life"] -= delta
		var node: MeshInstance3D = p["node"]
		if p["life"] <= 0.0 or not is_instance_valid(node):
			if is_instance_valid(node):
				node.queue_free()
			_projectiles.remove_at(i)
			continue

		node.global_position += Vector3(p["vel"]) * delta

		if not p["from_player"]:
			if node.global_position.distance_to(player.global_position + Vector3(0, 1.0, 0)) <= 1.05:
				var outcome: String = player.receive_enemy_hit(float(p["dmg"]), node.global_position, false)
				if outcome == "parry":
					# Reflect plasma bolt back at nearest enemy at 2.3x speed!
					p["from_player"] = true
					p["life"] = 3.0
					p["dmg"] = 58.0
					var target := _resolve_active_target()
					var ref_dir := -Vector3(p["vel"]).normalized()
					if is_instance_valid(target):
						ref_dir = (target.global_position + Vector3(0, 1.1, 0) - node.global_position).normalized()
					p["vel"] = ref_dir * 32.0
					var mat: StandardMaterial3D = p["mat"]
					mat.albedo_color = Color(1.0, 0.92, 0.28)
					mat.emission = Color(1.0, 0.88, 0.22)
					ui.spawn_world_popup(node.global_position + Vector3(0, 0.6, 0), "DEFLECTED!!", Color(1.0, 0.92, 0.28), true)
				else:
					node.queue_free()
					_projectiles.remove_at(i)
		else:
			for e in enemies:
				if is_instance_valid(e) and node.global_position.distance_to(e.global_position + Vector3(0, 1.0, 0)) <= 1.25:
					var spec := {"damage": p["dmg"], "knockback": 14.0, "daze": 32.0, "tier": CombatData.HitstopTier.HEAVY, "color": Color(1.0, 0.90, 0.28), "wall_send": true}
					e.take_hit(spec, player.global_position)
					player.register_hit_success(false, 420)
					ui.spawn_world_popup(e.global_position + Vector3(0, 1.6, 0), "PARRY SHOT! %d" % int(p["dmg"]), Color(1.0, 0.92, 0.28), true)
					node.queue_free()
					_projectiles.remove_at(i)
					break


func _on_player_weapon_disarmed(drop_pos: Vector3, w_scene: PackedScene) -> void:
	var away := Vector3(randf_range(-1, 1), 0, randf_range(-1, 1)).normalized() * 6.5
	var rb: RigidBody3D = vfx_node.spawn_dropped_weapon(drop_pos, away, w_scene, "player", Color(0.22, 0.97, 1.0))
	_dropped_weapons.append(rb)


func _on_rival_disarmed(drop_pos: Vector3, w_scene: PackedScene) -> void:
	var away := (drop_pos - player.global_position).normalized() * 7.5
	var rb: RigidBody3D = vfx_node.spawn_dropped_weapon(drop_pos, away, w_scene, "rival", Color(1.0, 0.24, 0.48))
	_dropped_weapons.append(rb)


func _try_pickup_player_weapon(max_dist: float) -> void:
	for i in range(_dropped_weapons.size() - 1, -1, -1):
		var w: RigidBody3D = _dropped_weapons[i]
		if not is_instance_valid(w):
			_dropped_weapons.remove_at(i)
			continue
		if w.get_meta("owner_tag", "") == "player":
			if Vector2(w.global_position.x - player.global_position.x, w.global_position.z - player.global_position.z).length() <= max_dist:
				w.queue_free()
				_dropped_weapons.remove_at(i)
				player.pickup_weapon()
				return


func _step_rival_weapon_pickup() -> void:
	for e in enemies:
		if not is_instance_valid(e) or e.archetype != "martial_rival" or e.armed:
			continue
		var found := false
		for i in range(_dropped_weapons.size() - 1, -1, -1):
			var w: RigidBody3D = _dropped_weapons[i]
			if not is_instance_valid(w):
				_dropped_weapons.remove_at(i)
				continue
			if w.get_meta("owner_tag", "") == "rival":
				found = true
				e.has_dropped_weapon = true
				e.dropped_weapon_target = w.global_position
				if Vector2(w.global_position.x - e.global_position.x, w.global_position.z - e.global_position.z).length() <= 1.85:
					w.queue_free()
					_dropped_weapons.remove_at(i)
					e.pickup_rival_weapon()
				break
		if not found:
			e.has_dropped_weapon = false


func _on_enemy_attack_landed(enemy: Node3D, dmg: float, from_pos: Vector3, unblockable: bool) -> void:
	var meta: Dictionary = enemy.last_strike_meta if (is_instance_valid(enemy) and "last_strike_meta" in enemy) else {}
	var kb: float = float(meta.get("knockback", 0.0))
	var launch_up: float = float(meta.get("launch_up", 0.0))
	var disarms: bool = bool(meta.get("disarms", false))
	var s_side: int = int(meta.get("slash_side", 0))
	var outcome: String = player.receive_enemy_hit(dmg, from_pos, unblockable, kb, launch_up, disarms, s_side)
	if outcome == "parry" and is_instance_valid(enemy):
		enemy.on_attack_parried()
	elif outcome in ["hit", "block"] and is_instance_valid(enemy) and enemy.rig != null:
		enemy.rig.trigger_local_hitlag(0.044 if outcome == "hit" else 0.040, Vector3.ZERO, 0.0)


func _on_enemy_wall_bounced(_enemy: Node3D, _damage: float) -> void:
	player.register_hit_success(true, 380)


func _on_enemy_defeated(enemy: Node3D) -> void:
	enemies.erase(enemy)
	if hard_locked_enemy == enemy:
		hard_locked_enemy = null
	if enemies.is_empty() and game_state == "playing":
		current_wave += 1
		var cfg: Dictionary = CombatData.sectors[current_sector]
		if current_wave < cfg["waves"].size():
			player.hp = minf(player.max_hp, player.hp + 28.0)
			player.energy = minf(CombatData.MAX_ENERGY, player.energy + 24.0)
			player._emit_stats()
			ui.spawn_world_popup(player.global_position + Vector3(0, 2.1, 0), "WAVE SURGE · +28 HP", Color(0.24, 0.96, 0.72), true)
		_spawn_wave(current_wave)


func _on_player_died() -> void:
	if game_state != "playing":
		return
	_finish_run(false)


func _finish_run(victory: bool) -> void:
	game_state = "gameover"
	HitstopManager.reset()
	if mobile_controls != null:
		mobile_controls.set_gameplay_active(false)
	player.gameplay_active = false
	FoleyAudio.play_bank("parry" if victory else "wall_bounce", -1.5, 0.9, 1.0)

	var next_map := {"neon_city": "reactor", "reactor": "sky_tower", "sky_tower": "boss_rush"}
	var cfg: Dictionary = CombatData.sectors[current_sector]
	var rank := CombatData.compute_score_rank(player.score, player.max_combo, player.parry_count, elapsed_sec)
	ui.show_end_modal(victory, {
		"sector_id": current_sector,
		"sector_name": cfg["name"],
		"score": player.score,
		"max_combo": player.max_combo,
		"parries": player.parry_count,
		"clashes": player.blade_clash_count,
		"elapsed": elapsed_sec,
		"rank": rank,
		"next_sector": next_map.get(current_sector, ""),
	})


func _on_sector_selected(sid: String) -> void:
	current_sector = sid
	if game_state == "title":
		enter_title_showcase()


func _on_operative_selected(op_id: String) -> void:
	current_operative = op_id
	player.apply_operative(op_id)
	ui.highlight_title_selections(current_sector, current_operative, ai_difficulty)


func _on_difficulty_selected(diff_id: String) -> void:
	ai_difficulty = diff_id
	ui.highlight_title_selections(current_sector, current_operative, ai_difficulty)


func _on_callout_requested(world_pos: Vector3, text: String, color: Color) -> void:
	ui.spawn_world_popup(world_pos, text, color, true)


func _on_player_stats_changed(s: Dictionary) -> void:
	last_player_stats = s
