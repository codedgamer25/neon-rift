extends CanvasLayer
## Multi-touch Virtual Analog Joystick & Ergonomic Combat Pad for Android/Mobile.
## - Left thumb: floating/anchored analog joystick (360-deg smooth movement)
## - Right thumb: per-finger multi-touch action buttons (ATK, HVY, PARRY, DASH, JUMP,
##   SLIP, LNCH, S1/S2/S3/ULT, STANCE, LOCK) wired natively to Godot Input actions.
## - Auto-enabled on Android/iOS/touchscreen; toggleable with F5 on desktop.

var move_vector: Vector2 = Vector2.ZERO
var _gameplay_active: bool = false
var _canvas: _TouchPadCanvas


func _ready() -> void:
	layer = 60
	process_mode = Node.PROCESS_MODE_ALWAYS
	_canvas = _TouchPadCanvas.new()
	_canvas.set_anchors_preset(Control.PRESET_FULL_RECT)
	_canvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_canvas.owner_layer = self
	add_child(_canvas)
	GraphicsSettings.touch_override_changed.connect(func(_e): _sync_visibility())
	_sync_visibility()


func set_gameplay_active(active: bool) -> void:
	_gameplay_active = active
	_sync_visibility()


func _sync_visibility() -> void:
	var should_show := _gameplay_active and GraphicsSettings.touch_controls_enabled
	visible = should_show
	_canvas.active = should_show
	if not should_show:
		_canvas.release_all()
		move_vector = Vector2.ZERO


