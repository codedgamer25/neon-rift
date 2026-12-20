class_name CombatAnatomy
extends RefCounted

## Exact Combat Gods Ground-Up Biomechanics, Physiological ROM Constraints,
## Sword Tenouchi Kinematics, Localized Hit-Reaction Anatomy & Damped Spring Solver.
## Ported 1:1 from Neon Rift's Combat Gods animation engine (`src/game/combatLogic.ts`).

const ELBOW_MIN_FLEX_RAD: float = 0.06
const ELBOW_MAX_FLEX_RAD: float = 2.48
const KNEE_MIN_FLEX_RAD: float = 0.05
const KNEE_MAX_FLEX_RAD: float = 2.45
const ANKLE_MIN_PITCH_RAD: float = -0.78
const ANKLE_MAX_PITCH_RAD: float = 0.68
const MAX_PELVIS_THORAX_SEP_RAD: float = 0.65
const SPINE_MIN_LEAN_RAD: float = -0.44
const SPINE_MAX_LEAN_RAD: float = 0.76
const SPINE_MAX_ROLL_RAD: float = 0.48
const NECK_MAX_YAW_RAD: float = 0.82
const NECK_MIN_PITCH_RAD: float = -0.62
const NECK_MAX_PITCH_RAD: float = 0.48
const CLAVICLE_MIN_PROTRACT_RAD: float = -0.28
const CLAVICLE_MAX_PROTRACT_RAD: float = 0.42
const CLAVICLE_MIN_LIFT_RAD: float = -0.14
const CLAVICLE_MAX_LIFT_RAD: float = 0.36


static func smoother_step_01(t: float) -> float:
	var c := clampf(t, 0.0, 1.0)
	return c * c * c * (c * (c * 6.0 - 15.0) + 10.0)


static func smoothstep_range(edge0: float, edge1: float, x: float) -> float:
	if absf(edge1 - edge0) < 0.00001:
		return 1.0 if x >= edge1 else 0.0
	var t := clampf((x - edge0) / (edge1 - edge0), 0.0, 1.0)
	return t * t * (3.0 - 2.0 * t)


## Sub-stepped second-order damped spring solver for C1-continuous CoM & root height.
static func step_damped_spring_scalar(val: float, vel: float, target: float, freq_hz: float, damping_ratio: float, dt: float) -> Vector2:
	var clamped_dt := clampf(dt, 0.0005, 0.06)
	var omega := maxf(0.5, freq_hz * TAU)
	var zeta := clampf(damping_ratio, 0.45, 2.0)
	var sub_steps := 2 if clamped_dt > 0.018 else 1
	var h := clamped_dt / float(sub_steps)
	var x := val
	var v := vel
	for _i in range(sub_steps):
		var accel := (target - x) * (omega * omega) - 2.0 * zeta * omega * v
		v += accel * h
		x += v * h
	if absf(target - x) < 0.00001 and absf(v) < 0.0001:
		x = target
		v = 0.0
	return Vector2(x, v)


## Shortest-arc second-order damped angular spring for continuous yaw & grip flip.
static func step_damped_spring_angle(angle: float, vel: float, target_angle: float, freq_hz: float, damping_ratio: float, dt: float) -> Vector2:
	var diff := atan2(sin(target_angle - angle), cos(target_angle - angle))
	var stepped := step_damped_spring_scalar(0.0, vel, diff, freq_hz, damping_ratio, dt)
	return Vector2(angle + stepped.x, stepped.y)


