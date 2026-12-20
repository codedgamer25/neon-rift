shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Hand-authored Spark Needle (Blender-painted spark_streak.png) for GPUParticles3D.
// The quad stays aligned to the particle's velocity (particle_flag_align_y) and turns
// around that axis to face the camera, so sparks read as tapered streaks from any angle.
// R = hot core, G = body (particle colour), B = rim.

uniform sampler2D u_streak : hint_default_transparent, filter_linear_mipmap, repeat_disable;

varying float v_phase;

void vertex() {
	v_phase = INSTANCE_CUSTOM.y;
	vec3 origin = MODEL_MATRIX[3].xyz;
	float len_x = length(MODEL_MATRIX[0].xyz);
	float len_y = length(MODEL_MATRIX[1].xyz);
	vec3 axis_y = MODEL_MATRIX[1].xyz / max(len_y, 1e-5);
	vec3 to_cam = normalize(INV_VIEW_MATRIX[3].xyz - origin);
	vec3 axis_x = cross(axis_y, to_cam);
	float lx = length(axis_x);
	axis_x = lx > 1e-4 ? axis_x / lx : normalize(INV_VIEW_MATRIX[0].xyz);
	vec3 axis_z = cross(axis_x, axis_y);
	mat4 world = mat4(vec4(axis_x * len_x, 0.0), vec4(axis_y * len_y, 0.0), vec4(axis_z, 0.0), vec4(origin, 1.0));
	MODELVIEW_MATRIX = VIEW_MATRIX * world;
	MODELVIEW_NORMAL_MATRIX = mat3(MODELVIEW_MATRIX);
}

void fragment() {
	vec4 m = texture(u_streak, clamp(UV, vec2(0.003), vec2(0.997)));
	float fade = 1.0 - v_phase * v_phase;
	float alpha = m.a * clamp(m.r + m.g * 0.95 + m.b * 0.5, 0.0, 1.0) * fade;
	if (alpha < 0.02) {
		discard;
	}
	vec3 tint = min(COLOR.rgb, vec3(1.6));
	ALBEDO = m.r * vec3(1.45) + m.g * tint + m.b * tint * 0.5;
	ALPHA = clamp(alpha, 0.0, 0.96);
}
