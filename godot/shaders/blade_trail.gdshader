shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Hand-authored Weapon Ribbon Trail (Blender-painted streak texture: trail_streak.png)
// UV.x: 0 = live blade edge -> 1 = oldest tail. UV.y: 0 = hilt -> 1 = blade tip.
// Texture x: 0 = frayed old tail -> 1 = live edge; texture top = tip. R = core, G = body, B = rim.

uniform sampler2D u_streak : hint_default_transparent, filter_linear_mipmap, repeat_disable;

void fragment() {
	vec2 st = clamp(vec2(1.0 - UV.x, 1.0 - UV.y), vec2(0.003), vec2(0.997));
	vec4 m = texture(u_streak, st);
	float alpha = m.a * clamp(m.r + m.g * 0.9 + m.b * 0.5, 0.0, 1.0) * COLOR.a;
	if (alpha < 0.015) {
		discard;
	}
	vec3 col = m.r * vec3(1.38, 1.42, 1.50) + m.g * COLOR.rgb * 1.1 + m.b * COLOR.rgb * 0.55;
	ALBEDO = col;
	ALPHA = clamp(alpha * 0.86, 0.0, 0.86);
}
