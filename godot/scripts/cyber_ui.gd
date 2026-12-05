extends CanvasLayer

signal sector_selected(sector_id: String)
signal operative_selected(op_id: String)
signal difficulty_selected(diff_id: String)
signal start_requested
signal resume_requested
signal restart_requested
signal return_title_requested
signal toggle_stance_requested
signal quit_requested

var flash_rect: ColorRect
var popup_layer: Control
var reticle_box: Panel

# Title UI
var title_root: Control
var sector_buttons: Dictionary = {}
var op_buttons: Dictionary = {}
var diff_buttons: Dictionary = {}
var op_passive_lbl: Label
var deploy_btn: Button

# In-Game HUD
var hud_root: Control
var op_name_lbl: Label
var hp_val_lbl: Label
var hp_trail_bar: ColorRect
var hp_fill_bar: ColorRect
var energy_lbl: Label
var energy_fill_bar: ColorRect
var guard_lbl: Label
var guard_fill_bar: ColorRect
var daze_fill_bar: ColorRect
var status_lbl: Label
var stance_btn: Button

var target_panel: PanelContainer
var target_name_lbl: Label
var target_hp_lbl: Label
var target_hp_fill: ColorRect
var target_daze_fill: ColorRect
var announce_panel: PanelContainer
var announce_lbl: Label

var score_title_lbl: Label
var score_val_lbl: Label
var sector_tag_lbl: Label

var combo_panel: PanelContainer
var style_rank_lbl: Label
var style_fill_bar: ColorRect
var combo_num_lbl: Label
var combo_move_lbl: Label

# Modal (Pause / Victory / Defeat)
var modal_root: ColorRect
var modal_title_lbl: Label
var modal_sub_lbl: Label
var modal_stats_lbl: Label
var modal_rank_lbl: Label
var modal_resume_btn: Button
var modal_next_btn: Button
var modal_restart_btn: Button

var _hp_trail_pct: float = 1.0
var _hp_target_pct: float = 1.0
var _popups: Array[Dictionary] = []
var _announce_timer: float = 0.0
var _next_sector_id: String = ""


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_build_layers()


func _make_panel_style(bg: Color, border: Color, border_w: int = 1) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(border_w)
	s.corner_radius_top_left = 2
	s.corner_radius_bottom_right = 8
	s.content_margin_left = 12
	s.content_margin_right = 12
	s.content_margin_top = 8
	s.content_margin_bottom = 8
	return s


func _make_btn(text: String, accent: Color = Color(0.13, 0.90, 1.0)) -> Button:
	var b := Button.new()
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	b.add_theme_font_size_override("font_size", 13)
	b.add_theme_color_override("font_color", Color(0.92, 0.96, 1.0))
	b.add_theme_stylebox_override("normal", _make_panel_style(Color(0.05, 0.08, 0.15, 0.92), Color(accent.r, accent.g, accent.b, 0.45), 1))
	b.add_theme_stylebox_override("hover", _make_panel_style(Color(0.09, 0.16, 0.28, 0.96), accent, 2))
	b.add_theme_stylebox_override("pressed", _make_panel_style(Color(0.14, 0.24, 0.40, 1.0), Color.WHITE, 2))
	return b


func _build_layers() -> void:
	# 1. Screen Impact Flash, Anime Radial Speed-Lines & Sakuga Impact-Frame Overlay
	flash_rect = ColorRect.new()
	flash_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	flash_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	flash_rect.color = Color(1, 1, 1, 1)
	var impact_mat := ShaderMaterial.new()
	impact_mat.shader = load("res://shaders/impact_frame.gdshader")
	flash_rect.material = impact_mat
	flash_rect.visible = false
	add_child(flash_rect)

	# 2. 3D Projected Reticle & Floating Popups
	popup_layer = Control.new()
	popup_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	popup_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(popup_layer)

	reticle_box = Panel.new()
	reticle_box.size = Vector2(22, 22)
	reticle_box.pivot_offset = Vector2(11, 11)
	reticle_box.rotation_degrees = 45.0
	reticle_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var rs := StyleBoxFlat.new()
	rs.bg_color = Color(0, 0, 0, 0)
	rs.border_color = Color(0.13, 0.92, 1.0, 0.95)
	rs.set_border_width_all(2)
	reticle_box.add_theme_stylebox_override("panel", rs)
	reticle_box.visible = false
	popup_layer.add_child(reticle_box)

	_build_hud()
	_build_title()
	_build_modal()


