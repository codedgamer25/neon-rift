shader_type canvas_item;

// Combat Gods Sakuga 2D Overlay:
// Crisp radial anime manga speed-lines framing ALL 4 screen edges + high-contrast dark-ink
// impact-frame spikes + cyan/magenta chromatic corner split. Zero screen copy -> 60 FPS mobile-safe!

uniform float u_speed_alpha = 0.0;
uniform float u_impact_alpha = 0.0;
uniform float u_flash_alpha = 0.0;
uniform vec3 u_accent : source_color = vec3(1.0, 0.90, 0.28);
uniform vec3 u_flash_color : source_color = vec3(1.0, 0.95, 0.78);

float hash11(float p) {
	p = fract(p * 0.1031);
	p *= p + 33.33;
	p *= p + p;
	return fract(p);
}

void fragment() {
	// Normalize to [-1, 1] on BOTH axes so speed-lines frame top, bottom, left & right evenly!
	vec2 p = (UV - vec2(0.5)) * 2.0;
	float r = length(p); // 1.0 at all 4 edge midpoints, 1.414 at corners
	float ang = atan(p.y, p.x);

	vec3 out_col = vec3(0.0);
	float out_a = 0.0;

	// 1. Anime Radial Manga Speed-Lines around perimeter
	float line_power = max(u_speed_alpha, u_impact_alpha * 1.15);
	if (line_power > 0.005) {
		float tick = floor(TIME * 24.0);
		float sector_count = 72.0;
		float ang_norm = (ang + 3.14159265) / 6.2831853;
		float sec_id = floor(ang_norm * sector_count);
		float sec_f = fract(ang_norm * sector_count) - 0.5;

		float rnd = hash11(sec_id + tick * 13.7);
		float rnd2 = hash11(sec_id * 3.1 + tick * 7.3);

		// Keep center 66% crystal clear for readable combat; frame edges with crisp needles
		float inner_r = mix(0.84, 0.64, clamp(u_impact_alpha, 0.0, 1.0)) + rnd * 0.26;
		float r_mask = smoothstep(inner_r, inner_r + 0.14, r);

		float half_w = mix(0.09, 0.30, rnd2) * clamp((r - inner_r) * 2.2, 0.0, 1.0);
		float wedge = (1.0 - step(half_w, abs(sec_f))) * step(inner_r, r);

		// High-contrast mix of blazing white/accent needles + dark sumi-ink manga focus lines
		float is_ink = step(0.55, rnd2) * step(0.15, u_impact_alpha);
		vec3 needle_col = mix(mix(vec3(1.0), u_accent, 0.42), vec3(0.015, 0.02, 0.06), is_ink);
		float needle_a = wedge * r_mask * clamp(line_power * (0.55 + 0.45 * rnd), 0.0, 0.88);

		out_col = needle_col;
		out_a = needle_a;
	}

	// 2. Combat Gods Sakuga Impact-Frame Rim Burst & Chromatic Edge Split
	if (u_impact_alpha > 0.005) {
		float vig = smoothstep(0.76, 1.32, r);
		float spike = step(0.58, cos(ang * 16.0 + floor(TIME * 28.0) * 1.7));
		float rim_ink = vig * (0.58 + 0.38 * spike) * u_impact_alpha;

		vec3 chroma = p.x > 0.0 ? vec3(0.08, 0.95, 1.0) : vec3(1.0, 0.14, 0.48);
		float chroma_band = smoothstep(0.92, 1.35, r) * (0.45 + 0.55 * spike) * u_impact_alpha * 0.62;

		vec3 impact_col = mix(vec3(0.012, 0.018, 0.055), chroma, clamp(chroma_band * 1.35, 0.0, 0.72));
		float combined_a = clamp(max(out_a, rim_ink * 0.82), 0.0, 0.90);
		out_col = mix(impact_col, out_col, clamp(out_a / max(0.001, combined_a), 0.0, 1.0));
		out_a = combined_a;
	}

	// 3. Crisp Screen Impact Flash
	if (u_flash_alpha > 0.003) {
		float fa = clamp(u_flash_alpha, 0.0, 0.46);
		out_col = mix(out_col, u_flash_color, clamp(fa / max(0.001, out_a + fa * (1.0 - out_a)), 0.0, 1.0));
		out_a = clamp(out_a + fa * (1.0 - out_a), 0.0, 0.88);
	}

	COLOR = vec4(out_col, out_a);
}
