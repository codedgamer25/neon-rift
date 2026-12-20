extends CharacterBody3D

signal stats_changed(stats: Dictionary)
signal attack_started(spec: Dictionary)
signal attack_impact_requested(spec: Dictionary, origin: Vector3, yaw: float)
signal callout_requested(world_pos: Vector3, text: String, color: Color)
signal weapon_disarmed(drop_pos: Vector3, weapon_scene: PackedScene)
signal died

const BASE_MOVE_SPEED: float = 7.6
const JUMP_VELOCITY: float = 11.4
const GRAVITY: float = 28.0
const DASH_SPEED: float = 21.5
const DASH_DURATION: float = 0.28
const DASH_COOLDOWN: float = 0.34
const ZANSHIN_DURATION: float = 0.68
const STOP_DURATION: float = 0.24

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
var _prev_yaw: float = PI
var turn_lean: float = 0.0
var camera_yaw: float = 0.0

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
var stop_timer: float = 0.0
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
var evade_counter_ready: bool = false
var invuln_timer: float = 0.0
var clash_cooldown: float = 0.0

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

var style_points: float = 0.0
var style_decay_delay: float = 0.0
var stance_cancel_cd: float = 0.0
var _evade_rewarded_this_dash: bool = false
var _recent_moves: Array[String] = []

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
	var prev_pct := clampf(hp / maxf(1.0, max_hp), 0.0, 1.0)
	max_hp = 150.0 if op_id == "automaton" else 120.0
	hp = max_hp * prev_pct if gameplay_active else max_hp
	if rig != null:
		rig.setup(cfg["actor_glb"], cfg["weapon_glb"], float(cfg["height"]), op_accent, false, operative_stance, op_id)
		rig.set_weapon_visible(combat_style == CombatData.CombatStyle.WEAPON and armed)
	_emit_stats()


func reset_for_sector(new_radius: float, start_pos: Vector3 = Vector3(0.0, 0.1, 7.5)) -> void:
	arena_radius = new_radius
	position = start_pos
	velocity = Vector3.ZERO
	yaw = PI
	_prev_yaw = PI
	turn_lean = 0.0
	rotation.y = yaw
	max_hp = 150.0 if operative_id == "automaton" else 120.0
	hp = max_hp
	energy = 45.0
	guard_meter = CombatData.MAX_GUARD_METER
	guard_broken = false
	guard_hold_sec = 0.0
	guard_recoil_timer = 0.0
	guard_break_timer = 0.0
	parry_anim_timer = 0.0
	zanshin_timer = 0.0
	stop_timer = 0.0
	land_timer = 0.0
	air_flip_timer = 0.0
	hit_react_timer = 0.0
	player_daze = 0.0
	stagger_timer = 0.0
	combo_step = 0
	counter_step = 0
	counter_window_timer = 0.0
	evade_counter_ready = false
	invuln_timer = 0.0
	clash_cooldown = 0.0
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
	style_points = 0.0
	style_decay_delay = 0.0
	stance_cancel_cd = 0.0
	_evade_rewarded_this_dash = false
	_recent_moves.clear()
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


func compute_dash_glide_speed(dash_rem: float) -> float:
	var dash_prog := clampf(1.0 - dash_rem / maxf(0.01, DASH_DURATION), 0.0, 1.0)
	var base := lerpf(DASH_SPEED, BASE_MOVE_SPEED * 0.78, pow(dash_prog, 0.65))
	return base * speed_mul * (CombatData.PLAYER_AWAKENING_SPEED_MUL if is_awakened else 1.0)


func is_swinging_blade() -> bool:
	if active_attack.is_empty():
		return false
	if combat_style != CombatData.CombatStyle.WEAPON or not armed:
		return false
	if not active_attack.get("blade_swing", false):
		return false
	return attack_timer >= float(active_attack["active_start"]) * 0.75 and attack_timer <= float(active_attack["active_end"]) * 1.15


func is_active_melee_swing() -> bool:
	if active_attack.is_empty():
		return false
	return attack_timer >= float(active_attack.get("active_start", 0.08)) * 0.72 and attack_timer <= float(active_attack.get("active_end", 0.26)) * 1.12


func cancel_swing_from_clash(push_dir: Vector3) -> void:
	active_attack = {}
	attack_timer = 0.0
	blade_clash_count += 1
	clash_cooldown = 0.28
	invuln_timer = maxf(invuln_timer, 0.24)
	counter_window_timer = CombatData.COUNTER_CHAIN_WINDOW_SEC
	counter_step = 0
	energy = minf(CombatData.MAX_ENERGY, energy + 18.0)
	add_style_points(120.0, "blade_clash")
	velocity.x = push_dir.x * 3.2
	velocity.z = push_dir.z * 3.2
	_emit_stats()


func on_counter_parry_clash(push_dir: Vector3) -> void:
	parry_count += 1
	blade_clash_count += 1
	clash_cooldown = 0.26
	invuln_timer = maxf(invuln_timer, 0.24)
	counter_window_timer = CombatData.COUNTER_CHAIN_WINDOW_SEC
	energy = minf(CombatData.MAX_ENERGY, energy + 16.0)
	add_style_points(95.0, "counter_parry")
	velocity.x = push_dir.x * 2.4
	velocity.z = push_dir.z * 2.4
	if rig != null:
		rig.trigger_local_hitlag(0.048, push_dir, 0.024)
	_emit_stats()


