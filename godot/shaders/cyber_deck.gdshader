shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

// Clean Architectural Stone-Slate Dueling Courtyard Deck
// Balanced matte-satin surface with crisp stone seams & understated boundary inlays so character silhouettes pop.

uniform vec3 base_color : source_color = vec3(0.13, 0.15, 0.20);
uniform vec3 seam_color : source_color = vec3(0.06, 0.075, 0.11);
uniform vec3 accent_color : source_color = vec3(0.28, 0.72, 0.96);
uniform vec3 secondary_color : source_color = vec3(0.86, 0.70, 0.40);
uniform float arena_radius = 15.0;
uniform bool mobile_fast = false;

varying vec3 v_world_pos;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float value_noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void vertex() {
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float top_mask = smoothstep(0.6, 0.95, NORMAL.y);
	vec2 wp = v_world_pos.xz;
	float r = length(wp);

	// Clean 2.5m architectural courtyard flagstones
	vec2 tile_id = floor(wp * 0.4);
	vec2 plate_uv = fract(wp * 0.4);
	float plate_seam = smoothstep(0.028, 0.008, min(min(plate_uv.x, 1.0 - plate_uv.x), min(plate_uv.y, 1.0 - plate_uv.y)));
	float tile_var = hash21(tile_id);

	float stone_grain = mobile_fast ? 0.5 : value_noise(wp * 1.15);

	// Subtle understated dueling circle & arena boundary ring (no blinding neon blowout!)
	float inner_ring = smoothstep(0.075, 0.018, abs(r - 4.75)) * top_mask;
	float outer_ring = smoothstep(0.11, 0.025, abs(r - (arena_radius - 0.95))) * top_mask;
	float center_mark = smoothstep(0.06, 0.015, abs(r - 1.15)) * top_mask * 0.55;

	vec3 col = mix(base_color * 0.92, base_color * 1.10, tile_var * 0.65 + stone_grain * 0.35);
	col = mix(col, seam_color, plate_seam * 0.72 * top_mask);
	col = mix(col, secondary_color * 0.65, (inner_ring + center_mark) * 0.45);
	col = mix(col, accent_color * 0.75, outer_ring * 0.55);

	vec3 emis = accent_color * (outer_ring * 0.32) + secondary_color * ((inner_ring + center_mark) * 0.16);

	ALBEDO = col;
	METALLIC = 0.14;
	ROUGHNESS = clamp(0.66 + (stone_grain - 0.5) * 0.14 + plate_seam * 0.18, 0.52, 0.88);
	SPECULAR = 0.35;
	EMISSION = emis;
}
