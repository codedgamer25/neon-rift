import os
import sys
import json
from collections import defaultdict

if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

SURVEY_PATH = r"c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_survey_repo_1\survey_data.json"
OUT_PATH = r"c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_survey_repo_1\asset_inventory.json"

with open(SURVEY_PATH, "r", encoding="utf-8") as f:
    raw = json.load(f)

inventory = {
    "repository": "https://github.com/Huu-Yuu/PixelSRPG-Forge",
    "name": "Fantasy Pixel Tactics Complete Set (PixelSRPG-Forge)",
    "license": "MIT (collection structure) / Mixed Pixel Asset Heritage",
    "total_archives": len(raw["zip_archives"]),
    "total_standalone_files": len(raw["standalone_files"]),
    "categories": {
        "characters_operatives": {},
        "monsters": {},
        "environment_tilesets": {},
        "ui_elements": {},
        "weapons_equipment": {},
        "skills_magic": {},
        "audio": {}
    }
}

# 1. Characters / Operatives
# From UI_Elements/IconsPropsMonsters.zip (Pixel Adventure main characters)
ui_zip = raw["zip_archives"].get("UI_Elements_界面元素/IconsPropsMonsters.zip")
if ui_zip:
    chars = defaultdict(dict)
    for p in ui_zip["png_files"]:
        if "Main Characters" in p["name"]:
            parts = p["name"].split("/")
            if len(parts) >= 4:
                char_name = parts[2]
                anim_name = parts[3].replace(".png", "")
                dims = p["dims"]
                # Parse frames
                # e.g. Idle (32x32).png with dims=[352, 32] -> 352/32 = 11 frames
                frames = dims[0] // dims[1] if dims and dims[1] > 0 else 1
                chars[char_name][anim_name] = {
                    "sheet_dims": dims,
                    "frame_dims": [dims[1], dims[1]] if dims else [32, 32],
                    "frame_count": frames
                }
    inventory["categories"]["characters_operatives"]["PixelAdventure"] = chars

# From FarmLife.zip (Combat & Life Action Strips)
farmlife_zip = None
for k in raw["zip_archives"]:
    if "FarmLife" in k:
        farmlife_zip = raw["zip_archives"][k]
        break

