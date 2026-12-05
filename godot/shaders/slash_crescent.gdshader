shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

// Clean Genshin Impact Silky Luminous Sword Slash Crescent
// Translucent tapered blade arc with razor-sharp glowing outer edge and smooth painterly elemental trail.

uniform float u_time = 0.0;
uniform float u_progress = 0.55;
uniform float u_dissolve = 0.0;
uniform float u_reverse = 0.0;
uniform vec3 u_color_core : source_color = vec3(1.0, 1.0, 1.0);
uniform vec3 u_color_edge : source_color = vec3(0.66, 0.42, 1.0);
uniform vec3 u_color_aura : source_color = vec3(0.18, 0.28, 0.78);

float hash21(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
		mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
		u.y
	);
}

void fragment() {
	float u = mix(UV.x, 1.0 - UV.x, u_reverse);
	float v = UV.y; // 0 = inner wake, 1 = outer cutting edge

	// Smooth swept leading head and tapered silk tail
	float head_mask = 1.0 - smoothstep(u_progress - 0.03, u_progress + 0.015, u);
	float dist_behind = max(0.0, u_progress - u);
	float tail_frac = clamp(1.0 - dist_behind / 0.78, 0.0, 1.0);
	if (head_mask < 0.01 || tail_frac <= 0.01) {
		discard;
	}

	float end_taper = pow(max(sin(clamp(u, 0.0, 1.0) * 3.14159265), 0.0), 0.55);
	float tail_taper = pow(tail_frac, 1.15);
	float fade_out = 1.0 - smoothstep(0.45, 1.02, u_dissolve);

	// Delicate radial crescent shape concentrated near the outer blade edge (v = 0.55..1.0)
	float inner_start = mix(0.86, 0.28, end_taper * tail_taper);
	float radial_mask = smoothstep(inner_start, inner_start + 0.22, v) * (1.0 - smoothstep(0.95, 1.0, v));

	// Subtle silky wispy flow streaks along the sweep direction
	float wisp = 0.72 + 0.28 * vnoise(vec2(u * 10.0 - u_time * 6.0, v * 14.0));
	float razor_edge = smoothstep(0.82, 0.95, v) * (1.0 - smoothstep(0.96, 1.0, v));
	float tip_glint = exp(-pow((u - min(u_progress, 0.92)) * 12.0, 2.0)) * smoothstep(0.68, 0.96, v);

	vec3 col = mix(u_color_aura * 0.75, u_color_edge * 1.15, smoothstep(0.35, 0.88, v));
	col = mix(col, u_color_core * 1.45, clamp(razor_edge * 0.85 + tip_glint * 0.75, 0.0, 1.0));

	float alpha = radial_mask * head_mask * tail_taper * end_taper * wisp * fade_out * 0.62;
	if (alpha < 0.015) {
		discard;
	}
	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.78);
}
