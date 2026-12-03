extends CharacterBody3D

signal stats_changed(stats: Dictionary)
signal attack_started(spec: Dictionary)
signal attack_impact_requested(spec: Dictionary, origin: Vector3, yaw: float)
signal callout_requested(world_pos: Vector3, text: String, color: Color)
signal weapon_disarmed(drop_pos: Vector3, weapon_scene: PackedScene)
signal died

const BASE_MOVE_SPEED: float = 9.4
const JUMP_VELOCITY: float = 11.4
const GRAVITY: float = 28.0
const DASH_SPEED: float = 25.0
const DASH_DURATION: float = 0.22

var rig: Node3D
var vfx: Node3D
var locked_target: Node3D = null
var arena_radius: float = 15.0
var gameplay_active: bool = false
var touch_move_vec: Vector2 = Vector2.ZERO

var operative_id: String = "raikiri"
var operative_stance: String = "iaido"
var op_accent: Color = Color(0.76, 0.33, 1.0)
var speed_mul: float = 1.06
var damage_mul: float = 1.04

var hp: float = 120.0
var max_hp: float = 120.0
var energy: float = 40.0
var guard_meter: float = 100.0
var guard_broken: bool = false
var guard_regen_delay: float = 0.0
var guard_recoil_timer: float = 0.0
var guard_break_timer: float = 0.0
var parry_anim_timer: float = 0.0
var player_daze: float = 0.0
var stagger_timer: float = 0.0

var combat_style: int = CombatData.CombatStyle.WEAPON
var armed: bool = true
var yaw: float = PI

var jumps_left: int = 2
var coyote_timer: float = 0.0
var jump_buffer: float = 0.0
var air_dashes_left: int = 2
var dash_timer: float = 0.0
var dash_dir: Vector3 = Vector3.FORWARD
var dash_cooldown: float = 0.0
var stride_dust_accum: float = 0.0
var _was_on_floor: bool = true
var land_timer: float = 0.0
var air_flip_timer: float = 0.0
var zanshin_timer: float = 0.0
var last_attack_id: String = ""
var hit_react_timer: float = 0.0
var hit_react_zone: String = "jaw_head"
var hit_react_side: int = -1

var weave_timer: float = 0.0
var weave_dir: int = 1
var weave_cooldown: float = 0.0
var slip_triggered_this_weave: bool = false
var is_guarding: bool = false
var guard_hold_sec: float = 0.0
var parry_window_timer: float = 0.0
var counter_window_timer: float = 0.0
var counter_step: int = 0

var combo_step: int = 0
var active_attack: Dictionary = {}
var attack_timer: float = 0.0
var hits_fired_in_swing: int = 0
var combo_window_timer: float = 0.0
var combo_decay_timer: float = 0.0
var buffered_action: String = ""
var buffer_timer: float = 0.0
var is_diving_slam: bool = false

var combo_count: int = 0
var max_combo: int = 0
var parry_count: int = 0
var wall_bounce_count: int = 0
var dash_cancel_count: int = 0
var blade_clash_count: int = 0
var score: int = 0
var last_move_name: String = ""

var is_awakened: bool = false
var awakening_timer: float = 0.0
var _awaken_crackle_cd: float = 0.0
var _awaken_ghost_cd: float = 0.0
var player_wall_bounce_count: int = 0


func _ready() -> void:
	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.42
	cap.height = 1.82
	col.shape = cap
	col.position.y = 0.91
	add_child(col)

	if GraphicsSettings.is_mobile:
		for act in ["attack_light", "attack_heavy", "lock_target"]:
			for ev in InputMap.action_get_events(act):
				if ev is InputEventMouseButton:
					InputMap.action_erase_event(act, ev)

	var rig_script := preload("res://scripts/actor_rig.gd")
	rig = rig_script.new()
	add_child(rig)
	apply_operative(operative_id)


func apply_operative(op_id: String) -> void:
	operative_id = op_id
	var cfg: Dictionary = CombatData.operatives.get(op_id, CombatData.operatives["raikiri"])
	operative_stance = str(cfg.get("stance", "iaido"))
	op_accent = cfg["accent"]
	speed_mul = float(cfg["speed_mul"])
	damage_mul = float(cfg["damage_mul"])
	if rig != null:
		rig.setup(cfg["actor_glb"], cfg["weapon_glb"], float(cfg["height"]), op_accent, false, operative_stance)
		rig.set_weapon_visible(combat_style == CombatData.CombatStyle.WEAPON and armed)
	_emit_stats()


func reset_for_sector(new_radius: float, start_pos: Vector3 = Vector3(0.0, 0.1, 7.5)) -> void:
	arena_radius = new_radius
	position = start_pos
	velocity = Vector3.ZERO
	yaw = PI
	rotation.y = yaw
	hp = max_hp
	energy = 45.0
	guard_meter = CombatData.MAX_GUARD_METER
	guard_broken = false
	guard_hold_sec = 0.0
	guard_recoil_timer = 0.0
	guard_break_timer = 0.0
	parry_anim_timer = 0.0
	zanshin_timer = 0.0
	land_timer = 0.0
	air_flip_timer = 0.0
	hit_react_timer = 0.0
	player_daze = 0.0
	stagger_timer = 0.0
	combo_step = 0
	counter_step = 0
	counter_window_timer = 0.0
	active_attack = {}
	buffered_action = ""
	combo_count = 0
	max_combo = 0
	parry_count = 0
	wall_bounce_count = 0
	dash_cancel_count = 0
	blade_clash_count = 0
	score = 0
	last_move_name = ""
	armed = true
	is_diving_slam = false
	is_awakened = false
	awakening_timer = 0.0
	_awaken_crackle_cd = 0.0
	_awaken_ghost_cd = 0.0
	player_wall_bounce_count = 0
	if rig != null:
		rig.set_weapon_visible(combat_style == CombatData.CombatStyle.WEAPON and armed)
		rig.set_awakened(false)
	_emit_stats()


func is_attacking() -> bool:
	return not active_attack.is_empty() and attack_timer <= float(active_attack.get("active_end", 0.25))