func _build_title() -> void:
	title_root = Control.new()
	title_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(title_root)

	var scrim := ColorRect.new()
	scrim.color = Color(0.02, 0.03, 0.08, 0.80)
	scrim.position = Vector2(0, 0)
	scrim.size = Vector2(510, 900)
	scrim.set_anchors_preset(Control.PRESET_LEFT_WIDE)
	scrim.custom_minimum_size = Vector2(480, 0)
	title_root.add_child(scrim)

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 34)
	margin.add_theme_constant_override("margin_top", 28)
	margin.add_theme_constant_override("margin_right", 34)
	margin.add_theme_constant_override("margin_bottom", 22)
	title_root.add_child(margin)

	var outer_v := VBoxContainer.new()
	outer_v.alignment = BoxContainer.ALIGNMENT_BEGIN
	outer_v.add_theme_constant_override("separation", 14)
	margin.add_child(outer_v)

	var left_col := VBoxContainer.new()
	left_col.custom_minimum_size = Vector2(420, 0)
	left_col.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	left_col.add_theme_constant_override("separation", 12)
	outer_v.add_child(left_col)

	var crest := Label.new()
	crest.text = "NEON RIFT 3D"
	crest.add_theme_font_size_override("font_size", 42)
	crest.add_theme_color_override("font_color", Color(0.96, 0.98, 1.0))
	left_col.add_child(crest)

	var sub := Label.new()
	sub.text = "GODOT 4 · 120HZ COMBAT ENGINE · SWORDPLAY & MARTIAL ARTS"
	sub.add_theme_font_size_override("font_size", 12)
	sub.add_theme_color_override("font_color", Color(0.15, 0.92, 1.0))
	left_col.add_child(sub)

	# Sector / Mode Selection
	var sec_hdr := Label.new()
	sec_hdr.text = "COMBAT ARENA / MODE"
	sec_hdr.add_theme_font_size_override("font_size", 12)
	sec_hdr.add_theme_color_override("font_color", Color(0.68, 0.76, 0.88))
	left_col.add_child(sec_hdr)

	var sec_grid := GridContainer.new()
	sec_grid.columns = 3
	sec_grid.add_theme_constant_override("h_separation", 6)
	sec_grid.add_theme_constant_override("v_separation", 6)
	left_col.add_child(sec_grid)

	var sec_order := [
		["duel_1v1", "1V1 DUEL", Color(1.0, 0.22, 0.48)],
		["neon_city", "METRO ARENA", Color(0.13, 0.90, 1.0)],
		["reactor", "REACTOR CORE", Color(1.0, 0.48, 0.16)],
		["sky_tower", "APEX TOWER", Color(0.79, 0.36, 1.0)],
		["boss_rush", "RIFT GAUNTLET", Color(1.0, 0.76, 0.22)],
		["dojo", "TRAINING DOJO", Color(0.22, 0.97, 0.70)],
	]
	for item in sec_order:
		var sid: String = item[0]
		var b := _make_btn(item[1], item[2])
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.pressed.connect(func(): sector_selected.emit(sid))
		sec_grid.add_child(b)
		sector_buttons[sid] = b

	# Operative Loadout Selection
	var op_hdr := Label.new()
	op_hdr.text = "★5 OPERATIVE & WEAPON RIG"
	op_hdr.add_theme_font_size_override("font_size", 12)
	op_hdr.add_theme_color_override("font_color", Color(0.68, 0.76, 0.88))
	left_col.add_child(op_hdr)

	var op_grid := GridContainer.new()
	op_grid.columns = 3
	op_grid.add_theme_constant_override("h_separation", 6)
	op_grid.add_theme_constant_override("v_separation", 6)
	left_col.add_child(op_grid)

	for op_key in ["raikiri", "shibu", "vanguard", "seraph", "automaton"]:
		var cfg: Dictionary = CombatData.operatives[op_key]
		var b := _make_btn(cfg["name"], cfg["accent"])
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.pressed.connect(func(): operative_selected.emit(op_key))
		op_grid.add_child(b)
		op_buttons[op_key] = b

	op_passive_lbl = Label.new()
	op_passive_lbl.text = "★ ELECTRO RESONANCE — +30% Energy Gain & Chain Lightning Arcs on Finishers/Counters"
	op_passive_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	op_passive_lbl.add_theme_font_size_override("font_size", 11)
	op_passive_lbl.add_theme_color_override("font_color", Color(0.76, 0.88, 1.0))
	left_col.add_child(op_passive_lbl)

	# AI Difficulty Selection
	var ai_hdr := Label.new()
	ai_hdr.text = "OPPONENT AI DIFFICULTY"
	ai_hdr.add_theme_font_size_override("font_size", 12)
	ai_hdr.add_theme_color_override("font_color", Color(0.68, 0.76, 0.88))
	left_col.add_child(ai_hdr)

	var ai_grid := GridContainer.new()
	ai_grid.columns = 4
	ai_grid.add_theme_constant_override("h_separation", 6)
	left_col.add_child(ai_grid)

	for d_key in ["rookie", "challenger", "master", "combat_god"]:
		var prof: Dictionary = CombatData.ai_profiles[d_key]
		var b := _make_btn(prof["label"], Color(1.0, 0.86, 0.25))
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.pressed.connect(func(): difficulty_selected.emit(d_key))
		ai_grid.add_child(b)
		diff_buttons[d_key] = b

	# Primary Deploy CTA + Utility Row
	deploy_btn = _make_btn("DEPLOY TO ARENA", Color(0.15, 0.95, 1.0))
	deploy_btn.custom_minimum_size = Vector2(0, 48)
	deploy_btn.add_theme_font_size_override("font_size", 17)
	deploy_btn.pressed.connect(func(): start_requested.emit())
	left_col.add_child(deploy_btn)

	var util_row := HBoxContainer.new()
	util_row.add_theme_constant_override("separation", 8)
	left_col.add_child(util_row)

	var fs_btn := _make_btn("FULLSCREEN", Color(0.55, 0.72, 0.95))
	fs_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	fs_btn.pressed.connect(_toggle_fullscreen)
	util_row.add_child(fs_btn)

	var gfx_btn := _make_btn("GFX: " + GraphicsSettings.preset_label() + " [F3]", Color(0.45, 1.0, 0.70))
	gfx_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	gfx_btn.tooltip_text = "Graphics quality (auto-detected for: %s). F2 = FPS telemetry, F4 = V-Sync." % GraphicsSettings.detected_gpu
	gfx_btn.pressed.connect(func(): GraphicsSettings.cycle_preset())
	GraphicsSettings.preset_changed.connect(func(_p): gfx_btn.text = "GFX: " + GraphicsSettings.preset_label() + " [F3]")
	util_row.add_child(gfx_btn)

	var quit_btn := _make_btn("QUIT", Color(1.0, 0.35, 0.45))
	quit_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	quit_btn.pressed.connect(func(): quit_requested.emit())
	util_row.add_child(quit_btn)

	var engine_row := HBoxContainer.new()
	engine_row.add_theme_constant_override("separation", 8)
	left_col.add_child(engine_row)

	var pace_btn := _make_btn("PACE: " + HitstopManager.pace_label() + " [F6]", Color(1.0, 0.80, 0.28))
	pace_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pace_btn.pressed.connect(func(): HitstopManager.cycle_pace())
	HitstopManager.pace_changed.connect(func(lbl): pace_btn.text = "PACE: " + lbl + " [F6]")
	engine_row.add_child(pace_btn)

	var fps_btn := _make_btn("FPS: " + GraphicsSettings.fps_cap_label() + " [F7]", Color(0.28, 0.94, 1.0))
	fps_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	fps_btn.pressed.connect(func(): GraphicsSettings.cycle_fps_cap())
	GraphicsSettings.fps_cap_changed.connect(func(lbl): fps_btn.text = "FPS: " + lbl + " [F7]")
	engine_row.add_child(fps_btn)

	var spacer := Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	outer_v.add_child(spacer)

	var controls_hint := Label.new()
	controls_hint.text = "WASD Move · Space Jump · Shift Dash · E Slip · L Parry · J Combo · K Heavy/Execute · C Swap · F2 HUD · F3 GFX · F6 Pace · F7 FPS"
	controls_hint.add_theme_font_size_override("font_size", 12)
	controls_hint.add_theme_color_override("font_color", Color(0.76, 0.84, 0.94))
	outer_v.add_child(controls_hint)


