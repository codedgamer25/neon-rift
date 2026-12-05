shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Clean Genshin Impact Fine Elemental Spark Motes & Luminous Petals (Single-Draw-Call MultiMesh)

varying float v_shape;

void vertex() {
	v_shape = INSTANCE_CUSTOM.x;
	float sx = length(MODEL_MATRIX[0].xyz);
	float sy = length(MODEL_MATRIX[1].xyz);
	float r = INSTANCE_CUSTOM.y;
	float c = cos(r);
	float s = sin(r);
	MODELVIEW_MATRIX = mat4(
		vec4(c * sx, s * sx, 0.0, 0.0),
		vec4(-s * sy, c * sy, 0.0, 0.0),
		vec4(0.0, 0.0, 1.0, 0.0),
		VIEW_MATRIX * MODEL_MATRIX[3]
	);
}

void fragment() {
	if (COLOR.a < 0.02) {
		discard;
	}
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	if (r > 1.0) {
		discard;
	}

	float mask = 0.0;
	if (v_shape > 1.5) {
		// Delicate 4-point diamond glint mote
		float h = exp(-abs(p.y) * 14.0) * smoothstep(0.9, 0.0, abs(p.x));
		float v = exp(-abs(p.x) * 14.0) * smoothstep(0.9, 0.0, abs(p.y));
		mask = clamp(h + v + exp(-r * r * 12.0), 0.0, 1.0);
	} else {
		// Elongated soft glowing spark / ember fleck
		float d = length(vec2(p.x * 1.5, p.y * 0.72));
		mask = exp(-d * d * 5.2);
	}

	float alpha = mask * COLOR.a * 0.72;
	if (alpha < 0.02) {
		discard;
	}
	vec3 col = mix(COLOR.rgb * 1.15, vec3(1.45, 1.48, 1.55), mask * 0.52);
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.80);
}
