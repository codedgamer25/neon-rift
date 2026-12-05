shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Clean Genshin Impact Contact Hit-Spark Flare
// Crisp needle-fine 4-point blade contact spark with warm luminous core — never obscures the models.

uniform float u_progress = 0.0;
uniform float u_roll = 0.0;
uniform vec3 u_color_core : source_color = vec3(1.0, 1.0, 1.0);
uniform vec3 u_color_edge : source_color = vec3(0.75, 0.88, 1.0);

void vertex() {
	float sx = length(MODEL_MATRIX[0].xyz);
	float sy = length(MODEL_MATRIX[1].xyz);
	float c = cos(u_roll);
	float s = sin(u_roll);
	vec4 view_pos = VIEW_MATRIX * MODEL_MATRIX[3];
	view_pos.z += 0.12;
	MODELVIEW_MATRIX = mat4(
		vec4(c * sx, s * sx, 0.0, 0.0),
		vec4(-s * sy, c * sy, 0.0, 0.0),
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
	float fade = pow(1.0 - prog, 1.55);

	// Razor-thin needle cross flare + delicate center spark glow
	float len_x = mix(0.95, 0.40, prog);
	float len_y = mix(0.68, 0.25, prog);
	float h_flare = exp(-abs(p.y) * 26.0) * smoothstep(len_x, 0.0, abs(p.x));
	float v_flare = exp(-abs(p.x) * 30.0) * smoothstep(len_y, 0.0, abs(p.y));
	float core_glow = exp(-r * r * 14.0);

	float intensity = clamp(h_flare * 1.1 + v_flare * 0.85 + core_glow * 0.95, 0.0, 1.5);
	float alpha = intensity * fade * 0.84;
	if (alpha < 0.02) {
		discard;
	}

	vec3 col = mix(u_color_edge * 1.15, u_color_core * 1.48, clamp(core_glow + (h_flare + v_flare) * 0.45, 0.0, 1.0));
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.90);
}
