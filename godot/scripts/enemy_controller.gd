extends CharacterBody3D

const CombatAnatomy = preload("res://scripts/combat_anatomy.gd")

signal defeated(enemy: Node3D)
signal enemy_attack_landed(enemy: Node3D, dmg: float, from_pos: Vector3, unblockable: bool)
signal projectile_requested(origin: Vector3, dir: Vector3, speed: float, dmg: float)
signal wall_bounced(enemy: Node3D, damage: float)
signal rival_disarmed(drop_pos: Vector3, weapon_scene: PackedScene)
signal callout_requested(world_pos: Vector3, text: String, color: Color)

enum State { APPROACH, STRAFE, DASH, WEAVE, GUARD, WINDUP, ATTACK, RECOVER, STAGGERED, KO }

const RIVAL_DASH_SPEED: float = 25.5
const RIVAL_DASH_DURATION: float = 0.17
const RIVAL_WEAVE_DURATION: float = 0.22
const RIVAL_GUARD_DURATION: float = 0.34
const RIVAL_SPECIAL_COST: float = 42.0

var archetype: String = "enforcer"
var display_name: String = "ENFORCER"
var is_boss: bool = false
var is_dummy: bool = false
var is_drone: bool = false
var arena_radius: float = 15.0
var ai_difficulty: String = "combat_god"

var hp: float = 120.0
var max_hp: float = 120.0
var daze: float = 0.0
var max_daze: float = 100.0
var stagger_timer: float = 0.0
var wall_bounce_count: int = 0
var armed: bool = true
var phase: int = 1
var consecutive_hits_taken: int = 0

var state: State = State.APPROACH
var state_timer: float = 0.0
var windup_duration: float = 0.32
var attack_duration: float = 0.26
var current_attack_pose: String = "sword_draw_cut"
var current_attack_dmg: float = 16.0
var current_attack_reach: float = 3.5
var current_unblockable: bool = false
var current_is_flurry: bool = false
var current_is_shockwave: bool = false
var current_has_poise: bool = false
var attack_cooldown: float = 0.22
var hit_stun_timer: float = 0.0
var hit_react_dur: float = 0.30
var hit_zone: String = "jaw_head"
var hit_side_sign: int = -1
var hit_force: float = 0.72
var parry_anim_timer: float = 0.0
var parried_stun_timer: float = 0.0
var parry_punish_immunity_timer: float = 0.0
var rival_stance: String = "phantom"
var yaw: float = 0.0
var strafe_sign: float = 1.0
var pattern_idx: int = 0

# --- Combat Gods High-Intensity Adaptive AI State ---
var energy: float = 100.0
var guard_meter: float = 165.0
var max_guard_meter: float = 165.0
var guard_elapsed: float = 0.0
var guard_recoil_timer: float = 0.0
var guard_regen_delay: float = 0.0
var parry_cooldown: float = 0.0
var counter_window_timer: float = 0.0

var weave_dir: int = 1
var weave_cooldown: float = 0.0
var dash_dir: Vector3 = Vector3.FORWARD
var dash_cooldown: float = 0.0
var dash_followup_queued: bool = false
var decision_cooldown: float = 0.10
var special_cooldown: float = 0.35
var combo_breaker_cooldown: float = 0.0

var combo_step: int = 0
var chain_remaining: int = 0
var flurry_beats_left: int = 0
var flurry_beat_timer: float = 0.0
var drone_volley_left: int = 0
var drone_volley_timer: float = 0.0

# Active Combo-Reading & Whiff-Punish Telemetry
var consecutive_player_swings: int = 0
var last_player_attack_id: String = ""
var repeat_attack_count: int = 0
var read_confidence: float = 0.0
var combo_reads_triggered: int = 0
var punish_count: int = 0
var dash_cancel_count: int = 0
var rival_parry_count: int = 0
var combo_breaker_count: int = 0

var dojo_damage_window: Array[Dictionary] = []

var rig: Node3D
var vfx: Node3D
var player_ref: Node3D


func setup_archetype(arch: String, spawn_pos: Vector3, radius: float, difficulty: String, vfx_node: Node3D, player_node: Node3D) -> void:
	archetype = arch
	position = spawn_pos
	arena_radius = radius
	ai_difficulty = difficulty
	vfx = vfx_node
	player_ref = player_node
	strafe_sign = 1.0 if randf() > 0.5 else -1.0

	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.46
	cap.height = 1.9
	col.shape = cap
	col.position.y = 0.95
	add_child(col)

	var rig_script := preload("res://scripts/actor_rig.gd")
	rig = rig_script.new()
	add_child(rig)

	match arch:
		"dojo_dummy":
			display_name = "CALIBRATION RIG"
			is_dummy = true
			max_hp = 9999.0
			rig.setup("res://assets/models/actors/Xbot.glb", "", 1.92, Color(0.22, 0.97, 0.70), false)
		"drone":
			display_name = "SKY SENTINEL DRONE"
			is_drone = true
			max_hp = 85.0
			position.y = 1.65
			attack_cooldown = 0.65
			rig.setup("res://assets/models/actors/DamagedHelmet.glb", "", 0.95, Color(0.13, 0.90, 1.0), true)
		"martial_rival":
			display_name = "KAZE-ZERO · MARTIAL RIVAL"
			is_boss = true
			rival_stance = "phantom"
			max_hp = 460.0
			max_daze = 140.0
			max_guard_meter = 175.0
			guard_meter = max_guard_meter
			energy = 100.0
			attack_cooldown = 0.14
			decision_cooldown = 0.08
			rig.setup("res://assets/models/actors/Soldier.glb", "res://assets/models/weapons/katana_sasuke.glb", 1.95, Color(1.0, 0.18, 0.43), true, "phantom")
		"boss_sentinel":
			display_name = "IRON WARDEN"
			is_boss = true
			rival_stance = "greatsword"
			max_hp = 500.0
			max_daze = 150.0
			max_guard_meter = 185.0
			guard_meter = max_guard_meter
			energy = 80.0
			attack_cooldown = 0.35
			rig.setup("res://assets/models/actors/RobotExpressive.glb", "res://assets/models/weapons/greatsword.glb", 2.45, Color(0.13, 0.90, 1.0), true, "greatsword")
		"boss_titan":
			display_name = "FORGE TITAN"
			is_boss = true
			rival_stance = "colossus"
			max_hp = 560.0
			max_daze = 160.0
			max_guard_meter = 195.0
			guard_meter = max_guard_meter
			energy = 80.0
			attack_cooldown = 0.38
			rig.setup("res://assets/models/actors/RobotExpressive.glb", "res://assets/models/weapons/kanabo_mace.glb", 2.60, Color(1.0, 0.48, 0.16), true, "colossus")
		"boss_overlord":
			display_name = "APEX OVERLORD"
			is_boss = true
			rival_stance = "valkyrie"
			max_hp = 640.0
			max_daze = 170.0
			max_guard_meter = 200.0
			guard_meter = max_guard_meter
			energy = 100.0
			attack_cooldown = 0.28
			rig.setup("res://assets/models/actors/BrainStem.glb", "res://assets/models/weapons/halberd.glb", 2.50, Color(0.79, 0.36, 1.0), true, "valkyrie")
		"trooper":
			display_name = "CYBER TROOPER"
			rival_stance = "iaido"
			max_hp = 120.0
			max_guard_meter = 90.0
			guard_meter = max_guard_meter
			attack_cooldown = 0.48
			rig.setup("res://assets/models/actors/Xbot.glb", "res://assets/models/weapons/katana_boruto.glb", 1.88, Color(0.13, 0.9, 1.0), true, "iaido")
		_:
			display_name = "ENFORCER MECH"
			rival_stance = "iaido"
			max_hp = 155.0
			armed = false
			attack_cooldown = 0.55
			rig.setup("res://assets/models/actors/RobotExpressive.glb", "", 2.02, Color(0.76, 0.33, 1.0), true, "iaido")

	hp = max_hp


func _get_profile() -> Dictionary:
	return CombatData.ai_profiles.get(ai_difficulty, CombatData.ai_profiles["combat_god"])


func is_swinging_blade() -> bool:
	if not armed or is_dummy or is_drone:
		return false
	if archetype == "enforcer":
		return false
	return state == State.ATTACK or (state == State.WINDUP and state_timer <= 0.055)


