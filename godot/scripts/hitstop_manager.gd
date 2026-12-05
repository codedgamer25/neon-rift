extends Node

## Rhythmic Hitstop, FOV Punch, Engine Combat Pace, Reflex Slow-Mo & Camera Trauma Manager (PROCESS_MODE_ALWAYS)
signal pace_changed(label: String)

const PACE_SCALES := [1.0, 1.15, 1.30]
const PACE_LABELS := ["1.0x STANDARD", "1.15x TURBO", "1.30x GODSPEED"]

var pace_index: int = 0
var base_time_scale: float = 1.0

var _freeze_timer: float = 0.0
var _release_timer: float = 0.0
var _release_duration: float = 0.08
var _min_scale: float = 0.04
var _reflex_timer: float = 0.0
var _reflex_duration: float = 0.22
var _reflex_scale: float = 0.42
var _camera_trauma: float = 0.0
var _fov_offset: float = 0.0
var _flash_alpha: float = 0.0
var _flash_color: Color = Color(1.0, 0.95, 0.75)
var _impact_frame_alpha: float = 0.0
var _speed_lines_alpha: float = 0.0
var _effect_accent: Color = Color(1.0, 0.90, 0.28)

var is_frozen: bool:
	get:
		return _freeze_timer > 0.0

var camera_trauma: float:
	get:
		return _camera_trauma

var fov_offset: float:
	get:
		return _fov_offset

var flash_alpha: float:
	get:
		return _flash_alpha

var flash_color: Color:
	get:
		return _flash_color

var impact_frame_alpha: float:
	get:
		return _impact_frame_alpha

var speed_lines_alpha: float:
	get:
		return _speed_lines_alpha

var effect_accent: Color:
	get:
		return _effect_accent


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS


func pace_label() -> String:
	return PACE_LABELS[pace_index]


func cycle_pace() -> String:
	pace_index = (pace_index + 1) % PACE_SCALES.size()
	base_time_scale = float(PACE_SCALES[pace_index])
	if _freeze_timer <= 0.0 and _release_timer <= 0.0 and _reflex_timer <= 0.0 and not get_tree().paused:
		Engine.time_scale = base_time_scale
	var lbl := pace_label()
	pace_changed.emit(lbl)
	return lbl


func trigger_reflex_slowmo(duration: float = 0.22, min_scale: float = 0.42) -> void:
	_reflex_duration = maxf(0.06, duration)
	_reflex_timer = maxf(_reflex_timer, _reflex_duration)
	_reflex_scale = clampf(min_scale, 0.15, 0.90)
	trigger_speed_lines(0.55, Color(0.28, 0.94, 1.0))
	trigger_fov_kick(2.8)
	if _freeze_timer <= 0.0 and not get_tree().paused:
		Engine.time_scale = _reflex_scale * base_time_scale


func trigger_hitstop(tier: int, flash_col: Color = Color(1.0, 0.94, 0.72)) -> void:
	var profile: Dictionary = CombatData.compute_rhythmic_hitstop(tier)
	_freeze_timer = maxf(_freeze_timer, float(profile["freeze"]))
	_release_duration = maxf(0.02, float(profile["release"]))
	_release_timer = _release_duration
	_min_scale = minf(_min_scale, float(profile["min_scale"]))
	_camera_trauma = minf(1.0, _camera_trauma + float(profile["shake"]))
	_fov_offset = clampf(_fov_offset + float(profile.get("fov", -2.5)), -8.5, 9.0)
	if tier == CombatData.HitstopTier.PARRY:
		_flash_color = flash_col
		_flash_alpha = maxf(_flash_alpha, 0.28)
		_impact_frame_alpha = maxf(_impact_frame_alpha, 0.94)
		_speed_lines_alpha = maxf(_speed_lines_alpha, 0.88)
		_effect_accent = Color(1.0, 0.90, 0.25)
	elif tier in [CombatData.HitstopTier.FINISHER, CombatData.HitstopTier.GUARD_BREAK, CombatData.HitstopTier.WALL_BOUNCE]:
		_flash_color = flash_col
		_flash_alpha = maxf(_flash_alpha, 0.22)
		_impact_frame_alpha = maxf(_impact_frame_alpha, 0.80)
		_speed_lines_alpha = maxf(_speed_lines_alpha, 0.76)
		_effect_accent = flash_col
	elif tier == CombatData.HitstopTier.HEAVY:
		_speed_lines_alpha = maxf(_speed_lines_alpha, 0.45)
		_effect_accent = flash_col
	Engine.time_scale = _min_scale


