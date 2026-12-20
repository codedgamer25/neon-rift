shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, ambient_light_disabled;

// Double-sided variant of anime_character.gdshader for hair strands, skirts, and cloth coats.

uniform sampler2D u_albedo_tex : source_color, filter_linear_mipmap;
uniform bool u_has_tex = false;
uniform bool u_use_direct_albedo = true;
uniform bool u_alpha_cutout = true;
uniform float u_alpha_scissor = 0.45;
uniform bool u_is_skin = false;
uniform bool u_is_hair = false;
uniform vec3 u_primary_col : source_color = vec3(0.92, 0.93, 0.97);
uniform vec3 u_secondary_col : source_color = vec3(0.18, 0.21, 0.34);
uniform vec3 u_trim_col : source_color = vec3(0.62, 0.42, 0.98);
uniform vec3 u_shadow_tint : source_color = vec3(0.54, 0.58, 0.72);
uniform float u_metallic_sheen = 0.22;
uniform float u_rim_strength = 0.40;
uniform float u_hit_flash = 0.0;
uniform float u_poise_shimmer = 0.0;

void fragment() {
	vec4 tex_rgba = u_has_tex ? texture(u_albedo_tex, UV) : vec4(u_primary_col, 1.0);
	if (u_alpha_cutout && tex_rgba.a < u_alpha_scissor) {
		discard;
	}
	vec3 final_albedo = (u_use_direct_albedo && u_has_tex) ? (tex_rgba.rgb * u_primary_col) : u_primary_col;
	float ndotv = clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0);
	float rim = pow(1.0 - ndotv, 3.6);

	vec3 shadow_col = mix(vec3(0.42, 0.44, 0.62), u_shadow_tint * 0.80, 0.55);
	vec3 shadow_amb = max(final_albedo * shadow_col * 0.78, vec3(0.032, 0.032, 0.056));
	vec3 emis = shadow_amb + u_trim_col * (rim * u_rim_strength * (u_is_hair ? 0.16 : 0.18));
	if (u_hit_flash > 0.005) {
		emis += mix(vec3(0.95, 0.90, 0.82), vec3(1.0, 0.82, 0.44), 0.40) * (0.28 + rim * 0.65) * u_hit_flash;
	}
	if (u_poise_shimmer > 0.005) {
		emis += vec3(1.0, 0.84, 0.36) * (0.26 + rim * 0.75) * u_poise_shimmer;
	}

	ALBEDO = final_albedo;
	ROUGHNESS = 0.88;
	METALLIC = 0.0;
	SPECULAR = 0.10;
	EMISSION = emis;
}

void light() {
	vec3 l_col = clamp(LIGHT_COLOR * 0.31831, vec3(0.0), vec3(1.25));
	float ndotl = dot(NORMAL, LIGHT);
	float cel = smoothstep(-0.04, 0.08, ndotl) * ATTENUATION;
	DIFFUSE_LIGHT += ALBEDO * cel * l_col * 0.40;

	if (u_is_hair) {
		float band = smoothstep(0.68, 0.84, dot(NORMAL, normalize(LIGHT + VIEW))) * cel;
		SPECULAR_LIGHT += mix(l_col, vec3(1.0), 0.45) * band * 0.12;
	} else {
		vec3 half_v = normalize(LIGHT + VIEW);
		float spec = smoothstep(0.88, 0.96, max(dot(NORMAL, half_v), 0.0)) * cel * u_metallic_sheen;
		SPECULAR_LIGHT += mix(l_col, u_trim_col * 1.15, 0.38) * spec * 0.12;
	}
}
