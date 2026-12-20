shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

// Mossy Ancient Forest Clearing Courtyard Deck (Wuthering Waves / Genshin inspired)
// Keeps existing cyber_deck.gdshader filename & uniforms compatible with arena_builder.gd.
// Inner glade: weathered sandstone/slate flagstones with velvet moss in seams & subtle carved sparring rings.
// Outer skirt: blends organically into mossy forest earth and lush meadow grass.

uniform vec3 base_color : source_color = vec3(0.24, 0.24, 0.23);
uniform vec3 seam_color : source_color = vec3(0.08, 0.11, 0.07);
uniform vec3 accent_color : source_color = vec3(0.45, 0.68, 0.36);
uniform vec3 secondary_color : source_color = vec3(0.84, 0.70, 0.42);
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

	// Staggered weathered ashlar courtyard flagstones (~2.4m stones)
	float row_y = wp.y * 0.44;
	float row_i = floor(row_y);
	vec2 st = vec2(wp.x * 0.42 + mod(row_i, 2.0) * 0.5, row_y);
	vec2 tile_id = floor(st);
	vec2 p_uv = fract(st);
	float edge_d = min(min(p_uv.x, 1.0 - p_uv.x), min(p_uv.y, 1.0 - p_uv.y));
	float plate_seam = smoothstep(0.036, 0.010, edge_d);
	float tile_var = hash21(tile_id);

	float n_macro = mobile_fast ? 0.5 : value_noise(wp * 0.28);
	float n_micro = mobile_fast ? 0.5 : value_noise(wp * 1.45);
	float damp_patch = mobile_fast ? 0.0 : smoothstep(0.58, 0.80, value_noise(wp * 0.19 + vec2(3.7, 1.9)));

	// Subtle lush moss creeping into outer flagstone seams
	float edge_ratio = smoothstep(arena_radius * 0.42, arena_radius - 0.8, r);
	vec3 moss_col = mix(vec3(0.055, 0.125, 0.045), vec3(0.095, 0.195, 0.068), n_macro);
	vec3 stone_base = mix(base_color * 0.84, base_color * 1.18, tile_var * 0.62 + n_micro * 0.38);
	stone_base = mix(stone_base, stone_base * vec3(1.07, 1.00, 0.92), n_macro * 0.48);
	stone_base *= (1.0 - 0.18 * damp_patch);

	// Understated carved ancient stone sparring ring (r = 4.75) & perimeter boundary inlay
	float inner_ring = smoothstep(0.085, 0.020, abs(r - 4.75)) * top_mask;
	float outer_ring = smoothstep(0.12, 0.026, abs(r - (arena_radius - 0.95))) * top_mask;
	float center_mark = smoothstep(0.070, 0.018, abs(r - 1.25)) * top_mask * 0.60;

	vec3 col = mix(stone_base, seam_color, plate_seam * 0.78 * top_mask);
	float seam_moss = plate_seam * smoothstep(0.32, 0.76, n_macro + edge_ratio * 0.52) * top_mask;
	col = mix(col, moss_col, seam_moss * 0.78);

	// Outer glade earth & clover grass transition (merges cleanly into surrounding hillside)
	float outer_blend = smoothstep(arena_radius - 1.55 + (n_macro - 0.5) * 0.9, arena_radius - 0.15 + (n_macro - 0.5) * 0.9, r) * top_mask;
	vec3 meadow_col = mix(vec3(0.055, 0.12, 0.045), vec3(0.095, 0.19, 0.07), n_micro * 0.5 + n_macro * 0.5);
	col = mix(col, meadow_col, outer_blend * 0.94);

	// Subtle carved warm gold/bronze inlay accents
	col = mix(col, secondary_color * 0.74, (inner_ring + center_mark) * 0.48);
	col = mix(col, accent_color * 0.58, outer_ring * 0.42);

	vec3 emis = secondary_color * ((inner_ring + center_mark) * 0.05) + accent_color * (outer_ring * 0.06);

	ALBEDO = col;
	METALLIC = clamp((inner_ring + center_mark) * 0.45, 0.0, 0.55);
	ROUGHNESS = clamp(0.78 + (n_micro - 0.5) * 0.12 + plate_seam * 0.12 - damp_patch * 0.24 + outer_blend * 0.16, 0.46, 0.96);
	SPECULAR = 0.22;
	EMISSION = emis;
}
