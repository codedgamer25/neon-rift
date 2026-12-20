shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, unshaded;

// Transparent overlay cel shader for anime eyelashes, eyelines, eyebrows, eye highlights, and HairBack.
uniform sampler2D u_albedo_tex : source_color, filter_linear_mipmap;
uniform bool u_has_tex = false;
uniform vec3 u_primary_col : source_color = vec3(1.0);
uniform float u_hit_flash = 0.0;
uniform float u_poise_shimmer = 0.0;

void fragment() {
	vec4 tex_rgba = u_has_tex ? texture(u_albedo_tex, UV) : vec4(u_primary_col, 1.0);
	if (tex_rgba.a < 0.02) {
		discard;
	}
	vec3 col = tex_rgba.rgb * 0.92;
	if (u_hit_flash > 0.005) {
		col = mix(col, vec3(1.0, 0.94, 0.80), u_hit_flash * 0.45);
	}
	ALBEDO = col;
	ALPHA = tex_rgba.a;
}
