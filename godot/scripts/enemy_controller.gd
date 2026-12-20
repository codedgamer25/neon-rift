extends CharacterBody3D

const CombatAnatomy = preload("res://scripts/combat_anatomy.gd")

signal defeated(enemy: Node3D)
signal enemy_attack_landed(enemy: Node3D, dmg: float, from_pos: Vector3, unblockable: bool)
signal projectile_requested(origin: Vector3, dir: Vector3, speed: float, dmg: float)
signal wall_bounced(enemy: Node3D, damage: float)
signal rival_disarmed(drop_pos: Vector3, weapon_scene: PackedScene)
signal callout_requested(world_pos: Vector3, text: String, color: Color)

enum State { APPROACH, STRAFE, DASH, WEAVE, GUARD, WINDUP, ATTACK, RECOVER, STAGGERED, KO, AIR_JUGGLE, GROUND_SLAM_DIVE }

const RIVAL_DASH_SPEED: float = 26.5
const RIVAL_DASH_DURATION: float = 0.165
const RIVAL_WEAVE_DURATION: float = 0.21
const RIVAL_GUARD_DURATION: float = 0.34
const RIVAL_SPECIAL_COST: float = 38.0
const RIVAL_ULTIMATE_COST: float = 82.0

var archetype: String = "enforcer"
var display_name: String = "ENFORCER"
var is_boss: bool = false
var is_dummy: bool = false
var is_drone: bool = false
var arena_radius: float = 15.0
var ai_difficulty: String = "combat_god"

var hp: float = 150.0
var max_hp: float = 150.0
var daze: float = 0.0
var max_daze: float = 100.0
var stagger_timer: float = 0.0
var wall_bounce_count: int = 0
var armed: bool = true
var weapon_holstered_by_stance: bool = false
var phase: int = 1
var is_awakened: bool = false
var consecutive_hits_taken: int = 0

var state: State = State.APPROACH
var state_timer: float = 0.0
var windup_duration: float = 0.30
var attack_duration: float = 0.24
var current_attack_pose: String = "sword_draw_cut"
var current_attack_dmg: float = 16.0
var current_attack_reach: float = 3.6
var current_unblockable: bool = false
var current_is_flurry: bool = false
var current_is_shockwave: bool = false
var current_is_tempest: bool = false
var current_is_launcher: bool = false
var current_has_poise: bool = false
var current_knockback: float = 4.5
var current_launch_up: float = 0.0
var current_disarms: bool = false
var last_strike_meta: Dictionary = {}

var attack_cooldown: float = 0.18
var hit_stun_timer: float = 0.0
var hit_react_dur: float = 0.28
var hit_zone: String = "jaw_head"
var hit_side_sign: int = -1
var hit_force: float = 0.72
var parry_anim_timer: float = 0.0
var parried_stun_timer: float = 0.0
var parry_punish_immunity_timer: float = 0.0
var rival_stance: String = "phantom"
var yaw: float = 0.0
var _prev_yaw: float = 0.0
var turn_lean: float = 0.0
var strafe_sign: float = 1.0
var pattern_idx: int = 0

# --- Combat Gods Awakened Adaptive AI State ---
var energy: float = 100.0
var guard_meter: float = 240.0
var max_guard_meter: float = 240.0
var guard_elapsed: float = 0.0
var guard_recoil_timer: float = 0.0
var guard_regen_delay: float = 0.0
var parry_cooldown: float = 0.0
var counter_window_timer: float = 0.0
var counter_chain_step: int = 0

var weave_dir: int = 1
var weave_cooldown: float = 0.0
var dash_dir: Vector3 = Vector3.FORWARD
var dash_cooldown: float = 0.0
var dash_followup_queued: bool = false
var dash_cancels_in_chain: int = 0
var decision_cooldown: float = 0.08
var special_cooldown: float = 0.30
var stance_switch_cooldown: float = 6.0
var combo_breaker_cooldown: float = 0.0
var _awaken_crackle_cd: float = 0.0
var _awaken_ghost_cd: float = 0.0

var combo_step: int = 0
var chain_remaining: int = 0
var flurry_beats_left: int = 0
var flurry_beat_timer: float = 0.0
var tempest_waves_left: int = 0
var tempest_wave_timer: float = 0.0
var air_juggle_hits_left: int = 0
var air_juggle_timer: float = 0.0
var drone_volley_left: int = 0
var drone_volley_timer: float = 0.0
var dropped_weapon_target: Vector3 = Vector3.ZERO
var has_dropped_weapon: bool = false

# Active Combo-Reading, Mechanics Utilization & Whiff-Punish Telemetry
var consecutive_player_swings: int = 0
var last_player_attack_id: String = ""
var repeat_attack_count: int = 0
var read_confidence: float = 0.0
var combo_reads_triggered: int = 0
var punish_count: int = 0
var dash_cancel_count: int = 0
var rival_parry_count: int = 0
var combo_breaker_count: int = 0
var launcher_count: int = 0
var slam_count: int = 0
var tempest_count: int = 0
var stance_switch_count: int = 0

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
			rig.setup("res://assets/models/actors/char_kensei_mech.glb", "", 2.02, Color(0.24, 0.90, 0.66), false, "iaido", "dojo_dummy")
		"drone":
			display_name = "SKY SENTINEL DRONE"
			is_drone = true
			max_hp = 105.0
			position.y = 1.65
			attack_cooldown = 0.55
			rig.setup("res://assets/models/actors/char_spirit_drone.glb", "", 0.92, Color(0.26, 0.84, 0.96), true, "iaido", "drone")
		"martial_rival":
			# Over 7x Player HP even vs 150 HP Automaton (1,080 base + 150 Awakening surge = 1,230 effective HP!)
			display_name = "KAZE-ZERO · MARTIAL RIVAL"
			is_boss = true
			rival_stance = "phantom"
			max_hp = 1080.0
			max_daze = 200.0
			max_guard_meter = 240.0
			guard_meter = max_guard_meter
			energy = 100.0
			attack_cooldown = 0.10
			decision_cooldown = 0.05
			rig.setup("res://assets/models/actors/char_kaze_rival.glb", "res://assets/models/weapons/katana_sasuke.glb", 2.02, Color(0.96, 0.22, 0.38), true, "phantom", "martial_rival")
		"boss_sentinel":
			display_name = "IRON WARDEN"
			is_boss = true
			rival_stance = "greatsword"
			max_hp = 780.0
			max_daze = 185.0
			max_guard_meter = 220.0
			guard_meter = max_guard_meter
			energy = 90.0
			attack_cooldown = 0.28
			rig.setup("res://assets/models/actors/char_kensei_mech.glb", "res://assets/models/weapons/greatsword.glb", 2.45, Color(0.26, 0.86, 0.98), true, "greatsword", "boss_sentinel")
		"boss_titan":
			display_name = "FORGE TITAN"
			is_boss = true
			rival_stance = "colossus"
			max_hp = 880.0
			max_daze = 200.0
			max_guard_meter = 235.0
			guard_meter = max_guard_meter
			energy = 90.0
			attack_cooldown = 0.30
			rig.setup("res://assets/models/actors/char_kensei_mech.glb", "res://assets/models/weapons/kanabo_mace.glb", 2.60, Color(1.0, 0.54, 0.22), true, "colossus", "boss_titan")
		"boss_overlord":
			display_name = "APEX OVERLORD"
			is_boss = true
			rival_stance = "valkyrie"
			max_hp = 980.0
			max_daze = 215.0
			max_guard_meter = 250.0
			guard_meter = max_guard_meter
			energy = 100.0
			attack_cooldown = 0.22
			rig.setup("res://assets/models/actors/char_kaze_rival.glb", "res://assets/models/weapons/halberd.glb", 2.38, Color(0.76, 0.42, 1.0), true, "valkyrie", "boss_overlord")
		"trooper":
			display_name = "CYBER TROOPER"
			rival_stance = "iaido"
			max_hp = 150.0
			max_guard_meter = 110.0
			guard_meter = max_guard_meter
			attack_cooldown = 0.42
			rig.setup("res://assets/models/actors/char_kaze_rival.glb", "res://assets/models/weapons/katana_boruto.glb", 1.90, Color(0.26, 0.86, 0.98), true, "iaido", "trooper")
		_:
			display_name = "ENFORCER MECH"
			rival_stance = "iaido"
			max_hp = 185.0
			armed = false
			attack_cooldown = 0.46
			rig.setup("res://assets/models/actors/char_kensei_mech.glb", "", 2.08, Color(0.72, 0.42, 1.0), true, "iaido", "enforcer")

	hp = max_hp


func _get_profile() -> Dictionary:
	return CombatData.ai_profiles.get(ai_difficulty, CombatData.ai_profiles["combat_god"])


func _using_blade() -> bool:
	return armed and not weapon_holstered_by_stance and not is_dummy and not is_drone and archetype != "enforcer"


func is_swinging_blade() -> bool:
	if not _using_blade():
		return false
	return state in [State.ATTACK, State.AIR_JUGGLE] or (state == State.WINDUP and state_timer <= 0.055)


func is_in_counter_parry_window() -> bool:
	if is_dummy or is_drone or current_unblockable or state == State.KO:
		return false
	return (state == State.WINDUP and state_timer <= 0.13) or (state == State.ATTACK and state_timer >= attack_duration * 0.65)


func pickup_rival_weapon() -> void:
	armed = true
	weapon_holstered_by_stance = false
	has_dropped_weapon = false
	if rig != null:
		rig.set_weapon_visible(true)
	FoleyAudio.play_bank("blade_draw", -1.5, 1.04, 1.16)
	callout_requested.emit(global_position + Vector3(0, 2.05, 0), "RIVAL RE-ARMED!!", Color(1.0, 0.28, 0.48))


