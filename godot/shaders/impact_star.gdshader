shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Hand-authored Hit Flash (Blender frame-by-frame flipbook)
// Atlas: impact_star.png, 8 drawings, 4 cols x 2 rows. R = hot core, G = body, B = rim.
// Billboarded, with a random roll so repeated hits never look stamped.

uniform float u_progress = 0.0;
uniform float u_roll = 0.0;
uniform vec3 u_color_core : source_color = vec3(1.0, 1.0, 1.0);
uniform vec3 u_color_edge : source_color = vec3(0.75, 0.88, 1.0);
uniform sampler2D u_flipbook : hint_default_transparent, filter_linear_mipmap, repeat_disable;

const vec2 GRID = vec2(4.0, 2.0);
const float FRAMES = 8.0;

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
	float f = clamp(floor(clamp(u_progress, 0.0, 0.9999) * FRAMES), 0.0, FRAMES - 1.0);
	vec2 cell = vec2(mod(f, GRID.x), floor(f / GRID.x));
	vec2 local = clamp(UV, vec2(0.003), vec2(0.997));
	vec4 m = texture(u_flipbook, (cell + local) / GRID);

	float alpha = m.a * clamp(m.r + m.g * 0.95 + m.b * 0.55, 0.0, 1.0);
	if (alpha < 0.015) {
		discard;
	}
	vec3 col = m.r * u_color_core * 1.45 + m.g * u_color_edge * 1.15 + m.b * u_color_edge * 0.6;
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.95);
}
