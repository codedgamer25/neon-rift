shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never;

// Combat Gods / ZZZ Vital-View Chromatic Speed-Chevron Dash & Weave Wake

uniform vec3 u_color : source_color = vec3(0.22, 0.95, 1.0);
uniform float u_opacity = 0.85;

void fragment() {
	float chevron_coord = UV.x + abs(UV.y - 0.5) * 0.55;
	float head_mask = step(0.16, chevron_coord) * (1.0 - step(0.97, chevron_coord));
	float stripe_f = fract(chevron_coord * 6.5);
	float stripes = step(0.42, stripe_f);
	float edge_mask = 1.0 - step(0.47, abs(UV.y - 0.5));

	float mask = head_mask * stripes * edge_mask;
	if (mask < 0.5) {
		discard;
	}

	float ink_rim = step(stripe_f, 0.50);
	vec3 ink_col = vec3(0.004, 0.006, 0.018);
	vec3 chroma = mix(vec3(0.01, 0.88, 1.0), vec3(1.0, 0.04, 0.36), step(0.68, stripe_f));
	vec3 col = mix(u_color * 1.65, chroma * 1.85, 0.45);
	col = mix(col, ink_col, ink_rim * 0.72);

	float alpha = clamp(UV.x * 0.82 * u_opacity, 0.0, 0.78);
	if (alpha < 0.03) {
		discard;
	}
	ALBEDO = col;
	ALPHA = alpha;
}