func _build_hud() -> void:
	hud_root = Control.new()
	hud_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_root.visible = false
	add_child(hud_root)

	# Top-Left Player Vitals Panel
	var tl_panel := PanelContainer.new()
	tl_panel.position = Vector2(22, 18)
	tl_panel.custom_minimum_size = Vector2(290, 0)
	tl_panel.add_theme_stylebox_override("panel", _make_panel_style(Color(0.03, 0.05, 0.10, 0.86), Color(1, 1, 1, 0.16), 1))
	hud_root.add_child(tl_panel)

	var tl_v := VBoxContainer.new()
	tl_v.add_theme_constant_override("separation", 5)
	tl_panel.add_child(tl_v)

	var hp_hdr := HBoxContainer.new()
	tl_v.add_child(hp_hdr)
	op_name_lbl = Label.new()
	op_name_lbl.text = "RAIKIRI-01"
	op_name_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	op_name_lbl.add_theme_font_size_override("font_size", 14)
	hp_hdr.add_child(op_name_lbl)

	hp_val_lbl = Label.new()
	hp_val_lbl.text = "120 / 120"
	hp_val_lbl.add_theme_font_size_override("font_size", 13)
	hp_hdr.add_child(hp_val_lbl)

	# HP Track with delayed white damage trail
	var hp_bg := ColorRect.new()
	hp_bg.custom_minimum_size = Vector2(264, 10)
	hp_bg.color = Color(0.10, 0.13, 0.20)
	tl_v.add_child(hp_bg)

	hp_trail_bar = ColorRect.new()
	hp_trail_bar.size = Vector2(264, 10)
	hp_trail_bar.color = Color(1.0, 0.95, 0.95, 0.85)
	hp_bg.add_child(hp_trail_bar)

	hp_fill_bar = ColorRect.new()
	hp_fill_bar.size = Vector2(264, 10)
	hp_fill_bar.color = Color(0.22, 0.78, 0.98)
	hp_bg.add_child(hp_fill_bar)

	# Combat Energy Meter
	energy_lbl = Label.new()
	energy_lbl.text = "COMBAT METER · 45%"
	energy_lbl.add_theme_font_size_override("font_size", 11)
	energy_lbl.add_theme_color_override("font_color", Color(0.72, 0.82, 0.94))
	tl_v.add_child(energy_lbl)

	var en_bg := ColorRect.new()
	en_bg.custom_minimum_size = Vector2(264, 7)
	en_bg.color = Color(0.10, 0.13, 0.20)
	tl_v.add_child(en_bg)

	energy_fill_bar = ColorRect.new()
	energy_fill_bar.size = Vector2(118, 7)
	energy_fill_bar.color = Color(0.22, 0.85, 1.0)
	en_bg.add_child(energy_fill_bar)

	# Guard & Daze Bars
	guard_lbl = Label.new()
	guard_lbl.text = "GUARD INTEGRITY · 100%"
	guard_lbl.add_theme_font_size_override("font_size", 10)
	guard_lbl.add_theme_color_override("font_color", Color(0.68, 0.76, 0.86))
	tl_v.add_child(guard_lbl)

	var gd_bg := ColorRect.new()
	gd_bg.custom_minimum_size = Vector2(264, 5)
	gd_bg.color = Color(0.10, 0.13, 0.20)
	tl_v.add_child(gd_bg)

	guard_fill_bar = ColorRect.new()
	guard_fill_bar.size = Vector2(264, 5)
	guard_fill_bar.color = Color(0.90, 0.94, 1.0)
	gd_bg.add_child(guard_fill_bar)

	var dz_bg := ColorRect.new()
	dz_bg.custom_minimum_size = Vector2(264, 4)
	dz_bg.color = Color(0.10, 0.13, 0.20)
	tl_v.add_child(dz_bg)

	daze_fill_bar = ColorRect.new()
	daze_fill_bar.size = Vector2(0, 4)
	daze_fill_bar.color = Color(1.0, 0.75, 0.20)
	dz_bg.add_child(daze_fill_bar)

	stance_btn = _make_btn("[C] SWORDPLAY", Color(0.15, 0.90, 1.0))
	stance_btn.pressed.connect(func(): toggle_stance_requested.emit())
	tl_v.add_child(stance_btn)

	status_lbl = Label.new()
	status_lbl.text = ""
	status_lbl.add_theme_font_size_override("font_size", 11)
	status_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.28))
	tl_v.add_child(status_lbl)

	# Top-Center Target / Boss Bar & Announcement
	var tc_box := VBoxContainer.new()
	tc_box.set_anchors_preset(Control.PRESET_CENTER_TOP)
	tc_box.position = Vector2(-190, 18)
	tc_box.custom_minimum_size = Vector2(380, 0)
	tc_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tc_box.add_theme_constant_override("separation", 8)
	hud_root.add_child(tc_box)

	target_panel = PanelContainer.new()
	target_panel.add_theme_stylebox_override("panel", _make_panel_style(Color(0.04, 0.05, 0.11, 0.88), Color(1.0, 0.25, 0.48, 0.55), 1))
	tc_box.add_child(target_panel)

	var tv := VBoxContainer.new()
	tv.add_theme_constant_override("separation", 4)
	target_panel.add_child(tv)

	var th := HBoxContainer.new()
	tv.add_child(th)
	target_name_lbl = Label.new()
	target_name_lbl.text = "KAZE-ZERO"
	target_name_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	target_name_lbl.add_theme_font_size_override("font_size", 13)
	th.add_child(target_name_lbl)

	target_hp_lbl = Label.new()
	target_hp_lbl.text = "420 / 420"
	target_hp_lbl.add_theme_font_size_override("font_size", 12)
	th.add_child(target_hp_lbl)

	var t_hp_bg := ColorRect.new()
	t_hp_bg.custom_minimum_size = Vector2(354, 9)
	t_hp_bg.color = Color(0.12, 0.10, 0.16)
	tv.add_child(t_hp_bg)

	target_hp_fill = ColorRect.new()
	target_hp_fill.size = Vector2(354, 9)
	target_hp_fill.color = Color(0.96, 0.22, 0.42)
	t_hp_bg.add_child(target_hp_fill)

	var t_dz_bg := ColorRect.new()
	t_dz_bg.custom_minimum_size = Vector2(354, 4)
	t_dz_bg.color = Color(0.12, 0.12, 0.18)
	tv.add_child(t_dz_bg)

	target_daze_fill = ColorRect.new()
	target_daze_fill.size = Vector2(0, 4)
	target_daze_fill.color = Color(1.0, 0.84, 0.22)
	t_dz_bg.add_child(target_daze_fill)

	announce_panel = PanelContainer.new()
	announce_panel.visible = false
	announce_panel.add_theme_stylebox_override("panel", _make_panel_style(Color(0.05, 0.09, 0.18, 0.92), Color(0.15, 0.92, 1.0, 0.8), 1))
	tc_box.add_child(announce_panel)
	announce_lbl = Label.new()
	announce_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	announce_lbl.add_theme_font_size_override("font_size", 13)
	announce_panel.add_child(announce_lbl)

	# Top-Right Score & Quick Controls
	var tr_box := VBoxContainer.new()
	tr_box.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	tr_box.position = Vector2(-240, 18)
	tr_box.custom_minimum_size = Vector2(218, 0)
	tr_box.add_theme_constant_override("separation", 6)
	hud_root.add_child(tr_box)

	var tr_row := HBoxContainer.new()
	tr_row.alignment = BoxContainer.ALIGNMENT_END
	tr_row.add_theme_constant_override("separation", 6)
	tr_box.add_child(tr_row)

	var score_card := PanelContainer.new()
	score_card.add_theme_stylebox_override("panel", _make_panel_style(Color(0.03, 0.05, 0.10, 0.86), Color(1, 1, 1, 0.16), 1))
	tr_row.add_child(score_card)
	var sc_v := VBoxContainer.new()
	score_card.add_child(sc_v)
	score_title_lbl = Label.new()
	score_title_lbl.text = "SCORE"
	score_title_lbl.add_theme_font_size_override("font_size", 10)
	score_title_lbl.add_theme_color_override("font_color", Color(0.65, 0.74, 0.86))
	sc_v.add_child(score_title_lbl)
	score_val_lbl = Label.new()
	score_val_lbl.text = "0"
	score_val_lbl.add_theme_font_size_override("font_size", 16)
	sc_v.add_child(score_val_lbl)

	var pause_btn := _make_btn("II", Color(0.7, 0.85, 1.0))
	pause_btn.custom_minimum_size = Vector2(38, 38)
	pause_btn.pressed.connect(func():
		var ev := InputEventAction.new()
		ev.action = "pause"
		ev.pressed = true
		Input.parse_input_event(ev)
	)
	tr_row.add_child(pause_btn)

	sector_tag_lbl = Label.new()
	sector_tag_lbl.text = "1V1 MARTIAL DUEL · AI: COMBAT GOD"
	sector_tag_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	sector_tag_lbl.add_theme_font_size_override("font_size", 11)
	sector_tag_lbl.add_theme_color_override("font_color", Color(0.68, 0.78, 0.90))
	tr_box.add_child(sector_tag_lbl)

	# Bottom-Left Combo Readout (shifts to mid-left on mobile above virtual joystick)
	combo_panel = PanelContainer.new()
	if GraphicsSettings.touch_controls_enabled:
		combo_panel.set_anchors_preset(Control.PRESET_CENTER_LEFT)
		combo_panel.position = Vector2(22, -65)
	else:
		combo_panel.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
		combo_panel.position = Vector2(22, -96)
	combo_panel.visible = false
	combo_panel.add_theme_stylebox_override("panel", _make_panel_style(Color(0.04, 0.06, 0.13, 0.88), Color(0.15, 0.92, 1.0, 0.65), 1))
	hud_root.add_child(combo_panel)

	var cb_v := VBoxContainer.new()
	cb_v.add_theme_constant_override("separation", 4)
	combo_panel.add_child(cb_v)
	style_rank_lbl = Label.new()
	style_rank_lbl.text = "STYLE · D"
	style_rank_lbl.add_theme_font_size_override("font_size", 14)
	style_rank_lbl.add_theme_color_override("font_color", Color(0.62, 0.78, 0.96))
	cb_v.add_child(style_rank_lbl)
	var style_bg := ColorRect.new()
	style_bg.custom_minimum_size = Vector2(180, 4)
	style_bg.color = Color(0.10, 0.14, 0.22)
	cb_v.add_child(style_bg)
	style_fill_bar = ColorRect.new()
	style_fill_bar.size = Vector2(0, 4)
	style_fill_bar.color = Color(0.24, 0.92, 1.0)
	style_bg.add_child(style_fill_bar)
	combo_num_lbl = Label.new()
	combo_num_lbl.text = "1 HIT"
	combo_num_lbl.add_theme_font_size_override("font_size", 24)
	combo_num_lbl.add_theme_color_override("font_color", Color(1.0, 0.96, 0.85))
	cb_v.add_child(combo_num_lbl)
	combo_move_lbl = Label.new()
	combo_move_lbl.text = "IAI DRAW: FIRST CUT"
	combo_move_lbl.add_theme_font_size_override("font_size", 12)
	combo_move_lbl.add_theme_color_override("font_color", Color(0.22, 0.95, 1.0))
	cb_v.add_child(combo_move_lbl)

	# Bottom-Right Quiet Control Bar
	var br_hint := Label.new()
	br_hint.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	br_hint.position = Vector2(-780, -32)
	br_hint.custom_minimum_size = Vector2(756, 20)
	br_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	br_hint.text = "WASD Move · Space Jump · Shift Dash · E Slip · L Parry · J Combo · K Heavy/Execute · C Swap · F6 Pace · F7 FPS"
	br_hint.add_theme_font_size_override("font_size", 11)
	br_hint.add_theme_color_override("font_color", Color(0.64, 0.72, 0.84, 0.88))
	br_hint.visible = not GraphicsSettings.touch_controls_enabled
	GraphicsSettings.touch_override_changed.connect(func(e): br_hint.visible = not e)
	hud_root.add_child(br_hint)


