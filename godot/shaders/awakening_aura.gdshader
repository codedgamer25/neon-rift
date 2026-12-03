shader_type spatial;
render_mode unshaded, blend_add, cull_back, depth_draw_never;

// Combat Gods Awakened State Fresnel Ki Aura Overlay
// Wraps the 3D fighter silhouette in blazing anime godspeed energy & rising ki bands (60 FPS mobile-safe).

uniform vec3 u_primary_col : source_color = vec3(1.0, 0.85, 0.18);
uniform vec3 u_secondary_col : source_color = vec3(0.18, 0.96, 1.0);
uniform float u_intensity = 1.45;

varying float v_world_y;

void vertex() {
	// Slight outward shell inflation so the aura cleanly halos the fighter silhouette
	VERTEX += NORMAL * 0.012;
	v_world_y = (MODEL_MATRIX * vec4(VERTEX, 1.0)).y;
}

void fragment() {
	float ndotv = clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0);
	float fresnel = pow(1.0 - ndotv, 2.25);

	// Rising rhythmic anime ki-flame bands & electric flicker
	float wave = 0.55 + 0.45 * sin(v_world_y * 16.0 - TIME * 14.0);
	float pulse = 0.86 + 0.14 * sin(TIME * 22.0);
	float rim_core = smoothstep(0.62, 0.96, fresnel);

	vec3 aura = mix(u_secondary_col, u_primary_col, clamp(fresnel * 0.75 + wave * 0.35, 0.0, 1.0));
	aura = mix(aura, vec3(2.4, 2.45, 2.6), rim_core * 0.65);

	float alpha = clamp(fresnel * (0.48 + wave * 0.52) * pulse, 0.0, 0.92);
	if (alpha < 0.03) {
		discard;
	}
	ALBEDO = aura * u_intensity;
	ALPHA = alpha;
}