func trigger_fov_kick(kick_deg: float) -> void:
	_fov_offset = clampf(_fov_offset + kick_deg, -8.5, 10.0)


func trigger_speed_lines(alpha: float = 0.65, accent: Color = Color(0.22, 0.95, 1.0)) -> void:
	_speed_lines_alpha = maxf(_speed_lines_alpha, clampf(alpha, 0.0, 1.0))
	_effect_accent = accent


func trigger_screen_flash(col: Color, alpha: float = 0.22) -> void:
	_flash_color = col
	_flash_alpha = maxf(_flash_alpha, alpha)


func add_trauma(amount: float) -> void:
	_camera_trauma = minf(1.0, _camera_trauma + amount)


func _process(delta: float) -> void:
	var real_dt: float = delta / maxf(0.005, Engine.time_scale)
	real_dt = minf(real_dt, 0.05)

	if _camera_trauma > 0.0:
		_camera_trauma = maxf(0.0, _camera_trauma - real_dt * 2.9)
	if not is_zero_approx(_fov_offset):
		_fov_offset = lerpf(_fov_offset, 0.0, 1.0 - exp(-11.0 * real_dt))
		if absf(_fov_offset) < 0.05:
			_fov_offset = 0.0
	if _flash_alpha > 0.0:
		_flash_alpha = maxf(0.0, _flash_alpha - real_dt * 2.8)
	if _impact_frame_alpha > 0.0:
		_impact_frame_alpha = maxf(0.0, _impact_frame_alpha - real_dt * 5.6)
	if _speed_lines_alpha > 0.0:
		_speed_lines_alpha = maxf(0.0, _speed_lines_alpha - real_dt * 3.5)

	if get_tree().paused:
		return

	if _freeze_timer > 0.0:
		_freeze_timer -= real_dt
		Engine.time_scale = _min_scale
		if _freeze_timer <= 0.0:
			_freeze_timer = 0.0
	elif _release_timer > 0.0:
		_release_timer -= real_dt
		var u: float = 1.0 - clampf(_release_timer / _release_duration, 0.0, 1.0)
		var eased: float = u * u * (3.0 - 2.0 * u)
		Engine.time_scale = lerpf(_min_scale, base_time_scale, eased)
		if _release_timer <= 0.0:
			_release_timer = 0.0
			_min_scale = 0.04
			Engine.time_scale = base_time_scale
	elif _reflex_timer > 0.0:
		_reflex_timer -= real_dt
		var prog: float = 1.0 - clampf(_reflex_timer / _reflex_duration, 0.0, 1.0)
		if prog < 0.5:
			Engine.time_scale = _reflex_scale * base_time_scale
		else:
			var t: float = (prog - 0.5) * 2.0
			var eased_r: float = t * t * (3.0 - 2.0 * t)
			Engine.time_scale = lerpf(_reflex_scale * base_time_scale, base_time_scale, eased_r)
		if _reflex_timer <= 0.0:
			_reflex_timer = 0.0
			Engine.time_scale = base_time_scale
	elif not is_equal_approx(Engine.time_scale, base_time_scale):
		Engine.time_scale = base_time_scale


func reset() -> void:
	_freeze_timer = 0.0
	_release_timer = 0.0
	_reflex_timer = 0.0
	_min_scale = 0.04
	_camera_trauma = 0.0
	_fov_offset = 0.0
	_flash_alpha = 0.0
	_impact_frame_alpha = 0.0
	_speed_lines_alpha = 0.0
	Engine.time_scale = base_time_scale
