shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never;

// Combat Gods / ZZZ Single-Draw-Call MultiMesh Comic Shards:
// INSTANCE_CUSTOM.x = shape_kind: 0 = Hollow Poly-Shard, 1 = Comic Ink Fleck, 2 = 4-Point Cross-Tick Glint
// INSTANCE_CUSTOM.y = billboard roll angle (for cross-ticks)

varying float v_shape;

void vertex() {
	v_shape = INSTANCE_CUSTOM.x;
	if (v_shape > 1.5) {
		// Billboard 4-point cross-ticks toward camera with per-shard roll
		float sx = length(MODEL_MATRIX[0].xyz);
		float sy = length(MODEL_MATRIX[1].xyz);
		float r = INSTANCE_CUSTOM.y;
		float c = cos(r);
		float s = sin(r);
		MODELVIEW_MATRIX = mat4(
			vec4(c * sx, s * sx, 0.0, 0.0),
			vec4(-s * sy, c * sy, 0.0, 0.0),
			vec4(0.0, 0.0, 1.0, 0.0),
			VIEW_MATRIX * MODEL_MATRIX[3]
		);
	}
}

void fragment() {
	if (COLOR.a < 0.02) {
		discard;
	}
	vec2 p = UV * 2.0 - 1.0;
	vec3 ink_col = vec3(0.004, 0.006, 0.018);

	if (v_shape > 1.5) {
		// 4-Point ZZZ Cross-Tick Glint with dark ink outline
		float d = pow(abs(p.x), 0.52) + pow(abs(p.y), 0.52);
		if (d > 0.92) {
			discard;
		}
		float fill_mask = 1.0 - step(0.74, d);
		float core_mask = 1.0 - step(0.46, d);
		vec3 col = mix(ink_col, COLOR.rgb * 1.95, fill_mask);
		col = mix(col, vec3(2.65, 2.70, 2.85), core_mask);
		ALBEDO = col;
		ALPHA = COLOR.a;
	} else if (v_shape > 0.5) {
		// Comic Ink Fleck (sharp asymmetric splinter polygon)
		float d = abs(p.x * 1.35 + p.y * 0.35) + abs(p.y * 0.65 - p.x * 0.25);
		if (d > 0.86) {
			discard;
		}
		float inner_edge = 1.0 - step(0.54, d);
		vec3 col = mix(ink_col, COLOR.rgb * 1.35, inner_edge * step(0.08, p.y));
		ALBEDO = col;
		ALPHA = COLOR.a * 0.94;
	} else {
		// Hollow Ether Poly-Shard (faceted angular diamond with bold dark ink frame)
		float d = abs(p.x) * 1.15 + abs(p.y) * 0.78;
		if (d > 0.92) {
			discard;
		}
		float fill_mask = 1.0 - step(0.73, d);
		float facet = step(0.0, p.x * 0.7 + p.y * 0.3);
		vec3 shard_col = mix(COLOR.rgb * 1.25, mix(COLOR.rgb, vec3(1.0), 0.52) * 1.85, facet);
		vec3 col = mix(ink_col, shard_col, fill_mask);
		ALBEDO = col;
		ALPHA = COLOR.a;
	}
}
