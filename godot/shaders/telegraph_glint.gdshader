shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Hand-authored Counter-Parry Halo + Telegraph Glint (Blender frame-by-frame flipbook)
// Outer brush ring converges onto the fixed target ring; drawing 6 is the "lock" flash = parry now.
// Atlas: halo_glint.png, 8 drawings, 4 cols x 2 rows. R = hot core, G = body, B = rim.

uniform float u_progress = 0.0;
uniform vec3 u_color_edge : source_color = vec3(1.0, 0.88, 0.28);
uniform sampler2D u_flipbook : hint_default_transparent, filter_linear_mipmap, repeat_disable;

const vec2 GRID = vec2(4.0, 2.0);
const float FRAMES = 8.0;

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
	float f = clamp(floor(clamp(u_progress, 0.0, 0.9999) * FRAMES), 0.0, FRAMES - 1.0);
	vec2 cell = vec2(mod(f, GRID.x), floor(f / GRID.x));
	vec2 local = clamp(UV, vec2(0.003), vec2(0.997));
	vec4 m = texture(u_flipbook, (cell + local) / GRID);

	float alpha = m.a * clamp(m.r + m.g * 0.95 + m.b * 0.5, 0.0, 1.0);
	if (alpha < 0.02) {
		discard;
	}
	vec3 col = m.r * vec3(1.42, 1.44, 1.48) + m.g * u_color_edge * 1.18 + m.b * u_color_edge * 0.6;
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.94);
}
