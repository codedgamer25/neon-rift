shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Clean Genshin Impact Pinpoint Slash Gleam (Raiden / Ayaka-style slender luminous flash line)

uniform float u_progress = 0.0;
uniform vec3 u_color_core : source_color = vec3(1.0, 1.0, 1.0);
uniform vec3 u_color_edge : source_color = vec3(0.60, 0.82, 1.0);

void fragment() {
	float len_taper = pow(max(sin(clamp(UV.x, 0.0, 1.0) * 3.14159265), 0.0), 0.72);
	float pinch = u_progress < 0.16
		? smoothstep(0.0, 0.16, u_progress)
		: pow(clamp(1.0 - (u_progress - 0.16) / 0.84, 0.0, 1.0), 1.6);

	float dist_y = abs(UV.y - 0.5) * 2.0;
	float half_h = max(0.02, 0.46 * len_taper * pinch);
	float core_beam = exp(-pow(dist_y / max(0.03, half_h * 0.35), 2.0));
	float soft_halo = exp(-pow(dist_y / max(0.05, half_h), 2.0)) * 0.55;

	float alpha = (core_beam + soft_halo) * len_taper * pinch * 0.78;
	if (alpha < 0.015) {
		discard;
	}
	vec3 col = mix(u_color_edge * 1.15, u_color_core * 1.48, clamp(core_beam, 0.0, 1.0));
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.85);
}
