extends SceneTree

var _failures: int = 0


func _assert(cond: bool, msg: String) -> void:
	if not cond:
		push_error("ASSERT FAILED: " + msg)
		_failures += 1
	else:
		print("  [PASS] " + msg)


func _init() -> void:
	print("=== Neon Rift 3D (Godot 4) Upgraded Combat, Shaders & Physics Suite ===")
	call_deferred("_run_tests")


func _run_tests() -> void:
	var combat_data := root.get_node_or_null("CombatData")
	_assert(combat_data != null, "CombatData autoload present")
	if combat_data != null:
		_assert(combat_data.operatives.size() == 5, "All 5 playable operatives configured")
		var fin: Dictionary = combat_data.compute_rhythmic_hitstop(combat_data.HitstopTier.FINISHER)
		var lit: Dictionary = combat_data.compute_rhythmic_hitstop(combat_data.HitstopTier.LIGHT)
		_assert(fin["freeze"] > lit["freeze"], "Finisher hitstop freeze > Light hitstop freeze")
		_assert(fin["fov"] < lit["fov"], "Finisher zoom FOV punch stronger than Light")

		var warp: Vector3 = combat_data.compute_motion_warp_step(
			Vector3(0.0, 0.0, 6.0),
			Vector3(0.0, 0.0, 0.0),
			2.15,
			8.2,
			0.05
		)
		_assert(warp.z < -0.5, "Motion-warping closes pocket gap smoothly toward locked target")

		var wb: Dictionary = combat_data.resolve_arena_wall_bounce(
			Vector3(14.5, 0.4, 0.0),
			Vector3(20.0, 0.0, 2.0),
			15.0,
			0
		)
		_assert(wb["bounced"] == true, "High-speed knockback triggers arena wall-bounce")
		_assert(wb["vel"].x < 0.0, "Wall-bounce reflects outward X velocity inward")
		_assert(wb["vel"].y >= 4.59, "Wall-bounce pops target upward for air-juggle follow-up")

		var rank_s: String = combat_data.compute_score_rank(5200, 18, 4, 35.0)
		_assert(rank_s == "S", "High combo + parries + fast clear earns S rank")

	var hitstop := root.get_node_or_null("HitstopManager")
	_assert(hitstop != null, "HitstopManager autoload present")
	if hitstop != null and combat_data != null:
		hitstop.trigger_hitstop(combat_data.HitstopTier.PARRY)
		_assert(hitstop.is_frozen == true, "HitstopManager enters frozen state on parry")
		_assert(hitstop.flash_alpha > 0.0, "Parry triggers screen impact flash")
		_assert(Engine.time_scale < 0.1, "Engine.time_scale drops below 0.1 during hitstop")
		hitstop.reset()
		_assert(is_equal_approx(Engine.time_scale, 1.0), "HitstopManager.reset() restores Engine.time_scale = 1.0")

	var main_scene: PackedScene = load("res://scenes/Main.tscn")
	_assert(main_scene != null, "Main.tscn loads cleanly with CyberUI & shaders")
	if main_scene != null:
		var main_inst := main_scene.instantiate()
		root.add_child(main_inst)
		await process_frame
		_assert(main_inst.game_state == "title", "Main starts in 3D Title Showcase mode")
		_assert(main_inst.player != null and main_inst.player.rig != null, "Player rig initialized")

		# Test switching operative live
		main_inst.player.apply_operative("vanguard")
		var bp: Dictionary = main_inst.player.rig.get_blade_points()
		_assert(bp.has("hilt") and bp.has("tip"), "Weapon rig provides 3D world-space hilt & tip markers")

		# Start 1v1 Duel
		main_inst.start_sector("duel_1v1")
		await process_frame
		_assert(main_inst.game_state == "playing", "start_sector('duel_1v1') transitions to playing")
		_assert(main_inst.enemies.size() == 1, "1v1 Duel spawns Kaze-Zero Martial Rival")

		# Test Combat Gods Perfect Parry trigger, deflection animation & rival stun
		main_inst.player.is_guarding = true
		main_inst.player.parry_window_timer = 0.16
		var rival: Node3D = main_inst.enemies[0]
		var parry_res: String = main_inst.player.receive_enemy_hit(18.0, rival.global_position, false)
		_assert(parry_res == "parry", "Tight guard window resolves as Perfect Parry")
		_assert(main_inst.player.parry_anim_timer >= 0.35, "Perfect Parry triggers Combat Gods deflection pose timer")
		_assert(main_inst.player.counter_window_timer > 1.0, "Perfect Parry opens 3-step Counter Chain window")
		rival.on_attack_parried()
		_assert(rival.parried_stun_timer >= 1.4, "Parried rival enters 1.45s Guard-Break punish stun")

		# Test CombatAnatomy mathematical invariants
		var CA := preload("res://scripts/combat_anatomy.gd")
		var rom: Dictionary = CA.enforce_anatomical_joint_constraints({"r_elbow_flex": -0.5, "l_knee_flex": 0.0, "pelvis_yaw": 0.0, "thorax_twist": 1.8})
		_assert(float(rom["r_elbow_flex"]) >= CA.ELBOW_MIN_FLEX_RAD, "ROM clamps elbow against hyperextension")
		_assert(float(rom["l_knee_flex"]) >= CA.KNEE_MIN_FLEX_RAD, "ROM clamps knee against hyperextension")
		_assert(absf(float(rom["thorax_twist"]) - float(rom["pelvis_yaw"])) <= CA.MAX_PELVIS_THORAX_SEP_RAD + 0.001, "ROM enforces pelvis-thorax X-factor ceiling")

		var kc: Dictionary = CA.compute_ground_up_kinetic_chain(0.28, 0.20, 0.58, "hook_whip")
		_assert(float(kc["foot_pivot_drive"]) >= float(kc["hip_rotation_drive"]), "Ground-up chain fires foot pivot ahead of hip")
		_assert(float(kc["hip_rotation_drive"]) >= float(kc["torso_rotation_drive"]), "Ground-up chain fires hip ahead of thorax")
		_assert(float(kc["torso_rotation_drive"]) >= float(kc["distal_extension_snap"]), "Ground-up chain fires thorax ahead of distal limb")

		var hr_jaw: Dictionary = CA.compute_hit_reaction_anatomy("jaw_head", -1, 0.9, 0.18)
		var hr_gut: Dictionary = CA.compute_hit_reaction_anatomy("gut_solar", -1, 0.9, 0.18)
		_assert(float(hr_jaw["head_pitch"]) < -0.3, "Jaw hit snaps head backward (negative pitch)")
		_assert(float(hr_gut["spine_lean"]) > 0.4, "Solar plexus hit crunches torso forward (positive lean)")

		# Test Combat Gods VFX Suite (shaders + hand-authored textures + pre-warmed pools + emitters)
		for sh_path in [
			"res://shaders/blade_trail.gdshader",
			"res://shaders/slash_crescent.gdshader",
			"res://shaders/impact_star.gdshader",
			"res://shaders/shockwave_ring.gdshader",
			"res://shaders/space_cut.gdshader",
			"res://shaders/telegraph_glint.gdshader",
			"res://shaders/speed_chevron.gdshader",
			"res://shaders/lightning_arc.gdshader",
			"res://shaders/comic_shard.gdshader",
			"res://shaders/impact_frame.gdshader",
			"res://shaders/dust_puff.gdshader",
			"res://shaders/spark_streak.gdshader",
			"res://shaders/forest_sunbeam.gdshader",
		]:
			var sh_res := load(sh_path)
			_assert(sh_res is Shader, "Combat Gods shader compiles & loads: " + sh_path.get_file())

		for env_glb in [
			"res://assets/models/environment/forest_cedar_tree.glb",
			"res://assets/models/environment/forest_blossom_tree.glb",
			"res://assets/models/environment/forest_shrine_arch.glb",
			"res://assets/models/environment/forest_stone_lantern.glb",
			"res://assets/models/environment/forest_ruin_pillar.glb",
			"res://assets/models/environment/forest_moss_boulder.glb",
			"res://assets/models/environment/forest_fern_cluster.glb",
		]:
			var env_res := load(env_glb)
			_assert(env_res is PackedScene, "Ancient Forest GLB loads: " + env_glb.get_file())

		for tex_path in [
			"res://assets/vfx/slash_swoosh.png",
			"res://assets/vfx/impact_star.png",
			"res://assets/vfx/shock_ring.png",
			"res://assets/vfx/halo_glint.png",
			"res://assets/vfx/dust_puff.png",
			"res://assets/vfx/spark_streak.png",
			"res://assets/vfx/trail_streak.png",
		]:
			var tex_res := load(tex_path)
			_assert(tex_res is Texture2D, "Hand-authored VFX texture loads: " + tex_path.get_file())

		var vfx_n: Node3D = main_inst.vfx_node
		_assert(vfx_n._slashes[0]["mat"].get_shader_parameter("u_flipbook") is Texture2D, "Slash pool binds u_flipbook Texture2D")
		_assert(vfx_n._impacts[0]["mat"].get_shader_parameter("u_flipbook") is Texture2D, "Impact pool binds u_flipbook Texture2D")
		_assert(vfx_n._rings[0]["mat"].get_shader_parameter("u_flipbook") is Texture2D, "Ring pool binds u_flipbook Texture2D")
		_assert(vfx_n._telegraphs[0]["mat"].get_shader_parameter("u_flipbook") is Texture2D, "Telegraph pool binds u_flipbook Texture2D")
		_assert(vfx_n._blade_channels["player"]["instance"].material_override.get_shader_parameter("u_streak") is Texture2D, "Blade trail binds u_streak Texture2D")
		_assert(vfx_n._spark_mesh.material.get_shader_parameter("u_streak") is Texture2D, "Spark material binds u_streak Texture2D")
		_assert(vfx_n._dust_mesh.material.get_shader_parameter("u_flipbook") is Texture2D, "Dust material binds u_flipbook Texture2D")

		vfx_n.emit_attack_slash(Vector3.ZERO, 0.0, "sword_draw_cut", Color(0.76, 0.33, 1.0), true)
		vfx_n.emit_parry_burst(Vector3(0, 1.15, 0), Vector3.FORWARD, false)
		vfx_n.emit_telegraph_glint(Vector3(0, 1.5, -2.0), false, 1.4, 0.35)
		vfx_n.emit_lightning_arc(Vector3(0, 1.0, 0), Vector3(1.5, 1.5, -1.5), Color(0.22, 0.97, 1.0))
		vfx_n.emit_blade_clash(Vector3(0, 1.2, -1.0), Vector3.FORWARD)
		vfx_n.emit_wall_bounce(Vector3(10, 1.0, 0), Vector3.LEFT)
		vfx_n.emit_dust(Vector3.ZERO, 4)
		vfx_n.spawn_afterimage(Vector3.ZERO, 0.0, Color(0.22, 0.97, 1.0))
		await process_frame
		_assert(vfx_n._slashes.any(func(s): return s["active"]), "3D inked crescent slash pool activates cleanly")
		_assert(vfx_n._impacts.any(func(s): return s["active"]), "4-point comic cross-star impact pool activates cleanly")
		_assert(vfx_n._rings.any(func(s): return s["active"]), "Stencil-segmented shockwave ring pool activates cleanly")
		_assert(vfx_n._cutlines.any(func(s): return s["active"]), "Calligraphic space-cut tear pool activates cleanly")
		_assert(vfx_n._telegraphs.any(func(s): return s["active"]), "Gold/Crimson parry telegraph glint pool activates cleanly")
		_assert(vfx_n._lightning.any(func(s): return s["active"]), "Jagged 3D lightning arc pool activates cleanly")
		_assert(vfx_n._afterimages.any(func(s): return s["active"]), "Vital-View chromatic speed-chevron wake activates cleanly")
		_assert(vfx_n._shards.any(func(s): return s["active"]), "Single-draw-call MultiMesh comic shards activate cleanly")
		_assert(hitstop.impact_frame_alpha > 0.5 and hitstop.speed_lines_alpha > 0.5, "Parry drives sakuga impact-frame and anime speed-lines")

		# Test Combat Gods High-Intensity AI Engine
		var p_rookie: Dictionary = combat_data.ai_profiles["rookie"]
		var p_god: Dictionary = combat_data.ai_profiles["combat_god"]
		_assert(float(p_god["aggression"]) > float(p_rookie["aggression"]) * 1.8, "Combat God AI aggression dramatically exceeds Rookie")
		_assert(int(p_god["max_chain"]) >= 6, "Combat God AI chains up to full 6-hit combos")
		_assert(float(p_god["parry_chance"]) >= 0.90, "Combat God AI has elite reactive parry capability")

		# Reset rival cleanly for deterministic AI state machine checks
		rival.ai_difficulty = "combat_god"
		rival.position = main_inst.player.position + Vector3(0, 0, -2.5)
		rival.parried_stun_timer = 0.0
		rival.parry_punish_immunity_timer = 0.0
		rival.hit_stun_timer = 0.0
		rival.state = rival.State.APPROACH
		rival.parry_cooldown = 0.0
		rival.weave_cooldown = 0.0
		rival.read_confidence = 0.0
		rival.on_player_attack_started(combat_data.sword_combo[0])
		rival.on_player_attack_started(combat_data.sword_combo[0])
		_assert(rival.read_confidence >= 0.85, "Active Combo-Reading spikes read_confidence on repeated player swings")

		# Verify tight Rival Parry Guard opens immediate counter-punish window
		rival.state = rival.State.GUARD
		rival.guard_elapsed = 0.05
		var r_parry: Dictionary = rival.take_hit(combat_data.sword_combo[0], main_inst.player.global_position)
		_assert(r_parry.get("parried", false) == true, "Rival raised guard inside 0.18s window executes Rival Perfect Parry")
		_assert(rival.counter_window_timer > 1.0, "Rival Perfect Parry opens immediate counter-punish window")

		# Verify late Rival Guard can be shattered & disarmed by heavy Guard-Breaker
		rival.state = rival.State.GUARD
		rival.guard_elapsed = 0.25
		rival.guard_meter = 50.0
		rival.armed = true
		var gb_res: Dictionary = rival.take_hit(combat_data.sword_combo[5], main_inst.player.global_position)
		_assert(gb_res.get("hit", false) == true and rival.state == rival.State.STAGGERED, "Heavy Guard-Breaker shatters late Rival Guard into Stagger")
		_assert(rival.armed == false, "Guard-Breaking armed Rival disarms their blade into bare-handed martial arts")

		# Verify Phantom Blink Pierce cross-up teleports behind player and spins 180 deg
		rival.state = rival.State.APPROACH
		rival.energy = 100.0
		rival.special_cooldown = 0.0
		var before_pos: Vector3 = rival.global_position
		var to_p: Vector3 = (main_inst.player.global_position - before_pos)
		to_p.y = 0.0
		rival._execute_phantom_pierce(to_p.normalized(), p_god)
		_assert(rival.global_position.distance_to(before_pos) > 2.0, "Phantom Blink Pierce cross-up warps behind player")
		_assert(rival.state == rival.State.WINDUP, "Phantom Blink Pierce immediately queues follow-up backstab slash")

		# Verify Anti-Stunlock Combo-Breaker triggers on mash (and respects post-parry immunity)
		rival.state = rival.State.RECOVER
		rival.hit_stun_timer = 0.25
		rival.parried_stun_timer = 0.0
		rival.parry_punish_immunity_timer = 0.0
		rival.combo_breaker_cooldown = 0.0
		rival.consecutive_hits_taken = 3
		rival.position = main_inst.player.position + Vector3(0, 0, -2.2)
		var prev_breakers: int = rival.combo_breaker_count
		rival._try_combo_breaker_escape()
		_assert(rival.combo_breaker_count == prev_breakers + 1, "Anti-stunlock Combo-Breaker fires against sustained mashing")

		# Test Awakening State, Massive Rival HP Advantage & Full Mechanics Utilization
		var aw_sh := load("res://shaders/awakening_aura.gdshader")
		_assert(aw_sh is Shader, "Combat Gods shader compiles & loads: awakening_aura.gdshader")
		_assert(rival.max_hp >= main_inst.player.max_hp * 7.0, "Rival max HP (%d) is at least 7x Player max HP (%d)" % [int(rival.max_hp), int(main_inst.player.max_hp)])

		# Player Awakening triggers 12s Godspeed aura & HP/guard surge
		main_inst.player.hp = 80.0
		main_inst.player.trigger_awakening()
		_assert(main_inst.player.is_awakened == true and main_inst.player.awakening_timer >= 11.9, "Player Awakening activates 12s Godspeed state")
		_assert(main_inst.player.hp > 95.0, "Player Awakening grants HP surge")

		# Rival Awakening activates crimson-gold aura + 150 HP second-wind surge
		rival.is_awakened = false
		rival.hp = 400.0
		rival.trigger_awakening()
		_assert(rival.is_awakened == true and rival.phase == 2, "Rival Awakening transitions into Awakened Phase 2")
		_assert(rival.hp >= 549.0, "Rival Awakening grants +150 HP Second-Wind surge")

		# Rival utilizes ALL combat mechanics: Stance Switch, Air Launcher -> Air Juggle -> Slam, Severing Tempest
		rival.armed = true
		rival.weapon_holstered_by_stance = false
		rival.toggle_rival_stance()
		_assert(rival.weapon_holstered_by_stance == true and rival.stance_switch_count >= 1, "Rival dynamically switches into Bare-Handed Martial Fist Stance")
		rival.toggle_rival_stance()
		_assert(rival.weapon_holstered_by_stance == false, "Rival switches cleanly back into Swordplay Stance")

		rival._start_rising_launcher(p_god)
		_assert(rival.current_is_launcher == true and rival.current_launch_up >= 10.0, "Rival executes Tengu Rising Launcher")
		rival._enter_air_juggle()
		_assert(rival.state == rival.State.AIR_JUGGLE and rival.velocity.y > 8.0, "Rival leaps into Mid-Air Juggle combo state")

		rival.energy = 100.0
		rival.special_cooldown = 0.0
		rival._start_severing_tempest(p_god)
		_assert(rival.current_is_tempest == true and rival.tempest_waves_left == 3, "Awakened Rival unleashes 3-wave Severing Tempest Ultimate")

		# Player reacts to Rival's Air Launcher & Awakened Disarm strike
		main_inst.player.is_guarding = false
		main_inst.player.weave_timer = 0.0
		main_inst.player.dash_timer = 0.0
		main_inst.player.armed = true
		main_inst.player.combat_style = combat_data.CombatStyle.WEAPON
		main_inst.player.receive_enemy_hit(14.0, rival.global_position, true, 16.0, 11.4, true)
		_assert(main_inst.player.velocity.y >= 11.0, "Rival Rising Launcher launches Player skyward")
		_assert(main_inst.player.armed == false, "Awakened Rival disarming finisher can disarm Player blade")

		# Test v2.8.0 Engine Upgrade, Genshin Model/VFX Systems & Expanded Gameplay Mechanics
		_assert(Engine.physics_ticks_per_second == 120, "120Hz Combat Physics Engine active")
		var anime_sh := load("res://shaders/anime_character.gdshader")
		_assert(anime_sh is Shader, "Genshin anime cel shader compiles & loads: anime_character.gdshader")
		_assert(main_inst.player.rig._anime_mats.size() > 0, "Player character rig applies Genshin cel shader palette materials")
		_assert(combat_data.sectors.has("boss_rush") and combat_data.sectors["boss_rush"]["waves"].size() == 4, "6th Mode RIFT GAUNTLET 4-wave Boss Rush configured")
		var all_passives := true
		for opk in combat_data.operatives.keys():
			if not combat_data.operatives[opk].has("passive_name"):
				all_passives = false
		_assert(all_passives, "All 5 Operatives configure unique Signature Passives")

		_assert(combat_data.compute_style_rank(980.0) == "SSS", "980 style momentum points achieve SSS rank")
		var s_b: Dictionary = combat_data.compute_style_bonuses(980.0)
		_assert(float(s_b["speed_mul"]) > 1.12 and float(s_b["energy_mul"]) >= 1.35, "SSS Style Rank scales movement speed & energy generation")

		var sep_push: Vector3 = combat_data.compute_actor_separation_push(Vector3(0.2, 0.0, 0.0), Vector3(-0.2, 0.0, 0.0), 1.14)
		var sep_air: Vector3 = combat_data.compute_actor_separation_push(Vector3(0.0, 2.5, 0.0), Vector3(0.0, 0.0, 0.0), 1.14)
		_assert(sep_push.length() > 0.70 and sep_air == Vector3.ZERO, "Anti-clip separation pushes overlapping grounded models apart while ignoring airborne")

		var hit_l: int = combat_data.compute_directional_hit_side(Vector3(0.0, 0.0, 2.0), Vector3.ZERO, 0.0, -1)
		var hit_r: int = combat_data.compute_directional_hit_side(Vector3(1.5, 0.0, 0.0), Vector3.ZERO, 0.0, 0)
		_assert(hit_l == -1 and hit_r == 1, "Directional hit-side resolves both slash_side and attacker relative geometry")

		hitstop.reset()
		main_inst.player.rig.trigger_local_hitlag(0.052, Vector3.RIGHT, 0.025)
		_assert(main_inst.player.rig.local_hitlag_timer > 0.04 and is_equal_approx(Engine.time_scale, 1.0), "Local hitlag freezes fighter rig smoothly without stalling global Engine.time_scale")
		main_inst.player.rig.local_hitlag_timer = 0.0

		# Start Campaign Metro Arena & verify exploding barrels + drones/mechs
		main_inst.start_sector("neon_city")
		await process_frame
		_assert(main_inst.arena_node.barrels.size() == 5, "Metro Arena spawns 5 interactive exploding barrels")
		_assert(main_inst.enemies.size() == 3, "Metro Arena Wave 1 spawns 3 enemies")

		# Test Mid-Combo Flash Stance Swap, Rift Evade Reflex Slow-Mo & Rift Execution Finisher
		main_inst.player.armed = true
		main_inst.player.combat_style = combat_data.CombatStyle.WEAPON
		main_inst.player._execute_attack("light")
		main_inst.player.attack_timer = 0.12
		main_inst.player.stance_cancel_cd = 0.0
		main_inst.player._execute_attack("stance_flash")
		_assert(main_inst.player.last_move_name == "FLASH STANCE SWAP" and main_inst.player.style_points > 60.0, "Mid-combo Flash Stance Swap executes cleanly & awards style points")

		main_inst.player.dash_timer = main_inst.player.DASH_DURATION
		main_inst.player._evade_rewarded_this_dash = false
		var evade_res: String = main_inst.player.receive_enemy_hit(18.0, Vector3(0.0, 0.0, -1.0), false)
		_assert(evade_res == "evaded" and main_inst.player.counter_window_timer > 1.0 and Engine.time_scale < 0.6, "Just-Frame Dash Evade triggers Rift Reflex Slow-Mo & counter window")
		hitstop.reset()
		_assert(is_equal_approx(Engine.time_scale, 1.0), "HitstopManager.reset() cleanly exits Rift Reflex Slow-Mo")

		var tgt_e: Node3D = main_inst.enemies[0]
		main_inst.player.position = Vector3(tgt_e.position.x, 0.0, tgt_e.position.z + 2.2)
		main_inst.player.velocity = Vector3.DOWN * 2.0
		await physics_frame
		await physics_frame
		main_inst.player.locked_target = tgt_e
		tgt_e.state = tgt_e.State.STAGGERED
		main_inst.player._execute_attack("heavy")
		_assert(main_inst.player.last_move_name == "RIFT EXECUTION", "Heavy input near Staggered foe triggers RIFT EXECUTION finisher")

		# Grounded Non-Spinning Sword Combo Invariant (combo_1..combo_6 stay forward-facing without 360 spin)
		main_inst.player.apply_operative("raikiri")
		main_inst.player.armed = true
		main_inst.player.combat_style = combat_data.CombatStyle.WEAPON
		main_inst.player.rig.update_combat_pose({"delta": 0.06, "mode": "idle", "is_hand_to_hand": false, "stance": "raikiri"})
		main_inst.player.rig._process(0.06)
		for move in combat_data.sword_combo:
			var max_abs_yaw := 0.0
			var max_grip_flip := 0.0
			var dur_s := maxf(0.1, float(move["duration"]))
			for prog in [0.0, 0.25, 0.50, 0.75, 1.0]:
				for _step in range(3):
					main_inst.player.rig.update_combat_pose({
						"delta": 0.04,
						"mode": "attack",
						"is_hand_to_hand": false,
						"stance": "raikiri",
						"attack_id": str(move["id"]),
						"pose_style": str(move["pose"]),
						"attack_progress": prog,
						"active_start_frac": float(move["active_start"]) / dur_s,
						"active_end_frac": float(move["active_end"]) / dur_s,
					})
					main_inst.player.rig._process(0.04)
					max_abs_yaw = maxf(max_abs_yaw, absf(main_inst.player.rig.visual_pivot.rotation.y))
					max_grip_flip = maxf(max_grip_flip, absf(main_inst.player.rig._smoothed_grip_flip))
			_assert(max_abs_yaw > 0.10 and max_abs_yaw < 0.85, "Sword %s stays grounded facing opponent without spinning (max_yaw=%.2f)" % [str(move["id"]), max_abs_yaw])
			_assert(max_grip_flip < 0.1, "Sword %s maintains true forward katana grip" % str(move["id"]))

		# v2.9.0 Wuthering Waves Movement, Cancel & Model Interaction Tests
		var glide_start: float = main_inst.player.compute_dash_glide_speed(main_inst.player.DASH_DURATION)
		var glide_end: float = main_inst.player.compute_dash_glide_speed(0.02)
		_assert(glide_start > 19.0 and glide_end < 9.0, "Impulse-Glide Dodge decelerates smoothly from burst (%.1f) to stride (%.1f)" % [glide_start, glide_end])

		main_inst.player.dash_timer = 0.0
		main_inst.player.weave_timer = 0.0
		main_inst.player.guard_broken = false
		main_inst.player.stagger_timer = 0.0
		main_inst.player.hit_react_timer = 0.0
		main_inst.player._execute_attack("light")
		var parry_cancel_ok: bool = main_inst.player.trigger_parry_guard()
		_assert(parry_cancel_ok and main_inst.player.active_attack.is_empty() and main_inst.player.is_guarding and main_inst.player.parry_window_timer > 0.15, "Instant [L] Parry Guard cancels active swing into tight parry window")
		main_inst.player.is_guarding = false
		main_inst.player.parry_window_timer = 0.0

		tgt_e.is_dummy = false
		tgt_e.is_drone = false
		tgt_e.current_unblockable = false
		tgt_e.state = tgt_e.State.WINDUP
		tgt_e.windup_duration = 0.30
		tgt_e.state_timer = 0.12
		tgt_e.daze = 80.0
		_assert(tgt_e.is_in_counter_parry_window(), "Enemy inside late parryable windup enters Counter-Parry window")
		tgt_e.on_blade_clashed(Vector3.FORWARD)
		_assert(tgt_e.state == tgt_e.State.STAGGERED and tgt_e.daze == 0.0, "Active-Attack Counter-Parry shreds Vibration/Daze & triggers Vibration Break stagger")

		main_inst.player.rig.update_combat_pose({"delta": 0.08, "mode": "run", "move_speed_ratio": 1.0, "turn_lean": 0.28})
		main_inst.player.rig._process(0.08)
		main_inst.player.rig.update_combat_pose({"delta": 0.08, "mode": "run", "move_speed_ratio": 1.0, "turn_lean": 0.28})
		main_inst.player.rig._process(0.08)
		_assert(absf(main_inst.player.rig.visual_pivot.rotation.z) > 0.04, "Centripetal Turn-Banking rolls torso smoothly into turns (roll_z=%.3f)" % main_inst.player.rig.visual_pivot.rotation.z)
		main_inst.player.rig.update_combat_pose({"delta": 0.06, "mode": "stop", "sub_progress": 0.45})
		main_inst.player.rig._process(0.06)
		_assert(absf(main_inst.player.rig.visual_pivot.rotation.y) < 0.7, "Momentum Stop-Plant settles upright without spinning")

		main_inst.player.dash_timer = main_inst.player.DASH_DURATION
		main_inst.player._evade_rewarded_this_dash = false
		main_inst.player.receive_enemy_hit(18.0, Vector3(0.0, 0.0, -1.0), false)
		hitstop.reset()
		main_inst.player._execute_attack("light")
		_assert(main_inst.player.last_move_name == "SHUNSHIN DODGE COUNTER" and main_inst.player.combo_step == 2, "Just-Frame Evade -> Light triggers SHUNSHIN DODGE COUNTER & chains into Hit 3")

		# v3.0.0 Blender + Trimesh Anime Character Models, Rigging & Shaders Verification
		for sh_p in [
			"res://shaders/anime_outline.gdshader",
			"res://shaders/anime_character_ds.gdshader",
			"res://shaders/anime_character_alpha.gdshader",
		]:
			var sh_c := load(sh_p)
			_assert(sh_c is Shader, "v3.0.0 character shader compiles & loads: " + sh_p.get_file())

		for c_glb in [
			"res://assets/models/actors/char_raikiri.glb",
			"res://assets/models/actors/char_kaze_rival.glb",
			"res://assets/models/actors/char_shibu.glb",
			"res://assets/models/actors/char_vanguard.glb",
			"res://assets/models/actors/char_fumiriya.glb",
			"res://assets/models/actors/char_kensei_mech.glb",
			"res://assets/models/actors/char_spirit_drone.glb",
		]:
			var c_res := load(c_glb)
			_assert(c_res is PackedScene, "v3.0.0 bespoke character GLB loads: " + c_glb.get_file())

		var req_bones := ["hips", "spine", "head", "r_hand", "l_hand", "l_up_leg", "r_up_leg"]
		var raikiri_ok := true
		for bk in req_bones:
			if not main_inst.player.rig._bones.has(bk):
				raikiri_ok = false
		_assert(raikiri_ok and main_inst.player.rig._face_mesh != null, "Raikiri-01 rig maps core bones & caches Face blendshapes")

		main_inst.start_sector("duel_1v1")
		await process_frame
		var rival_v3: Node3D = main_inst.enemies[0]
		var rival_ok := true
		for bk in req_bones:
			if not rival_v3.rig._bones.has(bk):
				rival_ok = false
		_assert(rival_ok and rival_v3.rig._face_mesh != null, "Kaze-Zero rival rig maps core bones & caches Face blendshapes")

		main_inst.player.apply_operative("shibu")
		_assert(main_inst.player.rig._spring_bones.size() > 0, "Shibu-X rig captures J_Sec_* spring bones (%d)" % main_inst.player.rig._spring_bones.size())

		main_inst.player.apply_operative("raikiri")
		var sk_run: Skeleton3D = main_inst.player.rig.skeleton
		var l_hip_i: int = int(main_inst.player.rig._bones["l_up_leg"])
		var r_hip_i: int = int(main_inst.player.rig._bones["r_up_leg"])
		var l_knee_i: int = int(main_inst.player.rig._bones["l_leg"])
		var r_knee_i: int = int(main_inst.player.rig._bones["r_leg"])
		var init_l_hip: Quaternion = sk_run.get_bone_pose_rotation(l_hip_i)
		var max_leg_delta := 0.0
		var legs_finite := true
		for _rf in range(10):
			main_inst.player.rig.update_combat_pose({"delta": 0.04, "mode": "run", "move_speed_ratio": 1.0, "is_hand_to_hand": false, "stance": "iaido"})
			main_inst.player.rig._process(0.04)
			for bi_chk in [l_hip_i, r_hip_i, l_knee_i, r_knee_i]:
				var q_chk := sk_run.get_bone_pose_rotation(bi_chk)
				if not (is_finite(q_chk.x) and is_finite(q_chk.y) and is_finite(q_chk.z) and is_finite(q_chk.w) and absf(q_chk.length() - 1.0) < 0.05):
					legs_finite = false
			max_leg_delta = maxf(max_leg_delta, init_l_hip.angle_to(sk_run.get_bone_pose_rotation(l_hip_i)))
		_assert(legs_finite and max_leg_delta > 0.15, "10-frame procedural sprint stride moves thighs/knees smoothly & stably (max_angle=%.2f)" % max_leg_delta)

		# v3.1.0 Anatomical Rigging, Palm Socket, Humeral Pole, Foot Grounding & Heavy Branching Tests
		var r_rig: Node3D = main_inst.player.rig
		_assert(r_rig.weapon_pivot != null and r_rig.weapon_pivot.position.length() > 0.03, "Raikiri-01 weapon pivot seated inside palm hollow (offset=%.3fm)" % r_rig.weapon_pivot.position.length())

		var sk_p: Skeleton3D = r_rig.skeleton
		sk_p.reset_bone_poses()
		var sk_xf_t: Transform3D = r_rig._sk_to_root()
		var r_up_i: int = int(r_rig._bones["r_upper_arm"])
		var test_up := Vector3(-0.36, -0.68, 0.64).normalized()
		var test_fore := Vector3(0.45, 0.35, 0.82).normalized()
		r_rig._orient_segment_in_root(sk_xf_t, "r_upper_arm", "r_upper_arm", "r_forearm", test_up, 1.0)
		var q_before_pole: Quaternion = sk_p.get_bone_pose_rotation(r_up_i)
		r_rig._align_humeral_pole_in_root(sk_xf_t, "r_upper_arm", "r_forearm", "r_hand", test_up, test_fore, Vector3(-0.65, -0.7, -0.25).normalized(), 0.85)
		var pole_twist: float = q_before_pole.angle_to(sk_p.get_bone_pose_rotation(r_up_i))
		_assert(pole_twist > 0.02, "Straight T-pose humerus receives axial elbow-pole alignment twist (%.3f rad)" % pole_twist)

		for combo_idx in [3, 5]:
			var mv: Dictionary = combat_data.sword_combo[combo_idx]
			for _f in range(12):
				r_rig.update_combat_pose({
					"delta": 0.04, "mode": "attack", "is_hand_to_hand": false, "stance": "iaido",
					"attack_id": str(mv["id"]), "pose_style": str(mv["pose"]),
					"attack_progress": 0.55, "active_start_frac": 0.2, "active_end_frac": 0.6,
				})
				r_rig._process(0.04)
			var sk_post_t: Transform3D = r_rig._sk_to_root()
			var min_fy := INF
			for fk in ["l_foot", "r_foot", "l_toe", "r_toe"]:
				if r_rig._bones.has(fk):
					min_fy = minf(min_fy, r_rig._bone_pos_in_root(sk_post_t, int(r_rig._bones[fk])).y)
			var foot_err: float = absf(min_fy - float(r_rig._rest_foot_min_y))
			_assert(foot_err <= 0.08, "Foot grounding keeps %s lowest foot within +/-0.08m of ground (err=%.3fm)" % [str(mv["id"]), foot_err])

		# Context-sensitive Heavy branching: step 1 -> launcher, step 3 -> combo_heavy_finisher, staggered -> execution
		main_inst.player.locked_target = null
		main_inst.player.position = Vector3.ZERO
		main_inst.player.velocity = Vector3.DOWN * 2.0
		await physics_frame
		await physics_frame
		main_inst.player.armed = true
		main_inst.player.combat_style = combat_data.CombatStyle.WEAPON
		main_inst.player.combo_step = 1
		main_inst.player._execute_attack("heavy")
		_assert(main_inst.player.last_move_name == "TENGU RISING LAUNCH", "Heavy after combo step 1 branches to TENGU RISING LAUNCH")
		main_inst.player.combo_step = 3
		main_inst.player._execute_attack("heavy")
		_assert(main_inst.player.last_move_name == "GALE REND FINISHER", "Heavy after combo step 3 branches to GALE REND FINISHER")

		main_inst.queue_free()

	print("=== Tests complete. Failures: %d ===" % _failures)
	quit(1 if _failures > 0 else 0)