## Ignites the full Combat Gods Awakened State (1.20x Godspeed, Crimson-Gold Ki Aura, Second-Wind HP Surge!)
func trigger_awakening() -> void:
	if is_awakened or is_dummy or is_drone:
		return
	is_awakened = true
	phase = 2
	var heal_surge := 150.0 if archetype == "martial_rival" else 120.0
	hp = minf(max_hp, hp + heal_surge)
	energy = 100.0
	guard_meter = max_guard_meter
	daze = 0.0
	hit_stun_timer = 0.0
	stagger_timer = 0.0
	parried_stun_timer = 0.0
	_awaken_crackle_cd = 0.05
	_awaken_ghost_cd = 0.05

	if rig != null:
		rig.set_telegraph(false)
		rig.set_awakened(true, Color(1.0, 0.24, 0.42), Color(1.0, 0.88, 0.26))
	if vfx != null:
		vfx.emit_awakening_burst(global_position, Color(1.0, 0.24, 0.42), Color(1.0, 0.88, 0.26))
	HitstopManager.trigger_hitstop(CombatData.HitstopTier.GUARD_BREAK, Color(1.0, 0.26, 0.42))
	FoleyAudio.play_bank("parry", -0.4, 0.82, 0.92)
	callout_requested.emit(
		global_position + Vector3(0, 2.25, 0),
		"AWAKENED" if archetype == "martial_rival" else "OVERCLOCKED",
		Color(1.0, 0.88, 0.30)
	)

	# Awakening ki shockwave repulses the player if standing right on top
	if player_ref != null and is_instance_valid(player_ref):
		if global_position.distance_to(player_ref.global_position) <= 4.2:
			last_strike_meta = {"knockback": 13.5, "launch_up": 0.0, "disarms": false, "slash_side": 0}
			enemy_attack_landed.emit(self, 8.0, global_position, false)
	state = State.APPROACH
	decision_cooldown = 0.0
	attack_cooldown = 0.06


func on_blade_clashed(push_dir: Vector3) -> void:
	var lvl: int = int(_get_profile().get("level", 4))
	_clear_attack_flags()
	decision_cooldown = 0.0
	energy = minf(100.0, energy + 20.0)
	daze = minf(max_daze, daze + 28.0)
	if rig != null:
		rig.set_telegraph(false)
		rig.trigger_local_hitlag(0.055, push_dir, 0.028)

	if daze >= max_daze and not is_dummy:
		daze = 0.0
		state = State.STAGGERED
		stagger_timer = 2.6
		state_timer = 2.6
		hit_stun_timer = 0.24
		velocity.x = push_dir.x * 2.2
		velocity.z = push_dir.z * 2.2
		callout_requested.emit(global_position + Vector3(0, 2.05, 0), "VIBRATION BROKEN!", Color(1.0, 0.90, 0.30))
		return

	state = State.RECOVER
	var aw_cut := 0.72 if is_awakened else 1.0
	state_timer = ((0.14 if lvl >= 4 else 0.24) * aw_cut) if archetype == "martial_rival" else 0.34
	hit_stun_timer = ((0.10 if lvl >= 4 else 0.18) * aw_cut) if archetype == "martial_rival" else 0.22
	hit_react_dur = hit_stun_timer
	hit_zone = "shoulder_hook"
	hit_force = 0.85
	velocity.x = push_dir.x * (2.6 if archetype == "martial_rival" else 4.0)
	velocity.z = push_dir.z * (2.6 if archetype == "martial_rival" else 4.0)


func on_attack_parried() -> void:
	# Combat Gods exact parry punish: wide-open Guard-Break stagger + punish immunity
	# so a player who lands a clean Perfect Parry ALWAYS earns their Counter Chain!
	var stun_dur := 1.25 if (is_awakened and int(_get_profile().get("level", 4)) >= 4) else 1.45
	state = State.RECOVER
	state_timer = stun_dur
	hit_stun_timer = stun_dur
	parried_stun_timer = stun_dur
	parry_punish_immunity_timer = stun_dur + 0.15
	_clear_attack_flags()
	dash_followup_queued = false
	consecutive_hits_taken = 0
	daze = minf(max_daze, daze + 34.0)
	if daze >= max_daze:
		_enter_stagger()
	if rig != null:
		rig.set_telegraph(false)
		rig.trigger_hit_flash(0.14)


func _clear_attack_flags() -> void:
	flurry_beats_left = 0
	tempest_waves_left = 0
	chain_remaining = 0
	air_juggle_hits_left = 0
	current_is_flurry = false
	current_is_shockwave = false
	current_is_tempest = false
	current_is_launcher = false
	current_has_poise = false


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

	var delta_conf := (0.38 if lvl >= 4 else 0.24) * aggr
	if consecutive_player_swings >= int(prof.get("combo_read_threshold", 2)):
		delta_conf += 0.45 * aggr
	if repeat_attack_count >= (2 if lvl <= 1 else 1):
		delta_conf += 0.40 * aggr
	if is_reckless_heavy:
		delta_conf += 0.55 * aggr
	read_confidence = minf(1.0, read_confidence + delta_conf)

	if player_ref == null or not is_instance_valid(player_ref):
		return
	if state in [State.STAGGERED, State.KO, State.GUARD, State.WEAVE, State.AIR_JUGGLE, State.GROUND_SLAM_DIVE] or parried_stun_timer > 0.0 or hit_stun_timer > 0.0:
		return

	var dist := Vector2(player_ref.global_position.x - global_position.x, player_ref.global_position.z - global_position.z).length()
	var react_range := (4.85 if is_awakened else 4.50) if lvl >= 4 else 3.90
	if dist > react_range:
		return

	# Reactive windows: idle/approach/recover, late attack follow-through abort, or occasional opener feint!
	var can_react := state in [State.APPROACH, State.STRAFE, State.RECOVER]
	if not can_react and state == State.ATTACK and not current_is_tempest and lvl >= 2:
		var atk_prog := 1.0 - clampf(state_timer / maxf(0.05, attack_duration), 0.0, 1.0)
		if atk_prog >= (0.38 if (lvl >= 4 and is_awakened) else (0.44 if lvl >= 4 else 0.54)):
			can_react = true
	elif archetype == "martial_rival" and not can_react and state == State.WINDUP and not current_has_poise and combo_step <= 1 and lvl >= 3:
		var w_prog := 1.0 - clampf(state_timer / maxf(0.05, windup_duration), 0.0, 1.0)
		if w_prog <= 0.35 and randf() < (0.28 if lvl >= 4 else 0.14):
			can_react = true
	if not can_react:
		return

	var arch_mul := 1.0 if archetype == "martial_rival" else (0.65 if is_boss else (0.46 if archetype == "trooper" else 0.28))
	var aw_boost := (1.35 if lvl >= 4 else 1.22) if is_awakened else 1.0
	var is_pattern_read := (
		read_confidence >= (0.30 if lvl >= 4 else 0.48)
		or consecutive_player_swings >= int(prof.get("combo_read_threshold", 2))
		or repeat_attack_count >= 1
	)

	var eff_parry := minf(0.98, (float(prof.get("parry_chance", 0.5)) * aw_boost + (0.30 if is_pattern_read else 0.0)) * arch_mul)
	var eff_weave := minf(0.95, (float(prof.get("weave_chance", 0.5)) * aw_boost + (0.28 if is_pattern_read else 0.0)) * arch_mul)

	if parry_cooldown <= 0.0 and guard_meter >= 20.0 and randf() < eff_parry:
		if is_pattern_read:
			combo_reads_triggered += 1
			read_confidence = maxf(0.0, read_confidence - 0.22)
		_enter_parry_guard(is_pattern_read)
		return

	if weave_cooldown <= 0.0 and randf() < eff_weave:
		if is_pattern_read:
			combo_reads_triggered += 1
			read_confidence = maxf(0.0, read_confidence - 0.22)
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

	if rig != null and rig.local_hitlag_timer > 0.0:
		velocity.x *= exp(-16.0 * delta)
		velocity.z *= exp(-16.0 * delta)
		_update_rig_and_trails(delta)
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
	stance_switch_cooldown = maxf(0.0, stance_switch_cooldown - delta)
	counter_window_timer = maxf(0.0, counter_window_timer - delta)
	if counter_window_timer <= 0.0:
		counter_chain_step = 0
	combo_breaker_cooldown = maxf(0.0, combo_breaker_cooldown - delta)
	read_confidence = maxf(0.0, read_confidence - 0.14 * delta)

	# Continuous Subtle Awakened Elemental Wisps
	if is_awakened:
		_awaken_crackle_cd -= delta
		_awaken_ghost_cd -= delta
		if _awaken_crackle_cd <= 0.0:
			_awaken_crackle_cd = 0.34 if GraphicsSettings.is_mobile else 0.24
			if vfx != null:
				vfx.emit_awakened_crackle(global_position, Color(1.0, 0.24, 0.42), Color(1.0, 0.88, 0.28))

	# Combat Energy & Guard Regeneration (turbocharged while Awakened!)
	if is_boss or archetype == "martial_rival":
		var en_rate := 24.0 if is_awakened else 14.0
		energy = minf(100.0, energy + en_rate * delta)
	if guard_regen_delay > 0.0:
		guard_regen_delay = maxf(0.0, guard_regen_delay - delta)
	elif state != State.GUARD and guard_meter < max_guard_meter:
		guard_meter = minf(max_guard_meter, guard_meter + (42.0 if is_awakened else 28.0) * delta)

	# Gravity / Hover / Ground-Slam Dive
	if is_drone:
		var target_y := 1.65 + sin(Time.get_ticks_msec() * 0.004) * 0.18
		if hit_stun_timer <= 0.0:
			velocity.y = (target_y - global_position.y) * 6.0
		else:
			velocity.y -= 18.0 * delta
	elif state == State.GROUND_SLAM_DIVE:
		velocity.y = CombatData.GROUND_SLAM_DIVE_VY
	elif state == State.AIR_JUGGLE:
		velocity.y = maxf(velocity.y - 12.0 * delta, 0.8) # Hang smoothly mid-air during juggle combo!
	elif not is_on_floor():
		velocity.y -= 28.0 * delta
	else:
		wall_bounce_count = 0

	var drag := exp(-5.6 * delta)
	if hit_stun_timer > 0.0 or state == State.STAGGERED or is_dummy:
		hit_stun_timer = maxf(0.0, hit_stun_timer - delta)
		var kb_len := Vector2(velocity.x, velocity.z).length()
		if is_on_floor() and kb_len < 8.5:
			velocity.x = move_toward(velocity.x, 0.0, 20.0 * delta)
			velocity.z = move_toward(velocity.z, 0.0, 20.0 * delta)
		else:
			velocity.x *= drag
			velocity.z *= drag
		if state == State.STAGGERED:
			stagger_timer -= delta
			if stagger_timer <= 0.0:
				state = State.APPROACH
				daze = 0.0
				guard_meter = max_guard_meter
				consecutive_hits_taken = 0
		elif not is_dummy and not is_drone and parried_stun_timer <= 0.0 and parry_punish_immunity_timer <= 0.0:
			_try_combo_breaker_escape()
	elif player_ref != null and is_instance_valid(player_ref):
		_step_ai(delta)

	move_and_slide()

	var yaw_delta := wrapf(yaw - _prev_yaw, -PI, PI)
	_prev_yaw = yaw
	var yaw_rate := yaw_delta / maxf(0.001, delta)
	var h_vel_len := Vector2(velocity.x, velocity.z).length()
	var tgt_bank := clampf(-yaw_rate * 0.046, -0.28, 0.28) if (h_vel_len > 2.2 and state in [State.APPROACH, State.STRAFE]) else 0.0
	turn_lean = lerpf(turn_lean, tgt_bank, 1.0 - exp(-11.0 * delta))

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
		HitstopManager.trigger_hitstop(CombatData.HitstopTier.WALL_BOUNCE, Color(1.0, 0.80, 0.30))
		FoleyAudio.play_bank("wall_bounce", -0.5)
		if vfx != null:
			vfx.emit_wall_bounce(global_position + Vector3(0, 1.0, 0), wb["normal"])
		callout_requested.emit(global_position + Vector3(0, 1.9, 0), "WALL BOUNCE -%d" % int(wb_dmg), Color(1.0, 0.82, 0.28))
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
		var ref_dur := 3.2 if state == State.STAGGERED else 1.45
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
	elif state == State.GROUND_SLAM_DIVE:
		pose_mode = "attack"
		current_attack_pose = "cg_ground_slam"
		atk_prog = 0.55
	elif state == State.AIR_JUGGLE:
		pose_mode = "attack"
		atk_prog = clampf(1.0 - air_juggle_timer / 0.24, 0.0, 1.0)
	elif state == State.WINDUP:
		pose_mode = "attack"
		var wt := clampf(1.0 - state_timer / maxf(0.05, windup_duration), 0.0, 1.0)
		atk_prog = pow(wt, 0.75) * 0.22
	elif state == State.ATTACK:
		pose_mode = "attack"
		var at := clampf(1.0 - state_timer / maxf(0.05, attack_duration), 0.0, 1.0)
		atk_prog = 0.22 + (1.0 - pow(1.0 - at, 2.2)) * 0.78
	elif not is_on_floor() and not is_drone:
		pose_mode = "air"
	elif h_spd > 0.55:
		pose_mode = "run"
	elif state == State.RECOVER and h_spd < 1.2:
		pose_mode = "zanshin"
		sub_prog = clampf(1.0 - state_timer / 0.55, 0.0, 1.0)

	var tgt_yaw := 0.0
	var tgt_pitch := 0.0
	if player_ref != null and is_instance_valid(player_ref):
		var rel_p := (player_ref.global_position + Vector3(0, 1.32, 0)) - (global_position + Vector3(0, 1.32, 0))
		var rel_h := Vector2(rel_p.x, rel_p.z).length()
		if rel_h > 0.15:
			tgt_yaw = clampf(wrapf(atan2(rel_p.x, rel_p.z) - yaw, -PI, PI), -0.95, 0.95)
			tgt_pitch = clampf(-atan2(rel_p.y, rel_h), -0.42, 0.42)

	var fwd_d := Vector3(sin(yaw), 0.0, cos(yaw))
	var right_d := Vector3(cos(yaw), 0.0, -sin(yaw))
	rig.update_combat_pose({
		"delta": delta,
		"mode": pose_mode,
		"is_hand_to_hand": not _using_blade(),
		"stance": rival_stance,
		"pose_style": current_attack_pose,
		"attack_progress": atk_prog,
		"active_start_frac": 0.22,
		"active_end_frac": 0.72,
		"sub_progress": sub_prog,
		"guard_recoil": clampf(guard_recoil_timer / CombatData.GUARD_RECOIL_DURATION_SEC, 0.0, 1.0),
		"weave_dir": weave_dir,
		"weave_progress": sub_prog if state == State.WEAVE else 0.0,
		"dash_progress": 1.0 - clampf(state_timer / RIVAL_DASH_DURATION, 0.0, 1.0) if state == State.DASH else 0.0,
		"dash_local_x": dash_dir.dot(right_d),
		"dash_local_z": dash_dir.dot(fwd_d),
		"move_speed_ratio": clampf(h_spd / 7.4, 0.0, 1.45),
		"turn_lean": turn_lean,
		"vertical_vel": velocity.y,
		"target_local_yaw": tgt_yaw,
		"target_local_pitch": tgt_pitch,
		"hit_zone": hit_zone,
		"hit_side_sign": hit_side_sign,
		"hit_force": hit_force,
		"hit_skid_speed": h_spd,
	})
	if archetype == "martial_rival" and vfx != null:
		var bp: Dictionary = rig.get_blade_points()
		var trail_on := _using_blade() and (state in [State.ATTACK, State.AIR_JUGGLE] or (is_awakened and state == State.DASH) or (parry_anim_timer > 0.0 and sub_prog <= 0.55))
		var trail_col := Color(1.0, 0.88, 0.30) if (parry_anim_timer > 0.0 or is_awakened) else Color(0.96, 0.24, 0.42)
		vfx.sample_blade_trail("rival", bp["hilt"], bp["tip"], trail_on, trail_col, delta)