func on_blade_clashed(push_dir: Vector3) -> void:
	var lvl: int = int(_get_profile().get("level", 4))
	state = State.RECOVER
	state_timer = (0.18 if lvl >= 4 else 0.26) if archetype == "martial_rival" else 0.36
	hit_stun_timer = (0.14 if lvl >= 4 else 0.20) if archetype == "martial_rival" else 0.24
	hit_react_dur = hit_stun_timer
	hit_zone = "shoulder_hook"
	hit_force = 0.85
	flurry_beats_left = 0
	chain_remaining = 0
	current_is_flurry = false
	current_is_shockwave = false
	current_has_poise = false
	decision_cooldown = 0.0
	daze = minf(max_daze, daze + 24.0)
	energy = minf(100.0, energy + 18.0)
	velocity.x = push_dir.x * (8.5 if archetype == "martial_rival" else 11.5)
	velocity.z = push_dir.z * (8.5 if archetype == "martial_rival" else 11.5)
	if rig != null:
		rig.set_telegraph(false)


func on_attack_parried() -> void:
	# Combat Gods exact parry punish: 1.45s wide-open Guard-Break stagger + punish immunity
	# so the player's earned 3-step Counter Chain lands cleanly!
	state = State.RECOVER
	state_timer = 1.45
	hit_stun_timer = 1.45
	parried_stun_timer = 1.45
	parry_punish_immunity_timer = 1.60
	flurry_beats_left = 0
	chain_remaining = 0
	current_is_flurry = false
	current_is_shockwave = false
	current_has_poise = false
	dash_followup_queued = false
	consecutive_hits_taken = 0
	daze = minf(max_daze, daze + 38.0)
	if daze >= max_daze:
		_enter_stagger()
	if rig != null:
		rig.set_telegraph(false)
		rig.trigger_hit_flash(0.14)


## Active Combat Gods Combo-Reading Hook: called immediately when the player starts ANY attack nearby!
func on_player_attack_started(spec: Dictionary) -> void:
	if state == State.KO or is_dummy or is_drone:
		return
	var prof := _get_profile()
	var aggr: float = float(prof.get("aggression", 1.2))
	var lvl: int = int(prof.get("level", 4))
	var atk_id := str(spec.get("id", ""))

	consecutive_player_swings += 1
	if last_player_attack_id == atk_id and atk_id != "":
		repeat_attack_count += 1
	else:
		repeat_attack_count = 0
		last_player_attack_id = atk_id

	var is_reckless_heavy := (
		bool(spec.get("wall_send", false))
		or float(spec.get("damage", 0.0)) >= 36.0
		or atk_id in ["spin_slash", "combo_5", "combo_6", "special_shockwave", "special_flurry", "special_pierce", "dash_strike", "rising_slash", "ground_slam"]
	) and hit_stun_timer <= 0.0 and parried_stun_timer <= 0.0 and state != State.STAGGERED

	var delta_conf := (0.34 if lvl >= 4 else 0.22) * aggr
	if consecutive_player_swings >= int(prof.get("combo_read_threshold", 2)):
		delta_conf += 0.42 * aggr
	if repeat_attack_count >= (2 if lvl <= 1 else 1):
		delta_conf += 0.38 * aggr
	if is_reckless_heavy:
		delta_conf += 0.52 * aggr
	read_confidence = minf(1.0, read_confidence + delta_conf)

	# Immediate Reactive Defense on Rival / Bosses / Elites!
	if player_ref == null or not is_instance_valid(player_ref):
		return
	if state in [State.STAGGERED, State.KO, State.GUARD, State.WEAVE] or parried_stun_timer > 0.0 or hit_stun_timer > 0.0:
		return

	var dist := Vector2(player_ref.global_position.x - global_position.x, player_ref.global_position.z - global_position.z).length()
	var react_range := 4.45 if lvl >= 4 else 3.85
	if dist > react_range:
		return

	# Reactive windows: idle/approach/recover, late attack follow-through abort, or occasional opener feint!
	var can_react := state in [State.APPROACH, State.STRAFE, State.RECOVER]
	if not can_react and state == State.ATTACK and lvl >= 2:
		var atk_prog := 1.0 - clampf(state_timer / maxf(0.05, attack_duration), 0.0, 1.0)
		if atk_prog >= (0.44 if lvl >= 4 else 0.54):
			can_react = true
	elif archetype == "martial_rival" and not can_react and state == State.WINDUP and not current_has_poise and combo_step <= 1 and lvl >= 3:
		var w_prog := 1.0 - clampf(state_timer / maxf(0.05, windup_duration), 0.0, 1.0)
		if w_prog <= 0.35 and randf() < (0.24 if lvl >= 4 else 0.14):
			can_react = true
	if not can_react:
		return

	# Non-rival enemies react at scaled intensity so they stay tough but distinct from Kaze-Zero
	var arch_mul := 1.0 if archetype == "martial_rival" else (0.58 if is_boss else (0.42 if archetype == "trooper" else 0.24))
	var phase_boost := (1.28 if lvl >= 4 else 1.18) if phase >= 2 else 1.0
	var is_pattern_read := (
		read_confidence >= (0.35 if lvl >= 4 else 0.50)
		or consecutive_player_swings >= int(prof.get("combo_read_threshold", 2))
		or repeat_attack_count >= 1
	)

	var eff_parry := minf(0.95, (float(prof.get("parry_chance", 0.5)) * phase_boost + (0.28 if is_pattern_read else 0.0)) * arch_mul)
	var eff_weave := minf(0.92, (float(prof.get("weave_chance", 0.5)) * phase_boost + (0.26 if is_pattern_read else 0.0)) * arch_mul)

	if parry_cooldown <= 0.0 and guard_meter >= 20.0 and randf() < eff_parry:
		if is_pattern_read:
			combo_reads_triggered += 1
			read_confidence = maxf(0.0, read_confidence - 0.25)
		_enter_parry_guard(is_pattern_read)
		return

	if weave_cooldown <= 0.0 and randf() < eff_weave:
		if is_pattern_read:
			combo_reads_triggered += 1
			read_confidence = maxf(0.0, read_confidence - 0.25)
		_enter_micro_weave(is_pattern_read)


func get_dojo_dps() -> int:
	var now := Time.get_ticks_msec() * 0.001
	var total := 0.0
	for i in range(dojo_damage_window.size() - 1, -1, -1):
		if now - float(dojo_damage_window[i]["t"]) > 3.0:
			dojo_damage_window.remove_at(i)
		else:
			total += float(dojo_damage_window[i]["d"])
	return int(round(total / 3.0))


