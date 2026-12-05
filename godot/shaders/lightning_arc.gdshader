shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Clean Genshin Impact Electro Filament Lightning Arc (slender luminous arc, zero thick black border)

uniform vec3 u_color : source_color = vec3(0.65, 0.55, 1.0);
uniform float u_opacity = 0.85;

void fragment() {
	float end_taper = smoothstep(0.0, 0.14, UV.x) * smoothstep(1.0, 0.86, UV.x);
	float d = abs(UV.y - 0.5) * 2.0;
	float core = exp(-d * d * 24.0);
	float halo = exp(-d * d * 5.0) * 0.45;

	float alpha = (core + halo) * end_taper * u_opacity * 0.78;
	if (alpha < 0.015) {
		discard;
	}
	vec3 col = mix(u_color * 1.15, vec3(1.48, 1.50, 1.62), core * 0.85);
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.86);
}
