shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

void fragment() {
	// UV.x = 0 (newest leading edge) .. 1 (oldest tail)
	// UV.y = 0 (inner hilt track) .. 1 (outer razor blade tip)
	float age_fade = pow(clamp(1.0 - UV.x, 0.0, 1.0), 1.65);
	float edge_sharp = smoothstep(0.15, 0.92, UV.y);
	float razor_tip = smoothstep(0.78, 0.99, UV.y);

	vec3 col = mix(COLOR.rgb * 1.35, vec3(1.0, 1.0, 1.0), razor_tip * 0.78);
	float alpha = COLOR.a * age_fade * (0.28 + edge_sharp * 0.72);
	if (alpha < 0.01) {
		discard;
	}
	ALBEDO = col * 1.8;
	ALPHA = clamp(alpha, 0.0, 0.95);
}