func _physics_process(delta: float) -> void:
	if state == State.KO:
		return

	# Tick Combat Gods AI timers
	parry_anim_timer = maxf(0.0, parry_anim_timer - delta)
	parried_stun_timer = maxf(0.0, parried_stun_timer - delta)
	parry_punish_immunity_timer = maxf(0.0, parry_punish_immunity_timer - delta)
	guard_recoil_timer = maxf(0.0, guard_recoil_timer - delta)
	parry_cooldown = maxf(0.0, parry_cooldown - delta)
	weave_cooldown = maxf(0.0, weave_cooldown - delta)
	dash_cooldown = maxf(0.0, dash_cooldown - delta)
	decision_cooldown = maxf(0.0, decision_cooldown - delta)
	special_cooldown = maxf(0.0, special_cooldown - delta)
	counter_window_timer = maxf(0.0, counter_window_timer - delta)
	combo_breaker_cooldown = maxf(0.0, combo_breaker_cooldown - delta)
	read_confidence = maxf(0.0, read_confidence - 0.16 * delta)

	# Combat Energy & Guard Regeneration
	if is_boss or archetype == "martial_rival":
		var en_rate := 16.0 if phase >= 2 else 12.0
		energy = minf(100.0, energy + en_rate * delta)
	if guard_regen_delay > 0.0:
		guard_regen_delay = maxf(0.0, guard_regen_delay - delta)
	elif state != State.GUARD and guard_meter < max_guard_meter:
		guard_meter = minf(max_guard_meter, guard_meter + 26.0 * delta)

	# Gravity / Hover
	if is_drone:
		var target_y := 1.65 + sin(Time.get_ticks_msec() * 0.004) * 0.18
		if hit_stun_timer <= 0.0:
			velocity.y = (target_y - global_position.y) * 6.0
		else:
			velocity.y -= 18.0 * delta
	elif not is_on_floor():
		velocity.y -= 28.0 * delta
	else:
		wall_bounce_count = 0

	var drag := exp(-5.6 * delta)
	if hit_stun_timer > 0.0 or state == State.STAGGERED or is_dummy:
		hit_stun_timer = maxf(0.0, hit_stun_timer - delta)
		velocity.x *= drag
		velocity.z *= drag
		if state == State.STAGGERED:
			stagger_timer -= delta
			if stagger_timer <= 0.0:
				state = State.APPROACH
				daze = 0.0
				guard_meter = max_guard_meter
				consecutive_hits_taken = 0
		# Anti-Stunlock Combo-Breaker check while eating consecutive hits (NEVER interrupts a Player Perfect Parry punish!)
		elif not is_dummy and not is_drone and parried_stun_timer <= 0.0 and parry_punish_immunity_timer <= 0.0:
			_try_combo_breaker_escape()
	elif player_ref != null and is_instance_valid(player_ref):
		_step_ai(delta)

	move_and_slide()

	# Arena Wall-Bounce Reflection Physics
	var wb: Dictionary = CombatData.resolve_arena_wall_bounce(global_position, velocity, arena_radius, wall_bounce_count)
	global_position = wb["pos"]
	if wb["bounced"]:
		velocity = wb["vel"]
		wall_bounce_count += 1
		var wb_dmg: float = float(wb["damage"])
		if is_dummy:
			dojo_damage_window.append({"t": Time.get_ticks_msec() * 0.001, "d": wb_dmg})
		else:
			hp = maxf(0.0, hp - wb_dmg)
		hit_stun_timer = maxf(hit_stun_timer, 0.48)
		hit_react_dur = 0.48
		hit_zone = "gut_solar"
		hit_force = 1.25
		HitstopManager.trigger_hitstop(CombatData.HitstopTier.WALL_BOUNCE, Color(1.0, 0.78, 0.25))
		FoleyAudio.play_bank("wall_bounce", -0.5)
		if vfx != null:
			vfx.emit_wall_bounce(global_position + Vector3(0, 1.0, 0), wb["normal"])
		callout_requested.emit(global_position + Vector3(0, 1.9, 0), "WALL BOUNCE!! -%d" % int(wb_dmg), Color(1.0, 0.78, 0.22))
		wall_bounced.emit(self, wb_dmg)
		if hp <= 0.0 and not is_dummy:
			_trigger_ko()
	else:
		velocity = wb["vel"]

	_update_rig_and_trails(delta)


func _update_rig_and_trails(delta: float) -> void:
	if rig == null:
		return
	var h_spd := Vector2(velocity.x, velocity.z).length()
	var pose_mode := "idle"
	var sub_prog := 0.0
	var atk_prog := 0.0
	if parry_anim_timer > 0.0:
		pose_mode = "parry"
		sub_prog = 1.0 - clampf(parry_anim_timer / CombatData.PARRY_ANIM_DURATION_SEC, 0.0, 1.0)
	elif state == State.STAGGERED or parried_stun_timer > 0.0:
		pose_mode = "guard_break"
		var ref_dur := 3.4 if state == State.STAGGERED else 1.45
		var rem := stagger_timer if state == State.STAGGERED else parried_stun_timer
		sub_prog = 1.0 - clampf(rem / ref_dur, 0.0, 1.0)
	elif hit_stun_timer > 0.0:
		pose_mode = "hit"
		sub_prog = 1.0 - clampf(hit_stun_timer / maxf(0.15, hit_react_dur), 0.0, 1.0)
	elif state == State.WEAVE:
		pose_mode = "weave"
		sub_prog = 1.0 - clampf(state_timer / RIVAL_WEAVE_DURATION, 0.0, 1.0)
	elif state == State.GUARD:
		pose_mode = "guard"
	elif state == State.DASH:
		pose_mode = "dash"
	elif state == State.WINDUP:
		pose_mode = "attack"
		atk_prog = clampf((1.0 - state_timer / maxf(0.05, windup_duration)) * 0.24, 0.0, 0.24)
	elif state == State.ATTACK:
		pose_mode = "attack"
		atk_prog = 0.24 + (1.0 - clampf(state_timer / maxf(0.05, attack_duration), 0.0, 1.0)) * 0.76
	elif not is_on_floor() and not is_drone:
		pose_mode = "air"
	elif h_spd > 0.55:
		pose_mode = "run"

	var fwd_d := Vector3(sin(yaw), 0.0, cos(yaw))
	var right_d := Vector3(cos(yaw), 0.0, -sin(yaw))
	rig.update_combat_pose({
		"delta": delta,
		"mode": pose_mode,
		"is_hand_to_hand": not armed,
		"stance": rival_stance,
		"pose_style": current_attack_pose,
		"attack_progress": atk_prog,
		"active_start_frac": 0.24,
		"active_end_frac": 0.72,
		"sub_progress": sub_prog,
		"guard_recoil": clampf(guard_recoil_timer / CombatData.GUARD_RECOIL_DURATION_SEC, 0.0, 1.0),
		"weave_dir": weave_dir,
		"weave_progress": sub_prog if state == State.WEAVE else 0.0,
		"dash_progress": 1.0 - clampf(state_timer / RIVAL_DASH_DURATION, 0.0, 1.0) if state == State.DASH else 0.0,
		"dash_local_x": dash_dir.dot(right_d),
		"dash_local_z": dash_dir.dot(fwd_d),
		"move_speed_ratio": clampf(h_spd / 8.5, 0.0, 1.35),
		"vertical_vel": velocity.y,
		"hit_zone": hit_zone,
		"hit_side_sign": hit_side_sign,
		"hit_force": hit_force,
		"hit_skid_speed": h_spd,
	})
	if archetype == "martial_rival" and vfx != null:
		var bp: Dictionary = rig.get_blade_points()
		var trail_on := armed and (state == State.ATTACK or (parry_anim_timer > 0.0 and sub_prog <= 0.55))
		var trail_col := Color(1.0, 0.90, 0.30) if parry_anim_timer > 0.0 else Color(1.0, 0.20, 0.44)
		vfx.sample_blade_trail("rival", bp["hilt"], bp["tip"], trail_on, trail_col, delta)


# =========================================================================
# COMBAT GODS HIGH-INTENSITY AI BRAIN
# =========================================================================