func is_recovery_vulnerable() -> bool:
	if stagger_timer > 0.0 or guard_broken:
		return true
	if active_attack.is_empty():
		return false
	return attack_timer > float(active_attack.get("active_end", 0.25))


func is_airborne() -> bool:
	return not is_on_floor()


func is_stunned() -> bool:
	return stagger_timer > 0.0 or guard_broken or hit_react_timer > 0.08


func is_swinging_blade() -> bool:
	if active_attack.is_empty():
		return false
	if combat_style != CombatData.CombatStyle.WEAPON or not armed:
		return false
	if not active_attack.get("blade_swing", false):
		return false
	return attack_timer >= float(active_attack["active_start"]) * 0.75 and attack_timer <= float(active_attack["active_end"]) * 1.15


func cancel_swing_from_clash(push_dir: Vector3) -> void:
	active_attack = {}
	attack_timer = 0.0
	blade_clash_count += 1
	counter_window_timer = CombatData.COUNTER_CHAIN_WINDOW_SEC
	counter_step = 0
	energy = minf(CombatData.MAX_ENERGY, energy + 18.0)
	velocity.x = push_dir.x * 11.5
	velocity.z = push_dir.z * 11.5
	_emit_stats()


func pickup_weapon() -> void:
	armed = true
	combat_style = CombatData.CombatStyle.WEAPON
	if rig != null:
		rig.set_weapon_visible(true)
	FoleyAudio.play_bank("blade_draw", -2.0, 1.0, 1.1)
	callout_requested.emit(global_position + Vector3(0, 1.9, 0), "BLADE RECOVERED!!", Color(0.22, 0.97, 1.0))
	_emit_stats()


