shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Clean Genshin Impact Wind-Slip Dash Ribbon Wake
// Soft aerodynamic translucent breeze streaks trailing behind sprint/dash motion.

uniform vec3 u_color : source_color = vec3(0.45, 0.88, 1.0);
uniform float u_opacity = 0.55;

void fragment() {
	float along = smoothstep(0.0, 0.25, UV.x) * smoothstep(1.0, 0.72, UV.x);
	float cross_d = abs(UV.y - 0.5) * 2.0;
	float ribbon = exp(-cross_d * cross_d * 8.5);

	float alpha = along * ribbon * u_opacity * 0.42;
	if (alpha < 0.015) {
		discard;
	}
	vec3 col = mix(u_color * 0.95, vec3(1.18, 1.25, 1.35), ribbon * 0.55);
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.48);
}