func _step_ai(delta: float) -> void:
	# Boss Phase 2 Overclock Transition
	if is_boss and phase == 1 and hp <= max_hp * 0.52:
		phase = 2
		energy = 100.0
		guard_meter = max_guard_meter
		if vfx != null:
			vfx.emit_shockwave(global_position, Color(1.0, 0.22, 0.45), 4.8)
			vfx.spawn_cut_lines(global_position + Vector3(0, 1.3, 0), Color(1.0, 0.22, 0.45), 4)
		HitstopManager.trigger_speed_lines(0.85, Color(1.0, 0.22, 0.45))
		callout_requested.emit(global_position + Vector3(0, 2.2, 0), "PHASE 2 · OVERCLOCK!!", Color(1.0, 0.25, 0.48))

	var to_player := player_ref.global_position - global_position
	var horiz := Vector3(to_player.x, 0.0, to_player.z)
	var dist := horiz.length()
	var dir := horiz.normalized() if dist > 0.01 else Vector3.FORWARD
	var turn_rate := 24.0 if archetype == "martial_rival" else 18.0
	yaw = lerp_angle(yaw, atan2(dir.x, dir.z), 1.0 - exp(-turn_rate * delta))
	rotation.y = yaw

	var prof := _get_profile()
	var lvl: int = int(prof.get("level", 4))
	var is_god := lvl >= 4
	var phase_speed := (1.28 if is_god else 1.20) if phase >= 2 else 1.0
	attack_cooldown = maxf(0.0, attack_cooldown - delta * phase_speed)

	# Handle ongoing multi-shot Drone Volley
	if is_drone and drone_volley_left > 0:
		drone_volley_timer -= delta
		if drone_volley_timer <= 0.0:
			drone_volley_left -= 1
			drone_volley_timer = 0.20 if lvl >= 3 else 0.28
			var aim := (player_ref.global_position + Vector3(0, 1.0, 0) - (global_position + Vector3(0, 0.2, 0))).normalized()
			projectile_requested.emit(global_position + dir * 0.7, aim, 18.5 if lvl >= 3 else 16.5, 13.0)
			FoleyAudio.play_bank("whoosh_light", -4.0, 1.25, 1.38)

	match state:
		State.GUARD:
			state_timer -= delta
			guard_elapsed += delta
			velocity.x *= exp(-12.0 * delta)
			velocity.z *= exp(-12.0 * delta)
			if state_timer <= 0.0:
				state = State.APPROACH
				if counter_window_timer > 0.0 and dist <= 4.6:
					_launch_counter_punish(dir, dist, prof)

		State.WEAVE:
			state_timer -= delta
			var right_v := Vector3(cos(yaw), 0.0, -sin(yaw))
			var slip_v := right_v * float(weave_dir) * 8.5 if weave_dir != 0 else (-dir * 5.0)
			velocity.x = lerpf(velocity.x, slip_v.x, 1.0 - exp(-18.0 * delta))
			velocity.z = lerpf(velocity.z, slip_v.z, 1.0 - exp(-18.0 * delta))
			if state_timer <= 0.0:
				state = State.APPROACH
				if dist <= 4.4:
					_launch_counter_punish(dir, dist, prof)

		State.DASH:
			state_timer -= delta
			var dash_spd := RIVAL_DASH_SPEED * (1.12 if phase >= 2 else 1.0)
			velocity.x = dash_dir.x * dash_spd
			velocity.z = dash_dir.z * dash_spd
			if state_timer <= 0.0 or (dash_followup_queued and dist <= 2.75):
				state = State.APPROACH
				velocity.x *= 0.45
				velocity.z *= 0.45
				if dash_followup_queued and dist <= 4.5:
					dash_followup_queued = false
					_launch_dash_followup(dir, dist, prof)
				else:
					dash_followup_queued = false

		State.APPROACH, State.STRAFE:
			if rig != null:
				rig.set_telegraph(false)
			if is_drone:
				_step_drone_ai(delta, dir, dist, prof)
			else:
				_step_combat_gods_melee_ai(delta, dir, dist, prof, phase_speed)

		State.WINDUP:
			state_timer -= delta
			# Active motion-warp step during windup so enemy closes pocket aggressively
			var standoff := 2.10 if armed else 1.55
			if dist > standoff and dist <= 6.2:
				var warp := CombatData.compute_motion_warp_step(global_position, player_ref.global_position, standoff, 6.2, delta)
				global_position += warp * (1.0 if archetype == "martial_rival" else 0.72)
			velocity.x *= 0.84
			velocity.z *= 0.84
			if rig != null:
				var prog := 1.0 - clampf(state_timer / maxf(0.05, windup_duration), 0.0, 1.0)
				rig.set_telegraph(true, current_unblockable, prog)
			if state_timer <= 0.0:
				if rig != null:
					rig.set_telegraph(false)
				state = State.ATTACK
				state_timer = attack_duration
				_execute_attack_strike(dir, dist)

		State.ATTACK:
			state_timer -= delta
			velocity.x *= exp(-11.5 * delta)
			velocity.z *= exp(-11.5 * delta)
			# Multi-beat Godspeed Flurry execution!
			if current_is_flurry and flurry_beats_left > 0:
				flurry_beat_timer -= delta
				if flurry_beat_timer <= 0.0:
					flurry_beats_left -= 1
					flurry_beat_timer = 0.135 if is_god else 0.165
					_execute_flurry_beat(dir, dist)

			# Mid-Combo Step-Vanish Dash-Cancel (Rival signature move!)
			var atk_prog := 1.0 - clampf(state_timer / maxf(0.05, attack_duration), 0.0, 1.0)
			if (
				archetype == "martial_rival"
				and not current_is_flurry
				and atk_prog >= (0.52 if is_god else 0.62)
				and dash_cooldown <= 0.0
				and chain_remaining > 0
				and combo_step >= 1
				and combo_step <= 4
				and dist <= 4.1
			):
				var dc_chance := minf(0.95, float(prof.get("dash_cancel_chance", 0.5)) * (1.18 if phase >= 2 else 1.0) * 0.42)
				if randf() < dc_chance:
					_trigger_dash_cancel(dir)
					return

			if state_timer <= 0.0:
				current_is_flurry = false
				current_is_shockwave = false
				# Continue flowing multi-hit Combat Gods chain immediately!
				if chain_remaining > 0 and dist <= (4.35 if armed else 3.45):
					chain_remaining -= 1
					_start_next_chain_hit(prof, phase_speed)
				else:
					state = State.RECOVER
					var base_rec := 0.24 if archetype == "martial_rival" else (0.34 if is_boss else 0.42)
					state_timer = maxf(0.10, (base_rec * float(prof.get("decision_cd_scale", 0.5))) / phase_speed)

		State.RECOVER:
			state_timer -= delta
			velocity.x *= exp(-9.0 * delta)
			velocity.z *= exp(-9.0 * delta)
			if state_timer <= 0.0:
				state = State.APPROACH
				strafe_sign = -strafe_sign if randf() > 0.35 else strafe_sign
				var base_cd := 0.22 if archetype == "martial_rival" else (0.48 if is_boss else 0.62)
				attack_cooldown = maxf(0.06, (base_cd * float(prof.get("decision_cd_scale", 0.5))) / float(prof.get("aggression", 1.0)))


func _step_drone_ai(delta: float, dir: Vector3, dist: float, prof: Dictionary) -> void:
	var lvl: int = int(prof.get("level", 4))
	var desired_dist := 7.8
	var tangent := Vector3(-dir.z * strafe_sign, 0.0, dir.x * strafe_sign)
	var radial := dir * ((dist - desired_dist) * 1.65)
	if dist < 4.2:
		radial = -dir * 7.5 # Evasive back-boost when player closes in!
	var spd_cap := 7.6 if lvl >= 3 else 5.8
	var move_v := (tangent * (5.6 if lvl >= 3 else 4.2) + radial).limit_length(spd_cap)
	velocity.x = lerpf(velocity.x, move_v.x, 1.0 - exp(-9.5 * delta))
	velocity.z = lerpf(velocity.z, move_v.z, 1.0 - exp(-9.5 * delta))
	if attack_cooldown <= 0.0:
		_begin_windup(0.36 * float(prof.get("windup_mul", 0.85)), false, "cg_palm_cannon", 13.0, 14.0)