if farmlife_zip:
    fl_actions = {}
    for p in farmlife_zip["png_files"]:
        base = os.path.basename(p["name"])
        if "_strip" in base:
            # e.g. base_attack_strip10.png
            dims = p["dims"]
            # strip frame count is at the end of the filename
            # strip10 -> 10 frames
            try:
                frame_count = int(base.split("_strip")[1].replace(".png", ""))
            except:
                frame_count = 1
            fl_actions[base] = {
                "sheet_dims": dims,
                "frame_dims": [dims[0] // frame_count, dims[1]] if dims and frame_count else dims,
                "frame_count": frame_count
            }
    inventory["categories"]["characters_operatives"]["FarmLifeStrips"] = {
        "total_strips": len(fl_actions),
        "actions_sample": fl_actions
    }

# From 2D Pixel Dungeon Asset Pack.zip
dungeon_zip = raw["zip_archives"].get("Asset_Packs_素材套图/2D Pixel Dungeon Asset Pack.zip")
if dungeon_zip:
    d_chars = {}
    for p in dungeon_zip["png_files"]:
        if "character and tileset" in p["name"] and "Character" in p["name"]:
            d_chars[os.path.basename(p["name"])] = {
                "dims": p["dims"],
                "grid": "16x16 modular character & enemy sprites"
            }
        elif "priests_idle" in p["name"]:
            d_chars[p["name"]] = {"dims": p["dims"]}
    inventory["categories"]["characters_operatives"]["2DPixelDungeon"] = d_chars

# 2. Monsters
monster_zip = raw["zip_archives"].get("Characters_角色人物/monster.zip")
if monster_zip:
    m_dict = defaultdict(dict)
    for p in monster_zip["png_files"]:
        parts = p["name"].split("/")
        if len(parts) >= 3:
            m_type = parts[1]
            anim_name = parts[2].replace(".png", "")
            dims = p["dims"]
            h = dims[1] if dims else 32
            # infer frame width from name or aspect ratio
            w_frame = h
            if "(" in anim_name and "x" in anim_name:
                try:
                    tok = anim_name.split("(")[1].split(")")[0]
                    w_frame, h_frame = [int(x) for x in tok.split("x")]
                except:
                    pass
            frames = dims[0] // w_frame if dims and w_frame > 0 else 1
            m_dict[m_type][anim_name] = {
                "sheet_dims": dims,
                "frame_dims": [w_frame, h],
                "frame_count": frames
            }
    inventory["categories"]["monsters"]["PixelPlatformerMonsters"] = m_dict

# Also skeleton / vampire / skull from 2D Pixel Dungeon
if dungeon_zip:
    d_monsters = defaultdict(list)
    for p in dungeon_zip["png_files"]:
        if "monsters_idle" in p["name"]:
            parts = p["name"].split("/")
            # e.g. monsters_idle/skeleton1/v1/skeleton_v1_1.png
            cat = parts[2] if len(parts) > 2 else "misc"
            d_monsters[cat].append({
                "file": os.path.basename(p["name"]),
                "dims": p["dims"]
            })
    inventory["categories"]["monsters"]["DungeonMonsters"] = d_monsters

# 3. Environment Tilesets
env = {}
# Sandstone Dungeons
sandstone_zip = raw["zip_archives"].get("Buildings_建筑场景/Tiles-SandstoneDungeons.zip")
if sandstone_zip:
    env["SandstoneDungeons"] = {
        "archive": "Buildings_建筑场景/Tiles-SandstoneDungeons.zip",
        "sheets": [
            {"file": p["name"], "dims": p["dims"], "size": p["size"]}
            for p in sandstone_zip["png_files"]
        ]
    }

# Basement of a Thief
thief_zip = raw["zip_archives"].get("Asset_Packs_素材套图/Basement of a Thief.zip")
if thief_zip:
    env["BasementOfAThief"] = {
        "archive": "Asset_Packs_素材套图/Basement of a Thief.zip",
        "sheets": [
            {"file": p["name"], "dims": p["dims"], "size": p["size"]}
            for p in thief_zip["png_files"]
        ]
    }

# CleanCity
cleancity_zip = raw["zip_archives"].get("Asset_Packs_素材套图/CleanCity.zip")
if cleancity_zip:
    env["CleanCity"] = {
        "archive": "Asset_Packs_素材套图/CleanCity.zip",
        "total_files": len(cleancity_zip["png_files"]),
        "tilemaps": [p for p in cleancity_zip["png_files"] if "Tilemap" in p["name"]],
        "rpgmaker_mv": [p for p in cleancity_zip["png_files"] if "RPGMakerMV" in p["name"]],
        "rpgmaker_vxace": [p for p in cleancity_zip["png_files"] if "RPGMakerVXAce" in p["name"]],
        "animated_tiles_count": len([p for p in cleancity_zip["png_files"] if "AnimatedTiles" in p["name"]]),
        "individual_tiles_count": len([p for p in cleancity_zip["png_files"] if "/Tiles/" in p["name"]])
    }

# Standalone Terrain & Interior
standalone_env = []
for sf in raw["standalone_files"]:
    if any(k in sf["path"] for k in ["Terrain", "Interior", "cave"]):
        standalone_env.append(sf)
env["StandaloneSheets"] = standalone_env

inventory["categories"]["environment_tilesets"] = env

# 4. UI Elements
ui_elements = {}
if ui_zip:
    ui_elements["MenuIcons"] = {
        "count": len([p for p in ui_zip["png_files"] if "Menu" in p["name"]]),
        "sample": [p for p in ui_zip["png_files"] if "Menu" in p["name"]][:15]
    }
    ui_elements["Backgrounds"] = [p for p in ui_zip["png_files"] if "Background" in p["name"]]
    ui_elements["TrapsAndHazards"] = [p for p in ui_zip["png_files"] if "Traps" in p["name"]]
    ui_elements["PickupsAndProps"] = [p for p in ui_zip["png_files"] if "Items" in p["name"]]

if thief_zip:
    ui_elements["ThiefGUI"] = [p for p in thief_zip["png_files"] if "GUI" in p["name"] or "guide" in p["name"]]

inventory["categories"]["ui_elements"] = ui_elements

# 5. Weapons & Equipment
weapons = {}
weapons_zip = raw["zip_archives"].get("Weapons_武器装备/weapons-MapleStory.zip")
if weapons_zip:
    weapons["MapleStoryWeapons"] = {
        "total": len(weapons_zip["png_files"]),
        "dimensions": sorted(list(set(f"{p['dims'][0]}x{p['dims'][1]}" for p in weapons_zip["png_files"] if p["dims"]))),
        "sample": [p["name"] for p in weapons_zip["png_files"][:10]]
    }
for sf in raw["standalone_files"]:
    if "Weapon" in sf["path"]:
        weapons["PreviewSheet"] = sf

inventory["categories"]["weapons_equipment"] = weapons

# 6. Skills & Magic
skills = {}
skills_zip = raw["zip_archives"].get("Skill_Icons_技能图标/Skill_Icons-MapleStory.zip")
if skills_zip:
    skills["MapleStorySkills"] = {
        "total": len(skills_zip["png_files"]),
        "dimensions": "32x32",
        "sample": [p["name"] for p in skills_zip["png_files"][:10]]
    }
for sf in raw["standalone_files"]:
    if "Skill_Icon" in sf["path"]:
        skills["PreviewSheet_" + os.path.basename(sf["path"])] = sf

inventory["categories"]["skills_magic"] = skills

# 7. Audio
inventory["categories"]["audio"] = {
    "direct_repo_audio_files": 0,
    "archive_audio_files": 0,
    "recommended_external_source": {
        "source": "Sonniss GDC Archive",
        "url": "https://gdc.sonniss.com/",
        "size": "7.4 GB",
        "license": "Royalty-free commercial & indie use, no attribution required"
    },
    "neon_rift_existing_audio_pipeline": {
        "engine": "Web Audio API Procedural Synthesizer",
        "location": "assets/index-BoreHQCk.js (lines 4773-4867)",
        "sfx_types": ["jump", "land", "dash", "slash", "hit", "shoot", "hurt", "die", "levelup", "pickup", "gameover", "victory", "rift"],
        "music_generators": ["menu", "city", "reactor", "tower", "boss"],
        "integration_recommendation": "Extend procedural SFX generator with custom SRPG tactical chords/swords/magic spells + add audio asset loader for optional .wav/.mp3/.ogg file drops"
    }
}

with open(OUT_PATH, "w", encoding="utf-8") as f:
    json.dump(inventory, f, indent=2, ensure_ascii=False)

print(f"Generated complete inventory in {OUT_PATH}")
print(f"Monsters count: {len(inventory['categories']['monsters'].get('PixelPlatformerMonsters', {}))}")
print(f"Characters: {list(inventory['categories']['characters_operatives'].keys())}")
print(f"Tileset categories: {list(inventory['categories']['environment_tilesets'].keys())}")
