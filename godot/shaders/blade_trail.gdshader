shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never;

// Combat Gods / ZZZ Sumi-Ink Bordered Razor Katana Ribbon Trail
// UV.x = 0.0 (live leading weapon edge) -> 1.0 (oldest tail)
// UV.y = 0.0 (inner hilt track) -> 1.0 (outer razor blade tip)

float hash21(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void fragment() {
	float u = clamp(1.0 - UV.x, 0.0, 1.0); // 1 = live weapon edge, 0 = oldest tail
	float v = UV.y;

	float taper = pow(max(sin(u * 3.14159265), 0.0), 0.48);
	float band_low = 0.18 + (1.0 - taper) * 0.46;
	if (v < band_low) {
		discard;
	}

	// Stepped angular ink cutouts eroding the older tail
	float cell = hash21(floor(vec2(u * 22.0 - TIME * 16.0, v * 8.0)));
	float tail_mask = step(0.14, u + cell * 0.28);
	if (tail_mask < 0.5) {
		discard;
	}

	// Bold sumi-ink outer & inner comic margins
	float ink_margin = clamp(step(v, band_low + 0.095) + step(0.945, v), 0.0, 1.0);
	float white_razor = step(0.79, v) * (1.0 - step(0.945, v));
	float inner_streak = step(0.89, sin(v * 38.0 + u * 9.0)) * (1.0 - ink_margin);
	float chroma_edge = step(band_low + 0.095, v) * step(v, band_low + 0.165);

	vec3 ink_col = vec3(0.004, 0.006, 0.018);
	vec3 chroma_col = mix(vec3(0.01, 0.88, 1.0), vec3(1.0, 0.04, 0.36), step(0.5, u));
	vec3 col = mix(COLOR.rgb * 1.65, vec3(2.35, 2.40, 2.55), clamp(white_razor + inner_streak * 0.65, 0.0, 1.0));
	col = mix(col, chroma_col * 1.55, chroma_edge * 0.55);
	col = mix(col, ink_col, ink_margin);

	float alpha = clamp(taper * 1.32 * COLOR.a, 0.0, 0.96);
	if (alpha < 0.04) {
		discard;
	}
	ALBEDO = col;
	ALPHA = alpha;
}