func _step_combat_gods_melee_ai(delta: float, dir: Vector3, dist: float, prof: Dictionary, phase_speed: float) -> void:
	var lvl: int = int(prof.get("level", 4))
	var is_god := lvl >= 4
	var is_rival := archetype == "martial_rival"
	var p_guarding: bool = bool(player_ref.get("is_guarding"))
	var p_guard_hold: float = float(player_ref.get("guard_hold_sec"))
	var p_vuln: bool = player_ref.has_method("is_recovery_vulnerable") and player_ref.is_recovery_vulnerable()
	var p_stunned: bool = player_ref.has_method("is_stunned") and player_ref.is_stunned()
	var p_airborne: bool = player_ref.has_method("is_airborne") and player_ref.is_airborne()

	# 1. Immediate Punish after Rival Parry / Perfect Slip!
	if counter_window_timer > 0.0 and dist <= 4.7:
		_launch_counter_punish(dir, dist, prof)
		return

	# 2. WHIFF / RECOVERY / STUN PUNISH (Combat Gods signature predator instinct!)
	if (p_vuln or (is_god and p_stunned)) and dist <= 5.0 and decision_cooldown <= 0.0:
		var pun_mul := 1.0 if is_rival else (0.72 if is_boss else 0.45)
		if randf() < minf(0.98, float(prof.get("punish_whiff_chance", 0.6)) * pun_mul):
			punish_count += 1
			read_confidence = maxf(0.0, read_confidence - 0.15)
			if is_rival:
				callout_requested.emit(global_position + Vector3(0, 2.05, 0), "WHIFF PUNISH!!", Color(1.0, 0.28, 0.48))
			if is_rival and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0 and randf() < float(prof.get("special_chance", 0.6)):
				if dist > 2.5 or randf() < 0.48:
					_execute_phantom_pierce(dir, prof)
				else:
					_start_godspeed_flurry(prof)
				return
			if dist > 2.65 and dash_cooldown <= 0.0:
				_trigger_gap_close_dash(dir, true)
				return
			_start_combo_chain(prof, phase_speed, 3)
			return

	# 3. ANTI-TURTLE GUARD SHATTER & CROSS-UP MIXUPS when Player holds block!
	if p_guarding and dist <= 4.6 and lvl >= 2 and decision_cooldown <= 0.0 and attack_cooldown <= 0.0:
		var turtle_thresh := 0.16 if is_god else 0.34
		if p_guard_hold >= turtle_thresh or randf() < float(prof.get("special_chance", 0.5)) * 0.72:
			if (is_rival or is_boss) and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0:
				if is_rival and randf() < 0.48:
					_execute_phantom_pierce(dir, prof)
				else:
					_start_guard_shatter_shockwave(prof)
				return
			# Heavy unblockable Guard-Breaker cleave!
			_begin_windup(
				maxf(0.36, 0.44 * float(prof.get("windup_mul", 0.8)) / phase_speed),
				true,
				"sword_guard_breaker" if armed else "cg_palm_cannon",
				24.0 if is_boss else 16.0,
				3.9 if armed else 3.1
			)
			chain_remaining = 0
			return

	# 4. Anti-Air Rising Launch Punish when player jumps close!
	if p_airborne and dist <= 3.4 and lvl >= 2 and attack_cooldown <= 0.0:
		_begin_windup(maxf(0.20, 0.26 * float(prof.get("windup_mul", 0.8))), false, "cg_knee", 18.0 if is_boss else 13.0, 3.4)
		chain_remaining = 1
		return

	# 5. High-Speed Gap-Closing Dash or Phantom Blink Pierce when outside strike pocket!
	var close_pocket := (2.90 if is_god else 3.25) if armed else 2.25
	if dist > close_pocket and dist <= 14.5 and decision_cooldown <= 0.0:
		if is_rival and dist <= (6.8 if is_god else 5.2) and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0:
			if randf() < float(prof.get("special_chance", 0.6)) * (0.78 if is_god else 0.55):
				_execute_phantom_pierce(dir, prof)
				return
		if dash_cooldown <= 0.0 and (is_rival or is_boss or lvl >= 3):
			var dash_prob := 0.88 if is_rival else (0.58 if is_boss else 0.36)
			if randf() < dash_prob:
				_trigger_gap_close_dash(dir, true)
				return

	# 6. Aggressive Pursuit / Flanking Strafe Movement
	var base_spd := 9.2 if is_rival else (6.8 if is_boss else (7.4 if archetype == "trooper" else 6.2))
	var spd := base_spd * phase_speed * (1.12 if is_god else 1.0)
	var engage_range := (3.15 if armed else 2.35) if is_rival else (3.35 if is_boss else (2.75 if armed else 2.15))

	if dist > engage_range:
		var tang_mul := 2.4 if is_rival else (1.4 if archetype == "trooper" else 0.9)
		var tang := Vector3(-dir.z * strafe_sign, 0.0, dir.x * strafe_sign) * tang_mul
		velocity.x = lerpf(velocity.x, dir.x * spd + tang.x, 1.0 - exp(-12.0 * delta))
		velocity.z = lerpf(velocity.z, dir.z * spd + tang.z, 1.0 - exp(-12.0 * delta))
	else:
		# Tight footwork weaving inside pocket instead of standing still
		var tang := Vector3(-dir.z * strafe_sign, 0.0, dir.x * strafe_sign) * (3.6 if is_rival else 1.8)
		velocity.x = lerpf(velocity.x, tang.x, 1.0 - exp(-10.0 * delta))
		velocity.z = lerpf(velocity.z, tang.z, 1.0 - exp(-10.0 * delta))

		if attack_cooldown <= 0.0 and decision_cooldown <= 0.0:
			# Close-range Special vs Flowing Multi-Hit Chain!
			if (is_rival or is_boss) and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0:
				var sp_chance := float(prof.get("special_chance", 0.5)) * (0.68 if phase >= 2 else 0.52)
				if randf() < sp_chance:
					var r := randf()
					if r < 0.42 and is_rival:
						_start_godspeed_flurry(prof)
					elif r < 0.74:
						_start_guard_shatter_shockwave(prof)
					else:
						_execute_phantom_pierce(dir, prof)
					return

			# Flowing Multi-Hit Combat Gods Chain!
			var max_c: int = int(prof.get("max_chain", 3))
			var chain_len := randi_range(maxi(2, max_c - 2), max_c) if is_rival else (randi_range(2, mini(4, max_c)) if is_boss else randi_range(1, mini(3, max_c)))
			if phase >= 2:
				chain_len = mini(6, chain_len + 1)
			_start_combo_chain(prof, phase_speed, chain_len)


# =========================================================================
# COMBAT GODS TACTICAL MANEUVERS (PARRY, WEAVE, DASH-CANCEL, SPECIALS)
# =========================================================================

func _enter_parry_guard(was_read: bool) -> void:
	state = State.GUARD
	state_timer = RIVAL_GUARD_DURATION
	guard_elapsed = 0.0
	var prof := _get_profile()
	parry_cooldown = float(prof.get("parry_cd", 0.55))
	flurry_beats_left = 0
	chain_remaining = 0
	if rig != null:
		rig.set_telegraph(false)
	if was_read and archetype == "martial_rival":
		callout_requested.emit(global_position + Vector3(0, 2.05, 0), "COMBO READ!!", Color(1.0, 0.88, 0.25))


func _enter_micro_weave(was_read: bool) -> void:
	state = State.WEAVE
	state_timer = RIVAL_WEAVE_DURATION
	weave_dir = -weave_dir if weave_dir != 0 else 1
	weave_cooldown = 0.38 if _get_profile().get("level", 4) >= 4 else 0.58
	flurry_beats_left = 0
	chain_remaining = 0
	if rig != null:
		rig.set_telegraph(false)
	if vfx != null:
		vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.20, 0.45))
	FoleyAudio.play_bank("dash", -3.0, 1.12, 1.24)
	if archetype == "martial_rival":
		callout_requested.emit(global_position + Vector3(0, 2.0, 0), "READ SLIP!!" if was_read else "RIVAL WEAVE!", Color(1.0, 0.30, 0.55))


func _trigger_gap_close_dash(dir: Vector3, queue_followup: bool) -> void:
	state = State.DASH
	state_timer = RIVAL_DASH_DURATION
	dash_dir = dir.normalized()
	dash_followup_queued = queue_followup
	dash_cooldown = 0.42 if _get_profile().get("level", 4) >= 4 else 0.72
	decision_cooldown = 0.08
	if vfx != null:
		vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.20, 0.45) if archetype == "martial_rival" else Color(0.22, 0.97, 1.0))
		if is_on_floor():
			vfx.emit_dust(global_position, 6)
	FoleyAudio.play_bank("dash", -2.5, 1.05, 1.18)


func _trigger_dash_cancel(dir: Vector3) -> void:
	dash_cancel_count += 1
	strafe_sign = -strafe_sign
	var flank := (dir * 0.65 + Vector3(-dir.z * strafe_sign, 0.0, dir.x * strafe_sign) * 0.75).normalized()
	state = State.DASH
	state_timer = RIVAL_DASH_DURATION * 0.85
	dash_dir = flank
	dash_followup_queued = true
	dash_cooldown = 0.55
	if vfx != null:
		vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.22, 0.48))
		vfx.emit_dust(global_position, 5)
	FoleyAudio.play_bank("dash", -2.0, 1.12, 1.24)
	callout_requested.emit(global_position + Vector3(0, 2.05, 0), "RIVAL DASH-CANCEL!!", Color(1.0, 0.30, 0.55))


