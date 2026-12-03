shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never;

// Combat Gods / ZZZ Camera-Facing Asymmetric 4-Point Comic Cross-Star Impact
// Needle-tapered dual X-slash slits, crisp sumi-ink border, Ben-Day halftone pop-art burst, and radial wedges.

uniform float u_progress = 0.0;
uniform float u_roll = 0.0;
uniform vec3 u_color_core : source_color = vec3(1.0, 1.0, 1.0);
uniform vec3 u_color_edge : source_color = vec3(0.22, 0.95, 1.0);

void vertex() {
	float sx = length(MODEL_MATRIX[0].xyz);
	float sy = length(MODEL_MATRIX[1].xyz);
	float c = cos(u_roll);
	float s = sin(u_roll);
	vec4 view_pos = VIEW_MATRIX * MODEL_MATRIX[3];
	view_pos.z += 0.18;
	MODELVIEW_MATRIX = mat4(
		vec4(c * sx, s * sx, 0.0, 0.0),
		vec4(-s * sy, c * sy, 0.0, 0.0),
		vec4(0.0, 0.0, 1.0, 0.0),
		view_pos
	);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	if (r > 1.0) {
		discard;
	}

	float prog = clamp(u_progress, 0.0, 1.0);
	float snap = 1.0 - smoothstep(0.28, 1.0, prog);
	float ang = atan(p.y, p.x);

	// Asymmetric 4-point comic star (wider horizontal spike, razor tips)
	vec2 sp = vec2(p.x * 0.76, p.y * 1.08);
	float star_size = mix(0.92, 0.42, pow(prog, 0.72));
	float star_d = pow(abs(sp.x), 0.46) + pow(abs(sp.y), 0.46);

	float star_ink = 1.0 - step(star_size, star_d);
	float star_fill = 1.0 - step(star_size * 0.80, star_d);
	float star_white = 1.0 - step(star_size * 0.50, star_d);

	// Sharp tapered radial burst spikes shooting outward
	float radial_taper = clamp(1.0 - r, 0.0, 1.0);
	float wedge_wave = step(0.78, cos(ang * 8.0 + 0.35)) + step(0.86, cos(ang * 4.0 - 0.9));
	float ring_start = mix(0.18, 0.48, prog);
	float ring_end = mix(0.62, 0.96, prog);
	float wedge_band = step(ring_start, r) * (1.0 - step(ring_end, r));
	float wedges = clamp(wedge_wave, 0.0, 1.0) * wedge_band;

	// Ben-Day Halftone Pop-Art Dot Ring bursting cleanly on impact
	vec2 ht = vec2(p.x * 13.0 - p.y * 13.0, p.x * 13.0 + p.y * 13.0);
	float ht_dot = 1.0 - step(0.30 * (1.0 - prog * 0.5) * radial_taper * 1.4, length(fract(ht) - 0.5));
	float halftone_ring = ht_dot * step(0.30, r) * (1.0 - step(0.76, r)) * (1.0 - prog);

	// Dual Needle-Tapered Razor X-Cross Slash Slits (taper cleanly to sharp points!)
	float d1_perp = abs(p.x * 0.7071 - p.y * 0.7071);
	float d1_along = abs(p.x * 0.7071 + p.y * 0.7071);
	float d2_perp = abs(p.x * 0.7071 + p.y * 0.7071);
	float d2_along = abs(p.x * 0.7071 - p.y * 0.7071);
	float t1 = clamp(1.0 - d1_along / 0.96, 0.0, 1.0);
	float t2 = clamp(1.0 - d2_along / 0.88, 0.0, 1.0);
	float shrink = 1.0 - prog * 0.42;

	float diag_ink = max(
		step(d1_perp, 0.085 * t1 * shrink) * step(d1_along, 0.96),
		step(d2_perp, 0.068 * t2 * shrink) * step(d2_along, 0.88)
	);
	float diag_fill = max(
		step(d1_perp, 0.058 * t1 * shrink) * step(d1_along, 0.94),
		step(d2_perp, 0.045 * t2 * shrink) * step(d2_along, 0.86)
	);
	float diag_white = max(
		step(d1_perp, 0.032 * t1 * shrink) * step(d1_along, 0.90),
		step(d2_perp, 0.024 * t2 * shrink) * step(d2_along, 0.82)
	);

	float shape_mask = max(max(star_ink, wedges), max(diag_ink, halftone_ring));
	if (shape_mask < 0.5 || snap < 0.04) {
		discard;
	}

	vec3 ink_col = vec3(0.003, 0.005, 0.016);
	vec3 col = ink_col;
	col = mix(col, u_color_edge * 1.95, clamp(star_fill + diag_fill + wedges * 0.90 + halftone_ring * 0.78, 0.0, 1.0));
	col = mix(col, u_color_core * 2.55, clamp(star_white + diag_white, 0.0, 1.0));

	ALBEDO = col;
	ALPHA = clamp(snap * 1.18, 0.0, 0.98);
}