# =========================================================================
# COMBAT GODS AWAKENED HIGH-INTENSITY AI BRAIN (GENSHIN MODEL INTERACTION)
# =========================================================================

func _step_ai(delta: float) -> void:
	# Trigger full Combat Gods AWAKENING Ascension when HP crosses threshold!
	if is_boss and not is_awakened:
		var aw_thresh := CombatData.RIVAL_AWAKENING_HP_FRAC if archetype == "martial_rival" else 0.55
		if hp <= max_hp * aw_thresh:
			trigger_awakening()
			return

	var to_player := player_ref.global_position - global_position
	var horiz := Vector3(to_player.x, 0.0, to_player.z)
	var dist := horiz.length()
	var dir := horiz.normalized() if dist > 0.01 else Vector3.FORWARD

	# Genshin-Style Strike Commitment: track cleanly during movement & early windup,
	# then COMMIT to the strike line during late windup & active swing so dodging feels crisp & earned!
	var lock_strike_yaw := (state == State.ATTACK and not current_is_flurry and not current_is_tempest)
	if state == State.WINDUP:
		var w_prog := 1.0 - clampf(state_timer / maxf(0.05, windup_duration), 0.0, 1.0)
		if w_prog >= 0.72:
			lock_strike_yaw = true
	if not lock_strike_yaw:
		var turn_rate := 18.0 if is_awakened else (16.0 if archetype == "martial_rival" else 13.0)
		yaw = lerp_angle(yaw, atan2(dir.x, dir.z), 1.0 - exp(-turn_rate * delta))
	rotation.y = yaw

	var prof := _get_profile()
	var lvl: int = int(prof.get("level", 4))
	var is_god := lvl >= 4
	var aw_speed := CombatData.RIVAL_AWAKENING_SPEED_MUL if is_awakened else 1.0
	var phase_speed := aw_speed * (1.18 if (is_god and is_awakened) else (1.12 if is_god else 1.0))
	attack_cooldown = maxf(0.0, attack_cooldown - delta * phase_speed)

	# Ongoing multi-shot Drone Volley
	if is_drone and drone_volley_left > 0:
		drone_volley_timer -= delta
		if drone_volley_timer <= 0.0:
			drone_volley_left -= 1
			drone_volley_timer = 0.18 if lvl >= 3 else 0.26
			var aim := (player_ref.global_position + Vector3(0, 1.0, 0) - (global_position + Vector3(0, 0.2, 0))).normalized()
			projectile_requested.emit(global_position + dir * 0.7, aim, 19.0 if lvl >= 3 else 16.5, 13.0)
			FoleyAudio.play_bank("whoosh_light", -4.0, 1.25, 1.38)

	match state:
		State.AIR_JUGGLE:
			air_juggle_timer -= delta
			velocity.x = lerpf(velocity.x, dir.x * 10.5, 1.0 - exp(-12.0 * delta))
			velocity.z = lerpf(velocity.z, dir.z * 10.5, 1.0 - exp(-12.0 * delta))
			if air_juggle_timer <= 0.0:
				if air_juggle_hits_left > 0 and dist <= 4.2:
					air_juggle_hits_left -= 1
					air_juggle_timer = 0.20 if is_awakened else 0.24
					current_attack_pose = "sword_cross_cleave" if _using_blade() else "cg_spinkick"
					FoleyAudio.play_bank("whoosh_light", -2.5, 1.12, 1.26)
					if vfx != null:
						vfx.emit_attack_slash(global_position, yaw, current_attack_pose, Color(1.0, 0.86, 0.30) if is_awakened else Color(0.96, 0.26, 0.44), true)
					if dist <= 3.8:
						last_strike_meta = {"knockback": 3.5, "launch_up": 5.2, "disarms": false, "slash_side": 1}
						enemy_attack_landed.emit(self, 13.0, global_position, false)
				else:
					state = State.GROUND_SLAM_DIVE
					slam_count += 1

		State.GROUND_SLAM_DIVE:
			velocity.x = lerpf(velocity.x, dir.x * 9.0, 1.0 - exp(-8.0 * delta))
			velocity.z = lerpf(velocity.z, dir.z * 9.0, 1.0 - exp(-8.0 * delta))
			if is_on_floor():
				_detonate_rival_ground_slam(dist)

		State.GUARD:
			state_timer -= delta
			guard_elapsed += delta
			velocity.x *= exp(-12.0 * delta)
			velocity.z *= exp(-12.0 * delta)
			if state_timer <= 0.0:
				state = State.APPROACH
				if counter_window_timer > 0.0 and dist <= 4.8:
					_launch_counter_punish(dir, dist, prof)

		State.WEAVE:
			state_timer -= delta
			var right_v := Vector3(cos(yaw), 0.0, -sin(yaw))
			var slip_v := right_v * float(weave_dir) * (10.2 if is_awakened else 8.2) if weave_dir != 0 else (-dir * 5.2)
			velocity.x = lerpf(velocity.x, slip_v.x, 1.0 - exp(-18.0 * delta))
			velocity.z = lerpf(velocity.z, slip_v.z, 1.0 - exp(-18.0 * delta))
			if state_timer <= 0.0:
				state = State.APPROACH
				if dist <= 4.6:
					_launch_counter_punish(dir, dist, prof)

		State.DASH:
			state_timer -= delta
			var dash_spd := RIVAL_DASH_SPEED * (1.18 if is_awakened else 1.0)
			velocity.x = dash_dir.x * dash_spd
			velocity.z = dash_dir.z * dash_spd
			var stop_dist := 2.10 if _using_blade() else 1.45
			if state_timer <= 0.0 or (dash_followup_queued and dist <= stop_dist):
				state = State.APPROACH
				velocity.x *= 0.35
				velocity.z *= 0.35
				if dash_followup_queued and dist <= 4.6:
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
			var standoff := 1.78 if _using_blade() else 1.32
			if dist > standoff and dist <= 6.2:
				var warp := CombatData.compute_motion_warp_step(global_position, player_ref.global_position, standoff, 6.2, delta * phase_speed)
				global_position += warp * (0.85 if archetype == "martial_rival" else 0.72)
			velocity.x *= exp(-10.0 * delta)
			velocity.z *= exp(-10.0 * delta)
			if rig != null:
				var prog := 1.0 - clampf(state_timer / maxf(0.05, windup_duration), 0.0, 1.0)
				rig.set_telegraph(true, current_unblockable, prog)
			if state_timer <= 0.0:
				if rig != null:
					rig.set_telegraph(false)
				state = State.ATTACK
				state_timer = attack_duration
				_execute_attack_strike(Vector3(sin(yaw), 0.0, cos(yaw)), dist)

		State.ATTACK:
			state_timer -= delta
			velocity.x *= exp(-11.5 * delta)
			velocity.z *= exp(-11.5 * delta)

			# Multi-beat Godspeed Flurry execution!
			if current_is_flurry and flurry_beats_left > 0:
				flurry_beat_timer -= delta
				if flurry_beat_timer <= 0.0:
					flurry_beats_left -= 1
					flurry_beat_timer = (0.105 if is_awakened else 0.13) if is_god else 0.16
					_execute_flurry_beat(dir, dist)

			# Awakened Ultimate: Severing Tempest 3-Wave Storm!
			if current_is_tempest and tempest_waves_left > 0:
				tempest_wave_timer -= delta
				if tempest_wave_timer <= 0.0:
					tempest_waves_left -= 1
					tempest_wave_timer = 0.17
					_execute_tempest_wave(dist)

			# Mid-Combo Step-Vanish Dash-Cancel (up to 2 consecutive flanking dash-cancels while Awakened!)
			var atk_prog := 1.0 - clampf(state_timer / maxf(0.05, attack_duration), 0.0, 1.0)
			var max_dc := 2 if is_awakened else 1
			if (
				archetype == "martial_rival"
				and not current_is_flurry
				and not current_is_tempest
				and not current_is_launcher
				and dash_cancels_in_chain < max_dc
				and atk_prog >= (0.48 if is_awakened else (0.52 if is_god else 0.62))
				and dash_cooldown <= 0.0
				and chain_remaining > 0
				and combo_step >= 1
				and combo_step <= 5
				and dist <= 4.3
			):
				var dc_chance := minf(0.96, float(prof.get("dash_cancel_chance", 0.5)) * (1.25 if is_awakened else 1.0) * 0.45) * minf(1.0, delta * 60.0)
				if randf() < dc_chance:
					dash_cancels_in_chain += 1
					_trigger_dash_cancel(dir)
					return

			if state_timer <= 0.0:
				var was_launcher := current_is_launcher
				current_is_flurry = false
				current_is_shockwave = false
				current_is_tempest = false
				current_is_launcher = false
				# If we just launched the player skyward, leap up for Air Juggle -> Meteor Ground-Slam!!
				if was_launcher and player_ref.has_method("is_airborne") and player_ref.is_airborne() and dist <= 4.6:
					_enter_air_juggle()
					return
				# Continue flowing multi-hit Combat Gods chain immediately!
				if chain_remaining > 0 and dist <= (4.6 if _using_blade() else 3.6):
					chain_remaining -= 1
					_start_next_chain_hit(prof, phase_speed)
				else:
					dash_cancels_in_chain = 0
					state = State.RECOVER
					var base_rec := 0.20 if archetype == "martial_rival" else (0.30 if is_boss else 0.38)
					state_timer = maxf(0.06, (base_rec * float(prof.get("decision_cd_scale", 0.5))) / phase_speed)

		State.RECOVER:
			state_timer -= delta
			velocity.x *= exp(-9.5 * delta)
			velocity.z *= exp(-9.5 * delta)
			if state_timer <= 0.0:
				state = State.APPROACH
				strafe_sign = -strafe_sign if randf() > 0.35 else strafe_sign
				var base_cd := 0.16 if archetype == "martial_rival" else (0.40 if is_boss else 0.54)
				attack_cooldown = maxf(0.04, (base_cd * float(prof.get("decision_cd_scale", 0.5))) / (float(prof.get("aggression", 1.0)) * (1.25 if is_awakened else 1.0)))