func _launch_dash_followup(dir: Vector3, dist: float, prof: Dictionary) -> void:
	var p_guarding: bool = bool(player_ref.get("is_guarding"))
	if archetype == "martial_rival" and p_guarding and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0 and int(prof.get("level", 4)) >= 3:
		_execute_phantom_pierce(dir, prof)
		return
	var pose := "sword_lunge_thrust" if armed else "cg_hook"
	var w := maxf(0.16, 0.22 * float(prof.get("windup_mul", 0.8)))
	combo_step = maxi(1, combo_step)
	_begin_windup(w, false, pose, 18.0 if is_boss else 13.0, 4.1 if armed else 3.1, true)
	chain_remaining = mini(3, int(prof.get("max_chain", 3)) - 1)


func _launch_counter_punish(dir: Vector3, dist: float, prof: Dictionary) -> void:
	counter_window_timer = 0.0
	punish_count += 1
	if archetype == "martial_rival" and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0 and randf() < float(prof.get("special_chance", 0.6)):
		if dist <= 3.1 and randf() < 0.55:
			_start_godspeed_flurry(prof)
		else:
			_execute_phantom_pierce(dir, prof)
		return
	var pose := "sword_draw_cut" if armed else "cg_counter_palm"
	combo_step = maxi(1, combo_step)
	_begin_windup(maxf(0.16, 0.20 * float(prof.get("windup_mul", 0.8))), false, pose, 20.0 if is_boss else 14.0, 4.2 if armed else 3.2, true)
	chain_remaining = mini(3, int(prof.get("max_chain", 3)) - 1)


func _start_combo_chain(prof: Dictionary, phase_speed: float, total_hits: int) -> void:
	combo_step = 0
	chain_remaining = maxi(0, total_hits - 1)
	_start_next_chain_hit(prof, phase_speed)


func _start_next_chain_hit(prof: Dictionary, phase_speed: float) -> void:
	pattern_idx += 1
	var is_finisher := (chain_remaining == 0 and combo_step >= 2)
	var unblockable := is_finisher and (is_boss or archetype == "enforcer") and (randf() < (0.52 if int(prof.get("level", 4)) >= 3 else 0.30))

	var pose: String
	if armed:
		var sword_seq := ["sword_draw_cut", "sword_horiz_diag", "sword_sakate_spin", "sword_lunge_thrust", "sword_iaido_flurry", "sword_guard_breaker"]
		pose = "sword_guard_breaker" if unblockable else sword_seq[combo_step % sword_seq.size()]
	else:
		var hand_seq := ["cg_jab", "cg_hook", "cg_flurry", "cg_knee", "cg_spinkick", "cg_palm_cannon"]
		pose = "cg_palm_cannon" if unblockable else hand_seq[combo_step % hand_seq.size()]

	var base_w := (0.22 if combo_step > 0 else 0.28) if archetype == "martial_rival" else (0.30 if combo_step > 0 else 0.36)
	if unblockable:
		base_w += 0.16
	var w := maxf(0.16 if not unblockable else 0.36, (base_w * float(prof.get("windup_mul", 0.8))) / phase_speed)
	var dmg := (21.0 if is_finisher else 15.0) if is_boss else (14.0 if is_finisher else 10.0)
	if unblockable:
		dmg *= 1.25
	var reach := (4.2 if armed else 3.2) if is_boss else (3.5 if armed else 2.8)
	var has_poise := unblockable or is_finisher or (is_boss and combo_step >= 2)

	combo_step = (combo_step + 1) % 6
	_begin_windup(w, unblockable, pose, dmg, reach, has_poise)


func _start_godspeed_flurry(prof: Dictionary) -> void:
	energy = maxf(0.0, energy - RIVAL_SPECIAL_COST)
	special_cooldown = 2.4 if int(prof.get("level", 4)) >= 4 else 3.4
	current_is_flurry = true
	flurry_beats_left = 4 if int(prof.get("level", 4)) >= 4 else 3
	flurry_beat_timer = 0.135
	chain_remaining = 0
	attack_duration = 0.68
	callout_requested.emit(global_position + Vector3(0, 2.1, 0), "GODSPEED FLURRY!!", Color(1.0, 0.25, 0.50))
	_begin_windup(maxf(0.22, 0.28 * float(prof.get("windup_mul", 0.8))), false, "sword_iaido_flurry" if armed else "cg_flurry", 11.0, 4.2 if armed else 3.2, true)


func _start_guard_shatter_shockwave(prof: Dictionary) -> void:
	energy = maxf(0.0, energy - RIVAL_SPECIAL_COST)
	special_cooldown = 2.6 if int(prof.get("level", 4)) >= 4 else 3.8
	current_is_shockwave = true
	chain_remaining = 0
	callout_requested.emit(global_position + Vector3(0, 2.1, 0), "GUARD SHATTER!!", Color(1.0, 0.18, 0.38))
	_begin_windup(maxf(0.38, 0.46 * float(prof.get("windup_mul", 0.8))), true, "cg_shockwave", 24.0, 5.4, true)


func _execute_phantom_pierce(dir: Vector3, prof: Dictionary) -> void:
	energy = maxf(0.0, energy - RIVAL_SPECIAL_COST)
	special_cooldown = 2.6 if int(prof.get("level", 4)) >= 4 else 3.8
	var start_pos := global_position
	var dest := player_ref.global_position + dir * 2.15
	var h_dest := Vector2(dest.x, dest.z)
	if h_dest.length() > arena_radius - 0.9:
		h_dest = h_dest.normalized() * (arena_radius - 0.9)
	dest = Vector3(h_dest.x, global_position.y, h_dest.y)

	if vfx != null:
		vfx.spawn_afterimage(start_pos, yaw, Color(1.0, 0.18, 0.44))
		vfx.spawn_afterimage(start_pos.lerp(dest, 0.5), yaw, Color(0.76, 0.33, 1.0))
		vfx.spawn_cut_lines(start_pos.lerp(dest, 0.5) + Vector3(0, 1.15, 0), Color(1.0, 0.20, 0.45), 4)
		vfx.emit_lightning_arc(start_pos + Vector3(0, 1.15, 0), dest + Vector3(0, 1.15, 0), Color(1.0, 0.22, 0.46), 0.12, 0.38, 0.24)

	global_position = dest
	yaw = wrapf(atan2(-dir.x, -dir.z), -PI, PI)
	rotation.y = yaw
	FoleyAudio.play_bank("blade_draw", -1.5, 1.08, 1.22)
	callout_requested.emit(global_position + Vector3(0, 2.1, 0), "PHANTOM PIERCE!!", Color(1.0, 0.22, 0.48))

	# Snap turn slash from behind the player with poise commitment!
	_begin_windup(maxf(0.22, 0.28 * float(prof.get("windup_mul", 0.8))), false, "sword_lunge_thrust" if armed else "cg_spinkick", 20.0, 4.3, true)
	chain_remaining = 1


func _try_combo_breaker_escape() -> void:
	if combo_breaker_cooldown > 0.0 or player_ref == null or not is_instance_valid(player_ref):
		return
	var dist := Vector2(player_ref.global_position.x - global_position.x, player_ref.global_position.z - global_position.z).length()
	if dist > 4.6:
		return

	var prof := _get_profile()
	var lvl: int = int(prof.get("level", 4))
	var base_thresh: int = int(prof.get("breaker_hits", 3))
	if archetype != "martial_rival":
		if not is_boss or lvl < 3:
			return
		base_thresh += 2
	var thresh := 1 if (lvl >= 4 and phase >= 2 and archetype == "martial_rival") else (maxi(2, base_thresh - 1) if phase >= 2 else base_thresh)
	if consecutive_hits_taken < thresh:
		return

	consecutive_hits_taken = 0
	combo_breaker_count += 1
	combo_breaker_cooldown = float(prof.get("breaker_cd", 3.2))
	hit_stun_timer = 0.0

	if energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0 and (lvl >= 4 or randf() < 0.65):
		energy = maxf(0.0, energy - RIVAL_SPECIAL_COST)
		special_cooldown = 2.4
		if vfx != null:
			vfx.emit_shockwave(global_position, Color(1.0, 0.20, 0.45), 4.4)
			vfx.spawn_cut_lines(global_position + Vector3(0, 1.15, 0), Color(1.0, 0.20, 0.45), 3)
		HitstopManager.trigger_speed_lines(0.75, Color(1.0, 0.20, 0.45))
		FoleyAudio.play_bank("parry", -1.0, 0.85, 0.95)
		callout_requested.emit(global_position + Vector3(0, 2.1, 0), "RIVAL BURST BREAKER!!", Color(1.0, 0.22, 0.46))
		enemy_attack_landed.emit(self, 9.0, global_position, false)
		state = State.APPROACH
	elif parry_cooldown <= 0.0 and randf() < (0.76 if lvl >= 4 else 0.55):
		_enter_parry_guard(true)
	else:
		_enter_micro_weave(true)