func _physics_process(delta: float) -> void:
	if not gameplay_active:
		if rig != null:
			rig.update_combat_pose({
				"delta": delta,
				"mode": "title",
				"is_hand_to_hand": combat_style == CombatData.CombatStyle.HAND_TO_HAND or not armed,
				"stance": operative_stance,
			})
		if vfx != null and rig != null:
			var bp0: Dictionary = rig.get_blade_points()
			vfx.sample_blade_trail("player", bp0["hilt"], bp0["tip"], false, op_accent, delta)
		return

	if hp <= 0.0:
		return

	# Timers
	dash_cooldown = maxf(0.0, dash_cooldown - delta)
	weave_cooldown = maxf(0.0, weave_cooldown - delta)
	parry_window_timer = maxf(0.0, parry_window_timer - delta)
	parry_anim_timer = maxf(0.0, parry_anim_timer - delta)
	guard_recoil_timer = maxf(0.0, guard_recoil_timer - delta)
	guard_break_timer = maxf(0.0, guard_break_timer - delta)
	zanshin_timer = maxf(0.0, zanshin_timer - delta)
	land_timer = maxf(0.0, land_timer - delta)
	air_flip_timer = maxf(0.0, air_flip_timer - delta)
	hit_react_timer = maxf(0.0, hit_react_timer - delta)
	if counter_window_timer > 0.0:
		counter_window_timer = maxf(0.0, counter_window_timer - delta)
		if counter_window_timer <= 0.0:
			counter_step = 0

	if combo_count > 0:
		combo_decay_timer -= delta
		if combo_decay_timer <= 0.0:
			combo_count = 0
			last_move_name = ""

	if buffer_timer > 0.0:
		buffer_timer = maxf(0.0, buffer_timer - delta)
		if buffer_timer <= 0.0:
			buffered_action = ""

	if player_daze > 0.0 and stagger_timer <= 0.0:
		player_daze = maxf(0.0, player_daze - 14.0 * delta)

	if is_awakened:
		awakening_timer = maxf(0.0, awakening_timer - delta)
		_awaken_crackle_cd -= delta
		_awaken_ghost_cd -= delta
		if _awaken_crackle_cd <= 0.0:
			_awaken_crackle_cd = 0.24 if GraphicsSettings.is_mobile else 0.16
			if vfx != null:
				vfx.emit_awakened_crackle(global_position, Color(1.0, 0.88, 0.22), Color(0.18, 0.96, 1.0))
		if awakening_timer <= 0.0:
			is_awakened = false
			if rig != null:
				rig.set_awakened(false)
			callout_requested.emit(global_position + Vector3(0, 1.9, 0), "AWAKENING ENDED", Color(0.65, 0.82, 1.0))

	if guard_regen_delay > 0.0:
		guard_regen_delay = maxf(0.0, guard_regen_delay - delta)
	elif not is_guarding and guard_meter < CombatData.MAX_GUARD_METER:
		var regen_mul := 2.0 if is_awakened else 1.0
		guard_meter = minf(CombatData.MAX_GUARD_METER, guard_meter + CombatData.GUARD_REGEN_PER_SEC * regen_mul * delta)
		if guard_broken and guard_meter >= 40.0:
			guard_broken = false

	if stagger_timer > 0.0:
		stagger_timer = maxf(0.0, stagger_timer - delta)
		velocity.x = lerpf(velocity.x, 0.0, 1.0 - exp(-8.0 * delta))
		velocity.z = lerpf(velocity.z, 0.0, 1.0 - exp(-8.0 * delta))
		if not is_on_floor():
			velocity.y -= GRAVITY * delta
		move_and_slide()
		if rig != null:
			var gb_p := 1.0 - clampf(stagger_timer / CombatData.GUARD_BREAK_STUN_SEC, 0.0, 1.0)
			rig.update_combat_pose({
				"delta": delta,
				"mode": "guard_break",
				"is_hand_to_hand": combat_style == CombatData.CombatStyle.HAND_TO_HAND or not armed,
				"stance": operative_stance,
				"sub_progress": gb_p,
			})
		_emit_stats()
		return

	# Stance toggle [C]
	if Input.is_action_just_pressed("toggle_stance") and active_attack.is_empty():
		toggle_combat_style()

	# Guard / Tight Parry [L] — allows instant parry-cancel out of idle/run/guard!
	if Input.is_action_just_pressed("parry") and not guard_broken:
		is_guarding = true
		guard_hold_sec = 0.0
		parry_window_timer = CombatData.PERFECT_PARRY_WINDOW_SEC
		zanshin_timer = 0.0
		if is_instance_valid(locked_target):
			var to_e := locked_target.global_position - global_position
			if Vector2(to_e.x, to_e.z).length_squared() > 0.04:
				yaw = atan2(to_e.x, to_e.z)
	elif Input.is_action_pressed("parry") and not guard_broken:
		is_guarding = true
		guard_hold_sec += delta
	else:
		is_guarding = false
		guard_hold_sec = 0.0

	# Micro-Weave [E] — picks left (-1), right (+1), or duck (0) from movement stick/keys!
	if Input.is_action_just_pressed("weave") and weave_cooldown <= 0.0:
		var mv_w := _get_move_vector()
		var right_v := Vector3(cos(yaw), 0.0, -sin(yaw))
		var fwd_v := Vector3(sin(yaw), 0.0, cos(yaw))
		var lat := mv_w.dot(right_v)
		var back := mv_w.dot(fwd_v)
		if absf(lat) > 0.25:
			weave_dir = -1 if lat < 0.0 else 1
		elif back < -0.35:
			weave_dir = 0
		else:
			weave_dir = -weave_dir if weave_dir != 0 else 1
		weave_timer = CombatData.MICRO_WEAVE_DURATION
		weave_cooldown = CombatData.MICRO_WEAVE_COOLDOWN * (0.72 if is_awakened else 1.0)
		slip_triggered_this_weave = false
		zanshin_timer = 0.0
		FoleyAudio.play_bank("dash", -4.0, 1.05, 1.18)
		if vfx != null:
			vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.88, 0.24) if is_awakened else Color(0.25, 0.88, 1.0))

	if weave_timer > 0.0:
		weave_timer = maxf(0.0, weave_timer - delta)

	# Dash & Step-Vanish Dash-Cancel [Shift]
	if Input.is_action_just_pressed("dash") and dash_cooldown <= 0.0:
		_trigger_dash()

	# Jump & Double-Jump [Space]
	var on_floor := is_on_floor()
	if on_floor:
		if not _was_on_floor:
			land_timer = 0.24
		coyote_timer = 0.12
		jumps_left = 2
		air_dashes_left = 3 if is_awakened else 2
		player_wall_bounce_count = 0
		if is_diving_slam:
			is_diving_slam = false
			_detonate_ground_slam()
	else:
		coyote_timer = maxf(0.0, coyote_timer - delta)
	_was_on_floor = on_floor

	if Input.is_action_just_pressed("jump"):
		jump_buffer = 0.14
	else:
		jump_buffer = maxf(0.0, jump_buffer - delta)

	if jump_buffer > 0.0 and (coyote_timer > 0.0 or jumps_left > 0):
		var is_double := not on_floor and jumps_left == 1
		active_attack = {}
		zanshin_timer = 0.0
		velocity.y = JUMP_VELOCITY * (1.10 if is_awakened else 1.0)
		jumps_left = maxi(0, jumps_left - 1)
		coyote_timer = 0.0
		jump_buffer = 0.0
		if is_double:
			air_flip_timer = 0.36
		FoleyAudio.play_bank("whoosh_light", -7.0, 1.12, 1.22)
		if vfx != null:
			vfx.emit_dust(global_position, 6)

	# Combat Inputs (Meter Specials + Combos)
	if Input.is_action_just_pressed("overdrive"):
		_request_attack("overdrive")
	elif Input.is_action_just_pressed("special_3"):
		_request_attack("special_pierce")
	elif Input.is_action_just_pressed("special_2"):
		_request_attack("special_shockwave")
	elif Input.is_action_just_pressed("special_1"):
		_request_attack("special_flurry")
	elif Input.is_action_just_pressed("launcher"):
		_request_attack("launcher")
	elif Input.is_action_just_pressed("attack_heavy"):
		_request_attack("heavy")
	elif Input.is_action_just_pressed("attack_light"):
		_request_attack("dash_strike" if dash_timer > 0.0 else "light")

	# Step Active Attack & Multi-Hit Sub-Beats (1.36x Godspeed while Awakened!)
	var blade_trail_on := false
	if not active_attack.is_empty():
		var atk_rate := CombatData.PLAYER_AWAKENING_ATK_SPEED_MUL if is_awakened else 1.0
		attack_timer += delta * atk_rate
		var dur: float = float(active_attack["duration"])
		var a_start: float = float(active_attack["active_start"])
		var a_end: float = float(active_attack["active_end"])
		var total_hits: int = int(active_attack.get("multi_hits", 1))

		blade_trail_on = (
			combat_style == CombatData.CombatStyle.WEAPON
			and armed
			and bool(active_attack.get("blade_swing", false))
			and attack_timer >= a_start * 0.5
			and attack_timer <= minf(dur, a_end * 1.18)
		)

		if attack_timer <= a_end and is_instance_valid(locked_target):
			var to_t := locked_target.global_position - global_position
			var h_dist := Vector2(to_t.x, to_t.z).length()
			if h_dist > 0.25 and h_dist <= (10.5 if is_awakened else 9.0):
				yaw = lerp_angle(yaw, atan2(to_t.x, to_t.z), 1.0 - exp(-28.0 * delta))
				var standoff := 2.15 if (combat_style == CombatData.CombatStyle.WEAPON and armed) else 1.48
				var warp := CombatData.compute_motion_warp_step(global_position, locked_target.global_position, standoff, 10.5 if is_awakened else 8.2, delta * atk_rate)
				global_position += warp

		if hits_fired_in_swing < total_hits and attack_timer >= a_start:
			var span := maxf(0.01, a_end - a_start)
			var next_threshold := a_start + (span * float(hits_fired_in_swing) / float(maxi(1, total_hits)))
			if attack_timer >= next_threshold:
				hits_fired_in_swing += 1
				var scaled_spec := active_attack.duplicate()
				var aw_dmg := CombatData.PLAYER_AWAKENING_DMG_MUL if is_awakened else 1.0
				scaled_spec["damage"] = float(active_attack["damage"]) * damage_mul * aw_dmg
				if vfx != null:
					var slash_col: Color = Color(1.0, 0.88, 0.24) if is_awakened else active_attack.get("color", op_accent)
					var pose_name := str(active_attack.get("pose", "sword_draw_cut"))
					var heavy_vfx := is_awakened or bool(active_attack.get("wall_send", false)) or float(active_attack.get("damage", 0.0)) >= 34.0
					if total_hits > 1 and hits_fired_in_swing > 1:
						var tilt := (-28.0 if hits_fired_in_swing % 2 == 0 else 28.0) + randf_range(-10.0, 10.0)
						vfx.emit_slash_arc(global_position + Vector3(0, 1.15, 0) + Vector3(sin(yaw), 0, cos(yaw)) * 0.3, yaw, slash_col, 1.24 if heavy_vfx else 1.0, tilt, randf_range(-6.0, 6.0), hits_fired_in_swing % 2 == 0, false, 0.19, 8.2)
					else:
						vfx.emit_attack_slash(global_position, yaw, pose_name, slash_col, heavy_vfx)
					if is_awakened:
						var fwd_a := Vector3(sin(yaw), 0.0, cos(yaw))
						vfx.emit_lightning_arc(global_position + Vector3(0, 1.15, 0), global_position + fwd_a * 3.0 + Vector3(0, 1.1, 0), Color(0.18, 0.96, 1.0), 0.09, 0.28, 0.16)
				attack_impact_requested.emit(scaled_spec, global_position, yaw)

		if attack_timer >= dur:
			last_attack_id = str(active_attack.get("id", ""))
			active_attack = {}
			attack_timer = 0.0
			if buffered_action != "":
				var next_act := buffered_action
				buffered_action = ""
				buffer_timer = 0.0
				_execute_attack(next_act)
			else:
				zanshin_timer = 0.42
	elif combo_window_timer > 0.0:
		combo_window_timer = maxf(0.0, combo_window_timer - delta)
		if combo_window_timer <= 0.0:
			combo_step = 0

	# Locomotion Physics (1.38x Blistering Awakened Godspeed!)
	var aw_spd := CombatData.PLAYER_AWAKENING_SPEED_MUL if is_awakened else 1.0
	var move_vec := _get_move_vector()
	if dash_timer > 0.0:
		dash_timer = maxf(0.0, dash_timer - delta)
		velocity.x = dash_dir.x * DASH_SPEED * speed_mul * aw_spd
		velocity.z = dash_dir.z * DASH_SPEED * speed_mul * aw_spd
		if not is_on_floor():
			velocity.y = 0.0
	elif not active_attack.is_empty():
		var lunge: float = float(active_attack.get("lunge", 0.0)) * (0.50 if is_awakened else 0.42)
		var fwd := Vector3(sin(yaw), 0.0, cos(yaw))
		velocity.x = lerpf(velocity.x, fwd.x * lunge, 1.0 - exp(-15.0 * delta))
		velocity.z = lerpf(velocity.z, fwd.z * lunge, 1.0 - exp(-15.0 * delta))
	else:
		var spd := BASE_MOVE_SPEED * speed_mul * aw_spd * (0.45 if is_guarding else 1.0)
		velocity.x = lerpf(velocity.x, move_vec.x * spd, 1.0 - exp(-18.0 * delta))
		velocity.z = lerpf(velocity.z, move_vec.z * spd, 1.0 - exp(-18.0 * delta))
		if move_vec.length_squared() > 0.01:
			zanshin_timer = 0.0
			yaw = lerp_angle(yaw, atan2(move_vec.x, move_vec.z), 1.0 - exp(-20.0 * delta))
			if is_awakened and _awaken_ghost_cd <= 0.0:
				_awaken_ghost_cd = 0.16
				if vfx != null:
					vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.88, 0.22))
		elif is_guarding and is_instance_valid(locked_target):
			var d_lock := locked_target.global_position - global_position
			if Vector2(d_lock.x, d_lock.z).length_squared() > 0.04:
				yaw = lerp_angle(yaw, atan2(d_lock.x, d_lock.z), 1.0 - exp(-18.0 * delta))

	if not is_on_floor():
		if is_diving_slam:
			velocity.y = CombatData.GROUND_SLAM_DIVE_VY
		else:
			velocity.y -= GRAVITY * delta
	else:
		var h_spd := Vector2(velocity.x, velocity.z).length()
		if h_spd > 6.5:
			stride_dust_accum += h_spd * delta
			if stride_dust_accum >= 2.6:
				stride_dust_accum = 0.0
				if vfx != null:
					vfx.emit_dust(global_position, 3)

	move_and_slide()

	# Player Arena Wall-Bounce Resolution when launched hard by Awakened Rival/Boss!
	if hit_react_timer > 0.0 or stagger_timer > 0.0:
		var pwb: Dictionary = CombatData.resolve_arena_wall_bounce(global_position, velocity, arena_radius, player_wall_bounce_count)
		global_position = pwb["pos"]
		if pwb["bounced"]:
			velocity = pwb["vel"]
			player_wall_bounce_count += 1
			var wb_dmg: float = clampf(float(pwb["damage"]) * 0.65, 8.0, 18.0)
			hp = maxf(0.0, hp - wb_dmg)
			hit_react_timer = maxf(hit_react_timer, 0.44)
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.WALL_BOUNCE, Color(1.0, 0.55, 0.18))
			FoleyAudio.play_bank("wall_bounce", -0.8)
			if vfx != null:
				vfx.emit_wall_bounce(global_position + Vector3(0, 1.0, 0), pwb["normal"])
			callout_requested.emit(global_position + Vector3(0, 1.9, 0), "WALL SLAMMED!! -%d" % int(wb_dmg), Color(1.0, 0.32, 0.38))
			if hp <= 0.0:
				died.emit()
		else:
			velocity = pwb["vel"]
	else:
		var horiz := Vector2(global_position.x, global_position.z)
		var limit := arena_radius - 0.85
		if horiz.length() > limit:
			var clamped := horiz.normalized() * limit
			global_position.x = clamped.x
			global_position.z = clamped.y

	rotation.y = yaw
	if rig != null:
		var h_spd := Vector2(velocity.x, velocity.z).length()
		var pose_mode := "idle"
		var sub_prog := 0.0
		var atk_prog := 0.0
		var dur_a := maxf(0.01, float(active_attack.get("duration", 1.0)))
		if parry_anim_timer > 0.0:
			pose_mode = "parry"
			sub_prog = 1.0 - clampf(parry_anim_timer / CombatData.PARRY_ANIM_DURATION_SEC, 0.0, 1.0)
			blade_trail_on = (combat_style == CombatData.CombatStyle.WEAPON and armed and sub_prog <= 0.55)
		elif not active_attack.is_empty():
			pose_mode = "attack"
			atk_prog = clampf(attack_timer / dur_a, 0.0, 1.0)
		elif weave_timer > 0.0:
			pose_mode = "weave"
			sub_prog = 1.0 - clampf(weave_timer / CombatData.MICRO_WEAVE_DURATION, 0.0, 1.0)
		elif hit_react_timer > 0.0:
			pose_mode = "hit"
			sub_prog = 1.0 - clampf(hit_react_timer / 0.34, 0.0, 1.0)
		elif dash_timer > 0.0:
			pose_mode = "dash"
		elif is_guarding:
			pose_mode = "guard"
		elif not is_on_floor():
			pose_mode = "air"
		elif land_timer > 0.0 and h_spd < 2.2:
			pose_mode = "land"
			sub_prog = 1.0 - clampf(land_timer / 0.24, 0.0, 1.0)
		elif h_spd > 0.55:
			pose_mode = "run"
		elif zanshin_timer > 0.0:
			pose_mode = "zanshin"
			sub_prog = 1.0 - clampf(zanshin_timer / 0.42, 0.0, 1.0)

		var fwd_d := Vector3(sin(yaw), 0.0, cos(yaw))
		var right_d := Vector3(cos(yaw), 0.0, -sin(yaw))
		rig.update_combat_pose({
			"delta": delta,
			"mode": pose_mode,
			"is_hand_to_hand": combat_style == CombatData.CombatStyle.HAND_TO_HAND or not armed,
			"stance": operative_stance,
			"attack_id": str(active_attack.get("id", "")),
			"pose_style": str(active_attack.get("pose", "")),
			"attack_progress": atk_prog,
			"active_start_frac": float(active_attack.get("active_start", 0.06)) / dur_a,
			"active_end_frac": float(active_attack.get("active_end", 0.25)) / dur_a,
			"sub_progress": sub_prog,
			"guard_recoil": clampf(guard_recoil_timer / CombatData.GUARD_RECOIL_DURATION_SEC, 0.0, 1.0),
			"weave_dir": weave_dir,
			"weave_progress": 1.0 - clampf(weave_timer / CombatData.MICRO_WEAVE_DURATION, 0.0, 1.0) if weave_timer > 0.0 else 0.0,
			"dash_progress": 1.0 - clampf(dash_timer / DASH_DURATION, 0.0, 1.0) if dash_timer > 0.0 else 0.0,
			"dash_local_x": dash_dir.dot(right_d),
			"dash_local_z": dash_dir.dot(fwd_d),
			"move_speed_ratio": clampf(h_spd / (BASE_MOVE_SPEED * speed_mul), 0.0, 1.55),
			"vertical_vel": velocity.y,
			"air_flip_progress": 1.0 - clampf(air_flip_timer / 0.36, 0.0, 1.0) if air_flip_timer > 0.0 else 0.0,
			"last_attack_id": last_attack_id,
			"hit_zone": hit_react_zone,
			"hit_side_sign": hit_react_side,
			"hit_force": 0.72,
			"hit_skid_speed": h_spd,
		})
		if vfx != null:
			var bp: Dictionary = rig.get_blade_points()
			var trail_col: Color = Color(1.0, 0.90, 0.24) if (parry_anim_timer > 0.0 or is_awakened) else (active_attack.get("color", op_accent) if not active_attack.is_empty() else op_accent)
			vfx.sample_blade_trail("player", bp["hilt"], bp["tip"], blade_trail_on or (is_awakened and dash_timer > 0.0), trail_col, delta)

	_emit_stats()