## Computes exact 4-phase ground-up kinetic whip (foot -> hip -> torso -> distal limb).
static func compute_ground_up_kinetic_chain(progress: float, active_start: float = 0.2, active_end: float = 0.58, archetype: String = "jab_cross") -> Dictionary:
	var p := clampf(progress, 0.0, 1.0)
	var a_start := clampf(active_start, 0.08, 0.45)
	var a_end := clampf(active_end, a_start + 0.14, 0.86)
	var ft_end := minf(0.95, a_end + 0.22)

	var phase := "anticipation"
	var anticipation_coil := 0.0
	var foot_pivot_drive := 0.0
	var hip_rotation_drive := 0.0
	var torso_rotation_drive := 0.0
	var distal_extension_snap := 0.0
	var follow_through_momentum := 0.0

	if p < a_start:
		phase = "anticipation"
		var t := p / a_start
		anticipation_coil = sin(t * PI * 0.5)
		foot_pivot_drive = pow((t - 0.72) / 0.28, 2.0) * 0.22 if t > 0.72 else 0.0
		hip_rotation_drive = pow((t - 0.82) / 0.18, 2.0) * 0.14 if t > 0.82 else 0.0
	elif p <= a_end:
		phase = "drive"
		var raw_t := (p - a_start) / maxf(0.05, a_end - a_start)
		anticipation_coil = maxf(0.0, 1.0 - raw_t * 3.2)
		foot_pivot_drive = minf(1.0, 0.22 + 0.78 * (1.0 - pow(1.0 - minf(1.0, raw_t * 1.35), 3.4)))
		hip_rotation_drive = minf(1.0, 0.14 + 0.86 * (1.0 - pow(1.0 - minf(1.0, raw_t * 1.22), 3.1)))
		var torso_t := clampf((raw_t - 0.08) / 0.92, 0.0, 1.0)
		torso_rotation_drive = 1.0 - pow(1.0 - torso_t, 2.8)
		var distal_t := clampf((raw_t - 0.14) / 0.86, 0.0, 1.0)
		distal_extension_snap = 1.0 - pow(1.0 - distal_t, 3.6)
		follow_through_momentum = ((raw_t - 0.75) / 0.25) * 0.45 if raw_t > 0.75 else 0.0
	elif p <= ft_end:
		phase = "follow_through"
		var ft_t := (p - a_end) / maxf(0.05, ft_end - a_end)
		var settle_arc := sin(ft_t * PI)
		foot_pivot_drive = 1.0 - ft_t * 0.15
		hip_rotation_drive = 1.0 + settle_arc * 0.08 - ft_t * 0.12
		torso_rotation_drive = 1.0 + settle_arc * 0.12 - ft_t * 0.10
		distal_extension_snap = 1.0 - ft_t * 0.22
		follow_through_momentum = 0.45 + 0.55 * sin(minf(1.0, ft_t * 1.3) * PI * 0.5)
	else:
		phase = "recovery"
		var rec_t := (p - ft_end) / maxf(0.04, 1.0 - ft_end)
		var ease_back := 1.0 - rec_t * rec_t * (3.0 - 2.0 * rec_t)
		foot_pivot_drive = 0.85 * ease_back
		hip_rotation_drive = 0.88 * ease_back
		torso_rotation_drive = 0.90 * ease_back
		distal_extension_snap = 0.78 * ease_back
		follow_through_momentum = ease_back * 0.65

	var is_heavy := archetype in ["hook_whip", "palm_thrust", "roundhouse_spin", "blade_slash"]
	var is_aerial := archetype in ["rising_knee", "axe_slam", "ground_slam"]
	var torque_scale := 1.24 if is_heavy else (0.88 if archetype == "flurry_barrage" else 1.0)

	var weight_com := clampf(-0.44 * anticipation_coil + 0.72 * hip_rotation_drive + 0.24 * follow_through_momentum, -0.55, 1.0)
	var pelvis_whip := ((hip_rotation_drive - torso_rotation_drive) * 0.54 - anticipation_coil * 0.18) * torque_scale
	var rear_heel := 0.18 * foot_pivot_drive if is_aerial else minf(0.62, (0.46 * foot_pivot_drive + 0.12 * follow_through_momentum) * torque_scale)
	var rear_pivot := 0.12 * foot_pivot_drive if is_aerial else minf(0.68, (0.52 * foot_pivot_drive - 0.22 * anticipation_coil) * torque_scale)
	var lead_pivot := minf(0.58, 0.44 * hip_rotation_drive) if archetype in ["hook_whip", "roundhouse_spin"] else minf(0.28, 0.18 * hip_rotation_drive)

	var com_fwd := (0.04 * weight_com) if is_aerial else (0.145 * weight_com * torque_scale)
	var com_lat := (-0.055 * anticipation_coil + 0.065 * torso_rotation_drive) if archetype == "hook_whip" else (-0.032 * anticipation_coil + 0.038 * hip_rotation_drive)
	var com_drop := 0.046 * anticipation_coil + 0.054 * maxf(0.0, hip_rotation_drive) + 0.028 * follow_through_momentum

	return {
		"phase": phase,
		"anticipation_coil": anticipation_coil,
		"foot_pivot_drive": foot_pivot_drive,
		"hip_rotation_drive": hip_rotation_drive,
		"torso_rotation_drive": torso_rotation_drive,
		"distal_extension_snap": distal_extension_snap,
		"follow_through_momentum": follow_through_momentum,
		"weight_transfer_com": weight_com,
		"pelvis_whip_lead_rad": pelvis_whip,
		"rear_heel_lift_rad": rear_heel,
		"rear_foot_pivot_yaw_rad": rear_pivot,
		"lead_foot_pivot_yaw_rad": lead_pivot,
		"com_forward_shift_m": com_fwd,
		"com_lateral_shift_m": com_lat,
		"com_vertical_drop_m": com_drop,
	}