func _begin_windup(dur: float, unblockable: bool, pose: String = "", dmg: float = 16.0, reach: float = 3.5, has_poise: bool = false) -> void:
	state = State.WINDUP
	windup_duration = maxf(0.16, dur)
	state_timer = windup_duration
	current_unblockable = unblockable
	current_attack_dmg = dmg
	current_attack_reach = reach
	current_has_poise = has_poise
	if not current_is_flurry:
		attack_duration = 0.24 if archetype == "martial_rival" else 0.28
	if pose != "":
		current_attack_pose = pose
	elif armed:
		var sword_poses := ["sword_draw_cut", "sword_horiz_diag", "sword_lunge_thrust", "sword_guard_breaker"]
		current_attack_pose = "sword_guard_breaker" if unblockable else sword_poses[pattern_idx % sword_poses.size()]
	else:
		var h2h_poses := ["cg_jab", "cg_hook", "cg_spinkick", "cg_palm_cannon"]
		current_attack_pose = "cg_palm_cannon" if unblockable else h2h_poses[pattern_idx % h2h_poses.size()]

	if vfx != null:
		var glint_scale := 1.48 if is_boss else 1.24
		vfx.emit_telegraph_glint(global_position + Vector3(0, 1.48, 0), unblockable, glint_scale, windup_duration, self, Vector3(0, 1.48, 0))
	FoleyAudio.play_bank("blade_draw", -8.0, 1.25, 1.38)


func _execute_attack_strike(dir: Vector3, dist: float) -> void:
	var prof := _get_profile()
	var lvl: int = int(prof.get("level", 4))

	if is_drone:
		var aim := (player_ref.global_position + Vector3(0, 1.0, 0) - (global_position + Vector3(0, 0.2, 0))).normalized()
		projectile_requested.emit(global_position + dir * 0.7, aim, 18.0 if lvl >= 3 else 16.5, 13.0)
		FoleyAudio.play_bank("whoosh_light", -4.0, 1.25, 1.35)
		if lvl >= 2:
			drone_volley_left = 2 if lvl >= 3 else 1
			drone_volley_timer = 0.22
		return

	# Boss Phase 2 Radial Plasma Burst on every 3rd attack
	if is_boss and phase == 2 and archetype != "martial_rival" and pattern_idx % 3 == 0:
		for i in range(6):
			var ang := (float(i) / 6.0) * TAU + yaw
			var b_dir := Vector3(sin(ang), 0.0, cos(ang))
			projectile_requested.emit(global_position + Vector3(0, 1.1, 0) + b_dir * 0.8, b_dir, 15.0, 14.0)

	# Crisp lunge-step closing into pocket right on blade release
	var lunge_step := minf(maxf(0.0, dist - 1.35), 0.75 if archetype == "martial_rival" else 0.45)
	if lunge_step > 0.05:
		global_position += dir * lunge_step
		dist -= lunge_step

	var lunge_spd := (17.5 if archetype == "martial_rival" else 13.5) * (1.12 if phase >= 2 else 1.0)
	velocity.x = dir.x * lunge_spd
	velocity.z = dir.z * lunge_spd
	FoleyAudio.play_bank("whoosh_heavy", -3.5)

	if vfx != null:
		var enemy_slash_col := Color(1.0, 0.16, 0.36) if current_unblockable else (Color(1.0, 0.22, 0.45) if archetype == "martial_rival" else Color(1.0, 0.56, 0.18))
		if current_is_shockwave:
			vfx.emit_shockwave(global_position, Color(1.0, 0.18, 0.38), 5.0)
		else:
			vfx.emit_attack_slash(global_position, yaw, current_attack_pose, enemy_slash_col, is_boss or current_unblockable)

	if dist <= current_attack_reach:
		if current_unblockable and not current_is_shockwave and vfx != null:
			vfx.emit_shockwave(global_position, Color(1.0, 0.24, 0.38), 3.4)
		enemy_attack_landed.emit(self, current_attack_dmg, global_position, current_unblockable)


func _execute_flurry_beat(dir: Vector3, dist: float) -> void:
	velocity.x = dir.x * 13.0
	velocity.z = dir.z * 13.0
	FoleyAudio.play_bank("whoosh_light", -3.0, 1.08, 1.24)
	if vfx != null:
		var tilt := -26.0 if flurry_beats_left % 2 == 0 else 26.0
		vfx.emit_slash_arc(global_position + Vector3(0, 1.18, 0) + dir * 0.4, yaw, Color(1.0, 0.22, 0.46), 1.15, tilt, randf_range(-6.0, 6.0), flurry_beats_left % 2 == 0, false, 0.19, 8.2)
	if dist <= current_attack_reach:
		enemy_attack_landed.emit(self, 10.5, global_position, false)


# =========================================================================
# INCOMING DAMAGE, ACTIVE RIVAL GUARD / PARRY / WEAVE RESOLUTION
# =========================================================================