func _build_modal() -> void:
	modal_root = ColorRect.new()
	modal_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	modal_root.color = Color(0.02, 0.03, 0.07, 0.84)
	modal_root.visible = false
	add_child(modal_root)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	modal_root.add_child(center)

	var card := PanelContainer.new()
	card.custom_minimum_size = Vector2(420, 0)
	card.add_theme_stylebox_override("panel", _make_panel_style(Color(0.05, 0.08, 0.16, 0.98), Color(0.15, 0.92, 1.0, 0.85), 2))
	center.add_child(card)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	card.add_child(v)

	var top_row := HBoxContainer.new()
	v.add_child(top_row)

	var titles_v := VBoxContainer.new()
	titles_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_row.add_child(titles_v)

	modal_sub_lbl = Label.new()
	modal_sub_lbl.text = "SYSTEM PAUSED"
	modal_sub_lbl.add_theme_font_size_override("font_size", 12)
	modal_sub_lbl.add_theme_color_override("font_color", Color(0.15, 0.92, 1.0))
	titles_v.add_child(modal_sub_lbl)

	modal_title_lbl = Label.new()
	modal_title_lbl.text = "COMBAT STANDBY"
	modal_title_lbl.add_theme_font_size_override("font_size", 26)
	titles_v.add_child(modal_title_lbl)

	modal_rank_lbl = Label.new()
	modal_rank_lbl.text = "S"
	modal_rank_lbl.add_theme_font_size_override("font_size", 36)
	modal_rank_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.25))
	top_row.add_child(modal_rank_lbl)

	modal_stats_lbl = Label.new()
	modal_stats_lbl.text = ""
	modal_stats_lbl.add_theme_font_size_override("font_size", 13)
	modal_stats_lbl.add_theme_color_override("font_color", Color(0.84, 0.90, 0.98))
	v.add_child(modal_stats_lbl)

	modal_resume_btn = _make_btn("RESUME COMBAT", Color(0.15, 0.92, 1.0))
	modal_resume_btn.custom_minimum_size = Vector2(0, 40)
	modal_resume_btn.pressed.connect(func(): resume_requested.emit())
	v.add_child(modal_resume_btn)

	modal_next_btn = _make_btn("NEXT SECTOR", Color(0.22, 0.97, 0.70))
	modal_next_btn.custom_minimum_size = Vector2(0, 42)
	modal_next_btn.pressed.connect(func():
		if _next_sector_id != "":
			sector_selected.emit(_next_sector_id)
			start_requested.emit()
	)
	v.add_child(modal_next_btn)

	var modal_gfx_btn := _make_btn("GRAPHICS: " + GraphicsSettings.preset_label(), Color(0.45, 1.0, 0.70))
	modal_gfx_btn.custom_minimum_size = Vector2(0, 38)
	modal_gfx_btn.pressed.connect(func(): GraphicsSettings.cycle_preset())
	GraphicsSettings.preset_changed.connect(func(_p): modal_gfx_btn.text = "GRAPHICS: " + GraphicsSettings.preset_label())
	v.add_child(modal_gfx_btn)

	var modal_eng_row := HBoxContainer.new()
	modal_eng_row.add_theme_constant_override("separation", 8)
	v.add_child(modal_eng_row)

	var modal_pace_btn := _make_btn("PACE: " + HitstopManager.pace_label(), Color(1.0, 0.80, 0.28))
	modal_pace_btn.custom_minimum_size = Vector2(0, 36)
	modal_pace_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	modal_pace_btn.pressed.connect(func(): HitstopManager.cycle_pace())
	HitstopManager.pace_changed.connect(func(lbl): modal_pace_btn.text = "PACE: " + lbl)
	modal_eng_row.add_child(modal_pace_btn)

	var modal_fps_btn := _make_btn("FPS: " + GraphicsSettings.fps_cap_label(), Color(0.28, 0.94, 1.0))
	modal_fps_btn.custom_minimum_size = Vector2(0, 36)
	modal_fps_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	modal_fps_btn.pressed.connect(func(): GraphicsSettings.cycle_fps_cap())
	GraphicsSettings.fps_cap_changed.connect(func(lbl): modal_fps_btn.text = "FPS: " + lbl)
	modal_eng_row.add_child(modal_fps_btn)

	modal_restart_btn = _make_btn("REMATCH / RESTART", Color(0.15, 0.90, 1.0))
	modal_restart_btn.custom_minimum_size = Vector2(0, 40)
	modal_restart_btn.pressed.connect(func(): restart_requested.emit())
	v.add_child(modal_restart_btn)

	var title_btn := _make_btn("RETURN TO TITLE", Color(0.65, 0.75, 0.90))
	title_btn.custom_minimum_size = Vector2(0, 38)
	title_btn.pressed.connect(func(): return_title_requested.emit())
	v.add_child(title_btn)

	var q_btn := _make_btn("QUIT GAME", Color(1.0, 0.35, 0.45))
	q_btn.custom_minimum_size = Vector2(0, 38)
	q_btn.pressed.connect(func(): quit_requested.emit())
	v.add_child(q_btn)


