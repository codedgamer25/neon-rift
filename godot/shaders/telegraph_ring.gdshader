shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

uniform vec4 ring_color : source_color = vec4(1.0, 0.84, 0.2, 1.0);
uniform float progress : hint_range(0.0, 1.0) = 0.0;
uniform float opacity : hint_range(0.0, 1.0) = 0.85;

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	if (r > 1.0 || r < 0.18) {
		discard;
	}
	float ang = atan(p.y, p.x);
	float seg = step(0.18, abs(sin(ang * 3.0 + TIME * 4.0)));
	float outer_band = smoothstep(0.84, 0.88, r) * (1.0 - smoothstep(0.95, 0.99, r)) * seg;

	float fill_r = mix(0.22, 0.86, clamp(progress, 0.0, 1.0));
	float closing_ring = smoothstep(fill_r - 0.06, fill_r, r) * (1.0 - smoothstep(fill_r, fill_r + 0.04, r));

	float alpha = max(outer_band, closing_ring * 1.15) * opacity;
	if (alpha < 0.02) {
		discard;
	}
	vec3 col = mix(ring_color.rgb * 1.4, vec3(1.0), closing_ring * 0.55);
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.95);
}
