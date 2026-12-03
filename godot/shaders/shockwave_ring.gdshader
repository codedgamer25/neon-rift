shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never;

// Combat Gods / ZZZ Stencil-Segmented Graphic Shockwave Ring
// 4-quadrant stencil arcs with bold dark sumi-ink rim, rotating urban-tech ticks, and secondary inner ring.

uniform float u_time = 0.0;
uniform float u_progress = 0.0;
uniform vec3 u_color_core : source_color = vec3(1.0, 1.0, 1.0);
uniform vec3 u_color_edge : source_color = vec3(0.22, 0.95, 1.0);

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	if (r > 1.0) {
		discard;
	}

	float ang = atan(p.y, p.x);

	// 4 crisp quadrant stencil arcs with dynamic graphic gaps
	float seg = abs(sin(ang * 2.0 + u_progress * 1.6));
	float gap_mask = step(0.22, seg);

	float outer_ink = step(0.73, r) * (1.0 - step(0.96, r)) * gap_mask;
	float outer_fill = step(0.77, r) * (1.0 - step(0.92, r)) * gap_mask;
	float inner_razor = step(0.83, r) * (1.0 - step(0.87, r)) * gap_mask;

	// Urban-tech rotating radial tick marks inside the ring
	float tick_wave = step(0.85, cos(ang * 16.0 - u_time * 2.8));
	float ticks = tick_wave * step(0.55, r) * (1.0 - step(0.73, r));

	// Secondary segmented inner ring
	float inner_ring = step(0.45, r) * (1.0 - step(0.50, r)) * step(0.42, sin(ang * 4.0 - u_progress * 2.0));

	float mask = max(max(outer_ink, ticks), inner_ring);
	if (mask < 0.5) {
		discard;
	}

	float fade = 1.0 - smoothstep(0.45, 1.0, u_progress);
	if (fade < 0.04) {
		discard;
	}

	vec3 ink_col = vec3(0.004, 0.006, 0.018);
	vec3 col = mix(ink_col, u_color_edge * 1.85, clamp(outer_fill + ticks * 0.92 + inner_ring * 0.78, 0.0, 1.0));
	col = mix(col, u_color_core * 2.45, inner_razor);

	ALBEDO = col;
	ALPHA = fade * 0.94;
}
