shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Wuthering Waves Converging Halo + Crisp 4-Point Telegraph Star
// Twin converging golden (parryable) or crimson (unblockable) rings clearly signal exact Counter-Parry timing.

uniform float u_progress = 0.0;
uniform vec3 u_color_edge : source_color = vec3(1.0, 0.88, 0.28);

void vertex() {
	float sx = length(MODEL_MATRIX[0].xyz);
	float sy = length(MODEL_MATRIX[1].xyz);
	vec4 view_pos = VIEW_MATRIX * MODEL_MATRIX[3];
	view_pos.z += 0.22;
	MODELVIEW_MATRIX = mat4(
		vec4(sx, 0.0, 0.0, 0.0),
		vec4(0.0, sy, 0.0, 0.0),
		vec4(0.0, 0.0, 1.0, 0.0),
		view_pos
	);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	if (r > 1.0) {
		discard;
	}

	float prog = clamp(u_progress, 0.0, 1.0);
	float scale_x = prog < 0.24 ? mix(0.35, 1.0, prog / 0.24) : mix(1.0, 0.34, pow((prog - 0.24) / 0.76, 1.1));
	float scale_y = prog < 0.24 ? mix(0.35, 0.88, prog / 0.24) : mix(0.88, 0.16, pow((prog - 0.24) / 0.76, 0.9));

	vec2 gp = vec2(p.x / max(0.08, scale_x), p.y / max(0.05, scale_y));
	float h_flare = exp(-abs(gp.y) * 24.0) * smoothstep(1.0, 0.0, abs(gp.x));
	float v_flare = exp(-abs(gp.x) * 28.0) * smoothstep(0.88, 0.0, abs(gp.y));
	float center = exp(-dot(gp, gp) * 16.0);

	// Stationary inner halo target ring + outer timing ring converging inward
	float inner_ring = smoothstep(0.032, 0.008, abs(r - 0.42)) * 0.72;
	float conv_r = mix(0.92, 0.42, prog);
	float conv_ring = smoothstep(0.036, 0.009, abs(r - conv_r)) * mix(0.58, 1.05, prog);
	float lock_flash = smoothstep(0.76, 0.96, prog) * smoothstep(0.075, 0.012, abs(r - 0.42)) * 0.68;
	float ring_energy = inner_ring + conv_ring + lock_flash;

	float fade_out = 1.0 - smoothstep(0.82, 1.0, prog);
	float alpha = clamp((h_flare * 0.88 + v_flare * 0.68 + center * 1.02 + ring_energy * 0.82) * fade_out, 0.0, 0.92);
	if (alpha < 0.02) {
		discard;
	}
	vec3 col = mix(u_color_edge * 1.18, vec3(1.42, 1.44, 1.48), clamp(center + lock_flash * 0.65 + (h_flare + v_flare) * 0.35, 0.0, 1.0));
	ALBEDO = col;
	ALPHA = alpha;
}
