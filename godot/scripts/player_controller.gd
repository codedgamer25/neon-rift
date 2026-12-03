extends CharacterBody3D

signal stats_changed(stats: Dictionary)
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
var op_accent: Color = Color(0.76, 0.33, 1.0)
var speed_mul: float = 1.06
var damage_mul: float = 1.04

var hp: float = 120.0
var max_hp: float = 120.0
var energy: float = 40.0
var guard_meter: float = 100.0
var guard_broken: bool = false
var guard_regen_delay: float = 0.0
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

var weave_timer: float = 0.0
var weave_cooldown: float = 0.0
var slip_triggered_this_weave: bool = false
var is_guarding: bool = false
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
	op_accent = cfg["accent"]
	speed_mul = float(cfg["speed_mul"])
	damage_mul = float(cfg["damage_mul"])
	if rig != null:
		rig.setup(cfg["actor_glb"], cfg["weapon_glb"], float(cfg["height"]), op_accent, false)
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
	if rig != null:
		rig.set_weapon_visible(combat_style == CombatData.CombatStyle.WEAPON and armed)
	_emit_stats()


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
			rig.update_pose(delta, 0.0, true, "", 0.0, false, false)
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

	if guard_regen_delay > 0.0:
		guard_regen_delay = maxf(0.0, guard_regen_delay - delta)
	elif not is_guarding and guard_meter < CombatData.MAX_GUARD_METER:
		guard_meter = minf(CombatData.MAX_GUARD_METER, guard_meter + CombatData.GUARD_REGEN_PER_SEC * delta)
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
			rig.update_pose(delta, 0.0, is_on_floor(), "", 0.0, false, true)
		_emit_stats()
		return

	# Stance toggle [C]
	if Input.is_action_just_pressed("toggle_stance") and active_attack.is_empty():
		toggle_combat_style()

	# Guard / Tight Parry [L]
	if Input.is_action_just_pressed("parry") and not guard_broken:
		is_guarding = true
		parry_window_timer = CombatData.PERFECT_PARRY_WINDOW_SEC
	elif Input.is_action_pressed("parry") and not guard_broken:
		is_guarding = true
	else:
		is_guarding = false

	# Micro-Weave [E]
	if Input.is_action_just_pressed("weave") and weave_cooldown <= 0.0:
		weave_timer = CombatData.MICRO_WEAVE_DURATION
		weave_cooldown = CombatData.MICRO_WEAVE_COOLDOWN
		slip_triggered_this_weave = false
		FoleyAudio.play_bank("dash", -4.0, 1.05, 1.18)
		if vfx != null:
			vfx.spawn_afterimage(global_position, yaw, Color(0.25, 0.88, 1.0))

	if weave_timer > 0.0:
		weave_timer = maxf(0.0, weave_timer - delta)

	# Dash & Step-Vanish Dash-Cancel [Shift]
	if Input.is_action_just_pressed("dash") and dash_cooldown <= 0.0:
		_trigger_dash()

	# Jump & Double-Jump [Space]
	if is_on_floor():
		coyote_timer = 0.12
		jumps_left = 2
		air_dashes_left = 2
		if is_diving_slam:
			is_diving_slam = false
			_detonate_ground_slam()
	else:
		coyote_timer = maxf(0.0, coyote_timer - delta)

	if Input.is_action_just_pressed("jump"):
		jump_buffer = 0.14
	else:
		jump_buffer = maxf(0.0, jump_buffer - delta)

	if jump_buffer > 0.0 and (coyote_timer > 0.0 or jumps_left > 0):
		active_attack = {}
		velocity.y = JUMP_VELOCITY
		jumps_left = maxi(0, jumps_left - 1)
		coyote_timer = 0.0
		jump_buffer = 0.0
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

	# Step Active Attack & Multi-Hit Sub-Beats
	var blade_trail_on := false
	if not active_attack.is_empty():
		attack_timer += delta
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

		# Magnetic Pocket Motion-Warping toward locked target during windup/early drive
		if attack_timer <= a_end and is_instance_valid(locked_target):
			var to_t := locked_target.global_position - global_position
			var h_dist := Vector2(to_t.x, to_t.z).length()
			if h_dist > 0.25 and h_dist <= 9.0:
				yaw = lerp_angle(yaw, atan2(to_t.x, to_t.z), 1.0 - exp(-26.0 * delta))
				var standoff := 2.15 if (combat_style == CombatData.CombatStyle.WEAPON and armed) else 1.48
				var warp := CombatData.compute_motion_warp_step(global_position, locked_target.global_position, standoff, 8.2, delta)
				global_position += warp

		if hits_fired_in_swing < total_hits and attack_timer >= a_start:
			var span := maxf(0.01, a_end - a_start)
			var next_threshold := a_start + (span * float(hits_fired_in_swing) / float(maxi(1, total_hits)))
			if attack_timer >= next_threshold:
				hits_fired_in_swing += 1
				var scaled_spec := active_attack.duplicate()
				scaled_spec["damage"] = float(active_attack["damage"]) * damage_mul
				attack_impact_requested.emit(scaled_spec, global_position, yaw)

		if attack_timer >= dur:
			active_attack = {}
			attack_timer = 0.0
			if buffered_action != "":
				var next_act := buffered_action
				buffered_action = ""
				buffer_timer = 0.0
				_execute_attack(next_act)
	elif combo_window_timer > 0.0:
		combo_window_timer = maxf(0.0, combo_window_timer - delta)
		if combo_window_timer <= 0.0:
			combo_step = 0

	# Locomotion Physics
	var move_vec := _get_move_vector()
	if dash_timer > 0.0:
		dash_timer = maxf(0.0, dash_timer - delta)
		velocity.x = dash_dir.x * DASH_SPEED * speed_mul
		velocity.z = dash_dir.z * DASH_SPEED * speed_mul
		if not is_on_floor():
			velocity.y = 0.0
	elif not active_attack.is_empty():
		var lunge: float = float(active_attack.get("lunge", 0.0)) * 0.42
		var fwd := Vector3(sin(yaw), 0.0, cos(yaw))
		velocity.x = lerpf(velocity.x, fwd.x * lunge, 1.0 - exp(-15.0 * delta))
		velocity.z = lerpf(velocity.z, fwd.z * lunge, 1.0 - exp(-15.0 * delta))
	else:
		var spd := BASE_MOVE_SPEED * speed_mul * (0.45 if is_guarding else 1.0)
		velocity.x = lerpf(velocity.x, move_vec.x * spd, 1.0 - exp(-16.0 * delta))
		velocity.z = lerpf(velocity.z, move_vec.z * spd, 1.0 - exp(-16.0 * delta))
		if move_vec.length_squared() > 0.01:
			yaw = lerp_angle(yaw, atan2(move_vec.x, move_vec.z), 1.0 - exp(-18.0 * delta))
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

	# Keep inside octagonal combat deck perimeter
	var horiz := Vector2(global_position.x, global_position.z)
	var limit := arena_radius - 0.85
	if horiz.length() > limit:
		var clamped := horiz.normalized() * limit
		global_position.x = clamped.x
		global_position.z = clamped.y

	rotation.y = yaw
	if rig != null:
		var pose := str(active_attack.get("pose", ""))
		var prog := attack_timer / maxf(0.01, float(active_attack.get("duration", 1.0))) if not active_attack.is_empty() else 0.0
		rig.update_pose(delta, Vector2(velocity.x, velocity.z).length(), is_on_floor(), pose, prog, is_guarding, stagger_timer > 0.0)
		if vfx != null:
			var bp: Dictionary = rig.get_blade_points()
			var trail_col: Color = active_attack.get("color", op_accent) if not active_attack.is_empty() else op_accent
			vfx.sample_blade_trail("player", bp["hilt"], bp["tip"], blade_trail_on, trail_col, delta)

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
	dash_timer = DASH_DURATION
	dash_cooldown = 0.26
	HitstopManager.trigger_fov_kick(4.8)
	FoleyAudio.play_bank("dash", -2.2, 0.98, 1.14)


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
			spec = CombatData.specials["overdrive"].duplicate()
			HitstopManager.trigger_screen_flash(Color(0.25, 0.98, 1.0), 0.25)
			if vfx != null:
				vfx.emit_shockwave(global_position, Color(0.25, 0.98, 1.0), 6.2)
				vfx.spawn_cut_lines(global_position + Vector3(0, 1.2, 0), op_accent, 6)
		"special_flurry":
			if energy < CombatData.SPECIAL_1_COST:
				return
			energy -= CombatData.SPECIAL_1_COST
			spec = CombatData.specials["special_flurry"].duplicate()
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

	global_position = Vector3(dest.x, global_position.y, dest.z)
	# Turn 180 degrees to face target's back!
	yaw = wrapf(atan2(-fwd.x, -fwd.z), -PI, PI)
	HitstopManager.trigger_fov_kick(6.5)
	FoleyAudio.play_bank("blade_draw", -1.5, 1.05, 1.18)


