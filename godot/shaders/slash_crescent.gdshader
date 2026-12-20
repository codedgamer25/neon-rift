shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Hand-authored Sword Slash Smear (Blender frame-by-frame flipbook, art/vfx/author_vfx_blender.py)
// The crescent mesh only bends the drawing: u = along the arc, v = 0 inner wake -> 1 outer cutting edge.
// Atlas: slash_swoosh.png, 8 drawings, 2 cols x 4 rows. R = hot core, G = body, B = rim.

uniform float u_time = 0.0;
uniform float u_progress = 0.55;
uniform float u_dissolve = 0.0;
uniform float u_reverse = 0.0;
uniform float u_frame = 0.0;
uniform vec3 u_color_core : source_color = vec3(1.0, 1.0, 1.0);
uniform vec3 u_color_edge : source_color = vec3(0.66, 0.42, 1.0);
uniform vec3 u_color_aura : source_color = vec3(0.18, 0.28, 0.78);
uniform sampler2D u_flipbook : hint_default_transparent, filter_linear_mipmap, repeat_disable;

const vec2 GRID = vec2(2.0, 4.0);
const float FRAMES = 8.0;

void fragment() {
	float u = mix(UV.x, 1.0 - UV.x, u_reverse);
	vec2 local = clamp(vec2(u, 1.0 - UV.y), vec2(0.003), vec2(0.997));
	float f = clamp(floor(u_frame), 0.0, FRAMES - 1.0);
	vec2 cell = vec2(mod(f, GRID.x), floor(f / GRID.x));
	vec4 m = texture(u_flipbook, (cell + local) / GRID);

	float alpha = m.a * clamp(m.r + m.g * 0.92 + m.b * 0.55, 0.0, 1.0);
	if (alpha < 0.012) {
		discard;
	}
	vec3 col = m.r * u_color_core * 1.35 + m.g * u_color_edge * 1.12 + m.b * u_color_aura * 0.95;
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.94);
}
