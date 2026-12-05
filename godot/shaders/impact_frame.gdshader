shader_type canvas_item;

// Clean Genshin Impact Cinematic Impact Vignette & Subtle Parry Pulse
// Zero messy comic triangles or neon clutter — keeps the entire combat viewport crystal clear.

uniform float u_speed_alpha = 0.0;
uniform float u_impact_alpha = 0.0;
uniform float u_flash_alpha = 0.0;
uniform vec3 u_accent : source_color = vec3(1.0, 0.90, 0.42);
uniform vec3 u_flash_color : source_color = vec3(1.0, 0.96, 0.85);

void fragment() {
	vec2 p = (UV - vec2(0.5)) * 2.0;
	float r = length(p);

	vec3 out_col = vec3(0.0);
	float out_a = 0.0;

	// Subtle peripheral motion vignette only on dash/awakening/parry
	float edge_mask = smoothstep(0.92, 1.42, r);
	float vig_power = max(u_speed_alpha * 0.22, u_impact_alpha * 0.34);
	if (vig_power > 0.005) {
		out_col = mix(vec3(0.04, 0.06, 0.14), u_accent, 0.35);
		out_a = edge_mask * vig_power;
	}

	// Clean gentle screen flash pulse (clamped low so combat stays 100% readable)
	if (u_flash_alpha > 0.003) {
		float fa = clamp(u_flash_alpha * 0.55, 0.0, 0.18);
		float combined = clamp(out_a + fa * (1.0 - out_a), 0.0, 0.42);
		out_col = mix(out_col, u_flash_color, clamp(fa / max(0.001, combined), 0.0, 1.0));
		out_a = combined;
	}

	COLOR = vec4(out_col, out_a);
}