func toggle_combat_style() -> void:
	if not armed:
		callout_requested.emit(global_position + Vector3(0, 1.8, 0), "FIND FALLEN BLADE!", Color(1.0, 0.78, 0.2))
		return
	combat_style = CombatData.CombatStyle.HAND_TO_HAND if combat_style == CombatData.CombatStyle.WEAPON else CombatData.CombatStyle.WEAPON
	if rig != null:
		rig.set_weapon_visible(combat_style == CombatData.CombatStyle.WEAPON and armed)
	FoleyAudio.play_bank("blade_draw", -3.0, 0.96, 1.08)
	callout_requested.emit(
		global_position + Vector3(0, 1.85, 0),
		"SWORDPLAY STANCE" if combat_style == CombatData.CombatStyle.WEAPON else "MARTIAL STANCE",
		op_accent
	)
	_emit_stats()


func _trigger_dash() -> void:
	if not is_on_floor():
		if air_dashes_left <= 0:
			return
		air_dashes_left -= 1

	var was_cancel := false
	if not active_attack.is_empty():
		active_attack = {}
		attack_timer = 0.0
		dash_cancel_count += 1
		was_cancel = true
		combo_window_timer = CombatData.COMBO_CHAIN_WINDOW_SEC
		callout_requested.emit(global_position + Vector3(0, 1.85, 0), "DASH CANCEL!!", Color(0.22, 0.97, 1.0))

	if vfx != null:
		vfx.spawn_afterimage(global_position, yaw, op_accent if not was_cancel else Color(0.22, 0.97, 1.0))
		if is_on_floor():
			vfx.emit_dust(global_position, 7)

	var mv := _get_move_vector()
	dash_dir = mv.normalized() if mv.length_squared() > 0.01 else Vector3(sin(yaw), 0.0, cos(yaw))
	yaw = atan2(dash_dir.x, dash_dir.z)
	dash_timer = DASH_DURATION * (0.90 if is_awakened else 1.0)
	dash_cooldown = 0.14 if is_awakened else 0.26
	HitstopManager.trigger_fov_kick(5.6 if is_awakened else 4.8)
	HitstopManager.trigger_speed_lines(0.82 if is_awakened else (0.68 if was_cancel else 0.48), Color(1.0, 0.88, 0.24) if is_awakened else (Color(0.22, 0.97, 1.0) if was_cancel else op_accent))
	FoleyAudio.play_bank("dash", -2.2, 0.98, 1.14)


