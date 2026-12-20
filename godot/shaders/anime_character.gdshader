shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, ambient_light_disabled;

// Genshin / Wuthering Waves Stylized Anime Character Cel Shader (v3.0.0)
// Supports both direct hand-painted VRM/Blender textures (u_use_direct_albedo = true)
// and height-zoned procedural palette blocking (u_body_zoning = true) for legacy props.
// Balanced shadow floor + capped diffuse so characters stay crisp under golden sunlight.

uniform sampler2D u_albedo_tex : source_color, filter_linear_mipmap;
uniform bool u_has_tex = false;
uniform bool u_use_direct_albedo = false;
uniform bool u_alpha_cutout = false;
uniform float u_alpha_scissor = 0.45;
uniform bool u_is_skin = false;
uniform bool u_is_hair = false;
uniform bool u_body_zoning = true;
uniform vec3 u_primary_col : source_color = vec3(0.92, 0.93, 0.97);
uniform vec3 u_secondary_col : source_color = vec3(0.18, 0.21, 0.34);
uniform vec3 u_trim_col : source_color = vec3(0.62, 0.42, 0.98);
uniform vec3 u_shadow_tint : source_color = vec3(0.54, 0.58, 0.72);
uniform float u_outfit_blend = 0.88;
uniform float u_metallic_sheen = 0.34;
uniform float u_rim_strength = 0.44;
uniform float u_hit_flash = 0.0;
uniform float u_poise_shimmer = 0.0;

varying float v_body_h;

void vertex() {
	vec3 wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_body_h = clamp((wpos.y - NODE_POSITION_WORLD.y) / 1.84, 0.0, 1.0);
}

void fragment() {
	vec4 tex_rgba = u_has_tex ? texture(u_albedo_tex, UV) : vec4(u_primary_col, 1.0);
	if (u_alpha_cutout && tex_rgba.a < u_alpha_scissor) {
		discard;
	}
	vec3 base_tex = tex_rgba.rgb;
	vec3 final_albedo;
	float trim_accent = 0.0;

	if (u_use_direct_albedo) {
		// Preserve crisp VRoid / Blender textures with subtle cel tint harmony
		final_albedo = u_has_tex ? base_tex : u_primary_col;
	} else {
		float luma = dot(base_tex, vec3(0.299, 0.587, 0.114));
		vec3 stylized = u_primary_col;
		if (u_body_zoning) {
			float boots_to_legs = smoothstep(0.19, 0.25, v_body_h);
			float legs_to_coat = smoothstep(0.45, 0.52, v_body_h);
			float coat_to_head = smoothstep(0.81, 0.87, v_body_h);
			stylized = mix(u_secondary_col * 0.72, u_secondary_col, boots_to_legs);
			stylized = mix(stylized, u_primary_col, legs_to_coat);
			stylized = mix(stylized, mix(u_primary_col, u_secondary_col, 0.36), coat_to_head);
			float knee_trim = exp(-pow((v_body_h - 0.23) * 32.0, 2.0));
			float collar_trim = exp(-pow((v_body_h - 0.79) * 28.0, 2.0));
			trim_accent = clamp(knee_trim * 0.45 + collar_trim * 0.65, 0.0, 1.0);
			stylized = mix(stylized, u_trim_col, trim_accent * 0.65);
			float fold_ao = clamp(0.90 + (luma - 0.36) * 0.22, 0.80, 1.08);
			stylized *= fold_ao;
		}
		final_albedo = mix(base_tex, stylized, u_outfit_blend);
	}

	float ndotv = clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0);
	float rim = pow(1.0 - ndotv, 3.6);

	// Warm peach shadow floor for anime skin/face; cool indigo-violet shadow tint for hair/clothes/armor
	vec3 shadow_col = u_is_skin
		? vec3(0.76, 0.56, 0.56)
		: mix(vec3(0.42, 0.44, 0.62), u_shadow_tint * 0.80, 0.55);
	vec3 shadow_amb = final_albedo * shadow_col * (u_is_skin ? 0.70 : 0.78);
	if (!u_is_skin) {
		shadow_amb = max(shadow_amb, vec3(0.032, 0.032, 0.056));
	}

	vec3 emis = shadow_amb;
	if (!u_is_skin) {
		emis += u_trim_col * (trim_accent * 0.14 + rim * u_rim_strength * (u_is_hair ? 0.16 : 0.20));
	}
	if (u_hit_flash > 0.005) {
		emis += mix(vec3(0.95, 0.90, 0.82), vec3(1.0, 0.82, 0.44), 0.40) * (0.28 + rim * 0.65) * u_hit_flash;
	}
	if (u_poise_shimmer > 0.005) {
		emis += vec3(1.0, 0.84, 0.36) * (0.26 + rim * 0.75) * u_poise_shimmer;
	}

	ALBEDO = final_albedo;
	ROUGHNESS = 0.88;
	METALLIC = 0.0;
	SPECULAR = 0.12;
	EMISSION = emis;
}

void light() {
	vec3 l_col = clamp(LIGHT_COLOR * 0.31831, vec3(0.0), vec3(1.25));
	float ndotl = dot(NORMAL, LIGHT);
	float cel = smoothstep(-0.04, 0.08, ndotl) * ATTENUATION;
	// Softer face lighting avoids harsh nose/jaw banding
	float diff_gain = u_is_skin ? 0.36 : 0.42;
	DIFFUSE_LIGHT += ALBEDO * cel * l_col * diff_gain;

	if (u_is_hair) {
		// Soft horizontal angel-ring hair band highlight
		float band = smoothstep(0.68, 0.84, dot(NORMAL, normalize(LIGHT + VIEW))) * cel;
		SPECULAR_LIGHT += mix(l_col, vec3(1.0), 0.45) * band * 0.12;
	} else if (!u_is_skin) {
		vec3 half_v = normalize(LIGHT + VIEW);
		float ndoth = max(dot(NORMAL, half_v), 0.0);
		float spec = smoothstep(0.88, 0.96, ndoth) * cel * u_metallic_sheen;
		SPECULAR_LIGHT += mix(l_col, u_trim_col * 1.15, 0.40) * spec * 0.14;
	}

	float ndotv = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	float key_rim = pow(1.0 - ndotv, 3.8) * smoothstep(-0.15, 0.45, ndotl) * ATTENUATION;
	SPECULAR_LIGHT += l_col * key_rim * u_rim_strength * (u_is_skin ? 0.05 : 0.14);
}
