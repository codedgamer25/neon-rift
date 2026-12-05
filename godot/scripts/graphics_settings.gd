extends Node
## GraphicsSettings (autoload)
## Auto-detects the player's GPU & platform (PC or Android/Mobile) on first launch,
## picks an optimal quality preset, and applies it to the viewport, shadows, shaders,
## post-FX, lights, and particle density.
## Presets: 0 LOW · 1 MEDIUM · 2 HIGH · 3 ULTRA. Saved to user://settings.cfg.
## Hotkeys: F2 = FPS telemetry, F3 = cycle preset, F4 = V-Sync, F5 = touch pad, F6 = Combat Pace, F7 = FPS Cap.

signal preset_changed(preset: int)
signal touch_override_changed(enabled: bool)
signal fps_cap_changed(label: String)

enum Preset { LOW, MEDIUM, HIGH, ULTRA }
const PRESET_NAMES := ["LOW", "MEDIUM", "HIGH", "ULTRA"]
const FPS_CAPS := [60, 90, 120, 0]
const FPS_LABELS := ["60 FPS", "90 FPS", "120 FPS", "MAX FPS"]
const SETTINGS_PATH := "user://settings.cfg"

var preset: int = Preset.MEDIUM
var auto_detected: bool = true
var vsync: bool = true
var show_fps: bool = false
var fps_cap_idx: int = 2
var detected_gpu: String = ""
var is_mobile: bool = false
var touch_controls_enabled: bool = false

var _fps_label: Label
var _fps_layer: CanvasLayer


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	detected_gpu = RenderingServer.get_video_adapter_name()
	is_mobile = OS.has_feature("android") or OS.has_feature("ios") or OS.has_feature("mobile")
	touch_controls_enabled = is_mobile or DisplayServer.is_touchscreen_available()
	_build_fps_overlay()
	if not _load():
		preset = detect_best_preset()
		auto_detected = true
		if is_mobile:
			fps_cap_idx = 0 if preset <= Preset.MEDIUM else (1 if preset == Preset.HIGH else 2)
		else:
			fps_cap_idx = 2
	apply()
	print("[GraphicsSettings] %s | GPU: %s | %s | preset %s | %s | %dHz" % [
		"Mobile" if is_mobile else "Desktop",
		detected_gpu,
		"Compatibility" if is_compatibility_renderer() else ("Mobile" if is_mobile else "Forward+"),
		PRESET_NAMES[preset],
		fps_cap_label(),
		Engine.physics_ticks_per_second
	])


## True when running the OpenGL Compatibility renderer (low-spec / web mode).
func is_compatibility_renderer() -> bool:
	return RenderingServer.get_rendering_device() == null


## Heuristic GPU classification across Desktop and Android/Mobile GPUs.
func detect_best_preset() -> int:
	var name := RenderingServer.get_video_adapter_name().to_lower()
	var vendor := RenderingServer.get_video_adapter_vendor().to_lower()
	var adapter_type := RenderingServer.get_video_adapter_type()

	if is_mobile:
		# Flagship mobile GPUs (Snapdragon 8 Gen 2/3/Elite, Dimensity 9200/9300/9400, Exynos 2400)
		for flagship in ["adreno (tm) 7", "adreno 7", "adreno (tm) 8", "adreno 8", "immortalis", "mali-g715", "mali-g720", "xclipse 94", "apple"]:
			if name.contains(flagship):
				return Preset.MEDIUM
		return Preset.LOW

	if is_compatibility_renderer():
		return Preset.LOW
	if adapter_type == RenderingDevice.DEVICE_TYPE_CPU or name.contains("llvmpipe") or name.contains("swiftshader") or name.contains("basic render"):
		return Preset.LOW
	if adapter_type == RenderingDevice.DEVICE_TYPE_INTEGRATED_GPU:
		for strong in ["arc", "780m", "760m", "680m", "880m", "890m", "radeon 8"]:
			if name.contains(strong):
				return Preset.MEDIUM
		return Preset.LOW
	if name.contains("intel") and not name.contains("arc"):
		return Preset.LOW

	var entry_level := ["gt 7", "gt 1030", "gtx 7", "gtx 9", "gtx 1050", "gtx 1060", "mx1", "mx2", "mx3", "mx4", "mx5",
		"rx 4", "rx 5", "rx 6400", "rx 6500", "r7 ", "r9 ", "hd 7", "vega 8", "vega 11"]
	for e in entry_level:
		if name.contains(e):
			return Preset.MEDIUM
	if adapter_type == RenderingDevice.DEVICE_TYPE_DISCRETE_GPU or vendor.contains("nvidia") or vendor.contains("amd") or vendor.contains("ati"):
		return Preset.HIGH
	return Preset.MEDIUM