func trigger_awakening() -> void:
	is_awakened = true
	awakening_timer = CombatData.PLAYER_AWAKENING_DURATION_SEC
	_awaken_crackle_cd = 0.05
	_awaken_ghost_cd = 0.05
	guard_meter = CombatData.MAX_GUARD_METER
	guard_broken = false
	stagger_timer = 0.0
	hp = minf(max_hp, hp + 22.0)
	if rig != null:
		rig.set_awakened(true, Color(1.0, 0.86, 0.20), Color(0.18, 0.96, 1.0))
	if vfx != null:
		vfx.emit_awakening_burst(global_position, Color(1.0, 0.88, 0.22), Color(0.18, 0.96, 1.0))
	HitstopManager.trigger_hitstop(CombatData.HitstopTier.PARRY, Color(1.0, 0.90, 0.26))
	HitstopManager.trigger_speed_lines(1.0, Color(1.0, 0.88, 0.22))
	FoleyAudio.play_bank("parry", -0.4, 1.05, 1.15)
	callout_requested.emit(global_position + Vector3(0, 2.15, 0), "⚡ AWAKENING UNLEASHED!!", Color(1.0, 0.90, 0.24))


func _request_attack(kind: String) -> void:
	# Meter Specials can cancel standard recovery immediately!
	var is_meter_special := kind in ["special_flurry", "special_shockwave", "special_pierce", "overdrive"]
	if not active_attack.is_empty() and not is_meter_special:
		buffered_action = kind
		buffer_timer = CombatData.INPUT_BUFFER_WINDOW_SEC
		return
	_execute_attack(kind)


