shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Clean Genshin-Style Subtle Ground Telegraph Ring (only visible on heavy/unblockable windups)

uniform vec4 ring_color : source_color = vec4(1.0, 0.84, 0.25, 1.0);
uniform float progress : hint_range(0.0, 1.0) = 0.0;
uniform float opacity : hint_range(0.0, 1.0) = 0.55;

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	if (r > 1.0) {
		discard;
	}
	float outer_line = smoothstep(0.91, 0.945, r) * (1.0 - smoothstep(0.965, 1.0, r));
	float fill_r = mix(0.18, 0.94, clamp(progress, 0.0, 1.0));
	float inner_fill = smoothstep(fill_r + 0.02, fill_r - 0.14, r) * 0.22;
	float closing_edge = exp(-pow((r - fill_r) / 0.035, 2.0)) * 0.72;

	float alpha = (outer_line * 0.75 + inner_fill + closing_edge) * opacity;
	if (alpha < 0.015) {
		discard;
	}
	vec3 col = mix(ring_color.rgb * 1.1, vec3(1.25), closing_edge * 0.45);
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.62);
}