func _detonate_ground_slam() -> void:
	var slam_spec: Dictionary = CombatData.specials["ground_slam"].duplicate()
	slam_spec["damage"] = float(slam_spec["damage"]) * damage_mul
	if vfx != null:
		vfx.emit_shockwave(global_position, Color(1.0, 0.48, 0.16), 4.4)
	HitstopManager.trigger_hitstop(CombatData.HitstopTier.FINISHER, Color(1.0, 0.55, 0.18))
	FoleyAudio.play_bank("hit_finisher", -0.8)
	attack_impact_requested.emit(slam_spec, global_position, yaw)


func receive_enemy_hit(dmg: float, from_pos: Vector3, is_unblockable: bool = false) -> String:
	# 1. Micro-Weave Perfect Slip
	if weave_timer > 0.0 and (CombatData.MICRO_WEAVE_DURATION - weave_timer) <= CombatData.MICRO_WEAVE_IFRAME_END:
		if not slip_triggered_this_weave:
			slip_triggered_this_weave = true
			counter_window_timer = CombatData.COUNTER_CHAIN_WINDOW_SEC
			counter_step = 0
			energy = minf(CombatData.MAX_ENERGY, energy + 20.0)
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.LIGHT, Color(0.25, 0.95, 1.0))
			FoleyAudio.play_bank("dash", -1.5, 1.18, 1.28)
			callout_requested.emit(global_position + Vector3(0, 1.9, 0), "PERFECT SLIP!!", Color(0.25, 0.95, 1.0))
		return "perfect_slip"

	# 2. Dash i-frames (first 0.14s)
	if dash_timer > (DASH_DURATION - 0.14) and not is_unblockable:
		return "evaded"

	# 3. Guard & Tight 0.18s Perfect Parry
	if is_guarding and not is_unblockable:
		if parry_window_timer > 0.0:
			parry_count += 1
			counter_window_timer = CombatData.COUNTER_CHAIN_WINDOW_SEC
			counter_step = 0
			guard_meter = minf(CombatData.MAX_GUARD_METER, guard_meter + 30.0)
			energy = minf(CombatData.MAX_ENERGY, energy + 26.0)
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.PARRY, Color(1.0, 0.92, 0.35))
			FoleyAudio.play_bank("parry", -0.8)
			if vfx != null:
				var contact := global_position.lerp(from_pos, 0.5) + Vector3(0, 1.15, 0)
				vfx.emit_impact(contact, (from_pos - global_position).normalized(), Color(1.0, 0.92, 0.42), 1.45, 28)
			callout_requested.emit(global_position + Vector3(0, 1.95, 0), "PERFECT PARRY!!", Color(1.0, 0.92, 0.28))
			_emit_stats()
			return "parry"

		guard_meter = maxf(0.0, guard_meter - dmg * 1.45)
		guard_regen_delay = CombatData.GUARD_REGEN_DELAY_SEC
		if guard_meter <= 0.0:
			guard_broken = true
			stagger_timer = CombatData.GUARD_BREAK_STUN_SEC
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.GUARD_BREAK, Color(1.0, 0.25, 0.35))
			FoleyAudio.play_bank("parry", -1.5, 0.76, 0.84)
			callout_requested.emit(global_position + Vector3(0, 1.95, 0), "GUARD BROKEN!!", Color(1.0, 0.28, 0.38))
			if armed and combat_style == CombatData.CombatStyle.WEAPON and rig != null and rig.weapon_scene != null:
				armed = false
				combat_style = CombatData.CombatStyle.HAND_TO_HAND
				rig.set_weapon_visible(false)
				weapon_disarmed.emit(global_position, rig.weapon_scene)
			_emit_stats()
			return "guard_break"

		FoleyAudio.play_bank("block", -2.0)
		if vfx != null:
			vfx.emit_impact(global_position + Vector3(0, 1.1, 0), (from_pos - global_position).normalized(), Color(0.75, 0.88, 1.0), 0.75, 8)
		hp = maxf(1.0, hp - dmg * 0.12)
		_emit_stats()
		return "block"

	# 4. Direct Hit
	var dmg_taken := dmg * (1.35 if stagger_timer > 0.0 else 1.0)
	hp = maxf(0.0, hp - dmg_taken)
	combo_count = 0
	player_daze += dmg * 1.15
	if player_daze >= 100.0:
		player_daze = 0.0
		stagger_timer = 1.45
		callout_requested.emit(global_position + Vector3(0, 1.9, 0), "STAGGERED!", Color(1.0, 0.35, 0.35))
	if rig != null:
		rig.trigger_hit_flash()
	FoleyAudio.play_bank("hit_light", -1.5)
	HitstopManager.add_trauma(0.32)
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
	})