func _execute_attack(kind: String) -> void:
	# Auto-orient toward locked target before swing
	if is_instance_valid(locked_target):
		var d := locked_target.global_position - global_position
		if Vector2(d.x, d.z).length_squared() > 0.04:
			yaw = atan2(d.x, d.z)

	var spec: Dictionary = {}
	match kind:
		"overdrive":
			if energy < CombatData.OVERDRIVE_COST:
				return
			energy -= CombatData.OVERDRIVE_COST
			trigger_awakening()
			spec = CombatData.specials["overdrive"].duplicate()
			if vfx != null:
				vfx.emit_shockwave(global_position, Color(0.25, 0.98, 1.0), 6.2)
				vfx.spawn_cut_lines(global_position + Vector3(0, 1.2, 0), op_accent, 6)
		"special_flurry":
			if energy < CombatData.SPECIAL_1_COST:
				return
			energy -= CombatData.SPECIAL_1_COST
			spec = CombatData.specials["special_flurry"].duplicate()
			HitstopManager.trigger_speed_lines(0.58, Color(0.22, 0.97, 1.0))
			if vfx != null:
				vfx.spawn_afterimage(global_position, yaw, Color(0.22, 0.97, 1.0))
		"special_shockwave":
			if energy < CombatData.SPECIAL_2_COST:
				return
			energy -= CombatData.SPECIAL_2_COST
			spec = CombatData.specials["special_shockwave"].duplicate()
			if vfx != null:
				vfx.emit_shockwave(global_position, Color(1.0, 0.80, 0.22), 5.6)
		"special_pierce":
			if energy < CombatData.SPECIAL_3_COST:
				return
			energy -= CombatData.SPECIAL_3_COST
			spec = CombatData.specials["special_pierce"].duplicate()
			_perform_pierce_blink()
		"launcher":
			spec = CombatData.specials["launcher"].duplicate()
			velocity.y = CombatData.LAUNCHER_PLAYER_VY
		"dash_strike":
			dash_timer = 0.0
			spec = CombatData.specials["dash_strike"].duplicate()
			if vfx != null:
				vfx.spawn_afterimage(global_position, yaw, Color(0.22, 0.97, 1.0))
		"heavy":
			if not is_on_floor():
				spec = CombatData.specials["ground_slam"].duplicate()
				is_diving_slam = true
			else:
				spec = CombatData.specials["heavy"].duplicate()
		_:
			if counter_window_timer > 0.0:
				var c_idx := counter_step % CombatData.counter_combo.size()
				spec = CombatData.counter_combo[c_idx].duplicate()
				if combat_style == CombatData.CombatStyle.HAND_TO_HAND or not armed:
					var h2h_poses := ["cg_counter_palm", "cg_spinkick", "cg_palm_cannon"]
					spec["pose"] = h2h_poses[c_idx]
					spec["blade_swing"] = false
				counter_step += 1
				if counter_step >= CombatData.counter_combo.size():
					counter_window_timer = 0.0
					counter_step = 0
				else:
					counter_window_timer = CombatData.COUNTER_CHAIN_WINDOW_SEC
			elif not is_on_floor():
				var a_idx := combo_step % CombatData.air_combo.size()
				combo_step += 1
				spec = CombatData.air_combo[a_idx].duplicate()
				velocity.y = CombatData.AIR_JUGGLE_HANG_VY
			else:
				var bank := CombatData.sword_combo if (combat_style == CombatData.CombatStyle.WEAPON and armed) else CombatData.hand_combo
				var idx := combo_step % bank.size()
				combo_step = (idx + 1) % bank.size()
				spec = bank[idx].duplicate()

	active_attack = spec
	attack_timer = 0.0
	hits_fired_in_swing = 0
	combo_window_timer = CombatData.COMBO_CHAIN_WINDOW_SEC
	last_move_name = str(spec["name"])
	attack_started.emit(spec)
	FoleyAudio.play_bank("whoosh_heavy" if float(spec["damage"]) >= 34.0 else "whoosh_light", -2.8)


