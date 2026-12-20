shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Soft slanted golden sunbeam / god-ray shafts filtering through the ancient forest canopy.
// Fades vertically, softens grazing edges, and shimmers subtly with drifting sun motes.

uniform vec3 u_color : source_color = vec3(1.0, 0.86, 0.58);
uniform float u_opacity : hint_range(0.0, 0.6) = 0.16;

void fragment() {
	float v_fade = smoothstep(0.0, 0.28, UV.y) * (1.0 - smoothstep(0.68, 1.0, UV.y));
	float h_edge = smoothstep(0.0, 0.34, UV.x) * (1.0 - smoothstep(0.66, 1.0, UV.x));
	float fres = pow(abs(dot(normalize(NORMAL), normalize(VIEW))), 1.35);
	float shimmer = 0.84 + 0.16 * sin(UV.y * 10.0 - TIME * 0.45 + UV.x * 6.0);
	float mote = 0.90 + 0.10 * sin(UV.x * 28.0 + TIME * 0.8) * cos(UV.y * 19.0 - TIME * 0.55);

	float alpha = v_fade * h_edge * fres * shimmer * mote * u_opacity;
	if (alpha < 0.005) {
		discard;
	}
	ALBEDO = u_color * (0.9 + 0.25 * UV.y);
	ALPHA = clamp(alpha, 0.0, 0.32);
}