func set_screen_mode(mode: String) -> void:
	title_root.visible = (mode == "title")
	hud_root.visible = (mode != "title")
	if mode == "playing" or mode == "title":
		modal_root.visible = false
	if mode == "title":
		reticle_box.visible = false


func highlight_title_selections(sector_id: String, op_id: String, diff_id: String) -> void:
	var cfg: Dictionary = CombatData.sectors[sector_id]
	if deploy_btn != null:
		deploy_btn.text = "START 1V1 DUEL" if sector_id == "duel_1v1" else ("ENTER TRAINING DOJO" if sector_id == "dojo" else ("ENTER RIFT GAUNTLET" if sector_id == "boss_rush" else "DEPLOY TO " + str(cfg["name"])))
	if op_passive_lbl != null and CombatData.operatives.has(op_id):
		var op_cfg: Dictionary = CombatData.operatives[op_id]
		op_passive_lbl.text = "★ %s — %s" % [str(op_cfg.get("passive_name", "")), str(op_cfg.get("passive_desc", ""))]
	for sid in sector_buttons.keys():
		(sector_buttons[sid] as Button).modulate = Color(1.22, 1.22, 1.26) if sid == sector_id else Color(0.76, 0.80, 0.88)
	for oid in op_buttons.keys():
		(op_buttons[oid] as Button).modulate = Color(1.22, 1.22, 1.26) if oid == op_id else Color(0.76, 0.80, 0.88)
	for did in diff_buttons.keys():
		(diff_buttons[did] as Button).modulate = Color(1.22, 1.22, 1.26) if did == diff_id else Color(0.76, 0.80, 0.88)