## Enforces physiological human ROM & hinge constraints across elbows, knees,
## ankles, pelvis-thorax X-factor separation, spine, neck, and clavicles.
static func enforce_anatomical_joint_constraints(raw: Dictionary) -> Dictionary:
	var pelvis_yaw: float = float(raw.get("pelvis_yaw", 0.0))
	var thorax_twist: float = float(raw.get("thorax_twist", 0.0))
	var sep := thorax_twist - pelvis_yaw
	if absf(sep) > MAX_PELVIS_THORAX_SEP_RAD:
		thorax_twist = pelvis_yaw + signf(sep) * MAX_PELVIS_THORAX_SEP_RAD

	return {
		"r_elbow_flex": clampf(float(raw.get("r_elbow_flex", 0.3)), ELBOW_MIN_FLEX_RAD, ELBOW_MAX_FLEX_RAD),
		"l_elbow_flex": clampf(float(raw.get("l_elbow_flex", 0.3)), ELBOW_MIN_FLEX_RAD, ELBOW_MAX_FLEX_RAD),
		"r_knee_flex": clampf(float(raw.get("r_knee_flex", 0.1)), KNEE_MIN_FLEX_RAD, KNEE_MAX_FLEX_RAD),
		"l_knee_flex": clampf(float(raw.get("l_knee_flex", 0.1)), KNEE_MIN_FLEX_RAD, KNEE_MAX_FLEX_RAD),
		"r_ankle_pitch": clampf(float(raw.get("r_ankle_pitch", -0.25)), ANKLE_MIN_PITCH_RAD, ANKLE_MAX_PITCH_RAD),
		"l_ankle_pitch": clampf(float(raw.get("l_ankle_pitch", -0.25)), ANKLE_MIN_PITCH_RAD, ANKLE_MAX_PITCH_RAD),
		"pelvis_yaw": pelvis_yaw,
		"thorax_twist": thorax_twist,
		"spine_lean": clampf(float(raw.get("spine_lean", 0.0)), SPINE_MIN_LEAN_RAD, SPINE_MAX_LEAN_RAD),
		"spine_roll": clampf(float(raw.get("spine_roll", 0.0)), -SPINE_MAX_ROLL_RAD, SPINE_MAX_ROLL_RAD),
		"neck_yaw": clampf(float(raw.get("neck_yaw", 0.0)), -NECK_MAX_YAW_RAD, NECK_MAX_YAW_RAD),
		"neck_pitch": clampf(float(raw.get("neck_pitch", 0.0)), NECK_MIN_PITCH_RAD, NECK_MAX_PITCH_RAD),
		"r_clav_protract": clampf(float(raw.get("r_clav_protract", 0.0)), CLAVICLE_MIN_PROTRACT_RAD, CLAVICLE_MAX_PROTRACT_RAD),
		"r_clav_lift": clampf(float(raw.get("r_clav_lift", 0.0)), CLAVICLE_MIN_LIFT_RAD, CLAVICLE_MAX_LIFT_RAD),
		"l_clav_protract": clampf(float(raw.get("l_clav_protract", 0.0)), CLAVICLE_MIN_PROTRACT_RAD, CLAVICLE_MAX_PROTRACT_RAD),
		"l_clav_lift": clampf(float(raw.get("l_clav_lift", 0.0)), CLAVICLE_MIN_LIFT_RAD, CLAVICLE_MAX_LIFT_RAD),
	}