func _perform_pierce_blink() -> void:
	var start_pos := global_position
	var fwd := Vector3(sin(yaw), 0.0, cos(yaw))
	var dest := start_pos + fwd * 5.2
	if is_instance_valid(locked_target):
		var to_t := locked_target.global_position - start_pos
		to_t.y = 0.0
		if to_t.length() <= 8.5 and to_t.length() > 0.2:
			fwd = to_t.normalized()
			dest = locked_target.global_position + fwd * 2.1
	var h_dest := Vector2(dest.x, dest.z)
	if h_dest.length() > arena_radius - 0.9:
		h_dest = h_dest.normalized() * (arena_radius - 0.9)
	dest.x = h_dest.x
	dest.z = h_dest.y

	if vfx != null:
		vfx.spawn_afterimage(start_pos, yaw, op_accent)
		vfx.spawn_afterimage(start_pos.lerp(dest, 0.5), yaw, Color(0.22, 0.97, 1.0))
		vfx.spawn_cut_lines(start_pos.lerp(dest, 0.5) + Vector3(0, 1.1, 0), op_accent, 5)
		vfx.emit_lightning_arc(start_pos + Vector3(0, 1.15, 0), dest + Vector3(0, 1.15, 0), Color(0.76, 0.33, 1.0), 0.12, 0.36, 0.24)
		vfx.emit_lightning_arc(start_pos + Vector3(0, 0.85, 0), dest + Vector3(0, 1.35, 0), Color(0.22, 0.97, 1.0), 0.08, 0.28, 0.20)

	global_position = Vector3(dest.x, global_position.y, dest.z)
	# Turn 180 degrees to face target's back!
	yaw = wrapf(atan2(-fwd.x, -fwd.z), -PI, PI)
	HitstopManager.trigger_fov_kick(6.5)
	HitstopManager.trigger_speed_lines(0.88, op_accent)
	FoleyAudio.play_bank("blade_draw", -1.5, 1.05, 1.18)


func _detonate_ground_slam() -> void:
	var slam_spec: Dictionary = CombatData.specials["ground_slam"].duplicate()
	slam_spec["damage"] = float(slam_spec["damage"]) * damage_mul
	if vfx != null:
		vfx.emit_shockwave(global_position, Color(1.0, 0.48, 0.16), 4.4)
	HitstopManager.trigger_hitstop(CombatData.HitstopTier.FINISHER, Color(1.0, 0.55, 0.18))
	FoleyAudio.play_bank("hit_finisher", -0.8)
	attack_impact_requested.emit(slam_spec, global_position, yaw)


