shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Clean Genshin Impact Expanding Air / Elemental Pressure Ripple
// Subtle translucent feathered ring — zero chunky tech-ticks or opaque neon doughnuts.

uniform float u_time = 0.0;
uniform float u_progress = 0.0;
uniform vec3 u_color_core : source_color = vec3(1.0, 1.0, 1.0);
uniform vec3 u_color_edge : source_color = vec3(0.45, 0.88, 1.0);

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	if (r > 1.0) {
		discard;
	}

	float prog = clamp(u_progress, 0.0, 1.0);
	float band_w = mix(0.11, 0.045, prog);
	float ring_c = 0.86;
	float primary = exp(-pow((r - ring_c) / band_w, 2.0));
	float inner_echo = exp(-pow((r - 0.64) / (band_w * 0.75), 2.0)) * 0.28 * (1.0 - prog);

	// Gentle organic angular shimmer
	float ang = atan(p.y, p.x);
	float shimmer = 0.84 + 0.16 * sin(ang * 4.0 + u_time * 3.0);

	float fade = pow(1.0 - prog, 1.35) * smoothstep(0.0, 0.08, prog);
	float alpha = (primary + inner_echo) * shimmer * fade * 0.56;
	if (alpha < 0.015) {
		discard;
	}

	vec3 col = mix(u_color_edge * 1.10, u_color_core * 1.38, smoothstep(0.55, 0.96, primary));
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.68);
}