static func resolve_sword_slash_direction(attack_id: String, pose_style: String) -> String:
	var key := pose_style if pose_style != "" else attack_id
	match key:
		"combo_1", "dash_strike", "sword_draw_cut", "cg_sword_draw_cut", "sword_dodge_rip":
			return "horizontal_suihei_whip"
		"combo_2", "rising_slash", "sword_horiz_diag", "cg_sword_horiz_diag", "sword_rising_uppercut":
			return "rising_gyaku_up_right"
		"combo_3", "spin_slash", "sword_cross_cleave", "cg_sword_cross_cleave", "sword_sakate_spin", "cg_sword_sakate_spin":
			return "cross_scissoring_cleave"
		"combo_4", "counter_strike", "counter_1", "sword_lunge_thrust", "cg_sword_lunge_thrust", "special_pierce":
			return "iaido_draw_thrust"
		"combo_5", "overdrive", "sword_iaido_flurry", "cg_sword_iaido_flurry":
			return "cross_scissoring_cleave"
		"combo_6", "helm_breaker", "ground_slam", "counter_3", "sword_guard_breaker", "cg_sword_guard_breaker", "sword_helm_dive", "sword_execution_sever":
			return "vertical_shomen_split"
	return "horizontal_suihei_whip"


## Sword tenouchi wrist snap, forearm pronation bevel lock, two-handed blend & recoil.
static func compute_sword_slash_biomechanics(progress: float, active_start: float = 0.16, active_end: float = 0.56, slash_dir: String = "horizontal_suihei_whip") -> Dictionary:
	var kinetic := compute_ground_up_kinetic_chain(progress, active_start, active_end, "blade_slash")
	var p := clampf(progress, 0.0, 1.0)
	var a_start := clampf(active_start, 0.08, 0.45)
	var a_end := clampf(active_end, a_start + 0.14, 0.86)

	var pronation_map := {
		"diagonal_kesa_down_left": 0.42,
		"rising_gyaku_up_right": -0.58,
		"horizontal_suihei_whip": 0.78,
		"cross_scissoring_cleave": -0.46,
		"iaido_draw_thrust": 0.24,
		"vertical_shomen_split": 0.08,
		"spinning_vortex_cleave": 0.36,
	}
	var target_pronation: float = float(pronation_map.get(slash_dir, 0.42))

	var wrist_snap := 0.0
	if p < a_start:
		wrist_snap = -0.38 * sin((p / a_start) * PI * 0.5)
	elif p <= a_end:
		var raw_t := (p - a_start) / maxf(0.05, a_end - a_start)
		wrist_snap = -0.38 + 0.92 * (1.0 - pow(1.0 - raw_t, 3.8))
	else:
		var ft_t := (p - a_end) / maxf(0.05, 1.0 - a_end)
		wrist_snap = 0.54 * (1.0 - ft_t * 0.65)

	var forearm_pronation := target_pronation * (0.35 * float(kinetic["anticipation_coil"]) + 0.65 * float(kinetic["distal_extension_snap"]))
	var is_heavy := slash_dir in ["vertical_shomen_split", "spinning_vortex_cleave"]
	var two_hand := 0.96 if slash_dir == "vertical_shomen_split" else (0.88 if slash_dir == "spinning_vortex_cleave" else (((p - 0.72) / 0.28) * 0.65 if (slash_dir == "cross_scissoring_cleave" and p > 0.72) else 0.0))
	var is_rev := false
	var spin_roll := 0.0
	var heavy_recoil := ((1.0 if is_heavy else 0.45) * sin(minf(1.0, (p - a_end) / maxf(0.05, 1.0 - a_end)) * PI)) if p > a_end else 0.0
	var pivot_yaw := maxf(absf(float(kinetic["rear_foot_pivot_yaw_rad"])), absf(float(kinetic["lead_foot_pivot_yaw_rad"])))

	return {
		"wrist_snap_rad": wrist_snap,
		"forearm_pronation_rad": forearm_pronation,
		"two_handed_grip_blend": two_hand,
		"is_reverse_grip": is_rev,
		"spin_counter_roll_rad": spin_roll,
		"heavy_recovery_recoil": heavy_recoil,
		"pivot_torque_yaw_rad": pivot_yaw,
	}


