shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never;

// Combat Gods / ZZZ Defensive Assist Gold (Parryable) & Unblockable Crimson Crosshair Glint
// Both horizontal & vertical spikes taper cleanly to razor anime flare points with vibrant color + HDR white core!

uniform float u_progress = 0.0;
uniform vec3 u_color_edge : source_color = vec3(1.0, 0.86, 0.18);

void vertex() {
	float sx = length(MODEL_MATRIX[0].xyz);
	float sy = length(MODEL_MATRIX[1].xyz);
	vec4 view_pos = VIEW_MATRIX * MODEL_MATRIX[3];
	view_pos.z += 0.30;
	MODELVIEW_MATRIX = mat4(
		vec4(sx, 0.0, 0.0, 0.0),
		vec4(0.0, sy, 0.0, 0.0),
		vec4(0.0, 0.0, 1.0, 0.0),
		view_pos
	);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float prog = clamp(u_progress, 0.0, 1.0);

	// Fast snap open (0..0.22), then collapse vertically into a razor horizontal lens flare (0.22..1.0)
	float scale_x = prog < 0.22
		? mix(0.28, 1.0, prog / 0.22)
		: mix(1.0, 0.14, pow((prog - 0.22) / 0.78, 1.15));
	float scale_y = prog < 0.22
		? mix(0.28, 1.0, prog / 0.22)
		: mix(1.0, 0.06, pow((prog - 0.22) / 0.78, 0.85));

	vec2 gp = vec2(p.x / max(0.08, scale_x), p.y / max(0.06, scale_y));
	float cross_d = pow(abs(gp.x * 0.82), 0.45) + pow(abs(gp.y * 1.14), 0.45);

	// Needle-tapered horizontal & vertical anime flare needles (no blunt rectangles!)
	float h_taper = clamp(1.0 - abs(gp.x) / 0.98, 0.0, 1.0);
	float v_taper = clamp(1.0 - abs(gp.y) / 0.90, 0.0, 1.0);

	float h_ink = step(abs(gp.y), 0.062 * h_taper) * step(abs(gp.x), 0.98);
	float v_ink = step(abs(gp.x), 0.052 * v_taper) * step(abs(gp.y), 0.90);
	float ink_mask = max(1.0 - step(0.88, cross_d), max(h_ink, v_ink));
	if (ink_mask < 0.5) {
		discard;
	}

	float h_fill = step(abs(gp.y), 0.042 * h_taper) * step(abs(gp.x), 0.95);
	float v_fill = step(abs(gp.x), 0.034 * v_taper) * step(abs(gp.y), 0.86);
	float fill_mask = max(1.0 - step(0.73, cross_d), max(h_fill, v_fill));

	float h_core = step(abs(gp.y), 0.020 * h_taper) * step(abs(gp.x), 0.85);
	float v_core = step(abs(gp.x), 0.016 * v_taper) * step(abs(gp.y), 0.74);
	float core_mask = max(1.0 - step(0.46, cross_d), max(h_core, v_core));

	vec3 ink_col = vec3(0.003, 0.005, 0.016);
	vec3 col = mix(ink_col, u_color_edge * 2.15, fill_mask);
	col = mix(col, vec3(2.85, 2.90, 3.05), core_mask);

	float alpha = 1.0 - smoothstep(0.76, 1.0, prog);
	if (alpha < 0.04) {
		discard;
	}
	ALBEDO = col;
	ALPHA = alpha;
}