class _TouchPadCanvas extends Control:
	var owner_layer: CanvasLayer
	var active: bool = false

	var _joy_touch_idx: int = -1
	var _joy_origin: Vector2 = Vector2.ZERO
	var _joy_knob: Vector2 = Vector2.ZERO
	const JOY_RADIUS: float = 74.0
	const JOY_DEADZONE: float = 0.12

	# finger_index -> action_name
	var _held_buttons: Dictionary = {}
	var _buttons: Array[Dictionary] = []


	func _layout_buttons() -> void:
		var sz := get_viewport_rect().size
		var w := sz.x
		var h := sz.y
		var scale_f := clampf(minf(w / 1366.0, h / 768.0), 0.72, 1.25)

		_buttons = [
			{"action": "attack_light", "label": "ATK", "pos": Vector2(w - 112 * scale_f, h - 112 * scale_f), "r": 50 * scale_f, "col": Color(0.20, 0.92, 1.0)},
			{"action": "attack_heavy", "label": "HVY", "pos": Vector2(w - 216 * scale_f, h - 82 * scale_f), "r": 36 * scale_f, "col": Color(1.0, 0.30, 0.56)},
			{"action": "parry", "label": "PARRY", "pos": Vector2(w - 208 * scale_f, h - 182 * scale_f), "r": 38 * scale_f, "col": Color(1.0, 0.85, 0.24)},
			{"action": "dash", "label": "DASH", "pos": Vector2(w - 96 * scale_f, h - 224 * scale_f), "r": 36 * scale_f, "col": Color(0.28, 0.96, 0.78)},
			{"action": "jump", "label": "JUMP", "pos": Vector2(w - 302 * scale_f, h - 134 * scale_f), "r": 32 * scale_f, "col": Color(0.48, 0.76, 1.0)},
			{"action": "weave", "label": "SLIP", "pos": Vector2(w - 294 * scale_f, h - 220 * scale_f), "r": 28 * scale_f, "col": Color(0.35, 1.0, 0.65)},
			{"action": "launcher", "label": "LNCH", "pos": Vector2(w - 196 * scale_f, h - 274 * scale_f), "r": 28 * scale_f, "col": Color(0.76, 0.42, 1.0)},
			# Specials arc along lower center
			{"action": "special_1", "label": "S1", "pos": Vector2(w * 0.5 - 102 * scale_f, h - 58 * scale_f), "r": 25 * scale_f, "col": Color(0.25, 0.88, 1.0)},
			{"action": "special_2", "label": "S2", "pos": Vector2(w * 0.5 - 34 * scale_f, h - 58 * scale_f), "r": 25 * scale_f, "col": Color(0.65, 0.45, 1.0)},
			{"action": "special_3", "label": "S3", "pos": Vector2(w * 0.5 + 34 * scale_f, h - 58 * scale_f), "r": 25 * scale_f, "col": Color(1.0, 0.48, 0.22)},
			{"action": "overdrive", "label": "AWKN", "pos": Vector2(w * 0.5 + 102 * scale_f, h - 58 * scale_f), "r": 28 * scale_f, "col": Color(1.0, 0.84, 0.22)},
			# Left utility buttons above joystick
			{"action": "toggle_stance", "label": "STANCE", "pos": Vector2(82 * scale_f, h - 275 * scale_f), "r": 28 * scale_f, "col": Color(0.65, 0.82, 1.0)},
			{"action": "lock_target", "label": "LOCK", "pos": Vector2(158 * scale_f, h - 275 * scale_f), "r": 28 * scale_f, "col": Color(1.0, 0.72, 0.28)},
		]


	func _default_joy_origin() -> Vector2:
		var sz := get_viewport_rect().size
		var scale_f := clampf(minf(sz.x / 1366.0, sz.y / 768.0), 0.72, 1.25)
		return Vector2(138.0 * scale_f, sz.y - 134.0 * scale_f)


	func release_all() -> void:
		for action in _held_buttons.values():
			Input.action_release(action)
		_held_buttons.clear()
		_joy_touch_idx = -1
		if owner_layer != null:
			owner_layer.move_vector = Vector2.ZERO
		queue_redraw()


	func _input(event: InputEvent) -> void:
		if not active:
			return
		_layout_buttons()

		if event is InputEventScreenTouch:
			var te := event as InputEventScreenTouch
			if te.pressed:
				# 1. Check combat & utility action buttons first
				for b in _buttons:
					if te.position.distance_to(b["pos"]) <= float(b["r"]) * 1.24:
						_held_buttons[te.index] = b["action"]
						Input.action_press(b["action"])
						queue_redraw()
						return
				# 2. Otherwise check left-half lower thumb zone for floating analog stick
				var sz := get_viewport_rect().size
				if _joy_touch_idx == -1 and te.position.x < sz.x * 0.44 and te.position.y > sz.y * 0.34:
					_joy_touch_idx = te.index
					_joy_origin = te.position
					_joy_knob = te.position
					owner_layer.move_vector = Vector2.ZERO
					queue_redraw()
			else:
				if te.index == _joy_touch_idx:
					_joy_touch_idx = -1
					owner_layer.move_vector = Vector2.ZERO
					queue_redraw()
				elif _held_buttons.has(te.index):
					var act: String = _held_buttons[te.index]
					_held_buttons.erase(te.index)
					if not _held_buttons.values().has(act):
						Input.action_release(act)
					queue_redraw()

		elif event is InputEventScreenDrag:
			var de := event as InputEventScreenDrag
			if de.index == _joy_touch_idx:
				var delta := de.position - _joy_origin
				var dist := delta.length()
				if dist > JOY_RADIUS:
					delta = delta.normalized() * JOY_RADIUS
				_joy_knob = _joy_origin + delta
				var norm := delta / JOY_RADIUS
				owner_layer.move_vector = norm if norm.length() >= JOY_DEADZONE else Vector2.ZERO
				queue_redraw()


	func _draw() -> void:
		if not active:
			return
		_layout_buttons()
		var font := ThemeDB.fallback_font

		# Draw Virtual Analog Joystick
		var j_center := _joy_origin if _joy_touch_idx != -1 else _default_joy_origin()
		var j_knob := _joy_knob if _joy_touch_idx != -1 else j_center
		var j_alpha := 0.85 if _joy_touch_idx != -1 else 0.42
		draw_circle(j_center, JOY_RADIUS, Color(0.04, 0.06, 0.12, 0.42 * j_alpha))
		draw_arc(j_center, JOY_RADIUS, 0.0, TAU, 36, Color(0.20, 0.90, 1.0, 0.65 * j_alpha), 2.5, true)
		draw_circle(j_knob, 30.0, Color(0.20, 0.90, 1.0, 0.48 * j_alpha))
		draw_arc(j_knob, 30.0, 0.0, TAU, 24, Color(0.75, 0.98, 1.0, 0.90 * j_alpha), 2.2, true)

		# Draw Combat & Utility Action Buttons
		var pressed_set := _held_buttons.values()
		for b in _buttons:
			var pos: Vector2 = b["pos"]
			var r: float = float(b["r"])
			var col: Color = b["col"]
			var is_down := pressed_set.has(b["action"])
			var fill := Color(col.r, col.g, col.b, 0.46) if is_down else Color(0.05, 0.07, 0.14, 0.54)
			var rim := Color(1.0, 1.0, 1.0, 0.96) if is_down else Color(col.r, col.g, col.b, 0.82)
			draw_circle(pos, r, fill)
			draw_arc(pos, r, 0.0, TAU, 28, rim, 2.8 if is_down else 2.0, true)

			var lbl: String = b["label"]
			var fsize := int(clampf(r * 0.44, 11.0, 18.0))
			var text_sz := font.get_string_size(lbl, HORIZONTAL_ALIGNMENT_CENTER, -1, fsize)
			draw_string(font, pos + Vector2(-text_sz.x * 0.5, text_sz.y * 0.32), lbl, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, Color(0.95, 0.98, 1.0, 0.95))