func _step_drone_ai(delta: float, dir: Vector3, dist: float, prof: Dictionary) -> void:
	var lvl: int = int(prof.get("level", 4))
	var desired_dist := 7.8
	var tangent := Vector3(-dir.z * strafe_sign, 0.0, dir.x * strafe_sign)
	var radial := dir * ((dist - desired_dist) * 1.65)
	if dist < 4.4:
		radial = -dir * 8.2
	var spd_cap := 8.2 if lvl >= 3 else 6.0
	var move_v := (tangent * (6.0 if lvl >= 3 else 4.4) + radial).limit_length(spd_cap)
	velocity.x = lerpf(velocity.x, move_v.x, 1.0 - exp(-10.0 * delta))
	velocity.z = lerpf(velocity.z, move_v.z, 1.0 - exp(-10.0 * delta))
	if attack_cooldown <= 0.0:
		_begin_windup(0.32 * float(prof.get("windup_mul", 0.85)), false, "cg_palm_cannon", 13.0, 14.0)


func _step_combat_gods_melee_ai(delta: float, dir: Vector3, dist: float, prof: Dictionary, phase_speed: float) -> void:
	var lvl: int = int(prof.get("level", 4))
	var is_god := lvl >= 4
	var is_rival := archetype == "martial_rival"
	var p_guarding: bool = bool(player_ref.get("is_guarding"))
	var p_guard_hold: float = float(player_ref.get("guard_hold_sec"))
	var p_vuln: bool = player_ref.has_method("is_recovery_vulnerable") and player_ref.is_recovery_vulnerable()
	var p_stunned: bool = player_ref.has_method("is_stunned") and player_ref.is_stunned()
	var p_airborne: bool = player_ref.has_method("is_airborne") and player_ref.is_airborne()

	# 0. Disarmed Rival Weapon Recovery Hustle (if blade dropped nearby, sprint/dash to grab it!)
	if is_rival and not armed and has_dropped_weapon:
		var to_w := dropped_weapon_target - global_position
		to_w.y = 0.0
		var w_dist := to_w.length()
		if w_dist <= 8.5 and w_dist > 0.4 and dist > 2.6:
			var w_dir := to_w / w_dist
			if w_dist > 3.2 and dash_cooldown <= 0.0:
				_trigger_gap_close_dash(w_dir, false)
				return
			var w_spd := 10.5 * phase_speed
			velocity.x = lerpf(velocity.x, w_dir.x * w_spd, 1.0 - exp(-14.0 * delta))
			velocity.z = lerpf(velocity.z, w_dir.z * w_spd, 1.0 - exp(-14.0 * delta))
			return

	# 0b. Live Mid-Duel Stance Switching (Kaze-Zero mixes Swordplay & Bare-Handed Martial Arts!)
	if is_rival and armed and stance_switch_cooldown <= 0.0 and dist > 2.8 and dist < 6.5 and lvl >= 3:
		if randf() < 0.35 * minf(1.0, delta * 60.0):
			toggle_rival_stance()

	# 1. Immediate 3-Step Counter Chain Punish right after Rival Parry / Perfect Slip!
	if counter_window_timer > 0.0 and dist <= 5.0:
		_launch_counter_punish(dir, dist, prof)
		return

	# 1b. AWAKENED ULTIMATE: SEVERING TEMPEST when Awakened + High Energy!
	if (is_rival or is_boss) and is_awakened and energy >= RIVAL_ULTIMATE_COST and special_cooldown <= 0.0 and dist <= 6.0 and decision_cooldown <= 0.0:
		if randf() < (0.72 if is_god else 0.45):
			_start_severing_tempest(prof)
			return

	# 2. WHIFF / RECOVERY / STUN PUNISH
	if (p_vuln or (is_god and p_stunned)) and dist <= 5.4 and decision_cooldown <= 0.0:
		var pun_mul := 1.0 if is_rival else (0.75 if is_boss else 0.48)
		if randf() < minf(0.99, float(prof.get("punish_whiff_chance", 0.6)) * pun_mul):
			punish_count += 1
			read_confidence = maxf(0.0, read_confidence - 0.15)
			if is_rival and dist <= 3.6 and lvl >= 3 and randf() < (0.34 if is_awakened else 0.22):
				_start_rising_launcher(prof)
				return
			if is_rival and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0 and randf() < float(prof.get("special_chance", 0.6)):
				if dist > 2.5 or randf() < 0.48:
					_execute_phantom_pierce(dir, prof)
				else:
					_start_godspeed_flurry(prof)
				return
			if dist > 2.65 and dash_cooldown <= 0.0:
				_trigger_gap_close_dash(dir, true)
				return
			_start_combo_chain(prof, phase_speed, 4 if is_awakened else 3)
			return

	# 3. ANTI-TURTLE GUARD SHATTER & PHANTOM CROSS-UP MIXUPS
	if p_guarding and dist <= 4.8 and lvl >= 2 and decision_cooldown <= 0.0 and attack_cooldown <= 0.0:
		var turtle_thresh := 0.12 if (is_god and is_awakened) else (0.16 if is_god else 0.32)
		if p_guard_hold >= turtle_thresh or randf() < float(prof.get("special_chance", 0.5)) * 0.78:
			if (is_rival or is_boss) and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0:
				if is_rival and randf() < 0.48:
					_execute_phantom_pierce(dir, prof)
				else:
					_start_guard_shatter_shockwave(prof)
				return
			_begin_windup(
				maxf(0.32, 0.42 * float(prof.get("windup_mul", 0.8)) / phase_speed),
				true,
				"sword_guard_breaker" if _using_blade() else "cg_palm_cannon",
				26.0 if is_boss else 17.0,
				4.2 if _using_blade() else 3.2,
				true,
				18.5,
				0.0,
				is_awakened,
			)
			chain_remaining = 0
			return

	# 4. Anti-Air Intercept / Air Juggle Pursuit when player jumps close!
	if p_airborne and dist <= 4.0 and lvl >= 2 and attack_cooldown <= 0.0:
		if is_rival and is_on_floor() and randf() < (0.68 if is_awakened else 0.45):
			_enter_air_juggle()
			return
		_start_rising_launcher(prof)
		return

	# 5. High-Speed Gap-Closing Dash or Phantom Blink Pierce when outside strike pocket!
	var close_pocket := (3.25 if is_god else 3.20) if _using_blade() else 2.35
	if dist > close_pocket and dist <= 15.0 and decision_cooldown <= 0.0:
		if is_rival and dist <= (7.5 if is_awakened else 6.6) and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0:
			if randf() < float(prof.get("special_chance", 0.6)) * (0.85 if is_awakened else 0.72):
				_execute_phantom_pierce(dir, prof)
				return
		if dash_cooldown <= 0.0 and (is_rival or is_boss or lvl >= 3):
			var dash_prob := 0.94 if is_rival else (0.64 if is_boss else 0.40)
			if randf() < dash_prob:
				_trigger_gap_close_dash(dir, true)
				return

	# 6. Fluid Wuthering Waves Duelist Footwork & Clean Spacing (never walks into player torso!)
	var base_spd := 7.4 if is_rival else (5.8 if is_boss else (6.4 if archetype == "trooper" else 5.6))
	var spd := base_spd * phase_speed * (1.10 if is_god else 1.0)
	var engage_range := ((3.20 if is_god else 2.95) if _using_blade() else 2.25) if is_rival else (3.15 if is_boss else (2.65 if _using_blade() else 2.05))
	var min_duel_gap := 1.72 if _using_blade() else 1.25

	if dist > engage_range:
		var tang_mul := (2.6 if is_awakened else 2.0) if is_rival else (1.4 if archetype == "trooper" else 0.9)
		var tang := Vector3(-dir.z * strafe_sign, 0.0, dir.x * strafe_sign) * tang_mul
		velocity.x = lerpf(velocity.x, dir.x * spd + tang.x, 1.0 - exp(-12.5 * delta))
		velocity.z = lerpf(velocity.z, dir.z * spd + tang.z, 1.0 - exp(-12.5 * delta))
		if is_awakened and _awaken_ghost_cd <= 0.0:
			_awaken_ghost_cd = 0.24
			if vfx != null:
				vfx.spawn_afterimage(global_position, yaw, Color(0.98, 0.26, 0.44))
	else:
		var tang := Vector3(-dir.z * strafe_sign, 0.0, dir.x * strafe_sign) * (3.4 if is_awakened else (2.8 if is_rival else 1.7))
		var back_bias := -dir * 3.8 if dist < min_duel_gap else Vector3.ZERO
		velocity.x = lerpf(velocity.x, tang.x + back_bias.x, 1.0 - exp(-11.5 * delta))
		velocity.z = lerpf(velocity.z, tang.z + back_bias.z, 1.0 - exp(-11.5 * delta))

		if attack_cooldown <= 0.0 and decision_cooldown <= 0.0:
			if is_rival and lvl >= 3 and randf() < (0.20 if is_awakened else 0.13):
				_start_rising_launcher(prof)
				return

			if (is_rival or is_boss) and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0:
				var sp_chance := float(prof.get("special_chance", 0.5)) * (0.76 if is_awakened else 0.56)
				if randf() < sp_chance:
					var r := randf()
					if r < 0.42 and is_rival:
						_start_godspeed_flurry(prof)
					elif r < 0.72:
						_start_guard_shatter_shockwave(prof)
					else:
						_execute_phantom_pierce(dir, prof)
					return

			var max_c: int = int(prof.get("max_chain", 3))
			var chain_len := randi_range(maxi(3, max_c - 1), max_c) if (is_rival and is_awakened) else (randi_range(maxi(2, max_c - 2), max_c) if is_rival else (randi_range(2, mini(4, max_c)) if is_boss else randi_range(1, mini(3, max_c))))
			_start_combo_chain(prof, phase_speed, chain_len)