## Phase-aware C2 transition blend rates so combos, parries, weaves & zanshin never pop.
static func compute_pose_blend_rates(mode: String, mode_age: float, transition_age: float, transition_duration: float, kinetic_phase: String, is_spinning: bool) -> Dictionary:
	var has_trans := transition_duration > 0.001 and transition_age < transition_duration
	var blend_t := clampf(transition_age / transition_duration, 0.0, 1.0) if has_trans else 1.0
	var st := smoother_step_01(blend_t)

	if mode == "attack":
		if kinetic_phase == "drive":
			return {"upper": 13.0 + 13.5 * st, "leg": 11.5 + 10.5 * st, "root": 24.0 if is_spinning else (13.0 + 11.5 * st), "com": 12.5 + 10.5 * st}
		if kinetic_phase == "anticipation":
			return {"upper": 8.8 + 7.2 * st, "leg": 8.8 + 6.8 * st, "root": 9.5 + 7.0 * st, "com": 9.5 + 6.5 * st}
		return {"upper": 9.5 + 4.5 * st, "leg": 9.5 + 4.5 * st, "root": 10.5 + 4.5 * st, "com": 10.5 + 4.5 * st}

	if mode == "stop":
		return {"upper": 11.5 + 6.5 * st, "leg": 12.5 + 7.0 * st, "root": 11.5 + 6.5 * st, "com": 12.0 + 6.0 * st}

	if mode == "zanshin":
		return {"upper": 8.5 + 4.5 * st, "leg": 9.0 + 4.5 * st, "root": 9.0 + 5.0 * st, "com": 8.5 + 4.5 * st}

	if mode in ["parry", "dash", "weave", "hit", "guard_break"]:
		return {"upper": 14.5 + 9.5 * st, "leg": 13.5 + 9.0 * st, "root": 14.5 + 9.5 * st, "com": 14.5 + 8.0 * st}

	var early := mode_age < 0.28
	return {
		"upper": (9.5 + 6.0 * st) if early else 15.0,
		"leg": (10.5 + 5.5 * st) if early else 16.5,
		"root": (10.0 + 5.0 * st) if early else 14.5,
		"com": 12.5,
	}