func set_preset(p: int, from_auto: bool = false) -> void:
	preset = clampi(p, 0, PRESET_NAMES.size() - 1)
	auto_detected = from_auto
	apply()
	_save()
	preset_changed.emit(preset)


func cycle_preset() -> void:
	set_preset((preset + 1) % PRESET_NAMES.size())


func preset_label() -> String:
	return ("AUTO · " if auto_detected else "") + PRESET_NAMES[preset]


func fps_cap_label() -> String:
	return FPS_LABELS[clampi(fps_cap_idx, 0, FPS_LABELS.size() - 1)]


func cycle_fps_cap() -> void:
	fps_cap_idx = (fps_cap_idx + 1) % FPS_CAPS.size()
	apply()
	_save()
	fps_cap_changed.emit(fps_cap_label())


## Applies viewport-level settings tuned separately for Mobile vs Desktop GPUs.
func apply() -> void:
	var vp := get_viewport()
	var cap: int = FPS_CAPS[clampi(fps_cap_idx, 0, FPS_CAPS.size() - 1)]
	if is_mobile:
		match preset:
			Preset.LOW:
				vp.msaa_3d = Viewport.MSAA_DISABLED
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
				vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
				vp.scaling_3d_scale = 0.75
				vp.positional_shadow_atlas_size = 512
				RenderingServer.directional_shadow_atlas_set_size(1024, false)
				RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_HARD)
			Preset.MEDIUM:
				vp.msaa_3d = Viewport.MSAA_DISABLED
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
				vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
				vp.scaling_3d_scale = 0.88
				vp.positional_shadow_atlas_size = 1024
				RenderingServer.directional_shadow_atlas_set_size(2048, false)
				RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_VERY_LOW)
			Preset.HIGH:
				vp.msaa_3d = Viewport.MSAA_2X
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
				vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
				vp.scaling_3d_scale = 1.0
				vp.positional_shadow_atlas_size = 1024
				RenderingServer.directional_shadow_atlas_set_size(2048, true)
				RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_LOW)
			Preset.ULTRA:
				vp.msaa_3d = Viewport.MSAA_2X
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
				vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
				vp.scaling_3d_scale = 1.0
				vp.positional_shadow_atlas_size = 2048
				RenderingServer.directional_shadow_atlas_set_size(4096, true)
				RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_MEDIUM)
		Engine.max_fps = 120 if cap == 0 else cap
	else:
		match preset:
			Preset.LOW:
				vp.msaa_3d = Viewport.MSAA_DISABLED
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
				vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR
				vp.scaling_3d_scale = 0.77
				vp.positional_shadow_atlas_size = 1024
				RenderingServer.directional_shadow_atlas_set_size(2048, false)
				RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_VERY_LOW)
			Preset.MEDIUM:
				vp.msaa_3d = Viewport.MSAA_DISABLED
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
				vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
				vp.scaling_3d_scale = 1.0
				vp.positional_shadow_atlas_size = 2048
				RenderingServer.directional_shadow_atlas_set_size(2048, true)
				RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_LOW)
			Preset.HIGH:
				vp.msaa_3d = Viewport.MSAA_2X
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
				vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
				vp.scaling_3d_scale = 1.0
				vp.positional_shadow_atlas_size = 4096
				RenderingServer.directional_shadow_atlas_set_size(4096, true)
				RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_MEDIUM)
			Preset.ULTRA:
				vp.msaa_3d = Viewport.MSAA_4X
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
				vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
				vp.scaling_3d_scale = 1.0
				vp.positional_shadow_atlas_size = 4096
				RenderingServer.directional_shadow_atlas_set_size(4096, true)
				RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_HIGH)

		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if vsync else DisplayServer.VSYNC_DISABLED)
		Engine.max_fps = (0 if vsync else 240) if cap == 0 else cap

	_fps_layer.visible = show_fps

	for n in get_tree().get_nodes_in_group("graphics_listeners"):
		if n.has_method("apply_graphics_settings"):
			n.apply_graphics_settings()


# ---- World-level getters used by arena_builder / combat_vfx ----------------

func use_ssr() -> bool:
	return (not is_mobile) and preset >= Preset.HIGH

func use_ssao() -> bool:
	return (not is_mobile) and preset >= Preset.MEDIUM

func use_volumetric_fog() -> bool:
	return (not is_mobile) and preset >= Preset.ULTRA

func use_glow() -> bool:
	return true

func glow_levels_fast() -> bool:
	return is_mobile or preset <= Preset.LOW

func use_fast_deck_shader() -> bool:
	return is_mobile or preset <= Preset.LOW

func use_omni_lights() -> bool:
	if is_mobile:
		return preset >= Preset.MEDIUM
	return true

func skyline_count() -> int:
	if is_mobile:
		return 16 if preset <= Preset.LOW else 24
	return 24 if preset <= Preset.LOW else 36

