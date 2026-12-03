extends CharacterBody3D

const CombatAnatomy = preload("res://scripts/combat_anatomy.gd")

signal defeated(enemy: Node3D)
signal enemy_attack_landed(enemy: Node3D, dmg: float, from_pos: Vector3, unblockable: bool)
signal projectile_requested(origin: Vector3, dir: Vector3, speed: float, dmg: float)
signal wall_bounced(enemy: Node3D, damage: float)
signal rival_disarmed(drop_pos: Vector3, weapon_scene: PackedScene)
signal callout_requested(world_pos: Vector3, text: String, color: Color)

enum State { APPROACH, STRAFE, WINDUP, ATTACK, RECOVER, STAGGERED, KO }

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
var windup_duration: float = 0.40
var attack_duration: float = 0.28
var current_attack_pose: String = "sword_draw_cut"
var current_unblockable: bool = false
var attack_cooldown: float = 1.0
var hit_stun_timer: float = 0.0
var hit_react_dur: float = 0.32
var hit_zone: String = "jaw_head"
var hit_side_sign: int = -1
var hit_force: float = 0.72
var parry_anim_timer: float = 0.0
var parried_stun_timer: float = 0.0
var rival_stance: String = "phantom"
var yaw: float = 0.0
var strafe_sign: float = 1.0
var pattern_idx: int = 0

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
			rig.setup("res://assets/models/actors/DamagedHelmet.glb", "", 0.95, Color(0.13, 0.90, 1.0), true)
		"martial_rival":
			display_name = "KAZE-ZERO · MARTIAL RIVAL"
			is_boss = true
			rival_stance = "phantom"
			max_hp = 420.0
			max_daze = 135.0
			rig.setup("res://assets/models/actors/Soldier.glb", "res://assets/models/weapons/katana_sasuke.glb", 1.95, Color(1.0, 0.18, 0.43), true, "phantom")
		"boss_sentinel":
			display_name = "IRON WARDEN"
			is_boss = true
			rival_stance = "greatsword"
			max_hp = 480.0
			max_daze = 145.0
			rig.setup("res://assets/models/actors/RobotExpressive.glb", "res://assets/models/weapons/greatsword.glb", 2.45, Color(0.13, 0.90, 1.0), true, "greatsword")
		"boss_titan":
			display_name = "FORGE TITAN"
			is_boss = true
			rival_stance = "colossus"
			max_hp = 540.0
			max_daze = 155.0
			rig.setup("res://assets/models/actors/RobotExpressive.glb", "res://assets/models/weapons/kanabo_mace.glb", 2.60, Color(1.0, 0.48, 0.16), true, "colossus")
		"boss_overlord":
			display_name = "APEX OVERLORD"
			is_boss = true
			rival_stance = "valkyrie"
			max_hp = 600.0
			max_daze = 165.0
			rig.setup("res://assets/models/actors/BrainStem.glb", "res://assets/models/weapons/halberd.glb", 2.50, Color(0.79, 0.36, 1.0), true, "valkyrie")
		"trooper":
			display_name = "CYBER TROOPER"
			rival_stance = "iaido"
			max_hp = 115.0
			rig.setup("res://assets/models/actors/Xbot.glb", "res://assets/models/weapons/katana_boruto.glb", 1.88, Color(0.13, 0.9, 1.0), true, "iaido")
		_:
			display_name = "ENFORCER MECH"
			rival_stance = "iaido"
			max_hp = 150.0
			armed = false
			rig.setup("res://assets/models/actors/RobotExpressive.glb", "", 2.02, Color(0.76, 0.33, 1.0), true, "iaido")

	hp = max_hp


func is_swinging_blade() -> bool:
	if not armed or is_dummy or is_drone:
		return false
	if archetype == "enforcer":
		return false
	return state == State.ATTACK or (state == State.WINDUP and state_timer <= 0.11)


func on_blade_clashed(push_dir: Vector3) -> void:
	state = State.RECOVER
	state_timer = 0.42
	hit_stun_timer = 0.28
	hit_react_dur = 0.28
	hit_zone = "shoulder_hook"
	hit_force = 0.85
	daze = minf(max_daze, daze + 24.0)
	velocity.x = push_dir.x * 12.5
	velocity.z = push_dir.z * 12.5
	if rig != null:
		rig.set_telegraph(false)