func show_announcement(msg: String, duration: float = 2.2) -> void:
	announce_lbl.text = msg
	announce_panel.visible = true
	_announce_timer = duration


func show_pause_modal() -> void:
	modal_root.visible = true
	modal_sub_lbl.text = "SYSTEM PAUSED"
	modal_title_lbl.text = "COMBAT STANDBY"
	modal_rank_lbl.visible = false
	modal_stats_lbl.visible = false
	modal_resume_btn.visible = true
	modal_next_btn.visible = false


func show_end_modal(victory: bool, summary: Dictionary) -> void:
	modal_root.visible = true
	modal_resume_btn.visible = false
	modal_sub_lbl.text = str(summary.get("sector_name", "SECTOR"))
	modal_title_lbl.text = ("DUEL VICTORY" if summary.get("sector_id") == "duel_1v1" else "SECTOR SECURED") if victory else "SIGNAL LOST"
	modal_rank_lbl.visible = victory
	modal_rank_lbl.text = str(summary.get("rank", "A"))
	modal_stats_lbl.visible = true
	modal_stats_lbl.text = "SCORE: %d   |   MAX COMBO: %dx\nPARRIES: %d   |   BLADE CLASHES: %d   |   TIME: %.1fs" % [
		int(summary.get("score", 0)),
		int(summary.get("max_combo", 0)),
		int(summary.get("parries", 0)),
		int(summary.get("clashes", 0)),
		float(summary.get("elapsed", 0.0)),
	]
	_next_sector_id = str(summary.get("next_sector", ""))
	modal_next_btn.visible = victory and _next_sector_id != ""


