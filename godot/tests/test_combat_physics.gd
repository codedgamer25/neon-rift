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

		# Start Campaign Metro Arena & verify exploding barrels + drones/mechs
		main_inst.start_sector("neon_city")
		await process_frame
		_assert(main_inst.arena_node.barrels.size() == 5, "Metro Arena spawns 5 interactive exploding barrels")
		_assert(main_inst.enemies.size() == 3, "Metro Arena Wave 1 spawns 3 enemies")

		main_inst.queue_free()

	print("=== Tests complete. Failures: %d ===" % _failures)
	quit(1 if _failures > 0 else 0)
