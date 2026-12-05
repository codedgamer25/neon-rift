shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, ambient_light_disabled;

// Genshin-Style Stylized Anime Character Cel Shader (60 FPS PC & Mobile-safe)
// Smooth clean height-zoned anime outfit blocking (eliminates raw GLB camo blotches),
// crisp 2-tone anime shadow ramp, cool stylized shadow tint, metallic armor specular,
// refined Fresnel rim light, and tactile hit/poise feedback.

uniform sampler2D u_albedo_tex : source_color, filter_linear_mipmap;
uniform bool u_has_tex = false;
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
	vec3 base_tex = u_has_tex ? texture(u_albedo_tex, UV).rgb : vec3(0.55);
	float luma = dot(base_tex, vec3(0.299, 0.587, 0.114));

	vec3 stylized = u_primary_col;
	float trim_accent = 0.0;

	if (u_body_zoning) {
		// Smooth anatomical anime outfit zones (clean solid cel planes — zero blotchy camo!)
		float boots_to_legs = smoothstep(0.19, 0.25, v_body_h);
		float legs_to_coat = smoothstep(0.45, 0.52, v_body_h);
		float coat_to_head = smoothstep(0.81, 0.87, v_body_h);

		vec3 boot_col = u_secondary_col * 0.72;
		vec3 leg_col = u_secondary_col;
		vec3 coat_col = u_primary_col;
		vec3 head_col = mix(u_primary_col, u_secondary_col, 0.36);

		stylized = mix(boot_col, leg_col, boots_to_legs);
		stylized = mix(stylized, coat_col, legs_to_coat);
		stylized = mix(stylized, head_col, coat_to_head);

		// Subtle crisp accent bands at knee-cuff (0.23) and collar-yoke (0.78)
		float knee_trim = exp(-pow((v_body_h - 0.23) * 32.0, 2.0));
		float collar_trim = exp(-pow((v_body_h - 0.79) * 28.0, 2.0));
		trim_accent = clamp(knee_trim * 0.45 + collar_trim * 0.65, 0.0, 1.0);
		stylized = mix(stylized, u_trim_col, trim_accent * 0.65);

		// Preserve ONLY soft gentle fold/panel AO from original GLB texture (never blotchy patches!)
		float fold_ao = clamp(0.90 + (luma - 0.36) * 0.22, 0.80, 1.08);
		stylized *= fold_ao;
	}

	vec3 final_albedo = mix(base_tex, stylized, u_outfit_blend);

	// Crisp Fresnel edge rim for clean anime silhouette pop against twilight courtyard
	float ndotv = clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0);
	float rim = pow(1.0 - ndotv, 3.6);

	// Controlled Genshin cel shadow-floor ambient (ambient_light_disabled prevents sky-HDR blowout)
	vec3 shadow_amb = final_albedo * mix(vec3(0.40, 0.43, 0.54), u_shadow_tint * 0.72, 0.65);
	vec3 emis = shadow_amb + u_trim_col * (trim_accent * 0.14 + rim * u_rim_strength * 0.22);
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
	// Normalize Godot 4 pre-multiplied PI factor on LIGHT_COLOR
	vec3 l_col = LIGHT_COLOR * 0.31831;
	float ndotl = dot(NORMAL, LIGHT);
	// Signature Genshin crisp 2-tone cel step above shadow_amb
	float cel = smoothstep(-0.05, 0.09, ndotl) * ATTENUATION;
	DIFFUSE_LIGHT += ALBEDO * cel * l_col * 0.44;

	// Subtle satin-matte anime armor highlight (tinted with trim — zero clipped white plastic blobs)
	vec3 half_v = normalize(LIGHT + VIEW);
	float ndoth = max(dot(NORMAL, half_v), 0.0);
	float spec = smoothstep(0.88, 0.96, ndoth) * cel * u_metallic_sheen;
	SPECULAR_LIGHT += mix(l_col, u_trim_col * 1.15, 0.40) * spec * 0.14;

	// Directional key-side anime grazing rim highlight
	float ndotv = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	float key_rim = pow(1.0 - ndotv, 3.8) * smoothstep(-0.15, 0.45, ndotl) * ATTENUATION;
	SPECULAR_LIGHT += l_col * key_rim * u_rim_strength * 0.14;
}