func on_attack_parried() -> void:
	# Combat Gods exact parry punish: 1.45s wide-open Guard-Break stagger!
	state = State.RECOVER
	state_timer = 1.45
	hit_stun_timer = 1.45
	parried_stun_timer = 1.45
	daze = minf(max_daze, daze + 38.0)
	if daze >= max_daze:
		_enter_stagger()
	if rig != null:
		rig.set_telegraph(false)
		rig.trigger_hit_flash(0.14)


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

	parry_anim_timer = maxf(0.0, parry_anim_timer - delta)
	parried_stun_timer = maxf(0.0, parried_stun_timer - delta)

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

	var drag := exp(-5.4 * delta)
	if hit_stun_timer > 0.0 or state == State.STAGGERED or is_dummy:
		hit_stun_timer = maxf(0.0, hit_stun_timer - delta)
		velocity.x *= drag
		velocity.z *= drag
		if state == State.STAGGERED:
			stagger_timer -= delta
			if stagger_timer <= 0.0:
				state = State.APPROACH
				daze = 0.0
				consecutive_hits_taken = 0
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

	if rig != null:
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
			"move_speed_ratio": clampf(h_spd / 7.5, 0.0, 1.25),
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


func _step_ai(delta: float) -> void:
	# Boss Phase 2 Transition
	if is_boss and phase == 1 and hp <= max_hp * 0.52:
		phase = 2
		if vfx != null:
			vfx.emit_shockwave(global_position, Color(1.0, 0.22, 0.45), 4.8)
			vfx.spawn_cut_lines(global_position + Vector3(0, 1.3, 0), Color(1.0, 0.22, 0.45), 4)
		HitstopManager.trigger_speed_lines(0.85, Color(1.0, 0.22, 0.45))
		callout_requested.emit(global_position + Vector3(0, 2.2, 0), "PHASE 2 · OVERCLOCK!!", Color(1.0, 0.25, 0.48))

	var to_player := player_ref.global_position - global_position
	var horiz := Vector3(to_player.x, 0.0, to_player.z)
	var dist := horiz.length()
	var dir := horiz.normalized() if dist > 0.01 else Vector3.FORWARD
	yaw = lerp_angle(yaw, atan2(dir.x, dir.z), 1.0 - exp(-14.0 * delta))
	rotation.y = yaw

	var prof: Dictionary = CombatData.ai_profiles.get(ai_difficulty, CombatData.ai_profiles["combat_god"])
	var phase_speed := 1.20 if phase == 2 else 1.0
	attack_cooldown = maxf(0.0, attack_cooldown - delta * phase_speed)

	match state:
		State.APPROACH:
			if rig != null:
				rig.set_telegraph(false)
			if is_drone:
				var desired_dist := 8.2
				var tangent := Vector3(-dir.z * strafe_sign, 0.0, dir.x * strafe_sign)
				var radial := dir * ((dist - desired_dist) * 1.4)
				var move_v := (tangent * 4.2 + radial).limit_length(5.8)
				velocity.x = lerpf(velocity.x, move_v.x, 1.0 - exp(-8.0 * delta))
				velocity.z = lerpf(velocity.z, move_v.z, 1.0 - exp(-8.0 * delta))
				if attack_cooldown <= 0.0:
					_begin_windup(0.42 * float(prof["windup_mul"]), false)
			else:
				var engage_range := 2.65 if armed else 2.05
				var spd := (7.4 if archetype == "martial_rival" else (5.4 if archetype == "trooper" else 4.6)) * phase_speed
				if dist > engage_range:
					var tang := Vector3(-dir.z * strafe_sign, 0.0, dir.x * strafe_sign) * (1.8 if archetype == "martial_rival" else 0.8)
					velocity.x = lerpf(velocity.x, dir.x * spd + tang.x, 1.0 - exp(-10.0 * delta))
					velocity.z = lerpf(velocity.z, dir.z * spd + tang.z, 1.0 - exp(-10.0 * delta))
				else:
					velocity.x *= 0.82
					velocity.z *= 0.82
					if attack_cooldown <= 0.0:
						pattern_idx += 1
						var unblockable := (is_boss or archetype == "enforcer") and (pattern_idx % 4 == 0)
						var base_w := 0.34 if archetype == "martial_rival" else 0.44
						if unblockable:
							base_w += 0.14
						_begin_windup(base_w * float(prof["windup_mul"]) / phase_speed, unblockable)

		State.WINDUP:
			state_timer -= delta
			velocity.x *= 0.82
			velocity.z *= 0.82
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
			if state_timer <= 0.0:
				state = State.RECOVER
				state_timer = 0.34 / phase_speed

		State.RECOVER:
			state_timer -= delta
			if state_timer <= 0.0:
				state = State.APPROACH
				strafe_sign = -strafe_sign if randf() > 0.4 else strafe_sign
				attack_cooldown = (0.85 if archetype == "martial_rival" else 1.25) / float(prof["aggression"])


