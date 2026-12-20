shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never;

// Hand-authored Cel-Painted Dust Puff (Blender frame-by-frame flipbook) for GPUParticles3D.
// Atlas: dust_puff.png, 8 drawings, 4 cols x 2 rows. R = mid tone, G = rim-light, B = shadow.
// Particle life phase (INSTANCE_CUSTOM.y) picks the drawing; INSTANCE_CUSTOM.x rolls the puff.

uniform vec3 u_mid : source_color = vec3(0.70, 0.71, 0.76);
uniform vec3 u_light : source_color = vec3(0.93, 0.92, 0.88);
uniform vec3 u_shadow : source_color = vec3(0.40, 0.41, 0.50);
uniform float u_opacity = 0.82;
uniform sampler2D u_flipbook : hint_default_transparent, filter_linear_mipmap, repeat_disable;

const vec2 GRID = vec2(4.0, 2.0);
const float FRAMES = 8.0;

varying float v_phase;

void vertex() {
	v_phase = INSTANCE_CUSTOM.y;
	mat4 mat_world = mat4(normalize(INV_VIEW_MATRIX[0]), normalize(INV_VIEW_MATRIX[1]), normalize(INV_VIEW_MATRIX[2]), MODEL_MATRIX[3]);
	float a = INSTANCE_CUSTOM.x;
	mat_world = mat_world * mat4(vec4(cos(a), -sin(a), 0.0, 0.0), vec4(sin(a), cos(a), 0.0, 0.0), vec4(0.0, 0.0, 1.0, 0.0), vec4(0.0, 0.0, 0.0, 1.0));
	MODELVIEW_MATRIX = VIEW_MATRIX * mat_world;
	MODELVIEW_MATRIX = MODELVIEW_MATRIX * mat4(
		vec4(length(MODEL_MATRIX[0].xyz), 0.0, 0.0, 0.0),
		vec4(0.0, length(MODEL_MATRIX[1].xyz), 0.0, 0.0),
		vec4(0.0, 0.0, length(MODEL_MATRIX[2].xyz), 0.0),
		vec4(0.0, 0.0, 0.0, 1.0)
	);
	MODELVIEW_NORMAL_MATRIX = mat3(MODELVIEW_MATRIX);
}

void fragment() {
	float f = clamp(floor(clamp(v_phase, 0.0, 0.9999) * FRAMES), 0.0, FRAMES - 1.0);
	vec2 cell = vec2(mod(f, GRID.x), floor(f / GRID.x));
	vec2 local = clamp(UV, vec2(0.003), vec2(0.997));
	vec4 m = texture(u_flipbook, (cell + local) / GRID);
	if (m.a < 0.02) {
		discard;
	}
	ALBEDO = m.r * u_mid + m.g * u_light + m.b * u_shadow;
	ALPHA = m.a * u_opacity;
}
