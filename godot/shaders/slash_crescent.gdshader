shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never;

// Combat Gods / ZZZ 3D Inked Crescent Slash Arc
// Balanced vivid neon body, 45-degree Ben-Day comic halftones, speed-slit gaps,
// bold sumi-ink outer/inner borders, razor white leading edge, and RGB chromatic fringe!

uniform float u_time = 0.0;
uniform float u_progress = 0.55;
uniform float u_dissolve = 0.0;
uniform float u_reverse = 0.0;
uniform vec3 u_color_core : source_color = vec3(1.0, 1.0, 1.0);
uniform vec3 u_color_edge : source_color = vec3(0.76, 0.33, 1.0);
uniform vec3 u_color_aura : source_color = vec3(0.09, 0.22, 0.72);

float hash21(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
		mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
		u.y
	);
}

void fragment() {
	float u = mix(UV.x, 1.0 - UV.x, u_reverse);
	float v = UV.y; // 0 = inner wake, 1 = outer razor cutting edge

	float head_cut = 1.0 - step(u_progress, u);
	float dist_behind = max(0.0, u_progress - u);
	float tail_len = 0.90;
	float tail_frac = clamp(1.0 - dist_behind / tail_len, 0.0, 1.0);
	if (head_cut < 0.5 || tail_frac <= 0.01) {
		discard;
	}

	float end_taper = pow(max(sin(clamp(u, 0.0, 1.0) * 3.14159265), 0.0), 0.40);
	float tail_taper = pow(tail_frac, 0.62);

	float band_id = floor(v * 18.0);
	float streak_rand = hash21(vec2(band_id, 7.3));
	float long_noise = vnoise(vec2(u * 9.0 - u_time * 7.5 + streak_rand * 3.0, band_id * 0.7));
	float streak_keep = step(u_dissolve, (tail_frac * 0.80 + long_noise * 0.45) - streak_rand * 0.15);
	if (streak_keep < 0.5) {
		discard;
	}

	float half_band = 0.48 * end_taper * tail_taper;
	if (half_band < 0.025) {
		discard;
	}

	float center_v = 0.60;
	float dist_from_ribbon = abs(v - center_v) / half_band;
	if (dist_from_ribbon > 1.0) {
		discard;
	}

	// Sharp longitudinal speed-slit gaps slicing through the inner wake
	float slit_wave = sin(v * 42.0 + streak_rand * 2.5);
	float inner_slit_gap = step(0.12, slit_wave + (v - 0.32) * 1.4 - u_dissolve * 0.60);
	if (v < center_v - 0.08 && dist_from_ribbon > 0.46 && inner_slit_gap < 0.5) {
		discard;
	}

	// Bold Sumi-Ink Comic Outer & Inner Border
	float ink_edge = step(0.79, dist_from_ribbon);
	float mid_band = step(0.32, dist_from_ribbon) * (1.0 - ink_edge);

	// 45-degree rotated Ben-Day Halftone Comic Screen in the inner wake
	vec2 ht_coord = vec2(u * 62.0, v * 30.0);
	vec2 ht_rot = vec2(ht_coord.x * 0.7071 - ht_coord.y * 0.7071, ht_coord.x * 0.7071 + ht_coord.y * 0.7071);
	float ht_dot = length(fract(ht_rot) - 0.5);
	float halftone_ink = (1.0 - step(0.34 * dist_from_ribbon, ht_dot)) * step(v, center_v + 0.02) * (1.0 - ink_edge);

	// Crisp razor white leading blade edge (leaves rich colored neon & halftone body clearly visible!)
	float razor_band = step(0.77, v) * step(dist_from_ribbon, 0.79);
	float inner_speed_line = step(0.92, sin(v * 38.0 + u * 6.0)) * step(dist_from_ribbon, 0.68);
	float head_flare = step(abs(u - min(u_progress, 0.96)), 0.08) * step(dist_from_ribbon, 0.76);

	// Vivid Cyan/Magenta RGB chromatic split fringe right inside the ink border
	float chroma_fringe = step(0.70, dist_from_ribbon) * step(dist_from_ribbon, 0.81);
	vec3 chroma_col = mix(vec3(0.01, 0.88, 1.0), vec3(1.0, 0.03, 0.34), step(center_v, v));

	vec3 ink_col = vec3(0.003, 0.005, 0.016);
	vec3 col = mix(u_color_aura * 1.55, u_color_edge * 2.10, 1.0 - mid_band * 0.30);
	col = mix(col, ink_col, halftone_ink * 0.88);
	col = mix(col, u_color_core * 2.55, clamp(razor_band + head_flare + inner_speed_line * 0.68, 0.0, 1.0));
	col = mix(col, chroma_col * 1.95, chroma_fringe * 0.74);
	col = mix(col, ink_col, ink_edge);

	float alpha = (1.0 - smoothstep(0.78, 1.02, u_dissolve)) * 0.98;
	if (alpha < 0.04) {
		discard;
	}
	ALBEDO = col;
	ALPHA = alpha;
}