func trigger_parry_guard() -> bool:
	if is_stunned() or dash_timer > 0.0 or weave_timer > 0.0 or guard_broken:
		return false
	active_attack = {}
	attack_timer = 0.0
	buffered_action = ""
	buffer_timer = 0.0
	stop_timer = 0.0
	zanshin_timer = 0.0
	is_guarding = true
	guard_hold_sec = 0.0
	parry_window_timer = CombatData.PERFECT_PARRY_WINDOW_SEC
	if is_instance_valid(locked_target):
		var to_e := locked_target.global_position - global_position
		if Vector2(to_e.x, to_e.z).length_squared() > 0.04:
			yaw = atan2(to_e.x, to_e.z)
	return true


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
	stance_cancel_cd = maxf(0.0, stance_cancel_cd - delta)
	parry_window_timer = maxf(0.0, parry_window_timer - delta)
	parry_anim_timer = maxf(0.0, parry_anim_timer - delta)
	guard_recoil_timer = maxf(0.0, guard_recoil_timer - delta)
	guard_break_timer = maxf(0.0, guard_break_timer - delta)
	zanshin_timer = maxf(0.0, zanshin_timer - delta)
	stop_timer = maxf(0.0, stop_timer - delta)
	invuln_timer = maxf(0.0, invuln_timer - delta)
	clash_cooldown = maxf(0.0, clash_cooldown - delta)
	land_timer = maxf(0.0, land_timer - delta)
	air_flip_timer = maxf(0.0, air_flip_timer - delta)
	hit_react_timer = maxf(0.0, hit_react_timer - delta)
	if style_decay_delay > 0.0:
		style_decay_delay = maxf(0.0, style_decay_delay - delta)
	elif style_points > 0.0:
		style_points = maxf(0.0, style_points - 38.0 * delta)
	var s_bonus: Dictionary = CombatData.compute_style_bonuses(style_points)

	if counter_window_timer > 0.0:
		counter_window_timer = maxf(0.0, counter_window_timer - delta)
		if counter_window_timer <= 0.0:
			counter_step = 0
			evade_counter_ready = false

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
		var op_gd_mul := 1.35 if operative_id == "automaton" else 1.0
		var regen_mul := (2.0 if is_awakened else 1.0) * op_gd_mul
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

	# Stance toggle or Mid-Combo Flash Stance Swap [C]
	if Input.is_action_just_pressed("toggle_stance"):
		if active_attack.is_empty():
			toggle_combat_style()
		elif armed and stance_cancel_cd <= 0.0 and attack_timer >= float(active_attack.get("active_start", 0.05)):
			stance_cancel_cd = 0.55
			combat_style = CombatData.CombatStyle.HAND_TO_HAND if combat_style == CombatData.CombatStyle.WEAPON else CombatData.CombatStyle.WEAPON
			if rig != null:
				rig.set_weapon_visible(combat_style == CombatData.CombatStyle.WEAPON and armed)
			active_attack = {}
			attack_timer = 0.0
			_execute_attack("stance_flash")

	# Guard / Tight Parry [L] — instant defensive cancel out of ANY non-stunned active attack!
	if Input.is_action_just_pressed("parry"):
		trigger_parry_guard()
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
		var shibu_cd := 0.72 if operative_id == "shibu" else 1.0
		weave_cooldown = CombatData.MICRO_WEAVE_COOLDOWN * (0.72 if is_awakened else 1.0) * shibu_cd
		slip_triggered_this_weave = false
		zanshin_timer = 0.0
		stop_timer = 0.0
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
		air_dashes_left = (4 if is_awakened else 3) if operative_id == "shibu" else (3 if is_awakened else 2)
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
		stop_timer = 0.0
		velocity.y = JUMP_VELOCITY * (1.10 if is_awakened else 1.0)
		jumps_left = maxi(0, jumps_left - 1)
		coyote_timer = 0.0
		jump_buffer = 0.0
		if is_double:
			air_flip_timer = 0.36
		FoleyAudio.play_bank("whoosh_light", -7.0, 1.12, 1.22)
		if vfx != null:
			vfx.emit_dust(global_position, 6)

	# Combat Inputs (Meter Specials + Combos + Just-Frame Dodge Counter)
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
		_request_attack("light" if (evade_counter_ready and counter_window_timer > 0.0) else ("dash_strike" if dash_timer > 0.0 else "light"))

	# Step Active Attack & Multi-Hit Sub-Beats (local hitlag + readable Wuthering Waves cancel window!)
	var blade_trail_on := false
	var in_local_hitlag: bool = (rig != null and float(rig.local_hitlag_timer) > 0.0)
	var style_atk_mul := float(s_bonus["atk_speed_mul"])
	if not active_attack.is_empty():
		var atk_rate := (CombatData.PLAYER_AWAKENING_ATK_SPEED_MUL if is_awakened else 1.0) * style_atk_mul
		if not in_local_hitlag:
			attack_timer += delta * atk_rate
		var dur: float = float(active_attack["duration"])
		var a_start: float = float(active_attack["active_start"])
		var a_end: float = float(active_attack["active_end"])
		var cancel_start: float = float(active_attack.get("cancel_start", minf(dur * 0.86, a_end + 0.03)))
		var total_hits: int = int(active_attack.get("multi_hits", 1))

		blade_trail_on = (
			combat_style == CombatData.CombatStyle.WEAPON
			and armed
			and bool(active_attack.get("blade_swing", false))
			and attack_timer >= a_start * 0.45
			and attack_timer <= minf(dur, a_end * 1.15)
		)

		if not in_local_hitlag and attack_timer <= a_end and is_instance_valid(locked_target):
			var to_t := locked_target.global_position - global_position
			var h_dist := Vector2(to_t.x, to_t.z).length()
			if h_dist > 0.25 and h_dist <= (9.5 if is_awakened else 8.2):
				yaw = lerp_angle(yaw, atan2(to_t.x, to_t.z), 1.0 - exp(-22.0 * delta))
				var standoff := 1.72 if (combat_style == CombatData.CombatStyle.WEAPON and armed) else 1.24
				var warp := CombatData.compute_motion_warp_step(global_position, locked_target.global_position, standoff, 8.8 if is_awakened else 7.2, delta * atk_rate)
				global_position += warp

		if not in_local_hitlag and hits_fired_in_swing < total_hits and attack_timer >= a_start:
			var span := maxf(0.01, a_end - a_start)
			var next_threshold := a_start + (span * float(hits_fired_in_swing) / float(maxi(1, total_hits)))
			if attack_timer >= next_threshold:
				hits_fired_in_swing += 1
				var scaled_spec := active_attack.duplicate()
				var aw_dmg := CombatData.PLAYER_AWAKENING_DMG_MUL if is_awakened else 1.0
				scaled_spec["damage"] = float(active_attack["damage"]) * damage_mul * aw_dmg
				if vfx != null:
					var slash_col: Color = Color(1.0, 0.86, 0.34) if is_awakened else active_attack.get("color", op_accent)
					var pose_name := str(active_attack.get("pose", "sword_draw_cut"))
					var heavy_vfx := bool(active_attack.get("wall_send", false)) or float(active_attack.get("damage", 0.0)) >= 34.0
					if total_hits > 1 and hits_fired_in_swing > 1:
						var tilt := -26.0
						var rev := (hits_fired_in_swing % 2 == 0)
						if pose_name == "sword_horiz_diag":
							tilt = 32.0
							rev = true
						elif pose_name in ["sword_cross_cleave", "sword_sakate_spin"]:
							tilt = 10.0
							rev = true
							var fwd_s := Vector3(sin(yaw), 0.0, cos(yaw))
							vfx.emit_space_cut(global_position + Vector3(0, 1.16, 0) + fwd_s * 1.15, yaw, 0.42, slash_col, 2.7, 0.16, 0.16, 0.0)
						elif pose_name == "sword_iaido_flurry":
							tilt = 28.0 if hits_fired_in_swing % 2 == 0 else -26.0
						vfx.emit_slash_arc(global_position + Vector3(0, 1.14, 0) + Vector3(sin(yaw), 0, cos(yaw)) * 0.30, yaw, slash_col, 0.96 if heavy_vfx else 0.86, tilt, 0.0, rev, false, 0.17, 6.8)
					else:
						vfx.emit_attack_slash(global_position, yaw, pose_name, slash_col, heavy_vfx)
				attack_impact_requested.emit(scaled_spec, global_position, yaw)

		# Seamless Combo-Chain Cancel: chain right out of follow-through when buffered!
		if buffered_action != "" and attack_timer >= cancel_start and hits_fired_in_swing >= total_hits:
			last_attack_id = str(active_attack.get("id", ""))
			var next_act := buffered_action
			buffered_action = ""
			buffer_timer = 0.0
			active_attack = {}
			attack_timer = 0.0
			_execute_attack(next_act)
		elif attack_timer >= dur:
			last_attack_id = str(active_attack.get("id", ""))
			active_attack = {}
			attack_timer = 0.0
			zanshin_timer = ZANSHIN_DURATION
	elif combo_window_timer > 0.0:
		combo_window_timer = maxf(0.0, combo_window_timer - delta)
		if combo_window_timer <= 0.0:
			combo_step = 0

	# Locomotion Physics (Impulse-Glide Dodge + Turn Banking + Grounded Stop Braking Plant)
	var aw_spd := CombatData.PLAYER_AWAKENING_SPEED_MUL if is_awakened else 1.0
	var style_spd := float(s_bonus["speed_mul"])
	var move_vec := _get_move_vector()
	if dash_timer > 0.0:
		var dash_spd := compute_dash_glide_speed(dash_timer) * style_spd
		dash_timer = maxf(0.0, dash_timer - delta)
		velocity.x = dash_dir.x * dash_spd
		velocity.z = dash_dir.z * dash_spd
		if not is_on_floor():
			velocity.y = 0.0
	elif not active_attack.is_empty():
		var dur_l := maxf(0.05, float(active_attack.get("duration", 0.44)))
		var prog_l := clampf(attack_timer / dur_l, 0.0, 1.0)
		# Smooth movement cancel out of late recovery frames
		if prog_l >= 0.74 and move_vec.length_squared() > 0.16 and buffered_action == "":
			last_attack_id = str(active_attack.get("id", ""))
			active_attack = {}
			attack_timer = 0.0
			zanshin_timer = 0.0
		elif in_local_hitlag:
			velocity.x *= exp(-18.0 * delta)
			velocity.z *= exp(-18.0 * delta)
		else:
			# Bell-shaped forward root-motion step that plants cleanly at weapon contact range!
			var step_env := sin(clampf(prog_l / 0.56, 0.0, 1.0) * PI) if prog_l < 0.58 else 0.0
			var lunge: float = float(active_attack.get("lunge", 0.0)) * (0.50 if is_awakened else 0.44) * step_env
			if is_instance_valid(locked_target):
				var standoff_l := 1.62 if (combat_style == CombatData.CombatStyle.WEAPON and armed) else 1.18
				var dist_l := Vector2(locked_target.global_position.x - global_position.x, locked_target.global_position.z - global_position.z).length()
				if dist_l <= standoff_l:
					lunge = 0.0
				elif dist_l < standoff_l + 0.75:
					lunge *= clampf((dist_l - standoff_l) / 0.75, 0.0, 1.0)
			var fwd := Vector3(sin(yaw), 0.0, cos(yaw))
			velocity.x = lerpf(velocity.x, fwd.x * lunge, 1.0 - exp(-16.0 * delta))
			velocity.z = lerpf(velocity.z, fwd.z * lunge, 1.0 - exp(-16.0 * delta))
	else:
		if move_vec.length_squared() > 0.001:
			stop_timer = 0.0
			zanshin_timer = 0.0
			var spd := BASE_MOVE_SPEED * speed_mul * aw_spd * style_spd * (0.45 if is_guarding else 1.0)
			velocity.x = lerpf(velocity.x, move_vec.x * spd, 1.0 - exp(-16.5 * delta))
			velocity.z = lerpf(velocity.z, move_vec.z * spd, 1.0 - exp(-16.5 * delta))
			var lock_circling := false
			if is_instance_valid(locked_target):
				var to_lk := locked_target.global_position - global_position
				var lk_dist := Vector2(to_lk.x, to_lk.z).length()
				if lk_dist > 0.2 and (is_guarding or lk_dist <= 5.8):
					var lk_dir := Vector3(to_lk.x, 0.0, to_lk.z).normalized()
					if is_guarding or move_vec.normalized().dot(lk_dir) >= -0.2:
						yaw = lerp_angle(yaw, atan2(to_lk.x, to_lk.z), 1.0 - exp(-14.5 * delta))
						lock_circling = true
			if not lock_circling:
				yaw = lerp_angle(yaw, atan2(move_vec.x, move_vec.z), 1.0 - exp(-13.5 * delta))
			if is_awakened and _awaken_ghost_cd <= 0.0:
				_awaken_ghost_cd = 0.24
				if vfx != null:
					vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.88, 0.32))
		else:
			var cur_h := Vector2(velocity.x, velocity.z).length()
			if is_on_floor() and cur_h > 4.2 and stop_timer <= 0.0 and not is_guarding:
				stop_timer = STOP_DURATION
			velocity.x = move_toward(velocity.x, 0.0, 34.0 * delta)
			velocity.z = move_toward(velocity.z, 0.0, 34.0 * delta)
			if is_guarding and is_instance_valid(locked_target):
				var d_lock := locked_target.global_position - global_position
				if Vector2(d_lock.x, d_lock.z).length_squared() > 0.04:
					yaw = lerp_angle(yaw, atan2(d_lock.x, d_lock.z), 1.0 - exp(-16.0 * delta))

	if not is_on_floor():
		if is_diving_slam:
			velocity.y = CombatData.GROUND_SLAM_DIVE_VY
		else:
			velocity.y -= GRAVITY * delta
	else:
		var h_spd := Vector2(velocity.x, velocity.z).length()
		if h_spd > 5.8:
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

	var yaw_delta := wrapf(yaw - _prev_yaw, -PI, PI)
	_prev_yaw = yaw
	var yaw_rate := yaw_delta / maxf(0.001, delta)
	var h_vel_len := Vector2(velocity.x, velocity.z).length()
	var tgt_bank := clampf(-yaw_rate * 0.048, -0.30, 0.30) if (h_vel_len > 2.2 and active_attack.is_empty() and not is_guarding) else 0.0
	turn_lean = lerpf(turn_lean, tgt_bank, 1.0 - exp(-12.0 * delta))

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
		elif stop_timer > 0.0 and is_on_floor() and h_spd < 4.5:
			pose_mode = "stop"
			sub_prog = 1.0 - clampf(stop_timer / STOP_DURATION, 0.0, 1.0)
		elif h_spd > 0.55:
			pose_mode = "run"
		elif zanshin_timer > 0.0:
			pose_mode = "zanshin"
			sub_prog = 1.0 - clampf(zanshin_timer / ZANSHIN_DURATION, 0.0, 1.0)

		var fwd_d := Vector3(sin(yaw), 0.0, cos(yaw))
		var right_d := Vector3(cos(yaw), 0.0, -sin(yaw))
		var move_h := Vector3(velocity.x, 0.0, velocity.z)
		var move_spd_norm := maxf(1.0, BASE_MOVE_SPEED * speed_mul)
		var tgt_yaw := 0.0
		var tgt_pitch := 0.0
		if is_instance_valid(locked_target):
			var rel_t := (locked_target.global_position + Vector3(0.0, 1.32, 0.0)) - (global_position + Vector3(0.0, 1.32, 0.0))
			var rel_h := Vector2(rel_t.x, rel_t.z).length()
			if rel_h > 0.15:
				tgt_yaw = clampf(wrapf(atan2(rel_t.x, rel_t.z) - yaw, -PI, PI), -0.95, 0.95)
				tgt_pitch = clampf(-atan2(rel_t.y, rel_h), -0.42, 0.42)
		rig.update_combat_pose({
			"delta": delta,
			"mode": pose_mode,
			"is_hand_to_hand": combat_style == CombatData.CombatStyle.HAND_TO_HAND or not armed,
			"stance": operative_stance,
			"attack_id": str(active_attack.get("id", "")),
			"pose_style": str(active_attack.get("pose", "")),
			"attack_progress": atk_prog,
			"active_start_frac": float(active_attack.get("active_start", 0.09)) / dur_a,
			"active_end_frac": float(active_attack.get("active_end", 0.28)) / dur_a,
			"sub_progress": sub_prog,
			"guard_recoil": clampf(guard_recoil_timer / CombatData.GUARD_RECOIL_DURATION_SEC, 0.0, 1.0),
			"weave_dir": weave_dir,
			"weave_progress": 1.0 - clampf(weave_timer / CombatData.MICRO_WEAVE_DURATION, 0.0, 1.0) if weave_timer > 0.0 else 0.0,
			"dash_progress": 1.0 - clampf(dash_timer / DASH_DURATION, 0.0, 1.0) if dash_timer > 0.0 else 0.0,
			"dash_local_x": dash_dir.dot(right_d),
			"dash_local_z": dash_dir.dot(fwd_d),
			"move_local_x": clampf(move_h.dot(right_d) / move_spd_norm, -1.2, 1.2),
			"move_local_z": clampf(move_h.dot(fwd_d) / move_spd_norm, -1.2, 1.2),
			"target_local_yaw": tgt_yaw,
			"target_local_pitch": tgt_pitch,
			"move_speed_ratio": clampf(h_spd / move_spd_norm, 0.0, 1.45),
			"turn_lean": turn_lean,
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

	_evade_rewarded_this_dash = false
	if vfx != null:
		vfx.spawn_afterimage(global_position, yaw, op_accent if not was_cancel else Color(0.42, 0.90, 1.0))
		if is_on_floor():
			vfx.emit_dust(global_position, 5)

	var mv := _get_move_vector()
	dash_dir = mv.normalized() if mv.length_squared() > 0.01 else Vector3(sin(yaw), 0.0, cos(yaw))
	yaw = atan2(dash_dir.x, dash_dir.z)
	dash_timer = DASH_DURATION * (0.90 if is_awakened else 1.0)
	var shibu_cd := 0.72 if operative_id == "shibu" else 1.0
	dash_cooldown = (0.14 if is_awakened else 0.24) * shibu_cd
	HitstopManager.trigger_fov_kick(3.4 if is_awakened else 2.4)
	FoleyAudio.play_bank("dash", -2.2, 0.98, 1.14)


func add_style_points(base_pts: float, move_tag: String = "") -> void:
	var freshness_mul := 1.0
	if move_tag != "":
		var repeats := 0
		for rm in _recent_moves:
			if rm == move_tag:
				repeats += 1
		freshness_mul = 1.25 if repeats == 0 else (0.85 if repeats == 1 else 0.50)
		_recent_moves.append(move_tag)
		if _recent_moves.size() > 4:
			_recent_moves.remove_at(0)
	style_points = clampf(style_points + base_pts * freshness_mul, 0.0, 1200.0)
	style_decay_delay = 2.6


func _has_active_hyper_armor() -> bool:
	if operative_id != "vanguard" or active_attack.is_empty():
		return false
	var tier := int(active_attack.get("tier", 0))
	return tier in [CombatData.HitstopTier.HEAVY, CombatData.HitstopTier.FINISHER] or float(active_attack.get("damage", 0.0)) >= 30.0


func trigger_attacker_hitlag(duration: float = 0.048) -> void:
	if rig != null:
		rig.trigger_local_hitlag(duration, Vector3.ZERO, 0.0)


func trigger_awakening() -> void:
	is_awakened = true
	awakening_timer = CombatData.PLAYER_AWAKENING_DURATION_SEC
	_awaken_crackle_cd = 0.08
	_awaken_ghost_cd = 0.08
	guard_meter = CombatData.MAX_GUARD_METER
	guard_broken = false
	stagger_timer = 0.0
	hp = minf(max_hp, hp + 22.0)
	if rig != null:
		rig.set_awakened(true, Color(1.0, 0.86, 0.28), Color(0.42, 0.88, 1.0))
	if vfx != null:
		vfx.emit_awakening_burst(global_position, Color(1.0, 0.88, 0.28), Color(0.42, 0.88, 1.0))
	HitstopManager.trigger_hitstop(CombatData.HitstopTier.PARRY, Color(1.0, 0.90, 0.34))
	FoleyAudio.play_bank("parry", -0.4, 1.05, 1.15)
	callout_requested.emit(global_position + Vector3(0, 2.15, 0), "AWAKENED", Color(1.0, 0.90, 0.32))


func _request_attack(kind: String) -> void:
	# Meter Specials can cancel standard recovery immediately!
	var is_meter_special := kind in ["special_flurry", "special_shockwave", "special_pierce", "overdrive"]
	if not active_attack.is_empty() and not is_meter_special:
		buffered_action = kind
		buffer_timer = CombatData.INPUT_BUFFER_WINDOW_SEC
		return
	_execute_attack(kind)


func _execute_attack(kind: String) -> void:
	# Smoothly orient toward locked target before swing
	if is_instance_valid(locked_target):
		var d := locked_target.global_position - global_position
		if Vector2(d.x, d.z).length_squared() > 0.04:
			yaw = atan2(d.x, d.z)

	var spec: Dictionary = {}
	if kind in ["light", "dash_strike"] and evade_counter_ready and counter_window_timer > 0.0:
		evade_counter_ready = false
		counter_window_timer = 0.0
		counter_step = 0
		dash_timer = 0.0
		weave_timer = 0.0
		combo_step = 2
		if combat_style == CombatData.CombatStyle.HAND_TO_HAND or not armed:
			spec = CombatData.counter_combo[0].duplicate()
			spec["id"] = "dodge_counter"
			spec["name"] = "SHUNSHIN DODGE COUNTER"
			spec["pose"] = "cg_counter_palm"
			spec["blade_swing"] = false
		else:
			spec = CombatData.specials["dodge_counter"].duplicate()
		if vfx != null:
			vfx.spawn_afterimage(global_position, yaw, Color(0.24, 0.96, 1.0))
	else:
		match kind:
			"overdrive":
				if energy < CombatData.OVERDRIVE_COST:
					return
				energy -= CombatData.OVERDRIVE_COST
				trigger_awakening()
				spec = CombatData.specials["overdrive"].duplicate()
			"special_flurry":
				if energy < CombatData.SPECIAL_1_COST:
					return
				energy -= CombatData.SPECIAL_1_COST
				spec = CombatData.specials["special_flurry"].duplicate()
				if vfx != null:
					vfx.spawn_afterimage(global_position, yaw, Color(0.42, 0.90, 1.0))
			"special_shockwave":
				if energy < CombatData.SPECIAL_2_COST:
					return
				energy -= CombatData.SPECIAL_2_COST
				spec = CombatData.specials["special_shockwave"].duplicate()
				if vfx != null:
					vfx.emit_shockwave(global_position, Color(1.0, 0.82, 0.28), 3.8)
			"special_pierce":
				if energy < CombatData.SPECIAL_3_COST:
					return
				energy -= CombatData.SPECIAL_3_COST
				spec = CombatData.specials["special_pierce"].duplicate()
				_perform_pierce_blink()
			"stance_flash":
				spec = CombatData.specials["stance_flash"].duplicate()
				if combat_style == CombatData.CombatStyle.HAND_TO_HAND or not armed:
					spec["pose"] = "cg_palm_cannon"
					spec["blade_swing"] = false
					spec["name"] = "FLASH MARTIAL SWAP"
				if vfx != null:
					vfx.emit_punch_ring(global_position + Vector3(0, 1.1, 0), Vector3(sin(yaw), 0.0, cos(yaw)), op_accent, 1.05)
				add_style_points(85.0, "stance_flash")
			"launcher":
				spec = CombatData.specials["launcher"].duplicate()
				velocity.y = CombatData.LAUNCHER_PLAYER_VY
			"dash_strike":
				dash_timer = 0.0
				spec = CombatData.specials["dash_strike"].duplicate()
				if vfx != null:
					vfx.spawn_afterimage(global_position, yaw, Color(0.42, 0.90, 1.0))
			"heavy":
				if not is_on_floor():
					spec = CombatData.specials["ground_slam"].duplicate()
					is_diving_slam = true
				elif is_instance_valid(locked_target) and locked_target.global_position.distance_to(global_position) <= 5.0 and (int(locked_target.state) == locked_target.State.STAGGERED or float(locked_target.parried_stun_timer) > 0.25):
					spec = CombatData.specials["execution"].duplicate()
					if combat_style == CombatData.CombatStyle.HAND_TO_HAND or not armed:
						spec["pose"] = "cg_palm_cannon"
						spec["blade_swing"] = false
					add_style_points(140.0, "execution")
				elif combo_step in [1, 2]:
					spec = CombatData.specials["launcher"].duplicate()
					velocity.y = CombatData.LAUNCHER_PLAYER_VY
					add_style_points(75.0, "combo_launcher")
				elif combo_step >= 3:
					spec = CombatData.specials["combo_heavy_finisher"].duplicate()
					add_style_points(105.0, "combo_heavy_finisher")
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
					velocity.y = CombatData.AIR_JUGGLE_HANG_VY * (1.18 if operative_id == "seraph" else 1.0)
				else:
					var bank := CombatData.sword_combo if (combat_style == CombatData.CombatStyle.WEAPON and armed) else CombatData.hand_combo
					var idx := combo_step % bank.size()
					combo_step = (idx + 1) % bank.size()
					spec = bank[idx].duplicate()

	if (combat_style == CombatData.CombatStyle.HAND_TO_HAND or not armed) and str(spec.get("pose", "")).begins_with("sword_"):
		var id_str := str(spec.get("id", ""))
		match id_str:
			"air_1": spec["pose"] = "cg_jab"
			"air_2": spec["pose"] = "cg_flurry"
			"air_3": spec["pose"] = "cg_spinkick"
			"rising_slash": spec["pose"] = "cg_knee"
			"special_flurry": spec["pose"] = "cg_flurry"
			"dash_strike": spec["pose"] = "cg_hook"
			_: spec["pose"] = "cg_palm_cannon"
		spec["blade_swing"] = false

	if operative_id == "seraph":
		spec["reach"] = float(spec.get("reach", 3.5)) * 1.18
		if not is_on_floor() or bool(spec.get("is_launcher", false)) or bool(spec.get("is_slam", false)):
			spec["damage"] = float(spec.get("damage", 20.0)) * 1.30

	active_attack = spec
	attack_timer = 0.0
	hits_fired_in_swing = 0
	combo_window_timer = CombatData.COMBO_CHAIN_WINDOW_SEC
	last_move_name = str(spec["name"])
	if is_on_floor() and vfx != null and (float(spec.get("lunge", 0.0)) >= 13.0 or str(spec.get("pose", "")) in ["sword_lunge_thrust", "sword_guard_breaker", "sword_execution_sever", "sword_rising_uppercut"]):
		vfx.emit_dust(global_position, 4)
	attack_started.emit(spec)
	FoleyAudio.play_bank("whoosh_heavy" if float(spec["damage"]) >= 34.0 else "whoosh_light", -2.8)


func _perform_pierce_blink() -> void:
	var start_pos := global_position
	var fwd := Vector3(sin(yaw), 0.0, cos(yaw))
	var dest := start_pos + fwd * 4.8
	if is_instance_valid(locked_target):
		var to_t := locked_target.global_position - start_pos
		to_t.y = 0.0
		if to_t.length() <= 8.5 and to_t.length() > 0.2:
			fwd = to_t.normalized()
			dest = locked_target.global_position + fwd * 1.95
	var h_dest := Vector2(dest.x, dest.z)
	if h_dest.length() > arena_radius - 0.9:
		h_dest = h_dest.normalized() * (arena_radius - 0.9)
	dest.x = h_dest.x
	dest.z = h_dest.y

	if vfx != null:
		vfx.spawn_afterimage(start_pos, yaw, op_accent)
		vfx.emit_space_cut(start_pos.lerp(dest, 0.5) + Vector3(0, 1.1, 0), atan2(fwd.x, fwd.z) + PI * 0.5, 0.0, op_accent, start_pos.distance_to(dest), 0.16, 0.18, 0.0)
		vfx.emit_lightning_arc(start_pos + Vector3(0, 1.1, 0), dest + Vector3(0, 1.1, 0), op_accent, 0.04, 0.16, 0.16)

	global_position = Vector3(dest.x, global_position.y, dest.z)
	# Turn 180 degrees to face target's back!
	yaw = wrapf(atan2(-fwd.x, -fwd.z), -PI, PI)
	HitstopManager.trigger_fov_kick(4.0)
	FoleyAudio.play_bank("blade_draw", -1.5, 1.05, 1.18)


func _detonate_ground_slam() -> void:
	var slam_spec: Dictionary = CombatData.specials["ground_slam"].duplicate()
	slam_spec["damage"] = float(slam_spec["damage"]) * damage_mul * (1.30 if operative_id == "seraph" else 1.0)
	if vfx != null:
		vfx.emit_shockwave(global_position, Color(1.0, 0.54, 0.22), 3.6)
	HitstopManager.trigger_hitstop(CombatData.HitstopTier.FINISHER, Color(1.0, 0.55, 0.22))
	FoleyAudio.play_bank("hit_finisher", -0.8)
	attack_impact_requested.emit(slam_spec, global_position, yaw)


func receive_enemy_hit(dmg: float, from_pos: Vector3, is_unblockable: bool = false, knockback: float = 0.0, launch_up: float = 0.0, disarms_player: bool = false, slash_side: int = 0) -> String:
	# 1. Micro-Weave Perfect Slip
	if weave_timer > 0.0 and (CombatData.MICRO_WEAVE_DURATION - weave_timer) <= CombatData.MICRO_WEAVE_IFRAME_END:
		if not slip_triggered_this_weave:
			slip_triggered_this_weave = true
			evade_counter_ready = true
			counter_window_timer = CombatData.COUNTER_CHAIN_WINDOW_SEC
			counter_step = 0
			energy = minf(CombatData.MAX_ENERGY, energy + 20.0)
			add_style_points(115.0, "perfect_slip")
			if rig != null:
				rig.trigger_local_hitlag(0.042, Vector3.ZERO, 0.0)
			if vfx != null:
				vfx.emit_punch_ring(global_position + Vector3(0, 1.12, 0), (from_pos - global_position).normalized(), Color(0.40, 0.90, 1.0), 0.90)
			FoleyAudio.play_bank("dash", -1.5, 1.18, 1.28)
			callout_requested.emit(global_position + Vector3(0, 1.9, 0), "PERFECT SLIP", Color(0.40, 0.92, 1.0))
			_emit_stats()
		return "perfect_slip"

	# 2. Just-Frame Dash i-frames -> RIFT EVADE Reflex Micro-Dilation (first 0.14s)
	if dash_timer > (DASH_DURATION - 0.14) and not is_unblockable:
		if not _evade_rewarded_this_dash:
			_evade_rewarded_this_dash = true
			evade_counter_ready = true
			counter_window_timer = CombatData.COUNTER_CHAIN_WINDOW_SEC
			counter_step = 0
			energy = minf(CombatData.MAX_ENERGY, energy + 18.0)
			add_style_points(115.0, "rift_evade")
			HitstopManager.trigger_reflex_slowmo(0.16, 0.52)
			FoleyAudio.play_bank("dash", -1.2, 1.20, 1.30)
			if vfx != null:
				vfx.spawn_afterimage(global_position, yaw, Color(0.32, 0.96, 1.0))
			callout_requested.emit(global_position + Vector3(0, 1.9, 0), "RIFT EVADE", Color(0.35, 0.96, 1.0))
			_emit_stats()
		return "evaded"

	if invuln_timer > 0.0 and not is_unblockable:
		return "evaded"

	# 3. Guard & Tight 0.18s Perfect Parry (Combat Gods exact defense resolution!)
	if is_guarding and not is_unblockable:
		var to_att := from_pos - global_position
		to_att.y = 0.0
		if to_att.length_squared() > 0.01:
			yaw = atan2(to_att.x, to_att.z)
			rotation.y = yaw
		var push_away := (-to_att.normalized()) if to_att.length_squared() > 0.01 else Vector3(-sin(yaw), 0.0, -cos(yaw))
		var blade_contact := global_position.lerp(from_pos, 0.5) + Vector3(0, 1.18, 0)
		if rig != null:
			var bp: Dictionary = rig.get_blade_points()
			blade_contact = (bp["hilt"] as Vector3).lerp(bp["tip"] as Vector3, 0.58)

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
			add_style_points(135.0, "parry")
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.PARRY, Color(1.0, 0.92, 0.38))
			FoleyAudio.play_bank("parry", -0.8)
			if vfx != null:
				vfx.emit_parry_burst(blade_contact, (from_pos - global_position).normalized(), false)
			callout_requested.emit(global_position + Vector3(0, 1.95, 0), "PERFECT PARRY", Color(1.0, 0.90, 0.32))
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
			var gb_push := 13.5 if is_heavy else 10.5
			velocity.x = push_away.x * gb_push
			velocity.z = push_away.z * gb_push
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.GUARD_BREAK, Color(1.0, 0.30, 0.40))
			FoleyAudio.play_bank("parry", -1.5, 0.76, 0.84)
			if vfx != null:
				vfx.emit_guard_break(blade_contact, (from_pos - global_position).normalized())
			callout_requested.emit(global_position + Vector3(0, 1.95, 0), "GUARD BROKEN", Color(1.0, 0.32, 0.40))
			if armed and combat_style == CombatData.CombatStyle.WEAPON and rig != null and rig.weapon_scene != null:
				armed = false
				combat_style = CombatData.CombatStyle.HAND_TO_HAND
				rig.set_weapon_visible(false)
				weapon_disarmed.emit(global_position, rig.weapon_scene)
			_emit_stats()
			return "guard_break"

		# Reactive Guard Block: crisp blade-contact sparks + physical pushback slide + local micro-hitlag!
		guard_recoil_timer = CombatData.GUARD_RECOIL_DURATION_SEC
		var push_spd := clampf((9.2 if is_heavy else 5.8) + dmg * 0.09, 5.0, 11.2)
		velocity.x = push_away.x * push_spd
		velocity.z = push_away.z * push_spd
		if rig != null:
			rig.trigger_local_hitlag(0.042, push_away, 0.022)
		FoleyAudio.play_bank("block", -2.0)
		if vfx != null:
			vfx.emit_impact(blade_contact, (from_pos - global_position).normalized(), Color(0.76, 0.90, 1.0), 0.74, 8)
			vfx.emit_dust(global_position, 4)
		hp = maxf(1.0, hp - dmg * 0.12)
		_emit_stats()
		return "block"

	# 4. Direct Hit (Hyper-Armor Poise or True Directional Hit-Reaction, Local Shudder, Launch, Wall-Send & Disarm!)
	var dmg_taken := dmg * (1.35 if stagger_timer > 0.0 else 1.0) * (0.85 if is_awakened else 1.0)
	if _has_active_hyper_armor() and launch_up <= 0.5 and not disarms_player and (hp - dmg_taken * 0.65) > 1.0:
		hp = maxf(1.0, hp - dmg_taken * 0.65)
		var away_pa := global_position - from_pos
		away_pa.y = 0.0
		away_pa = away_pa.normalized() if away_pa.length_squared() > 0.01 else Vector3.BACK
		if rig != null:
			rig.trigger_poise_flinch(away_pa)
		FoleyAudio.play_bank("block", -1.5)
		if vfx != null:
			vfx.emit_impact(global_position.lerp(from_pos, 0.35) + Vector3(0, 1.14, 0), -away_pa, Color(1.0, 0.84, 0.36), 0.78, 8)
		_emit_stats()
		return "hit"

	hp = maxf(0.0, hp - dmg_taken)
	combo_count = 0
	style_points *= 0.55
	hit_react_timer = 0.32
	hit_react_zone = "gut_solar" if (dmg >= 20.0 or slash_side == 0) else ("shoulder_hook" if absf(knockback) >= 7.0 else "jaw_head")
	hit_react_side = CombatData.compute_directional_hit_side(from_pos, global_position, yaw, slash_side)
	player_daze += dmg * 1.15
	var away := global_position - from_pos
	away.y = 0.0
	away = away.normalized() if away.length_squared() > 0.01 else Vector3(-sin(yaw), 0.0, -cos(yaw))
	var eff_kb := knockback if knockback > 0.5 else 4.2
	velocity.x = away.x * eff_kb
	velocity.z = away.z * eff_kb
	if launch_up > 0.5:
		velocity.y = launch_up
		active_attack = {}
	if disarms_player and armed and combat_style == CombatData.CombatStyle.WEAPON and rig != null and rig.weapon_scene != null:
		armed = false
		combat_style = CombatData.CombatStyle.HAND_TO_HAND
		rig.set_weapon_visible(false)
		weapon_disarmed.emit(global_position, rig.weapon_scene)
		callout_requested.emit(global_position + Vector3(0, 2.05, 0), "DISARMED", Color(1.0, 0.30, 0.44))
	if player_daze >= 100.0:
		player_daze = 0.0
		stagger_timer = 1.35
		callout_requested.emit(global_position + Vector3(0, 1.9, 0), "STAGGERED", Color(1.0, 0.36, 0.36))
	if rig != null:
		rig.trigger_hit_flash(0.11)
		var right_sh := Vector3(cos(yaw), 0.0, -sin(yaw)) * float(hit_react_side)
		rig.trigger_local_hitlag(0.052 if dmg >= 20.0 else 0.038, (right_sh + away * 0.5).normalized(), 0.034 if dmg >= 20.0 else 0.022)
	if vfx != null:
		var contact_p := global_position.lerp(from_pos, 0.38) + Vector3(0, 1.14, 0)
		vfx.emit_impact(contact_p, -away, Color(1.0, 0.32, 0.44), 1.05 if (knockback >= 14.0 or launch_up > 0.5) else 0.80, 10)
		if eff_kb >= 8.0 and is_on_floor():
			vfx.emit_dust(global_position, 5)
	FoleyAudio.play_bank("hit_heavy" if (dmg >= 22.0 or knockback >= 14.0) else "hit_light", -1.5)
	HitstopManager.add_trauma(0.26 if knockback >= 14.0 else 0.14)
	if hp <= 0.0:
		died.emit()
	_emit_stats()
	return "hit"


