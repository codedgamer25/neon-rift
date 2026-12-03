shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never;

// Combat Gods Jagged 3D Electric Lightning Arc Ribbon
// Blinding HDR white core framed by vivid electric color and hairline dark indigo ink edge.

uniform vec3 u_color : source_color = vec3(0.35, 0.92, 1.0);
uniform float u_opacity = 0.95;

void fragment() {
	float end_taper = smoothstep(0.0, 0.09, UV.x) * smoothstep(1.0, 0.91, UV.x);
	float d = abs(UV.y - 0.5) * 2.0;
	if (d > end_taper || end_taper < 0.05) {
		discard;
	}
	float norm_d = d / max(0.05, end_taper);
	float white_core = 1.0 - step(0.38, norm_d);
	float neon_mid = step(0.38, norm_d) * (1.0 - step(0.80, norm_d));
	float ink_rim = step(0.80, norm_d);

	vec3 ink_col = vec3(0.004, 0.006, 0.022);
	vec3 col = u_color * 2.15;
	col = mix(col, vec3(2.85, 2.90, 3.10), white_core);
	col = mix(col, ink_col, ink_rim * 0.88);
	// Slight bright inner flicker on mid band
	col += u_color * neon_mid * 0.35;

	float alpha = clamp(u_opacity * end_taper * 1.15, 0.0, 0.98);
	if (alpha < 0.04) {
		discard;
	}
	ALBEDO = col;
	ALPHA = alpha;
}