# =========================================================================
# ALL COMBAT GODS MECHANICS: STANCE SWITCH, LAUNCHER, AIR JUGGLE, SLAM,
# PARRY COUNTER CHAIN, WEAVE, DASH-CANCEL, FLURRY, PIERCE, TEMPEST!
# =========================================================================

func toggle_rival_stance() -> void:
	if not armed or archetype != "martial_rival":
		return
	weapon_holstered_by_stance = not weapon_holstered_by_stance
	stance_switch_cooldown = 7.5
	stance_switch_count += 1
	if rig != null:
		rig.set_weapon_visible(_using_blade())
	FoleyAudio.play_bank("blade_draw", -2.5, 1.02, 1.15)


func _enter_parry_guard(_was_read: bool) -> void:
	state = State.GUARD
	state_timer = RIVAL_GUARD_DURATION
	guard_elapsed = 0.0
	var prof := _get_profile()
	parry_cooldown = float(prof.get("parry_cd", 0.45)) * (0.76 if is_awakened else 1.0)
	_clear_attack_flags()
	if rig != null:
		rig.set_telegraph(false)


func _enter_micro_weave(_was_read: bool) -> void:
	state = State.WEAVE
	state_timer = RIVAL_WEAVE_DURATION * (0.85 if is_awakened else 1.0)
	weave_dir = -weave_dir if weave_dir != 0 else 1
	weave_cooldown = (0.26 if is_awakened else 0.38) if _get_profile().get("level", 4) >= 4 else 0.56
	_clear_attack_flags()
	if rig != null:
		rig.set_telegraph(false)
	if vfx != null:
		vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.86, 0.28) if is_awakened else Color(0.96, 0.26, 0.46))
	FoleyAudio.play_bank("dash", -3.0, 1.12, 1.24)


func _trigger_gap_close_dash(dir: Vector3, queue_followup: bool) -> void:
	state = State.DASH
	state_timer = RIVAL_DASH_DURATION * (0.88 if is_awakened else 1.0)
	dash_dir = dir.normalized()
	dash_followup_queued = queue_followup
	dash_cooldown = (0.26 if is_awakened else 0.40) if _get_profile().get("level", 4) >= 4 else 0.68
	decision_cooldown = 0.05
	if vfx != null:
		vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.86, 0.28) if is_awakened else (Color(0.96, 0.26, 0.46) if archetype == "martial_rival" else Color(0.36, 0.90, 1.0)))
		if is_on_floor():
			vfx.emit_dust(global_position, 5)
	FoleyAudio.play_bank("dash", -2.5, 1.05, 1.18)


func _trigger_dash_cancel(dir: Vector3) -> void:
	dash_cancel_count += 1
	strafe_sign = -strafe_sign
	var flank := (dir * 0.78 + Vector3(-dir.z * strafe_sign, 0.0, dir.x * strafe_sign) * 0.62).normalized()
	state = State.DASH
	state_timer = RIVAL_DASH_DURATION * (0.62 if is_awakened else 0.70)
	dash_dir = flank
	dash_followup_queued = true
	dash_cooldown = 0.34 if is_awakened else 0.52
	if vfx != null:
		vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.88, 0.30) if is_awakened else Color(0.96, 0.26, 0.48))
		vfx.emit_dust(global_position, 4)
	FoleyAudio.play_bank("dash", -2.0, 1.12, 1.24)


func _launch_dash_followup(dir: Vector3, _dist: float, prof: Dictionary) -> void:
	var p_guarding: bool = bool(player_ref.get("is_guarding"))
	if archetype == "martial_rival" and p_guarding and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0 and int(prof.get("level", 4)) >= 3:
		_execute_phantom_pierce(dir, prof)
		return
	var pose := "sword_lunge_thrust" if _using_blade() else "cg_hook"
	var aw_cut := 0.80 if is_awakened else 1.0
	var w := maxf(0.14, 0.22 * float(prof.get("windup_mul", 0.8)) * aw_cut)
	combo_step = maxi(1, combo_step)
	_begin_windup(w, false, pose, 19.0 if is_boss else 14.0, 4.2 if _using_blade() else 3.2, true, 8.5, 0.0, false)
	chain_remaining = mini(4 if is_awakened else 3, int(prof.get("max_chain", 3)) - 1)