## Localized skeletal hit-reaction anatomy (jaw whiplash, gut crunch, shoulder hook, leg sweep).
static func compute_hit_reaction_anatomy(zone: String, side_sign: int, impact_force: float, progress: float, local_dir_x: float = 0.0, local_dir_z: float = -1.0, is_airborne: bool = false, is_ko: bool = false, skid_speed: float = 0.0) -> Dictionary:
	var p := clampf(progress, 0.0, 1.0)
	var f := clampf(impact_force, 0.25, 1.6)
	var fn := minf(1.25, f)
	var side := -1 if side_sign == 0 else side_sign
	var skid := clampf((skid_speed - 1.8) / 14.0, 0.0, 1.0) if (not is_airborne and not is_ko) else 0.0

	var peak_t := 0.18
	var env := 0.0
	if is_ko:
		env = sin((p / peak_t) * PI * 0.5) if p < peak_t else (0.92 + 0.08 * sin(p * PI))
	elif p < peak_t:
		env = sin((p / peak_t) * PI * 0.5)
	else:
		var rp := (p - peak_t) / (1.0 - peak_t)
		env = pow(maxf(0.0, 1.0 - rp), 1.45) * (1.0 + 0.14 * sin(rp * PI * 2.0))
	env = clampf(env, 0.0, 1.1)

	var stagger_wave := sin(minf(1.0, p * 1.35) * PI)
	var com_dz := local_dir_z if absf(local_dir_z) > 0.15 else -1.0
	var com_dx := local_dir_x

	var head_pitch := 0.0
	var head_yaw := 0.0
	var head_roll := 0.0
	var neck_pitch := 0.0
	var spine_lean := 0.0
	var spine_twist := 0.0
	var spine_roll := 0.0
	var pelvis_yaw := 0.0
	var pelvis_pitch := 0.0
	var l_sh_twist := 0.0
	var r_sh_twist := 0.0
	var arm_flail := 0.0
	var arm_clutch := 0.0
	var stance_drop := 0.04
	var hip_drop := 0.0

	if zone == "jaw_head":
		head_pitch = -(0.46 + 0.16 * fn) * env
		neck_pitch = -(0.34 + 0.12 * fn) * env
		head_yaw = -side * (0.28 + 0.16 * fn) * env
		head_roll = side * 0.24 * env
		spine_lean = -(0.22 + 0.14 * fn) * env
		spine_twist = -side * 0.22 * env
		spine_roll = side * 0.12 * env
		pelvis_yaw = -side * 0.08 * stagger_wave
		pelvis_pitch = -0.06 * env
		arm_flail = minf(1.0, 0.36 * fn * env)
		stance_drop = (0.04 + 0.075 * fn) * stagger_wave
	elif zone == "gut_solar":
		spine_lean = (0.48 + 0.22 * fn) * env
		pelvis_pitch = -(0.16 + 0.08 * fn) * env
		head_pitch = (0.26 + 0.12 * fn) * env
		neck_pitch = (0.22 + 0.10 * fn) * env
		head_yaw = -side * 0.10 * env
		spine_twist = -side * 0.14 * env
		spine_roll = side * 0.08 * env
		l_sh_twist = 0.28 * env
		r_sh_twist = -0.28 * env
		arm_clutch = minf(1.0, 0.96 * env)
		arm_flail = 0.12 * fn * env
		stance_drop = (0.08 + 0.125 * fn) * stagger_wave
		hip_drop = 0.085 * fn * env
	elif zone == "shoulder_hook":
		var tdir := -side
		spine_twist = tdir * (0.46 + 0.18 * fn) * env
		pelvis_yaw = tdir * 0.20 * env
		spine_lean = (-0.10 if com_dz < 0.0 else 0.14) * env
		spine_roll = -tdir * (0.22 + 0.10 * fn) * env
		head_yaw = tdir * (0.48 + 0.16 * fn) * env
		head_roll = -tdir * 0.32 * env
		head_pitch = -0.16 * env
		neck_pitch = -0.10 * env
		if side < 0:
			r_sh_twist = -0.38 * env
			l_sh_twist = 0.24 * env
		else:
			l_sh_twist = 0.38 * env
			r_sh_twist = -0.24 * env
		arm_flail = minf(1.0, 0.45 * fn * env)
		stance_drop = (0.055 + 0.095 * fn) * stagger_wave
	else:
		# legs_sweep
		spine_lean = 0.34 * fn * env
		head_pitch = -0.18 * env
		neck_pitch = -0.12 * env
		spine_roll = side * 0.22 * env
		spine_twist = -side * 0.18 * env
		arm_flail = minf(1.0, 0.65 * fn * env)
		stance_drop = (0.12 + 0.15 * fn) * maxf(stagger_wave, env)
		hip_drop = 0.12 * fn * env

	if skid > 0.02:
		stance_drop += 0.065 * skid * stagger_wave
		hip_drop += 0.045 * skid * stagger_wave

	var force_excess := maxf(0.0, f - 0.85) / 0.75
	var ragdoll := clampf(((0.9 if is_ko else ((0.48 if is_airborne else 0.0) + force_excess * 0.62)) * (minf(1.0, 0.45 + p * 0.75) if is_ko else env)), 0.0, 1.0)
	if ragdoll > 0.05:
		arm_flail = maxf(arm_flail, ragdoll * 0.92)
		arm_clutch *= maxf(0.0, 1.0 - ragdoll * 0.75)
		spine_lean = spine_lean * (1.0 - ragdoll * 0.45) - 0.32 * ragdoll
		head_pitch -= 0.20 * ragdoll

	var com_mag := (0.065 + 0.075 * fn + 0.045 * skid) * stagger_wave
	var step_freq := 1.35 + skid * 2.15
	var stumble_phase := 0.35 if is_ko else sin(minf(1.0, p * 1.15) * PI * step_freq) * maxf(0.35, stagger_wave)
	var step_cycle := cos(minf(1.0, p * 1.4) * PI)
	var lunge_factor := -(0.35 + 0.42 * fn + 0.24 * skid) * stagger_wave * (0.75 + 0.25 * step_cycle)
	var ko_ease := minf(1.0, pow(p * 1.35, 0.85)) if is_ko else 0.0
	var floor_drop := 0.56 * ko_ease if is_ko else 0.0

	return {
		"zone": zone,
		"side_sign": side,
		"envelope": env,
		"head_pitch": head_pitch,
		"head_yaw": head_yaw,
		"head_roll": head_roll,
		"neck_pitch": neck_pitch,
		"spine_lean": spine_lean,
		"spine_twist": spine_twist,
		"spine_roll": spine_roll,
		"pelvis_yaw": pelvis_yaw,
		"pelvis_pitch": pelvis_pitch,
		"l_sh_twist": l_sh_twist,
		"r_sh_twist": r_sh_twist,
		"arm_flail": arm_flail,
		"arm_clutch": arm_clutch,
		"com_shift_x": com_dx * com_mag,
		"com_shift_z": com_dz * com_mag,
		"stance_drop": stance_drop,
		"lunge_factor": lunge_factor,
		"stumble_phase": stumble_phase,
		"skid_intensity": skid,
		"floor_drop": floor_drop,
		"hip_drop": hip_drop,
		"ragdoll": ragdoll,
		"kb_tilt_x": com_dz * (1.18 * ko_ease if is_ko else (0.22 * fn * ragdoll + 0.12 * skid * stagger_wave)),
		"kb_tilt_z": -com_dx * (0.24 * fn * ragdoll + (0.22 * ko_ease if is_ko else 0.0)),
	}