func _begin_windup(dur: float, unblockable: bool) -> void:
	state = State.WINDUP
	windup_duration = maxf(0.18, dur)
	state_timer = windup_duration
	current_unblockable = unblockable
	if armed:
		var sword_poses := ["sword_draw_cut", "sword_horiz_diag", "sword_lunge_thrust", "sword_guard_breaker"]
		current_attack_pose = "sword_guard_breaker" if unblockable else sword_poses[pattern_idx % sword_poses.size()]
	else:
		var h2h_poses := ["cg_jab", "cg_hook", "cg_spinkick", "cg_palm_cannon"]
		current_attack_pose = "cg_palm_cannon" if unblockable else h2h_poses[pattern_idx % h2h_poses.size()]
	if vfx != null:
		var glint_scale := 1.65 if is_boss else 1.35
		vfx.emit_telegraph_glint(global_position + Vector3(0, 1.48, 0), unblockable, glint_scale, windup_duration, self, Vector3(0, 1.48, 0))
	FoleyAudio.play_bank("blade_draw", -8.0, 1.25, 1.38)


func _execute_attack_strike(dir: Vector3, dist: float) -> void:
	if is_drone:
		var aim := (player_ref.global_position + Vector3(0, 1.0, 0) - (global_position + Vector3(0, 0.2, 0))).normalized()
		projectile_requested.emit(global_position + dir * 0.7, aim, 16.5, 13.0)
		FoleyAudio.play_bank("whoosh_light", -4.0, 1.25, 1.35)
		return

	# Boss Phase 2 Radial Plasma Burst on every 3rd attack
	if is_boss and phase == 2 and archetype != "martial_rival" and pattern_idx % 3 == 0:
		for i in range(6):
			var ang := (float(i) / 6.0) * TAU + yaw
			var b_dir := Vector3(sin(ang), 0.0, cos(ang))
			projectile_requested.emit(global_position + Vector3(0, 1.1, 0) + b_dir * 0.8, b_dir, 14.0, 14.0)

	velocity.x = dir.x * (15.5 if archetype == "martial_rival" else 12.0)
	velocity.z = dir.z * (15.5 if archetype == "martial_rival" else 12.0)
	FoleyAudio.play_bank("whoosh_heavy", -3.5)

	if vfx != null:
		var enemy_slash_col := Color(1.0, 0.16, 0.36) if current_unblockable else (Color(1.0, 0.22, 0.45) if archetype == "martial_rival" else Color(1.0, 0.56, 0.18))
		vfx.emit_attack_slash(global_position, yaw, current_attack_pose, enemy_slash_col, is_boss or current_unblockable)

	var strike_reach := 3.6 if (armed or is_boss) else 2.8
	if dist <= strike_reach:
		var dmg := 18.0 if is_boss else 12.0
		if current_unblockable:
			dmg *= 1.3
			if vfx != null:
				vfx.emit_shockwave(global_position, Color(1.0, 0.24, 0.38), 3.4)
		enemy_attack_landed.emit(self, dmg, global_position, current_unblockable)