func _launch_counter_punish(dir: Vector3, dist: float, prof: Dictionary) -> void:
	counter_window_timer = 0.0
	punish_count += 1
	if archetype == "martial_rival" and energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0 and randf() < float(prof.get("special_chance", 0.6)) * 0.65:
		if is_awakened and energy >= RIVAL_ULTIMATE_COST:
			_start_severing_tempest(prof)
		elif dist <= 3.2 and randf() < 0.55:
			_start_godspeed_flurry(prof)
		else:
			_execute_phantom_pierce(dir, prof)
		return

	# Full 3-Step Combat Gods Counter Chain: Counter Rip -> Spiral Sever -> Heaven Pierce (Wall-Send + Disarm!)
	var c_step := counter_chain_step % 3
	counter_chain_step = (c_step + 1) % 3
	var poses_s := ["sword_lunge_thrust", "sword_cross_cleave", "sword_guard_breaker"]
	var poses_h := ["cg_counter_palm", "cg_spinkick", "cg_palm_cannon"]
	var pose: String = poses_s[c_step] if _using_blade() else poses_h[c_step]
	var is_c_fin := c_step == 2
	var aw_cut := 0.80 if is_awakened else 1.0
	combo_step = maxi(1, combo_step)
	_begin_windup(
		maxf(0.14, (0.24 if is_c_fin else 0.19) * float(prof.get("windup_mul", 0.8)) * aw_cut),
		is_c_fin and is_awakened,
		pose,
		(26.0 if is_c_fin else 20.0) if is_boss else 15.0,
		4.3 if _using_blade() else 3.3,
		true,
		20.0 if is_c_fin else 8.0,
		0.0,
		is_c_fin and is_awakened,
	)
	chain_remaining = 2 if not is_c_fin else 0


func _start_combo_chain(prof: Dictionary, phase_speed: float, total_hits: int) -> void:
	combo_step = 0
	dash_cancels_in_chain = 0
	chain_remaining = maxi(0, total_hits - 1)
	_start_next_chain_hit(prof, phase_speed)


func _start_next_chain_hit(prof: Dictionary, phase_speed: float) -> void:
	pattern_idx += 1
	var is_finisher := (chain_remaining == 0 and combo_step >= 2)
	var unblockable := is_finisher and (is_boss or archetype == "enforcer") and (randf() < (0.62 if is_awakened else (0.52 if int(prof.get("level", 4)) >= 3 else 0.30)))

	var pose: String
	if _using_blade():
		var sword_seq := ["sword_draw_cut", "sword_horiz_diag", "sword_cross_cleave", "sword_lunge_thrust", "sword_iaido_flurry", "sword_guard_breaker"]
		pose = "sword_guard_breaker" if unblockable else sword_seq[combo_step % sword_seq.size()]
	else:
		var hand_seq := ["cg_jab", "cg_hook", "cg_flurry", "cg_knee", "cg_spinkick", "cg_palm_cannon"]
		pose = "cg_palm_cannon" if unblockable else hand_seq[combo_step % hand_seq.size()]

	var base_w := (0.19 if combo_step > 0 else 0.27) if archetype == "martial_rival" else (0.28 if combo_step > 0 else 0.36)
	if unblockable:
		base_w += 0.16
	var is_opener := combo_step == 0
	var is_god_lvl := int(prof.get("level", 4)) >= 4
	var min_w := ((0.155 if is_god_lvl else 0.21) if is_opener else (0.105 if is_awakened else (0.11 if is_god_lvl else 0.15))) if not unblockable else (0.30 if is_awakened else 0.35)
	var w := maxf(min_w, (base_w * float(prof.get("windup_mul", 0.8))) / phase_speed)
	var dmg := ((24.0 if is_finisher else 16.0) * (1.15 if is_awakened else 1.0)) if is_boss else (15.0 if is_finisher else 10.5)
	if unblockable:
		dmg *= 1.22
	var reach := (4.3 if _using_blade() else 3.3) if is_boss else (3.6 if _using_blade() else 2.8)
	var has_poise := unblockable or is_finisher or (is_boss and (is_awakened or combo_step >= 2))
	var kb := 20.5 if is_finisher else 5.5

	combo_step = (combo_step + 1) % 6
	_begin_windup(w, unblockable, pose, dmg, reach, has_poise, kb, 0.0, is_finisher and is_awakened and unblockable)


func _start_rising_launcher(prof: Dictionary) -> void:
	launcher_count += 1
	current_is_launcher = true
	chain_remaining = 0
	var aw_cut := 0.82 if is_awakened else 1.0
	_begin_windup(maxf(0.18, 0.26 * float(prof.get("windup_mul", 0.8)) * aw_cut), false, "cg_knee", 17.0, 3.8, true, 4.5, 11.4, false)


func _enter_air_juggle() -> void:
	state = State.AIR_JUGGLE
	velocity.y = CombatData.LAUNCHER_PLAYER_VY * 0.96
	air_juggle_hits_left = 2 if is_awakened else 1
	air_juggle_timer = 0.18
	if vfx != null:
		vfx.emit_dust(global_position, 6)
		vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.86, 0.28) if is_awakened else Color(0.96, 0.26, 0.48))
	FoleyAudio.play_bank("whoosh_light", -3.0, 1.15, 1.28)


func _detonate_rival_ground_slam(dist: float) -> void:
	state = State.RECOVER
	state_timer = 0.22 if is_awakened else 0.34
	if vfx != null:
		vfx.emit_shockwave(global_position, Color(1.0, 0.52, 0.22), 3.8)
	HitstopManager.trigger_hitstop(CombatData.HitstopTier.FINISHER, Color(1.0, 0.54, 0.22))
	FoleyAudio.play_bank("hit_finisher", -0.8)
	if dist <= 4.8:
		last_strike_meta = {"knockback": 19.5, "launch_up": 0.0, "disarms": false, "slash_side": 0}
		enemy_attack_landed.emit(self, 24.0 if is_awakened else 20.0, global_position, true)


func _start_godspeed_flurry(prof: Dictionary) -> void:
	energy = maxf(0.0, energy - RIVAL_SPECIAL_COST)
	special_cooldown = (1.6 if is_awakened else 2.4) if int(prof.get("level", 4)) >= 4 else 3.2
	current_is_flurry = true
	flurry_beats_left = (6 if is_awakened else 4) if int(prof.get("level", 4)) >= 4 else 3
	flurry_beat_timer = 0.11 if is_awakened else 0.135
	chain_remaining = 0
	attack_duration = 0.78 if is_awakened else 0.66
	_begin_windup(maxf(0.20, 0.26 * float(prof.get("windup_mul", 0.8))), false, "sword_iaido_flurry" if _using_blade() else "cg_flurry", 11.5, 4.3 if _using_blade() else 3.3, true, 5.0, 0.0, false)


func _start_guard_shatter_shockwave(prof: Dictionary) -> void:
	energy = maxf(0.0, energy - RIVAL_SPECIAL_COST)
	special_cooldown = (1.8 if is_awakened else 2.5) if int(prof.get("level", 4)) >= 4 else 3.6
	current_is_shockwave = true
	chain_remaining = 0
	_begin_windup(maxf(0.34, 0.44 * float(prof.get("windup_mul", 0.8))), true, "cg_shockwave", 25.0, 5.4, true, 19.5, 0.0, false)


func _start_severing_tempest(prof: Dictionary) -> void:
	energy = maxf(0.0, energy - RIVAL_ULTIMATE_COST)
	special_cooldown = 3.2
	tempest_count += 1
	current_is_tempest = true
	tempest_waves_left = 3
	tempest_wave_timer = 0.16
	chain_remaining = 0
	attack_duration = 0.66
	callout_requested.emit(global_position + Vector3(0, 2.25, 0), "SEVERING TEMPEST", Color(1.0, 0.88, 0.28))
	_begin_windup(maxf(0.30, 0.38 * float(prof.get("windup_mul", 0.8))), false, "sword_iaido_flurry" if _using_blade() else "cg_spinkick", 15.0, 6.2, true, 16.0, 0.0, false)


func _execute_phantom_pierce(dir: Vector3, prof: Dictionary) -> void:
	energy = maxf(0.0, energy - RIVAL_SPECIAL_COST)
	special_cooldown = (1.8 if is_awakened else 2.5) if int(prof.get("level", 4)) >= 4 else 3.6
	var start_pos := global_position
	var dest := player_ref.global_position + dir * 2.05
	var h_dest := Vector2(dest.x, dest.z)
	if h_dest.length() > arena_radius - 0.9:
		h_dest = h_dest.normalized() * (arena_radius - 0.9)
	dest = Vector3(h_dest.x, global_position.y, h_dest.y)

	if vfx != null:
		var blink_col := Color(1.0, 0.86, 0.28) if is_awakened else Color(0.96, 0.24, 0.44)
		vfx.spawn_afterimage(start_pos, yaw, blink_col)
		vfx.emit_space_cut(start_pos.lerp(dest, 0.5) + Vector3(0, 1.12, 0), atan2(dir.x, dir.z) + PI * 0.5, 0.0, blink_col, start_pos.distance_to(dest), 0.16, 0.18, 0.0)
		vfx.emit_lightning_arc(start_pos + Vector3(0, 1.12, 0), dest + Vector3(0, 1.12, 0), blink_col, 0.042, 0.18, 0.16)

	global_position = dest
	yaw = wrapf(atan2(-dir.x, -dir.z), -PI, PI)
	rotation.y = yaw
	FoleyAudio.play_bank("blade_draw", -1.5, 1.08, 1.22)

	_begin_windup(maxf(0.18, 0.26 * float(prof.get("windup_mul", 0.8))), false, "sword_lunge_thrust" if _using_blade() else "cg_spinkick", 21.0, 4.4, true, 16.5, 0.0, false)
	chain_remaining = 2 if is_awakened else 1


func _try_combo_breaker_escape() -> void:
	if combo_breaker_cooldown > 0.0 or player_ref == null or not is_instance_valid(player_ref):
		return
	var dist := Vector2(player_ref.global_position.x - global_position.x, player_ref.global_position.z - global_position.z).length()
	if dist > 4.8:
		return

	var prof := _get_profile()
	var lvl: int = int(prof.get("level", 4))
	var base_thresh: int = int(prof.get("breaker_hits", 3))
	if archetype != "martial_rival":
		if not is_boss or lvl < 3:
			return
		base_thresh += 2
	var thresh := 1 if (lvl >= 4 and is_awakened and archetype == "martial_rival") else (maxi(2, base_thresh - 1) if is_awakened else base_thresh)
	if consecutive_hits_taken < thresh:
		return

	consecutive_hits_taken = 0
	combo_breaker_count += 1
	combo_breaker_cooldown = float(prof.get("breaker_cd", 2.5)) * (0.78 if is_awakened else 1.0)
	hit_stun_timer = 0.0

	if energy >= RIVAL_SPECIAL_COST and special_cooldown <= 0.0 and (lvl >= 4 or randf() < 0.65):
		energy = maxf(0.0, energy - RIVAL_SPECIAL_COST)
		special_cooldown = 1.8 if is_awakened else 2.4
		if vfx != null:
			vfx.emit_shockwave(global_position, Color(1.0, 0.26, 0.44), 3.4)
		FoleyAudio.play_bank("parry", -1.0, 0.85, 0.95)
		last_strike_meta = {"knockback": 13.5, "launch_up": 0.0, "disarms": false, "slash_side": 0}
		enemy_attack_landed.emit(self, 9.0, global_position, false)
		state = State.APPROACH
	elif parry_cooldown <= 0.0 and randf() < (0.78 if lvl >= 4 else 0.55):
		_enter_parry_guard(true)
	else:
		_enter_micro_weave(true)