func update_player_hud(s: Dictionary, is_dojo: bool, dojo_dps: int, sector_text: String) -> void:
	op_name_lbl.text = str(s["operative_name"])
	hp_val_lbl.text = "%d / %d" % [int(s["hp"]), int(s["max_hp"])]
	_hp_target_pct = clampf(float(s["hp"]) / maxf(1.0, float(s["max_hp"])), 0.0, 1.0)
	hp_fill_bar.size.x = 264.0 * _hp_target_pct
	hp_fill_bar.color = Color(0.22, 0.78, 0.98) if _hp_target_pct > 0.30 else Color(0.95, 0.25, 0.32)

	var is_aw := bool(s.get("awakened", false))
	var en_pct := float(s.get("awakening_pct", 0.0)) if is_aw else clampf(float(s["energy"]) / 100.0, 0.0, 1.0)
	energy_fill_bar.size.x = 264.0 * en_pct
	if is_aw:
		energy_lbl.text = "⚡ AWAKENED · GODSPEED · %.1fs" % float(s.get("awakening_time", 0.0))
		energy_fill_bar.color = Color(1.0, 0.88, 0.18)
	elif en_pct >= 1.0:
		energy_lbl.text = "[Q] ⚡ AWAKENING + TEMPEST · 100%"
		energy_fill_bar.color = Color(1.0, 0.78, 0.18)
	elif en_pct >= 0.65:
		energy_lbl.text = "[1] FLURRY · [2] SHOCKWAVE · [3] PIERCE · %d%%" % int(s["energy"])
		energy_fill_bar.color = Color(0.82, 0.38, 1.0)
	elif en_pct >= 0.50:
		energy_lbl.text = "[1] FLURRY · [2] SHOCKWAVE · %d%%" % int(s["energy"])
		energy_fill_bar.color = Color(0.22, 0.90, 1.0)
	elif en_pct >= 0.35:
		energy_lbl.text = "[1] FLURRY READY · %d%%" % int(s["energy"])
		energy_fill_bar.color = Color(0.22, 0.90, 1.0)
	else:
		energy_lbl.text = "COMBAT METER · %d%%" % int(s["energy"])
		energy_fill_bar.color = Color(0.55, 0.65, 0.78)

	var gd_pct := clampf(float(s["guard"]) / 100.0, 0.0, 1.0)
	guard_fill_bar.size.x = 264.0 * gd_pct
	guard_lbl.text = "GUARD BROKEN!!" if s["guard_broken"] else ("GUARD INTEGRITY · %d%%" % int(s["guard"]))
	guard_fill_bar.color = Color(0.96, 0.25, 0.38) if s["guard_broken"] else Color(0.88, 0.94, 1.0)

	daze_fill_bar.size.x = 264.0 * clampf(float(s["daze"]) / 100.0, 0.0, 1.0)
	stance_btn.text = "[C] " + str(s["style"])

	if s["guard_broken"] or s["staggered"]:
		status_lbl.text = "STAGGERED · RECOVERING!"
	elif is_aw:
		status_lbl.text = "⚡ AWAKENED GODSPEED · +38% SPD · +32% DMG!"
	elif s["counter_ready"]:
		status_lbl.text = "COUNTER WINDOW OPEN (%d/3) — PRESS [J]!" % (int(s["counter_step"]) + 1)
	elif s["airborne"]:
		status_lbl.text = "AIRBORNE · [J] JUGGLE · [K] METEOR SLAM · DASH %d" % int(s["air_dashes"])
	else:
		status_lbl.text = ""

	score_title_lbl.text = "LIVE DPS" if is_dojo else "SCORE"
	score_val_lbl.text = str(dojo_dps if is_dojo else int(s["score"]))
	sector_tag_lbl.text = sector_text

	var c_cnt: int = int(s["combo"])
	var s_rank: String = str(s.get("style_rank", "D"))
	var s_idx: int = int(s.get("style_idx", 0))
	combo_panel.visible = (c_cnt > 0 or s_rank != "D")
	if combo_panel.visible:
		var rank_cols := [
			Color(0.62, 0.78, 0.96),
			Color(0.62, 0.78, 0.96),
			Color(0.24, 0.92, 1.0),
			Color(0.24, 0.92, 1.0),
			Color(1.0, 0.84, 0.26),
			Color(1.0, 0.42, 0.36),
			Color(0.86, 0.48, 1.0),
		]
		var r_col: Color = rank_cols[clampi(s_idx, 0, rank_cols.size() - 1)]
		style_rank_lbl.text = "STYLE · SSS · GODLIKE" if s_rank == "SSS" else ("STYLE · " + s_rank)
		style_rank_lbl.add_theme_color_override("font_color", r_col)
		style_fill_bar.color = r_col
		style_fill_bar.size.x = 180.0 * clampf(float(s.get("style_pct", 0.0)), 0.0, 1.0)
		combo_num_lbl.text = ("%d %s" % [c_cnt, "HIT" if c_cnt == 1 else "HITS"]) if c_cnt > 0 else "MOMENTUM"
		combo_move_lbl.text = str(s["move_name"]) if str(s["move_name"]) != "" else "CHAIN ATTACKS · DODGE · PARRY"


