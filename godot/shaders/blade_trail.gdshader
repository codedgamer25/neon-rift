shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Clean Genshin Impact Luminous Weapon Ribbon Trail
// Follows the live 3D blade tip with silky alpha fade and crisp glowing cutting edge.

void fragment() {
	float u = clamp(1.0 - UV.x, 0.0, 1.0); // 1 = live blade edge, 0 = oldest tail
	float v = UV.y; // 0 = hilt, 1 = blade tip

	float len_fade = pow(u, 1.45) * smoothstep(0.0, 0.18, u);
	float blade_profile = smoothstep(0.14, 0.72, v) * (1.0 - smoothstep(0.96, 1.0, v));
	float razor_tip = smoothstep(0.84, 0.96, v) * (1.0 - smoothstep(0.97, 1.0, v));
	float silk_streak = 0.82 + 0.18 * sin(v * 24.0 + u * 5.0);

	vec3 col = mix(COLOR.rgb * 1.05, vec3(1.38, 1.42, 1.50), razor_tip * 0.82);
	float alpha = len_fade * blade_profile * silk_streak * COLOR.a * 0.62;
	if (alpha < 0.015) {
		discard;
	}
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.74);
}