func _begin_windup(dur: float, unblockable: bool, pose: String = "", dmg: float = 16.0, reach: float = 3.6, has_poise: bool = false, kb: float = 5.5, launch_up: float = 0.0, disarms: bool = false) -> void:
	state = State.WINDUP
	windup_duration = maxf(0.115, dur)
	state_timer = windup_duration
	current_unblockable = unblockable
	current_attack_dmg = dmg
	current_attack_reach = reach
	current_has_poise = has_poise
	current_knockback = kb
	current_launch_up = launch_up
	current_disarms = disarms
	if not current_is_flurry and not current_is_tempest:
		attack_duration = (0.20 if is_awakened else 0.24) if archetype == "martial_rival" else 0.28
	if pose != "":
		current_attack_pose = pose
	elif _using_blade():
		var sword_poses := ["sword_draw_cut", "sword_horiz_diag", "sword_lunge_thrust", "sword_guard_breaker"]
		current_attack_pose = "sword_guard_breaker" if unblockable else sword_poses[pattern_idx % sword_poses.size()]
	else:
		var h2h_poses := ["cg_jab", "cg_hook", "cg_spinkick", "cg_palm_cannon"]
		current_attack_pose = "cg_palm_cannon" if unblockable else h2h_poses[pattern_idx % h2h_poses.size()]

	if vfx != null:
		var glint_scale := 1.25 if is_boss else 1.05
		vfx.emit_telegraph_glint(global_position + Vector3(0, 1.44, 0), unblockable, glint_scale, windup_duration, self, Vector3(0, 1.44, 0))
	FoleyAudio.play_bank("blade_draw", -8.0, 1.25, 1.38)


func _execute_attack_strike(dir: Vector3, dist: float) -> void:
	var prof := _get_profile()
	var lvl: int = int(prof.get("level", 4))

	if is_drone:
		var aim := (player_ref.global_position + Vector3(0, 1.0, 0) - (global_position + Vector3(0, 0.2, 0))).normalized()
		projectile_requested.emit(global_position + dir * 0.7, aim, 19.0 if lvl >= 3 else 16.5, 13.0)
		FoleyAudio.play_bank("whoosh_light", -4.0, 1.25, 1.35)
		if lvl >= 2:
			drone_volley_left = 2 if lvl >= 3 else 1
			drone_volley_timer = 0.20
		return

	# Boss Awakened Radial Plasma Burst on every 3rd attack
	if is_boss and is_awakened and archetype != "martial_rival" and pattern_idx % 3 == 0:
		for i in range(6):
			var ang := (float(i) / 6.0) * TAU + yaw
			var b_dir := Vector3(sin(ang), 0.0, cos(ang))
			projectile_requested.emit(global_position + Vector3(0, 1.1, 0) + b_dir * 0.8, b_dir, 16.0, 14.0)

	# Smooth velocity-driven root-motion lunge (ZERO teleport snapping, clamped at weapon contact distance!)
	var standoff := 1.65 if _using_blade() else 1.22
	var lunge_scale := clampf((dist - standoff) / 1.4, 0.20, 1.0)
	var lunge_spd := (15.5 if archetype == "martial_rival" else 12.0) * (1.14 if is_awakened else 1.0) * lunge_scale
	velocity.x = dir.x * lunge_spd
	velocity.z = dir.z * lunge_spd
	FoleyAudio.play_bank("whoosh_heavy", -3.5)

	if vfx != null:
		var enemy_slash_col := Color(1.0, 0.24, 0.38) if current_unblockable else (Color(1.0, 0.86, 0.30) if is_awakened else (Color(0.96, 0.26, 0.44) if archetype == "martial_rival" else Color(1.0, 0.58, 0.24)))
		if current_is_shockwave:
			vfx.emit_shockwave(global_position, Color(1.0, 0.26, 0.40), 3.8)
		elif current_is_tempest:
			_emit_tempest_vfx()
		else:
			vfx.emit_attack_slash(global_position, yaw, current_attack_pose, enemy_slash_col, is_boss or current_unblockable)

	# Committed Genshin Melee Cone Check: dodging cleanly behind an enemy's swing genuinely evades the blade!
	var is_aoe := current_is_shockwave or current_is_tempest or current_attack_pose in ["cg_spinkick", "cg_ground_slam"]
	var strike_arc := PI if is_aoe else PI * 0.62
	var in_arc := CombatData.compute_arc_hit(global_position, yaw, player_ref.global_position, current_attack_reach, strike_arc)
	if in_arc:
		if current_unblockable and not current_is_shockwave and vfx != null:
			vfx.emit_shockwave(global_position, Color(1.0, 0.28, 0.40), 2.8)
		var s_side := 1 if current_attack_pose in ["sword_draw_cut", "sword_cross_cleave", "sword_sakate_spin", "cg_jab"] else (-1 if current_attack_pose in ["sword_horiz_diag", "sword_iaido_flurry", "cg_hook", "cg_spinkick"] else 0)
		last_strike_meta = {
			"knockback": current_knockback,
			"launch_up": current_launch_up,
			"disarms": current_disarms,
			"slash_side": s_side,
		}
		enemy_attack_landed.emit(self, current_attack_dmg, global_position, current_unblockable)


func _execute_flurry_beat(dir: Vector3, dist: float) -> void:
	var lunge_s := 12.0 if dist > 1.75 else 3.5
	velocity.x = dir.x * lunge_s
	velocity.z = dir.z * lunge_s
	FoleyAudio.play_bank("whoosh_light", -3.0, 1.08, 1.24)
	if vfx != null:
		var tilt := -24.0 if flurry_beats_left % 2 == 0 else 24.0
		var col := Color(1.0, 0.86, 0.30) if is_awakened else Color(0.96, 0.26, 0.46)
		vfx.emit_slash_arc(global_position + Vector3(0, 1.14, 0) + dir * 0.32, yaw, col, 0.94, tilt, randf_range(-4.0, 4.0), flurry_beats_left % 2 == 0, false, 0.16, 7.6)
	if CombatData.compute_arc_hit(global_position, yaw, player_ref.global_position, current_attack_reach, PI * 0.68):
		last_strike_meta = {"knockback": 4.2, "launch_up": 0.0, "disarms": false, "slash_side": 1 if flurry_beats_left % 2 == 0 else -1}
		enemy_attack_landed.emit(self, 11.5 if is_awakened else 10.0, global_position, false)


func _execute_tempest_wave(dist: float) -> void:
	_emit_tempest_vfx()
	FoleyAudio.play_bank("whoosh_heavy", -2.0, 1.05, 1.22)
	if dist <= 6.2:
		last_strike_meta = {"knockback": 17.0 if tempest_waves_left == 0 else 5.5, "launch_up": 0.0, "disarms": false, "slash_side": 1 if tempest_waves_left % 2 == 0 else -1}
		enemy_attack_landed.emit(self, 15.0, global_position, false)