static func classify_strike_zone(pose_style: String) -> String:
	match pose_style:
		"cg_knee", "cg_palm_cannon", "cg_counter_palm", "cg_shockwave", "sword_lunge_thrust":
			return "gut_solar"
		"cg_hook", "sword_draw_cut", "sword_horiz_diag", "sword_cross_cleave", "sword_sakate_spin":
			return "shoulder_hook"
		"cg_ground_slam", "cg_spinkick":
			return "legs_sweep"
	return "jaw_head"


## Fine-grained hand curl, palm splay, corkscrew forearm pronation & wrist dorsiflexion.
static func compute_martial_hand_wrist_detail(mode: String, is_hand_to_hand: bool, pose_style: String, attack_progress: float, active_start: float = 0.18, active_end: float = 0.58, is_sakate: bool = false) -> Dictionary:
	var p := clampf(attack_progress, 0.0, 1.0)
	var a_start := clampf(active_start, 0.06, 0.45)
	var a_end := clampf(active_end, a_start + 0.12, 0.88)

	if not is_hand_to_hand:
		var r_curl := 0.76 if is_sakate else 0.70
		if mode == "parry":
			return {"r_curl": r_curl, "l_curl": 0.24, "r_splay": 0.0, "l_splay": 0.25, "r_pron": 0.0, "l_pron": -0.35, "r_wrist": 0.0, "l_wrist": -0.32}
		return {"r_curl": r_curl, "l_curl": 0.48, "r_splay": 0.0, "l_splay": 0.08, "r_pron": 0.0, "l_pron": 0.0, "r_wrist": 0.0, "l_wrist": 0.0}

	if mode == "parry":
		return {"r_curl": 0.22, "l_curl": 0.96, "r_splay": 0.18, "l_splay": 0.0, "r_pron": -0.58, "l_pron": 0.35, "r_wrist": -0.42, "l_wrist": 0.08}
	if mode in ["guard", "weave", "idle"]:
		return {"r_curl": 0.96, "l_curl": 0.96, "r_splay": 0.0, "l_splay": 0.0, "r_pron": 0.28, "l_pron": -0.28, "r_wrist": 0.08, "l_wrist": 0.08}
	if mode != "attack":
		var open := mode in ["hit", "guard_break"]
		return {"r_curl": 0.22 if open else 0.88, "l_curl": 0.22 if open else 0.88, "r_splay": 0.42 if open else 0.0, "l_splay": 0.42 if open else 0.0, "r_pron": 0.0, "l_pron": 0.0, "r_wrist": 0.0, "l_wrist": 0.0}

	var snap := (0.15 * (p / a_start)) if p < a_start else ((0.15 + 0.85 * (1.0 - pow(1.0 - (p - a_start) / maxf(0.04, a_end - a_start), 3.0))) if p <= a_end else (1.0 - 0.35 * ((p - a_end) / maxf(0.04, 1.0 - a_end))))
	if pose_style in ["cg_palm_cannon", "cg_counter_palm", "cg_shockwave"]:
		var palm_open := minf(1.0, (p - a_start * 0.72) / 0.18) if p >= a_start * 0.72 else 0.0
		var both := pose_style in ["cg_counter_palm", "cg_shockwave"]
		var curl_o := lerpf(0.96, 0.08, palm_open)
		return {"r_curl": curl_o, "l_curl": curl_o if both else 0.98, "r_splay": 0.38 * palm_open, "l_splay": (0.38 * palm_open) if both else 0.0, "r_pron": -0.35 * palm_open, "l_pron": (0.35 * palm_open) if both else 0.0, "r_wrist": -0.68 * palm_open, "l_wrist": (-0.68 * palm_open) if both else 0.0}
	if pose_style in ["cg_jab", "cg_hook", "cg_flurry", "cg_air_flurry"]:
		return {"r_curl": 0.98, "l_curl": 0.98, "r_splay": 0.0, "l_splay": 0.0, "r_pron": 0.72 * snap, "l_pron": -0.72 * snap, "r_wrist": 0.06, "l_wrist": 0.06}
	return {"r_curl": 0.94, "l_curl": 0.94, "r_splay": 0.0, "l_splay": 0.0, "r_pron": 0.18 * snap, "l_pron": -0.18 * snap, "r_wrist": 0.04, "l_wrist": 0.04}
