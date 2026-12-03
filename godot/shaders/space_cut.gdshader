shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never;

// Combat Gods / ZZZ Anime Space-Cut Tear
// Calligraphic pitch-black ink heart framed by blinding HDR white split,
// cyan/magenta RGB chromatic outer split, and blazing center diamond cross-glint.

uniform float u_progress = 0.0;
uniform vec3 u_color_core : source_color = vec3(1.0, 1.0, 1.0);
uniform vec3 u_color_edge : source_color = vec3(0.22, 0.95, 1.0);

void fragment() {
	float len_taper = pow(max(sin(clamp(UV.x, 0.0, 1.0) * 3.14159265), 0.0), 0.42);

	float pinch = u_progress < 0.18
		? smoothstep(0.0, 0.18, u_progress)
		: 1.0 - pow(clamp((u_progress - 0.18) / 0.82, 0.0, 1.0), 1.4);

	float dist_y = abs(UV.y - 0.5) * 2.0;
	float half_h = max(0.04, 0.80 * len_taper * pinch);
	if (dist_y > half_h) {
		discard;
	}

	float norm_y = dist_y / half_h;
	float dark_heart = step(norm_y, 0.28);
	float white_split = step(0.28, norm_y) * step(norm_y, 0.58);
	float chroma_split = step(0.76, norm_y);
	vec3 chroma_col = UV.y > 0.5 ? vec3(0.01, 0.88, 1.0) : vec3(1.0, 0.04, 0.36);

	vec3 col = u_color_edge * 1.75;
	col = mix(col, u_color_core * 2.45, white_split);
	col = mix(col, vec3(0.002, 0.003, 0.012), dark_heart);
	col = mix(col, chroma_col * 1.75, chroma_split * 0.82);

	// Blazing center diamond cross-glint
	vec2 sp = vec2((UV.x - 0.5) * 8.0, (UV.y - 0.5) * 2.8);
	float center_star = 1.0 - step(0.56 * pinch, pow(abs(sp.x), 0.52) + pow(abs(sp.y), 0.52));
	col = mix(col, vec3(2.65, 2.70, 2.85), center_star * 0.88);

	float alpha = clamp(pinch * 1.28, 0.0, 0.97);
	if (alpha < 0.04) {
		discard;
	}
	ALBEDO = col;
	ALPHA = alpha;
}