func _emit_tempest_vfx() -> void:
	if vfx == null:
		return
	vfx.emit_slash_arc(global_position + Vector3(0, 1.16, 0), yaw + randf_range(-0.5, 0.5), Color(1.0, 0.24, 0.42), 1.32, randf_range(-26.0, 26.0), 0.0, randf() > 0.5, false, 0.20, 9.2)
	vfx.emit_slash_arc(global_position + Vector3(0, 1.04, 0), yaw + PI * 0.65, Color(1.0, 0.86, 0.28), 1.18, randf_range(-22.0, 22.0), 0.0, randf() > 0.5, false, 0.18, 9.2)
	var a := randf() * TAU
	vfx.emit_lightning_arc(global_position + Vector3(0, 1.1, 0), global_position + Vector3(cos(a) * 3.4, randf_range(0.4, 1.9), sin(a) * 3.4), Color(1.0, 0.88, 0.30), 0.042, 0.20, 0.16)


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
	var blade_contact := global_position.lerp(attacker_pos, 0.48) + Vector3(0, 1.16, 0)
	if rig != null:
		var bp: Dictionary = rig.get_blade_points()
		blade_contact = (bp["hilt"] as Vector3).lerp(bp["tip"] as Vector3, 0.55)

	# 1. Active Micro-Weave Perfect Slip!
	if state == State.WEAVE:
		counter_window_timer = 1.25
		energy = minf(100.0, energy + 20.0)
		FoleyAudio.play_bank("dash", -1.8, 1.16, 1.26)
		if vfx != null:
			vfx.emit_punch_ring(global_position + Vector3(0, 1.12, 0), (attacker_pos - global_position).normalized(), Color(1.0, 0.86, 0.28) if is_awakened else Color(0.96, 0.28, 0.48), 0.92)
		return {"hit": false, "dodged": true}

	# 2. Active Guard / Tight 0.18s Rival Perfect Parry!
	if state == State.GUARD and parried_stun_timer <= 0.0:
		if guard_elapsed <= CombatData.PERFECT_PARRY_WINDOW_SEC:
			rival_parry_count += 1
			parry_anim_timer = CombatData.PARRY_ANIM_DURATION_SEC
			counter_window_timer = 1.35
			state = State.APPROACH
			energy = minf(100.0, energy + 26.0)
			guard_meter = minf(max_guard_meter, guard_meter + 28.0)
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.PARRY, Color(1.0, 0.88, 0.30))
			FoleyAudio.play_bank("parry", -1.2)
			if vfx != null:
				vfx.emit_parry_burst(blade_contact, (attacker_pos - global_position).normalized(), true)
			callout_requested.emit(global_position + Vector3(0, 2.05, 0), "RIVAL PARRY", Color(1.0, 0.88, 0.32))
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
			velocity.x = push_away.x * 13.0
			velocity.z = push_away.z * 13.0
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.GUARD_BREAK, Color(1.0, 0.84, 0.28))
			FoleyAudio.play_bank("parry", -1.2, 0.78, 0.86)
			if vfx != null:
				vfx.emit_guard_break(blade_contact, -push_away)
			callout_requested.emit(global_position + Vector3(0, 2.1, 0), "GUARD BROKEN", Color(1.0, 0.86, 0.28))
			if archetype == "martial_rival" and armed and rig != null and rig.weapon_scene != null:
				armed = false
				weapon_holstered_by_stance = false
				rig.set_weapon_visible(false)
				rival_disarmed.emit(global_position, rig.weapon_scene)
			return {"hit": true, "damage": dmg_raw * 0.5, "crit": false, "points": 320, "local_hitlag": 0.06}

		guard_recoil_timer = CombatData.GUARD_RECOIL_DURATION_SEC
		velocity.x = push_away.x * (8.5 if is_heavy else 5.2)
		velocity.z = push_away.z * (8.5 if is_heavy else 5.2)
		if rig != null:
			rig.trigger_local_hitlag(0.044, push_away, 0.024)
		FoleyAudio.play_bank("block", -2.0)
		if vfx != null:
			vfx.emit_impact(blade_contact, -push_away, Color(0.76, 0.90, 1.0), 0.74, 8)
			vfx.emit_dust(global_position, 3)
		return {"hit": false, "blocked": true, "local_hitlag": 0.044}

	# 3. Last-millisecond Instinctive Parry / Smooth Evasive Sidestep (ZERO 1-frame teleport!)
	if (
		archetype == "martial_rival"
		and state in [State.APPROACH, State.STRAFE, State.RECOVER]
		and parried_stun_timer <= 0.0
		and parry_punish_immunity_timer <= 0.0
		and not spec.get("wall_send", false)
		and is_on_floor()
	):
		var instinct_mul := 0.46 if is_awakened else 0.36
		if parry_cooldown <= 0.0 and randf() < float(prof.get("parry_chance", 0.5)) * instinct_mul:
			rival_parry_count += 1
			parry_cooldown = float(prof.get("parry_cd", 0.45)) * (0.76 if is_awakened else 1.0)
			parry_anim_timer = CombatData.PARRY_ANIM_DURATION_SEC
			counter_window_timer = 1.35
			energy = minf(100.0, energy + 24.0)
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.PARRY, Color(1.0, 0.88, 0.30))
			FoleyAudio.play_bank("parry", -1.4)
			if vfx != null:
				vfx.emit_parry_burst(blade_contact, (attacker_pos - global_position).normalized(), true)
			callout_requested.emit(global_position + Vector3(0, 2.0, 0), "RIVAL PARRY", Color(1.0, 0.88, 0.32))
			attack_cooldown = 0.04
			return {"hit": false, "parried": true}
		elif weave_cooldown <= 0.0 and randf() < float(prof.get("dodge_chance", 0.5)) * (0.34 if is_awakened else 0.24):
			weave_cooldown = 0.32 if is_awakened else 0.45
			var side := Vector3(-(attacker_pos.z - global_position.z), 0.0, attacker_pos.x - global_position.x).normalized() * strafe_sign
			state = State.DASH
			state_timer = 0.14
			dash_dir = side
			dash_followup_queued = true
			if vfx != null:
				vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.86, 0.28) if is_awakened else Color(0.96, 0.26, 0.46))
			counter_window_timer = 1.05
			FoleyAudio.play_bank("dash", -3.0, 1.1, 1.2)
			return {"hit": false, "dodged": true}

	# 4. Direct Clean Hit Resolution (True Directional Recoil + Genshin Local Hitlag + Poise Shudder!)
	var poise_held := (
		current_has_poise
		and state in [State.WINDUP, State.ATTACK, State.AIR_JUGGLE, State.GROUND_SLAM_DIVE]
		and not is_heavy
		and not spec.has("launch_up")
		and parried_stun_timer <= 0.0
	)
	consecutive_hits_taken += 1
	if not poise_held:
		_clear_attack_flags()

	var is_crit := randf() < 0.22 or state == State.STAGGERED or parried_stun_timer > 0.0
	var aw_mitigation := 0.86 if (is_awakened and state != State.STAGGERED and parried_stun_timer <= 0.0) else 1.0
	var mult := (1.5 if state == State.STAGGERED else 1.0) * (1.25 if is_crit else 1.0) * aw_mitigation
	var dmg: float = dmg_raw * mult
	if is_dummy:
		hp = max_hp
		dojo_damage_window.append({"t": Time.get_ticks_msec() * 0.001, "d": dmg})
	else:
		hp = maxf(0.0, hp - dmg)

	daze += float(spec.get("daze", 14.0)) * (0.78 if is_awakened else 1.0)
	if daze >= max_daze and state != State.STAGGERED and not is_dummy:
		_enter_stagger()
		poise_held = false

	# Timing-based Disarm on Rival when hit by Disarming Counter / Guard-Breaker
	if archetype == "martial_rival" and armed and spec.get("disarms", false) and rig != null and rig.weapon_scene != null:
		armed = false
		weapon_holstered_by_stance = false
		rig.set_weapon_visible(false)
		rival_disarmed.emit(global_position, rig.weapon_scene)
		callout_requested.emit(global_position + Vector3(0, 2.1, 0), "DISARMED", Color(1.0, 0.86, 0.28))

	var dir := global_position - attacker_pos
	dir.y = 0.0
	dir = dir.normalized() if dir.length_squared() > 0.001 else Vector3.FORWARD
	var calc_side := CombatData.compute_directional_hit_side(attacker_pos, global_position, yaw, int(spec.get("slash_side", 0)))
	var lateral_v := Vector3(cos(yaw), 0.0, -sin(yaw)) * float(calc_side)
	var hitlag_sec := 0.068 if is_heavy else 0.048

	if not poise_held:
		var kb: float = float(spec.get("knockback", 5.0))
		velocity.x = dir.x * kb
		velocity.z = dir.z * kb
		if spec.has("launch_up"):
			velocity.y = float(spec["launch_up"])
		elif not is_on_floor() and not is_drone:
			velocity.y = maxf(velocity.y, 4.4)

		hit_stun_timer = (0.24 if is_awakened else 0.28) if archetype == "martial_rival" else 0.32
		hit_react_dur = hit_stun_timer
		hit_zone = CombatAnatomy.classify_strike_zone(str(spec.get("pose", "")))
		hit_side_sign = calc_side
		hit_force = clampf(dmg / 32.0, 0.45, 1.45)
		if state != State.STAGGERED:
			state = State.RECOVER
			state_timer = (0.16 if is_awakened else 0.22) if archetype == "martial_rival" else 0.30
		if rig != null:
			rig.set_telegraph(false)
			rig.trigger_hit_flash(0.11)
			rig.trigger_local_hitlag(hitlag_sec, (lateral_v + dir * 0.45).normalized(), 0.036 if is_heavy else 0.024)
		if kb >= 7.5 and is_on_floor() and vfx != null:
			vfx.emit_dust(global_position, 5)
	elif rig != null:
		hitlag_sec = 0.038
		rig.trigger_poise_flinch((lateral_v + dir * 0.4).normalized())

	# Genshin Hitlag Rule: crisp LOCAL per-actor freeze on normal/heavy hits (zero camera/world stutter!),
	# reserving global Engine.time_scale hitstop for massive Finishers / Wall-Sends / Guard Breaks!
	var tier: int = int(spec.get("tier", CombatData.HitstopTier.LIGHT))
	if tier in [CombatData.HitstopTier.FINISHER, CombatData.HitstopTier.GUARD_BREAK, CombatData.HitstopTier.PARRY] or bool(spec.get("wall_send", false)):
		HitstopManager.trigger_hitstop(tier, spec.get("color", Color.WHITE))
	else:
		HitstopManager.add_trauma(0.14 if is_heavy else 0.07)

	FoleyAudio.play_bank("hit_finisher" if spec.get("wall_send", false) else ("hit_heavy" if dmg >= 32.0 else "hit_light"), -1.0)
	if vfx != null:
		var contact := global_position.lerp(attacker_pos, 0.36) + Vector3(0, 1.14, 0)
		var is_big := bool(spec.get("wall_send", false)) or is_crit or dmg >= 34.0
		var vfx_scale := 1.25 if bool(spec.get("wall_send", false)) else (1.05 if is_big else 0.82)
		var spark_n := 16 if bool(spec.get("wall_send", false)) else (11 if is_big else 7)
		vfx.emit_impact(contact, -dir, spec.get("color", Color.WHITE), vfx_scale, spark_n)

	if hp <= 0.0 and not is_dummy:
		_trigger_ko()

	return {"hit": true, "damage": dmg, "crit": is_crit, "points": int(dmg * 10.0), "local_hitlag": hitlag_sec}


func _enter_stagger() -> void:
	state = State.STAGGERED
	stagger_timer = 2.8 if is_awakened else 3.2
	_clear_attack_flags()
	if rig != null:
		rig.set_telegraph(false)
	if vfx != null:
		vfx.emit_guard_break(global_position + Vector3(0, 1.15, 0), Vector3.UP)
	HitstopManager.trigger_hitstop(CombatData.HitstopTier.GUARD_BREAK, Color(1.0, 0.84, 0.28))
	callout_requested.emit(global_position + Vector3(0, 2.05, 0), "STAGGER BREAK", Color(1.0, 0.86, 0.30))


func _trigger_ko() -> void:
	state = State.KO
	_clear_attack_flags()
	if rig != null:
		rig.set_telegraph(false)
		rig.set_awakened(false)
	if vfx != null:
		vfx.emit_shockwave(global_position, Color(1.0, 0.34, 0.50), 3.0)
	defeated.emit(self)
	var tw := create_tween()
	tw.tween_property(self, "scale", Vector3.ONE * 0.05, 0.28).set_ease(Tween.EASE_IN)
	tw.tween_callback(queue_free)
