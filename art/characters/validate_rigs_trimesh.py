"""Validate all 7 v3.0.0 character GLBs using trimesh + glTF JSON inspection."""

import json
import os
import struct
import sys

import numpy as np
import trimesh

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ACTORS_DIR = os.path.join(ROOT, "godot", "assets", "models", "actors")

EXPECTED = {
    "char_raikiri.glb": {"kind": "anime", "max_mb": 4.5, "max_tris": 45000, "min_h": 1.4, "max_h": 2.2},
    "char_kaze_rival.glb": {"kind": "anime", "max_mb": 4.5, "max_tris": 45000, "min_h": 1.4, "max_h": 2.2},
    "char_shibu.glb": {"kind": "anime", "max_mb": 4.5, "max_tris": 45000, "min_h": 1.4, "max_h": 2.2},
    "char_vanguard.glb": {"kind": "anime", "max_mb": 4.5, "max_tris": 45000, "min_h": 1.4, "max_h": 2.2},
    "char_fumiriya.glb": {"kind": "anime", "max_mb": 4.5, "max_tris": 45000, "min_h": 1.4, "max_h": 2.2},
    "char_kensei_mech.glb": {"kind": "mech", "max_mb": 2.0, "max_tris": 10000, "min_h": 1.8, "max_h": 2.3},
    "char_spirit_drone.glb": {"kind": "drone", "max_mb": 0.5, "max_tris": 2000, "min_h": 0.3, "max_h": 1.4},
}

VRM_BONES = [
    "J_Bip_C_Hips", "J_Bip_C_Spine", "J_Bip_C_Chest", "J_Bip_C_UpperChest",
    "J_Bip_C_Neck", "J_Bip_C_Head",
    "J_Bip_L_Shoulder", "J_Bip_L_UpperArm", "J_Bip_L_LowerArm", "J_Bip_L_Hand",
    "J_Bip_R_Shoulder", "J_Bip_R_UpperArm", "J_Bip_R_LowerArm", "J_Bip_R_Hand",
    "J_Bip_L_UpperLeg", "J_Bip_L_LowerLeg", "J_Bip_L_Foot", "J_Bip_L_ToeBase",
    "J_Bip_R_UpperLeg", "J_Bip_R_LowerLeg", "J_Bip_R_Foot", "J_Bip_R_ToeBase",
]

MECH_BONES = [
    "Hips", "Spine", "Spine1", "Spine2", "Neck", "Head",
    "LeftShoulder", "LeftUpperArm", "LeftLowerArm", "LeftHand",
    "RightShoulder", "RightUpperArm", "RightLowerArm", "RightHand",
    "LeftUpperLeg", "LeftLowerLeg", "LeftFoot", "LeftToes",
    "RightUpperLeg", "RightLowerLeg", "RightFoot", "RightToes",
]

failures = 0

for fname, spec in EXPECTED.items():
    path = os.path.join(ACTORS_DIR, fname)
    if not os.path.exists(path):
        print(f"[FAIL] {fname}: missing at {path}")
        failures += 1
        continue

    size_mb = os.path.getsize(path) / (1024 * 1024)
    scene = trimesh.load(path, force="scene")
    bounds = scene.bounds
    if bounds is None or np.any(~np.isfinite(bounds)):
        print(f"[FAIL] {fname}: invalid bounds {bounds}")
        failures += 1
        continue

    nan_verts = 0
    total_tris = 0
    for gname, geom in scene.geometry.items():
        verts = np.asarray(geom.vertices)
        if not np.all(np.isfinite(verts)):
            nan_verts += 1
        total_tris += len(geom.faces)

    height = float(bounds[1][1] - bounds[0][1])

    # Inspect raw glTF JSON chunk for bones, skins, IBMs, and morph target names
    with open(path, "rb") as f:
        data = f.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20:20 + clen])
    node_names = {n.get("name", "") for n in gltf.get("nodes", [])}
    skins = gltf.get("skins", [])
    morph_names = set()
    for m in gltf.get("meshes", []):
        tn = m.get("extras", {}).get("targetNames", [])
        morph_names.update(tn)

    errs = []
    if nan_verts > 0:
        errs.append(f"non-finite verts in {nan_verts} geoms")
    if size_mb > spec["max_mb"]:
        errs.append(f"size {size_mb:.2f}MB > {spec['max_mb']}MB")
    if total_tris > spec["max_tris"] or total_tris == 0:
        errs.append(f"tris {total_tris} out of (1..{spec['max_tris']})")
    if not (spec["min_h"] <= height <= spec["max_h"]):
        errs.append(f"height {height:.3f}m out of ({spec['min_h']}..{spec['max_h']})")

    if spec["kind"] in ("anime", "mech"):
        req_bones = VRM_BONES if spec["kind"] == "anime" else MECH_BONES
        missing = [b for b in req_bones if b not in node_names]
        if missing:
            errs.append(f"missing bones: {missing}")
        if len(skins) == 0 or any("inverseBindMatrices" not in s for s in skins):
            errs.append("missing skin or inverseBindMatrices")
    if spec["kind"] == "anime":
        for req_m in ("Blink", "Angry"):
            if req_m not in morph_names:
                errs.append(f"missing morph target '{req_m}' (got {sorted(morph_names)})")

    if errs:
        print(f"[FAIL] {fname}: {'; '.join(errs)}")
        failures += 1
    else:
        print(f"[PASS] {fname}: {size_mb:.2f}MB, tris={total_tris}, h={height:.2f}m, skins={len(skins)}, morphs={sorted(morph_names)}")

print(f"\n=== Trimesh Rig Validation Complete: {len(EXPECTED) - failures}/{len(EXPECTED)} passed ===")
sys.exit(1 if failures > 0 else 0)