func take_hit(spec: Dictionary, attacker_pos: Vector3) -> Dictionary:
	if state == State.KO:
		return {"hit": false}

	var prof := _get_profile()
	var dmg_raw: float = float(spec.get("damage", 20.0))
	var is_heavy := dmg_raw >= 30.0 or bool(spec.get("wall_send", false))
	var guard_dmg: float = float(spec.get("guard_damage", dmg_raw * 1.4))

	# 1. Active Micro-Weave Perfect Slip!
	if state == State.WEAVE:
		counter_window_timer = 1.15
		energy = minf(100.0, energy + 18.0)
		FoleyAudio.play_bank("dash", -1.8, 1.16, 1.26)
		if vfx != null:
			vfx.emit_punch_ring(global_position + Vector3(0, 1.15, 0), (attacker_pos - global_position).normalized(), Color(1.0, 0.24, 0.48), 1.25)
		callout_requested.emit(global_position + Vector3(0, 2.05, 0), "RIVAL PERFECT SLIP!!", Color(1.0, 0.28, 0.52))
		return {"hit": false, "dodged": true}

	# 2. Active Guard / Tight 0.18s Rival Perfect Parry!
	if state == State.GUARD and parried_stun_timer <= 0.0:
		if guard_elapsed <= CombatData.PERFECT_PARRY_WINDOW_SEC:
			rival_parry_count += 1
			parry_anim_timer = CombatData.PARRY_ANIM_DURATION_SEC
			counter_window_timer = 1.25
			state = State.APPROACH
			energy = minf(100.0, energy + 24.0)
			guard_meter = minf(max_guard_meter, guard_meter + 25.0)
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.PARRY, Color(1.0, 0.86, 0.25))
			FoleyAudio.play_bank("parry", -1.2)
			if vfx != null:
				vfx.emit_parry_burst(global_position.lerp(attacker_pos, 0.5) + Vector3(0, 1.15, 0), (attacker_pos - global_position).normalized(), true)
			callout_requested.emit(global_position + Vector3(0, 2.05, 0), "RIVAL PARRY!!", Color(1.0, 0.88, 0.30))
			return {"hit": false, "parried": true}

		# Standard Reactive Guard Block (can be Guard-Broken by heavy attacks!)
		guard_meter = maxf(0.0, guard_meter - guard_dmg)
		guard_regen_delay = 0.85
		var push_away := (global_position - attacker_pos)
		push_away.y = 0.0
		push_away = push_away.normalized() if push_away.length_squared() > 0.01 else Vector3.BACK
		if guard_meter <= 0.0:
			state = State.STAGGERED
			stagger_timer = 2.6
			guard_recoil_timer = 0.0
			velocity.x = push_away.x * 13.5
			velocity.z = push_away.z * 13.5
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.GUARD_BREAK, Color(1.0, 0.82, 0.22))
			FoleyAudio.play_bank("parry", -1.2, 0.78, 0.86)
			if vfx != null:
				vfx.emit_guard_break(global_position + Vector3(0, 1.15, 0), -push_away)
			callout_requested.emit(global_position + Vector3(0, 2.1, 0), "RIVAL GUARD BROKEN!!", Color(1.0, 0.85, 0.22))
			if archetype == "martial_rival" and armed and rig != null and rig.weapon_scene != null:
				armed = false
				rig.set_weapon_visible(false)
				rival_disarmed.emit(global_position, rig.weapon_scene)
			return {"hit": true, "damage": dmg_raw * 0.5, "crit": false, "points": 320}

		guard_recoil_timer = CombatData.GUARD_RECOIL_DURATION_SEC
		velocity.x = push_away.x * (9.5 if is_heavy else 6.0)
		velocity.z = push_away.z * (9.5 if is_heavy else 6.0)
		FoleyAudio.play_bank("block", -2.0)
		if vfx != null:
			vfx.emit_impact(global_position.lerp(attacker_pos, 0.45) + Vector3(0, 1.15, 0), -push_away, Color(0.75, 0.88, 1.0), 0.85, 10)
		callout_requested.emit(global_position + Vector3(0, 1.95, 0), "GUARDED!", Color(0.75, 0.88, 1.0))
		return {"hit": false, "blocked": true}

	# 3. Last-millisecond Instinctive Parry / Step-Vanish (if not stunned or parried)
	if (
		archetype == "martial_rival"
		and state in [State.APPROACH, State.STRAFE, State.RECOVER]
		and parried_stun_timer <= 0.0
		and parry_punish_immunity_timer <= 0.0
		and not spec.get("wall_send", false)
		and is_on_floor()
	):
		if parry_cooldown <= 0.0 and randf() < float(prof.get("parry_chance", 0.5)) * 0.34:
			rival_parry_count += 1
			parry_cooldown = float(prof.get("parry_cd", 0.55))
			parry_anim_timer = CombatData.PARRY_ANIM_DURATION_SEC
			counter_window_timer = 1.25
			energy = minf(100.0, energy + 22.0)
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.PARRY, Color(1.0, 0.86, 0.25))
			FoleyAudio.play_bank("parry", -1.4)
			if vfx != null:
				vfx.emit_parry_burst(global_position.lerp(attacker_pos, 0.5) + Vector3(0, 1.15, 0), (attacker_pos - global_position).normalized(), true)
			callout_requested.emit(global_position + Vector3(0, 2.0, 0), "RIVAL PARRY!!", Color(1.0, 0.88, 0.32))
			attack_cooldown = 0.06
			return {"hit": false, "parried": true}
		elif weave_cooldown <= 0.0 and randf() < float(prof.get("dodge_chance", 0.5)) * 0.24:
			weave_cooldown = 0.45
			var side := Vector3(-(attacker_pos.z - global_position.z), 0.0, attacker_pos.x - global_position.x).normalized() * strafe_sign
			if vfx != null:
				vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.20, 0.45))
			global_position += side * 2.5
			counter_window_timer = 0.95
			FoleyAudio.play_bank("dash", -3.0, 1.1, 1.2)
			callout_requested.emit(global_position + Vector3(0, 2.0, 0), "RIVAL STEP-VANISH!", Color(1.0, 0.28, 0.52))
			return {"hit": false, "dodged": true}

	# 4. Direct Clean Hit Resolution (respects strike poise on Counter-Punishes / Specials / Boss Heavy Finishers!)
	var poise_held := (
		current_has_poise
		and state in [State.WINDUP, State.ATTACK]
		and not is_heavy
		and not spec.has("launch_up")
		and parried_stun_timer <= 0.0
	)
	consecutive_hits_taken += 1
	if not poise_held:
		flurry_beats_left = 0
		chain_remaining = 0
		current_is_flurry = false
		current_is_shockwave = false
		current_has_poise = false

	var is_crit := randf() < 0.22 or state == State.STAGGERED or parried_stun_timer > 0.0
	var mult := (1.5 if state == State.STAGGERED else 1.0) * (1.25 if is_crit else 1.0)
	var dmg: float = dmg_raw * mult
	if is_dummy:
		hp = max_hp
		dojo_damage_window.append({"t": Time.get_ticks_msec() * 0.001, "d": dmg})
	else:
		hp = maxf(0.0, hp - dmg)

	daze += float(spec.get("daze", 14.0))
	if daze >= max_daze and state != State.STAGGERED and not is_dummy:
		_enter_stagger()
		poise_held = false

	# Timing-based Disarm on Rival when hit by Disarming Counter / Guard-Breaker
	if archetype == "martial_rival" and armed and spec.get("disarms", false) and rig != null and rig.weapon_scene != null:
		armed = false
		rig.set_weapon_visible(false)
		rival_disarmed.emit(global_position, rig.weapon_scene)
		callout_requested.emit(global_position + Vector3(0, 2.1, 0), "DISARMED!!", Color(1.0, 0.84, 0.22))

	var dir := global_position - attacker_pos
	dir.y = 0.0
	dir = dir.normalized() if dir.length_squared() > 0.001 else Vector3.FORWARD
	if not poise_held:
		var kb: float = float(spec.get("knockback", 5.0))
		velocity.x = dir.x * kb
		velocity.z = dir.z * kb
		if spec.has("launch_up"):
			velocity.y = float(spec["launch_up"])
		elif not is_on_floor() and not is_drone:
			velocity.y = maxf(velocity.y, 4.4)

		hit_stun_timer = 0.30 if archetype == "martial_rival" else 0.34
		hit_react_dur = hit_stun_timer
		hit_zone = CombatAnatomy.classify_strike_zone(str(spec.get("pose", "")))
		hit_side_sign = -1 if randf() > 0.5 else 1
		hit_force = clampf(dmg / 32.0, 0.45, 1.45)
		if state != State.STAGGERED:
			state = State.RECOVER
			state_timer = 0.22 if archetype == "martial_rival" else 0.32
		if rig != null:
			rig.set_telegraph(false)
			rig.trigger_hit_flash()
	elif rig != null:
		rig.trigger_hit_flash(0.08)

	HitstopManager.trigger_hitstop(int(spec.get("tier", CombatData.HitstopTier.LIGHT)), spec.get("color", Color.WHITE))
	FoleyAudio.play_bank("hit_finisher" if spec.get("wall_send", false) else ("hit_heavy" if dmg >= 32.0 else "hit_light"), -1.0)
	if vfx != null:
		var contact := global_position.lerp(attacker_pos, 0.42) + Vector3(0, 1.15, 0)
		var is_big := bool(spec.get("wall_send", false)) or is_crit or dmg >= 34.0
		var vfx_scale := 1.45 if bool(spec.get("wall_send", false)) else (1.22 if is_big else 0.96)
		var spark_n := 26 if bool(spec.get("wall_send", false)) else (18 if is_big else 12)
		vfx.emit_impact(contact, -dir, spec.get("color", Color.WHITE), vfx_scale, spark_n)

	if hp <= 0.0 and not is_dummy:
		_trigger_ko()

	return {"hit": true, "damage": dmg, "crit": is_crit, "points": int(dmg * 10.0)}


func _enter_stagger() -> void:
	state = State.STAGGERED
	stagger_timer = 3.2
	flurry_beats_left = 0
	chain_remaining = 0
	if rig != null:
		rig.set_telegraph(false)
	if vfx != null:
		vfx.emit_guard_break(global_position + Vector3(0, 1.15, 0), Vector3.UP)
	HitstopManager.trigger_hitstop(CombatData.HitstopTier.GUARD_BREAK, Color(1.0, 0.82, 0.22))
	callout_requested.emit(global_position + Vector3(0, 2.05, 0), "STAGGER BREAK!! 1.5x DMG", Color(1.0, 0.85, 0.25))


func _trigger_ko() -> void:
	state = State.KO
	flurry_beats_left = 0
	chain_remaining = 0
	if rig != null:
		rig.set_telegraph(false)
	if vfx != null:
		vfx.emit_shockwave(global_position, Color(1.0, 0.32, 0.52), 3.4)
		vfx.spawn_cut_lines(global_position + Vector3(0, 1.1, 0), Color(1.0, 0.25, 0.48), 3)
	defeated.emit(self)
	var tw := create_tween()
	tw.tween_property(self, "scale", Vector3.ONE * 0.05, 0.28).set_ease(Tween.EASE_IN)
	tw.tween_callback(queue_free)
