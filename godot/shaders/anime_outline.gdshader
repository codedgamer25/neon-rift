shader_type spatial;
render_mode unshaded, cull_front, depth_draw_opaque;

// Clean Genshin / Wuthering Waves inverted-hull ink outline.
uniform float u_outline_width : hint_range(0.0, 0.03) = 0.0042;
uniform vec3 u_outline_color : source_color = vec3(0.075, 0.065, 0.115);

void vertex() {
	VERTEX += normalize(NORMAL) * u_outline_width;
}

void fragment() {
	ALBEDO = u_outline_color;
}
