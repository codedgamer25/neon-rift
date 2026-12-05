shader_type spatial;
render_mode unshaded, blend_add, cull_back, depth_draw_never;

// Clean Genshin Impact Elemental Infusion / Awakening Contour Rim Aura
// Delicate glowing silhouette edge + soft upward energy wisps — preserves 100% character readability.

uniform vec3 u_primary_col : source_color = vec3(1.0, 0.85, 0.28);
uniform vec3 u_secondary_col : source_color = vec3(0.45, 0.88, 1.0);
uniform float u_intensity = 0.72;

varying float v_world_y;

void vertex() {
	VERTEX += NORMAL * 0.008;
	v_world_y = (MODEL_MATRIX * vec4(VERTEX, 1.0)).y;
}

void fragment() {
	float ndotv = clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0);
	float fresnel = pow(1.0 - ndotv, 3.4);

	float wisp = 0.62 + 0.38 * sin(v_world_y * 10.0 - TIME * 9.0);
	float pulse = 0.90 + 0.10 * sin(TIME * 10.0);

	vec3 aura = mix(u_secondary_col, u_primary_col, clamp(fresnel * 0.72 + wisp * 0.28, 0.0, 1.0));
	aura = mix(aura, vec3(1.38, 1.40, 1.48), smoothstep(0.74, 0.98, fresnel) * 0.45);

	float alpha = clamp(fresnel * (0.38 + wisp * 0.42) * pulse * 0.75, 0.0, 0.62);
	if (alpha < 0.02) {
		discard;
	}
	ALBEDO = aura * u_intensity;
	ALPHA = alpha;
}
