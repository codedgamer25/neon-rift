shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform vec3 base_color : source_color = vec3(0.055, 0.065, 0.095);
uniform vec3 seam_color : source_color = vec3(0.02, 0.025, 0.04);
uniform vec3 accent_color : source_color = vec3(0.13, 0.90, 1.0);
uniform vec3 secondary_color : source_color = vec3(1.0, 0.24, 0.70);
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

float hex_dist(vec2 p) {
	p = abs(p);
	return max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x);
}

vec4 hex_coords(vec2 uv) {
	vec2 r = vec2(1.0, 1.7320508);
	vec2 h = r * 0.5;
	vec2 a = mod(uv, r) - h;
	vec2 b = mod(uv - h, r) - h;
	vec2 gv = dot(a, a) < dot(b, b) ? a : b;
	float edge = 0.5 - hex_dist(gv);
	vec2 id = uv - gv;
	return vec4(gv.x, gv.y, edge, hash21(id));
}

void vertex() {
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float top_mask = smoothstep(0.6, 0.95, NORMAL.y);
	vec2 wp = v_world_pos.xz;
	float r = length(wp);

	// Architectural 2.5m slate plates
	vec2 plate_uv = fract(wp * 0.4);
	float plate_seam = smoothstep(0.035, 0.01, min(min(plate_uv.x, 1.0 - plate_uv.x), min(plate_uv.y, 1.0 - plate_uv.y)));

	float hex_line = 0.0;
	float hex_rand = 0.5;
	float puddle_n = value_noise(wp * 0.32);

	if (!mobile_fast) {
		vec4 hc = hex_coords(wp * 0.85);
		hex_line = smoothstep(0.045, 0.015, hc.z);
		hex_rand = hc.w;
		puddle_n = puddle_n * 0.65 + value_noise(wp * 0.85) * 0.35;
	}

	float puddle = smoothstep(0.56, 0.72, puddle_n) * top_mask;

	// Sparring inner circle & wall-bounce perimeter ring
	float inner_ring = smoothstep(0.11, 0.02, abs(r - 4.75)) * top_mask;
	float outer_ring = smoothstep(0.16, 0.03, abs(r - (arena_radius - 0.95))) * top_mask;
	float pulse = 0.78 + 0.22 * sin(TIME * 2.4 - r * 0.6);

	float rim_zone = smoothstep(arena_radius * 0.45, arena_radius * 0.95, r) * step(r, arena_radius - 0.6);
	float neon_vein = mobile_fast ? (plate_seam * rim_zone * 0.35) : (hex_line * rim_zone * step(0.76, hex_rand) * 0.55);

	vec3 col = mix(base_color, base_color * 1.18, hex_rand * 0.35);
	col = mix(col, seam_color, max(plate_seam * 0.85, hex_line * 0.35) * top_mask);
	col = mix(col, col * 0.58, puddle * 0.65);

	vec3 emis = accent_color * (outer_ring * 1.35 * pulse + neon_vein * pulse)
		+ secondary_color * (inner_ring * 0.65);

	ALBEDO = col;
	METALLIC = mix(0.32, 0.78, puddle);
	ROUGHNESS = mix(0.58, 0.09, puddle);
	ROUGHNESS = clamp(ROUGHNESS + plate_seam * 0.25, 0.06, 0.92);
	SPECULAR = 0.68;
	EMISSION = emis;
}