func update_target_hud(target: Node3D) -> void:
	if target == null or not is_instance_valid(target):
		target_panel.visible = false
		return
	target_panel.visible = true
	var t_awakened: bool = bool(target.get("is_awakened"))
	var phase_tag := " · ⚡ AWAKENED GOD" if t_awakened else (" · PHASE 2" if int(target.phase) >= 2 else "")
	var arm_tag := " · DISARMED" if (target.archetype == "martial_rival" and not target.armed) else ""
	target_name_lbl.text = str(target.display_name) + phase_tag + arm_tag
	target_hp_lbl.text = "%d / %d" % [int(target.hp), int(target.max_hp)]
	target_hp_fill.size.x = 354.0 * clampf(float(target.hp) / maxf(1.0, float(target.max_hp)), 0.0, 1.0)
	target_hp_fill.color = Color(1.0, 0.72, 0.16) if t_awakened else Color(0.96, 0.22, 0.42)
	target_daze_fill.size.x = 354.0 * clampf(float(target.daze) / maxf(1.0, float(target.max_daze)), 0.0, 1.0)


func spawn_world_popup(world_pos: Vector3, text: String, col: Color, big: bool = false) -> void:
	var lbl := Label.new()
	lbl.text = text
	lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	lbl.add_theme_font_size_override("font_size", 18 if big else 14)
	lbl.add_theme_color_override("font_color", col)
	lbl.add_theme_color_override("font_outline_color", Color(0.02, 0.03, 0.08, 0.95))
	lbl.add_theme_constant_override("outline_size", 5)
	popup_layer.add_child(lbl)
	_popups.append({
		"node": lbl,
		"wpos": world_pos + Vector3(randf_range(-0.35, 0.35), 0.0, randf_range(-0.35, 0.35)),
		"age": 0.0,
		"life": 0.85 if big else 0.65,
	})


func update_overlays(delta: float, cam: Camera3D, locked_target: Node3D) -> void:
	var real_dt := delta / maxf(0.005, Engine.time_scale)
	real_dt = minf(real_dt, 0.05)

	# Smooth delayed white HP trail bar
	_hp_trail_pct = lerpf(_hp_trail_pct, _hp_target_pct, 1.0 - exp(-5.0 * real_dt))
	hp_trail_bar.size.x = 264.0 * maxf(_hp_target_pct, _hp_trail_pct)

	# Screen Impact Flash, Anime Radial Speed-Lines & Sakuga Impact Frame
	var fa := HitstopManager.flash_alpha
	var ia := HitstopManager.impact_frame_alpha
	var sa := HitstopManager.speed_lines_alpha
	if fa > 0.003 or ia > 0.004 or sa > 0.004:
		flash_rect.visible = true
		var imat := flash_rect.material as ShaderMaterial
		if imat != null:
			imat.set_shader_parameter("u_flash_alpha", fa)
			imat.set_shader_parameter("u_flash_color", HitstopManager.flash_color)
			imat.set_shader_parameter("u_impact_alpha", ia)
			imat.set_shader_parameter("u_speed_alpha", sa)
			imat.set_shader_parameter("u_accent", HitstopManager.effect_accent)
	else:
		flash_rect.visible = false

	# Banner Announcement Timer
	if _announce_timer > 0.0:
		_announce_timer -= real_dt
		if _announce_timer <= 0.0:
			announce_panel.visible = false

	# 3D Lock-On Reticle
	if cam != null and is_instance_valid(locked_target) and hud_root.visible:
		var t_pos := locked_target.global_position + Vector3(0, 1.15, 0)
		if not cam.is_position_behind(t_pos):
			reticle_box.visible = true
			reticle_box.position = cam.unproject_position(t_pos) - Vector2(11, 11)
			reticle_box.rotation_degrees += 95.0 * real_dt
		else:
			reticle_box.visible = false
	else:
		reticle_box.visible = false

	# Project Floating 3D Damage & Callout Popups
	for i in range(_popups.size() - 1, -1, -1):
		var p: Dictionary = _popups[i]
		p["age"] += real_dt
		var lbl: Label = p["node"]
		if p["age"] >= p["life"] or not is_instance_valid(lbl):
			if is_instance_valid(lbl):
				lbl.queue_free()
			_popups.remove_at(i)
			continue
		p["wpos"] += Vector3(0, 1.45 * real_dt, 0)
		if cam != null and not cam.is_position_behind(p["wpos"]):
			lbl.visible = true
			lbl.position = cam.unproject_position(p["wpos"]) - Vector2(36, 12)
			lbl.modulate.a = 1.0 - pow(float(p["age"]) / float(p["life"]), 2.0)
		else:
			lbl.visible = false


func _toggle_fullscreen() -> void:
	var cur := DisplayServer.window_get_mode()
	if cur == DisplayServer.WINDOW_MODE_FULLSCREEN or cur == DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
	else:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)