func register_hit_success(did_wall_bounce: bool, points: int) -> void:
	combo_count += 1
	combo_decay_timer = 3.8
	max_combo = maxi(max_combo, combo_count)
	add_style_points(68.0 if did_wall_bounce else 44.0, str(active_attack.get("id", "hit")))
	var s_bonus: Dictionary = CombatData.compute_style_bonuses(style_points)
	score += int(round(float(points + combo_count * 12) * float(s_bonus["score_mul"])))
	if did_wall_bounce:
		wall_bounce_count += 1
	var en_op_mul := 1.30 if operative_id == "raikiri" else 1.0
	var gain: float = float(active_attack.get("energy_gain", 8.0)) * float(s_bonus["energy_mul"]) * en_op_mul
	energy = minf(CombatData.MAX_ENERGY, energy + gain)
	_emit_stats()


func _get_move_vector() -> Vector3:
	var x := Input.get_axis("move_left", "move_right") + touch_move_vec.x
	var z := Input.get_axis("move_forward", "move_back") + touch_move_vec.y
	var v := Vector3(x, 0.0, z)
	if v.length_squared() > 1.0:
		v = v.normalized()
	if not is_zero_approx(camera_yaw):
		v = v.rotated(Vector3.UP, camera_yaw)
	return v


func _emit_stats() -> void:
	var cfg: Dictionary = CombatData.operatives.get(operative_id, CombatData.operatives["raikiri"])
	var s_bonus: Dictionary = CombatData.compute_style_bonuses(style_points)
	stats_changed.emit({
		"operative_name": cfg["name"],
		"passive_name": cfg.get("passive_name", ""),
		"accent": op_accent,
		"hp": hp, "max_hp": max_hp, "energy": energy,
		"guard": guard_meter, "guard_broken": guard_broken,
		"daze": player_daze, "staggered": stagger_timer > 0.0,
		"combo": combo_count, "max_combo": max_combo,
		"style_rank": s_bonus["rank"], "style_idx": s_bonus["rank_idx"], "style_pct": s_bonus["next_pct"],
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