func take_hit(spec: Dictionary, attacker_pos: Vector3) -> Dictionary:
	if state == State.KO:
		return {"hit": false}

	var prof: Dictionary = CombatData.ai_profiles.get(ai_difficulty, CombatData.ai_profiles["combat_god"])

	# 1v1 Martial Rival Adaptive Defense: Exact Combat Gods Parry or Step-Vanish Cancel!
	if archetype == "martial_rival" and state in [State.APPROACH, State.RECOVER] and parried_stun_timer <= 0.0 and not spec.get("wall_send", false) and is_on_floor():
		if randf() < float(prof["parry_chance"]) * 0.28:
			parry_anim_timer = CombatData.PARRY_ANIM_DURATION_SEC
			HitstopManager.trigger_hitstop(CombatData.HitstopTier.PARRY, Color(1.0, 0.86, 0.25))
			FoleyAudio.play_bank("parry", -1.5)
			if vfx != null:
				vfx.emit_parry_burst(global_position.lerp(attacker_pos, 0.5) + Vector3(0, 1.15, 0), (attacker_pos - global_position).normalized(), true)
			callout_requested.emit(global_position + Vector3(0, 2.0, 0), "RIVAL PARRY!!", Color(1.0, 0.88, 0.32))
			attack_cooldown = 0.12
			return {"hit": false, "parried": true}
		elif randf() < float(prof["dodge_chance"]) * 0.20:
			var side := Vector3(-(attacker_pos.z - global_position.z), 0.0, attacker_pos.x - global_position.x).normalized() * strafe_sign
			if vfx != null:
				vfx.spawn_afterimage(global_position, yaw, Color(1.0, 0.20, 0.45))
			global_position += side * 2.4
			FoleyAudio.play_bank("dash", -3.0, 1.1, 1.2)
			callout_requested.emit(global_position + Vector3(0, 2.0, 0), "RIVAL STEP-VANISH!", Color(1.0, 0.28, 0.52))
			return {"hit": false, "dodged": true}

	# Phase 2 Combo-Breaker if rival takes 7+ consecutive hits!
	consecutive_hits_taken += 1
	if archetype == "martial_rival" and phase == 2 and consecutive_hits_taken >= 7 and state != State.STAGGERED:
		consecutive_hits_taken = 0
		if vfx != null:
			vfx.emit_shockwave(global_position, Color(1.0, 0.20, 0.45), 4.2)
			vfx.spawn_cut_lines(global_position + Vector3(0, 1.15, 0), Color(1.0, 0.20, 0.45), 3)
		HitstopManager.trigger_speed_lines(0.75, Color(1.0, 0.20, 0.45))
		FoleyAudio.play_bank("parry", -1.0, 0.85, 0.95)
		callout_requested.emit(global_position + Vector3(0, 2.1, 0), "RIVAL BURST BREAKER!!", Color(1.0, 0.22, 0.46))
		enemy_attack_landed.emit(self, 8.0, global_position, false)
		state = State.APPROACH
		return {"hit": false}

	var is_crit := randf() < 0.22 or state == State.STAGGERED
	var mult := (1.5 if state == State.STAGGERED else 1.0) * (1.25 if is_crit else 1.0)
	var dmg: float = float(spec["damage"]) * mult
	if is_dummy:
		hp = max_hp
		dojo_damage_window.append({"t": Time.get_ticks_msec() * 0.001, "d": dmg})
	else:
		hp = maxf(0.0, hp - dmg)

	daze += float(spec.get("daze", 14.0))
	if daze >= max_daze and state != State.STAGGERED and not is_dummy:
		_enter_stagger()

	# Timing-based Disarm on Rival when hit by Disarming Counter / Guard-Breaker
	if archetype == "martial_rival" and armed and spec.get("disarms", false) and rig != null and rig.weapon_scene != null:
		armed = false
		rig.set_weapon_visible(false)
		rival_disarmed.emit(global_position, rig.weapon_scene)
		callout_requested.emit(global_position + Vector3(0, 2.1, 0), "DISARMED!!", Color(1.0, 0.84, 0.22))

	var dir := global_position - attacker_pos
	dir.y = 0.0
	dir = dir.normalized() if dir.length_squared() > 0.001 else Vector3.FORWARD
	var kb: float = float(spec.get("knockback", 5.0))
	velocity.x = dir.x * kb
	velocity.z = dir.z * kb
	if spec.has("launch_up"):
		velocity.y = float(spec["launch_up"])
	elif not is_on_floor() and not is_drone:
		velocity.y = maxf(velocity.y, 4.4)

	hit_stun_timer = 0.34
	hit_react_dur = 0.34
	hit_zone = CombatAnatomy.classify_strike_zone(str(spec.get("pose", "")))
	hit_side_sign = -1 if randf() > 0.5 else 1
	hit_force = clampf(dmg / 32.0, 0.45, 1.45)
	if state != State.STAGGERED:
		state = State.RECOVER
		state_timer = 0.34
	if rig != null:
		rig.set_telegraph(false)
		rig.trigger_hit_flash()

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
	stagger_timer = 3.4
	if rig != null:
		rig.set_telegraph(false)
	if vfx != null:
		vfx.emit_guard_break(global_position + Vector3(0, 1.15, 0), Vector3.UP)
	HitstopManager.trigger_hitstop(CombatData.HitstopTier.GUARD_BREAK, Color(1.0, 0.82, 0.22))
	callout_requested.emit(global_position + Vector3(0, 2.05, 0), "STAGGER BREAK!! 1.5x DMG", Color(1.0, 0.85, 0.25))


func _trigger_ko() -> void:
	state = State.KO
	if rig != null:
		rig.set_telegraph(false)
	if vfx != null:
		vfx.emit_shockwave(global_position, Color(1.0, 0.32, 0.52), 3.4)
		vfx.spawn_cut_lines(global_position + Vector3(0, 1.1, 0), Color(1.0, 0.25, 0.48), 3)
	defeated.emit(self)
	var tw := create_tween()
	tw.tween_property(self, "scale", Vector3.ONE * 0.05, 0.28).set_ease(Tween.EASE_IN)
	tw.tween_callback(queue_free)