func receive_enemy_hit(dmg: float, from_pos: Vector3, is_unblockable: bool = false, knockback: float = 0.0, launch_up: float = 0.0, disarms_player: bool = false) -> String:
	# 1. Micro-Weave Perfect Slip
	if weave_timer > 0.0 and (CombatData.MICRO_WEAVE_DURATION - weave_timer) <= CombatData.MICRO_WEAVE_IFRAME_END:
		if not slip_triggered_this_weave:
			slip_triggered_this_weave = true
			counter_window_timer = CombatData.COUNTER_CHAIN_WINDOW_SEC
			counter_step = 0
			energy = minf(CombatData.MAX_ENERGY, energy + 20.0)
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.LIGHT, Color(0.25, 0.95, 1.0))
			HitstopManager.trigger_speed_lines(0.75, Color(0.25, 0.95, 1.0))
			if vfx != null:
				vfx.emit_punch_ring(global_position + Vector3(0, 1.15, 0), (from_pos - global_position).normalized(), Color(0.22, 0.97, 1.0), 1.35)
				vfx.emit_comic_shards(global_position + Vector3(0, 1.15, 0), 14, Color(0.22, 0.97, 1.0), 8.2, 3.6, 1.0, 0.42)
			FoleyAudio.play_bank("dash", -1.5, 1.18, 1.28)
			callout_requested.emit(global_position + Vector3(0, 1.9, 0), "PERFECT SLIP!!", Color(0.25, 0.95, 1.0))
		return "perfect_slip"

	# 2. Dash i-frames (first 0.14s)
	if dash_timer > (DASH_DURATION - 0.14) and not is_unblockable:
		return "evaded"

	# 3. Guard & Tight 0.18s Perfect Parry (Combat Gods exact defense resolution!)
	if is_guarding and not is_unblockable:
		var to_att := from_pos - global_position
		to_att.y = 0.0
		if to_att.length_squared() > 0.01:
			yaw = atan2(to_att.x, to_att.z)
			rotation.y = yaw
		var push_away := (-to_att.normalized()) if to_att.length_squared() > 0.01 else Vector3(-sin(yaw), 0.0, -cos(yaw))

		if parry_window_timer > 0.0:
			parry_count += 1
			parry_anim_timer = CombatData.PARRY_ANIM_DURATION_SEC
			guard_recoil_timer = 0.0
			active_attack = {}
			zanshin_timer = 0.0
			counter_window_timer = CombatData.COUNTER_CHAIN_WINDOW_SEC
			counter_step = 0
			guard_meter = minf(CombatData.MAX_GUARD_METER, guard_meter + 28.0)
			energy = minf(CombatData.MAX_ENERGY, energy + 24.0)
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.PARRY, Color(1.0, 0.92, 0.35))
			FoleyAudio.play_bank("parry", -0.8)
			if vfx != null:
				var contact := global_position.lerp(from_pos, 0.5) + Vector3(0, 1.15, 0)
				vfx.emit_parry_burst(contact, (from_pos - global_position).normalized(), false)
			callout_requested.emit(global_position + Vector3(0, 1.95, 0), "PERFECT PARRY!!", Color(1.0, 0.92, 0.28))
			_emit_stats()
			return "parry"

		var is_heavy := dmg >= 22.0
		guard_meter = maxf(0.0, guard_meter - maxf(14.0, dmg * (1.85 if is_heavy else 1.35)))
		guard_regen_delay = CombatData.GUARD_REGEN_DELAY_SEC
		if guard_meter <= 0.0:
			guard_broken = true
			guard_break_timer = CombatData.GUARD_BREAK_STUN_SEC
			stagger_timer = CombatData.GUARD_BREAK_STUN_SEC
			guard_recoil_timer = 0.0
			var gb_push := 14.5 if is_heavy else 11.2
			velocity.x = push_away.x * gb_push
			velocity.z = push_away.z * gb_push
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.GUARD_BREAK, Color(1.0, 0.25, 0.35))
			FoleyAudio.play_bank("parry", -1.5, 0.76, 0.84)
			if vfx != null:
				vfx.emit_guard_break(global_position + Vector3(0, 1.15, 0), (from_pos - global_position).normalized())
			callout_requested.emit(global_position + Vector3(0, 1.95, 0), "GUARD BROKEN!!", Color(1.0, 0.28, 0.38))
			if armed and combat_style == CombatData.CombatStyle.WEAPON and rig != null and rig.weapon_scene != null:
				armed = false
				combat_style = CombatData.CombatStyle.HAND_TO_HAND
				rig.set_weapon_visible(false)
				weapon_disarmed.emit(global_position, rig.weapon_scene)
			_emit_stats()
			return "guard_break"

		# Reactive Guard Block: physical pushback slide + shoulder recoil absorption flex!
		guard_recoil_timer = CombatData.GUARD_RECOIL_DURATION_SEC
		var push_spd := clampf((9.6 if is_heavy else 6.2) + dmg * 0.1, 5.4, 11.8)
		velocity.x = push_away.x * push_spd
		velocity.z = push_away.z * push_spd
		FoleyAudio.play_bank("block", -2.0)
		if vfx != null:
			vfx.emit_impact(global_position + Vector3(0, 1.1, 0), (from_pos - global_position).normalized(), Color(0.75, 0.88, 1.0), 0.82, 10)
			vfx.emit_dust(global_position, 4)
		hp = maxf(1.0, hp - dmg * 0.12)
		_emit_stats()
		return "block"

	# 4. Direct Hit (Localized Combat Gods Hit-Reaction, Launch, Wall-Send & Disarm!)
	var dmg_taken := dmg * (1.35 if stagger_timer > 0.0 else 1.0) * (0.85 if is_awakened else 1.0)
	hp = maxf(0.0, hp - dmg_taken)
	combo_count = 0
	hit_react_timer = 0.34
	hit_react_zone = "gut_solar" if dmg >= 20.0 else ("shoulder_hook" if randf() > 0.5 else "jaw_head")
	hit_react_side = -1 if randf() > 0.5 else 1
	player_daze += dmg * 1.15
	var away := global_position - from_pos
	away.y = 0.0
	away = away.normalized() if away.length_squared() > 0.01 else Vector3(-sin(yaw), 0.0, -cos(yaw))
	if knockback > 0.5:
		velocity.x = away.x * knockback
		velocity.z = away.z * knockback
	if launch_up > 0.5:
		velocity.y = launch_up
		active_attack = {}
		callout_requested.emit(global_position + Vector3(0, 1.95, 0), "LAUNCHED!!", Color(1.0, 0.42, 0.22))
	if disarms_player and armed and combat_style == CombatData.CombatStyle.WEAPON and rig != null and rig.weapon_scene != null:
		armed = false
		combat_style = CombatData.CombatStyle.HAND_TO_HAND
		rig.set_weapon_visible(false)
		weapon_disarmed.emit(global_position, rig.weapon_scene)
		callout_requested.emit(global_position + Vector3(0, 2.05, 0), "DISARMED BY RIVAL!!", Color(1.0, 0.24, 0.42))
	if player_daze >= 100.0:
		player_daze = 0.0
		stagger_timer = 1.35
		callout_requested.emit(global_position + Vector3(0, 1.9, 0), "STAGGERED!", Color(1.0, 0.35, 0.35))
	if rig != null:
		rig.trigger_hit_flash()
	if vfx != null:
		vfx.emit_impact(global_position + Vector3(0, 1.15, 0), -away, Color(1.0, 0.22, 0.44), 1.15 if (knockback >= 14.0 or launch_up > 0.5) else 0.85, 16)
	FoleyAudio.play_bank("hit_heavy" if (dmg >= 22.0 or knockback >= 14.0) else "hit_light", -1.5)
	HitstopManager.add_trauma(0.42 if knockback >= 14.0 else 0.30)
	if hp <= 0.0:
		died.emit()
	_emit_stats()
	return "hit"


func register_hit_success(did_wall_bounce: bool, points: int) -> void:
	combo_count += 1
	combo_decay_timer = 3.8
	max_combo = maxi(max_combo, combo_count)
	score += points + combo_count * 12
	if did_wall_bounce:
		wall_bounce_count += 1
	var gain: float = float(active_attack.get("energy_gain", 8.0))
	energy = minf(CombatData.MAX_ENERGY, energy + gain)
	_emit_stats()


func _get_move_vector() -> Vector3:
	var x := Input.get_axis("move_left", "move_right") + touch_move_vec.x
	var z := Input.get_axis("move_forward", "move_back") + touch_move_vec.y
	var v := Vector3(x, 0.0, z)
	return v.normalized() if v.length_squared() > 1.0 else v


func _emit_stats() -> void:
	var cfg: Dictionary = CombatData.operatives.get(operative_id, CombatData.operatives["raikiri"])
	stats_changed.emit({
		"operative_name": cfg["name"],
		"accent": op_accent,
		"hp": hp, "max_hp": max_hp, "energy": energy,
		"guard": guard_meter, "guard_broken": guard_broken,
		"daze": player_daze, "staggered": stagger_timer > 0.0,
		"combo": combo_count, "max_combo": max_combo,
		"parries": parry_count, "wall_bounces": wall_bounce_count,
		"dash_cancels": dash_cancel_count, "clashes": blade_clash_count,
		"score": score,
		"armed": armed,
		"style": "DISARMED · PICK UP BLADE" if not armed else ("SWORDPLAY" if combat_style == CombatData.CombatStyle.WEAPON else "BARE-HANDED"),
		"move_name": last_move_name,
		"counter_ready": counter_window_timer > 0.0,
		"counter_step": counter_step,
		"airborne": not is_on_floor(),
		"air_dashes": air_dashes_left,
		"awakened": is_awakened,
		"awakening_time": awakening_timer,
		"awakening_pct": clampf(awakening_timer / CombatData.PLAYER_AWAKENING_DURATION_SEC, 0.0, 1.0),
	})