func shadow_distance() -> float:
	if is_mobile:
		return [26.0, 34.0, 44.0, 52.0][preset]
	return [30.0, 42.0, 55.0, 70.0][preset]

func omni_shadows() -> bool:
	return (not is_mobile) and preset >= Preset.ULTRA

func particle_mul() -> float:
	if is_mobile:
		return [0.35, 0.55, 0.80, 1.0][preset]
	return [0.45, 0.75, 1.0, 1.25][preset]

func max_active_vfx() -> int:
	if is_mobile:
		return [5, 8, 12, 16][preset]
	return [10, 16, 24, 32][preset]

func trail_samples() -> int:
	return 10 if (is_mobile or preset <= Preset.LOW) else 18

func ssao_quality_low() -> bool:
	return preset <= Preset.MEDIUM

func ssr_steps() -> int:
	return [0, 0, 32, 56][preset]


# ---- Input -----------------------------------------------------------------

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_F3:
				cycle_preset()
				_toast("GRAPHICS: " + PRESET_NAMES[preset])
			KEY_F2:
				show_fps = not show_fps
				_fps_layer.visible = show_fps
				_save()
			KEY_F4:
				vsync = not vsync
				apply()
				_save()
				_toast("V-SYNC: " + ("ON" if vsync else "OFF"))
			KEY_F5:
				touch_controls_enabled = not touch_controls_enabled
				touch_override_changed.emit(touch_controls_enabled)
				_toast("TOUCH CONTROLS: " + ("ON" if touch_controls_enabled else "OFF"))
			KEY_F6:
				var lbl := HitstopManager.cycle_pace()
				_toast("COMBAT PACE: " + lbl)
			KEY_F7:
				cycle_fps_cap()
				_toast("TARGET FPS: " + fps_cap_label())


func _process(_delta: float) -> void:
	if show_fps and _fps_label != null:
		var fps := Engine.get_frames_per_second()
		var ms := 1000.0 / maxf(1.0, float(fps))
		_fps_label.text = "%d FPS (%.1f ms) · %dHz PHYS · %s · %s" % [
			fps,
			ms,
			Engine.physics_ticks_per_second,
			PRESET_NAMES[preset],
			HitstopManager.pace_label()
		]


func _build_fps_overlay() -> void:
	_fps_layer = CanvasLayer.new()
	_fps_layer.layer = 120
	add_child(_fps_layer)
	_fps_label = Label.new()
	_fps_label.position = Vector2(12, 8)
	_fps_label.add_theme_font_size_override("font_size", 15)
	_fps_label.add_theme_color_override("font_color", Color(0.55, 1.0, 0.75))
	_fps_label.add_theme_color_override("font_outline_color", Color.BLACK)
	_fps_label.add_theme_constant_override("outline_size", 4)
	_fps_layer.add_child(_fps_label)


var _toast_label: Label
var _toast_tween: Tween


func _toast(msg: String) -> void:
	if _toast_label == null:
		_toast_label = Label.new()
		_toast_label.add_theme_font_size_override("font_size", 18)
		_toast_label.add_theme_color_override("font_outline_color", Color.BLACK)
		_toast_label.add_theme_constant_override("outline_size", 5)
		_toast_label.anchor_left = 0.5
		_toast_label.anchor_right = 0.5
		_toast_label.anchor_top = 0.08
		_toast_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_toast_label.grow_horizontal = Control.GROW_DIRECTION_BOTH
		var layer := CanvasLayer.new()
		layer.layer = 121
		add_child(layer)
		layer.add_child(_toast_label)
	_toast_label.text = msg
	_toast_label.modulate.a = 1.0
	if _toast_tween != null:
		_toast_tween.kill()
	_toast_tween = create_tween()
	_toast_tween.tween_interval(1.1)
	_toast_tween.tween_property(_toast_label, "modulate:a", 0.0, 0.4)


# ---- Persistence -------------------------------------------------------------

func _save() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("graphics", "preset", preset)
	cfg.set_value("graphics", "auto", auto_detected)
	cfg.set_value("graphics", "vsync", vsync)
	cfg.set_value("graphics", "show_fps", show_fps)
	cfg.set_value("graphics", "fps_cap_idx", fps_cap_idx)
	cfg.save(SETTINGS_PATH)


func _load() -> bool:
	var cfg := ConfigFile.new()
	if cfg.load(SETTINGS_PATH) != OK:
		return false
	preset = int(cfg.get_value("graphics", "preset", Preset.MEDIUM))
	auto_detected = bool(cfg.get_value("graphics", "auto", false))
	vsync = bool(cfg.get_value("graphics", "vsync", true))
	show_fps = bool(cfg.get_value("graphics", "show_fps", false))
	fps_cap_idx = clampi(int(cfg.get_value("graphics", "fps_cap_idx", 2)), 0, FPS_CAPS.size() - 1)
	return true
