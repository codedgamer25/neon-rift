import os
import sys
import zipfile
import json
from collections import defaultdict

if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

SURVEY_PATH = r"c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_survey_repo_1\survey_data.json"

with open(SURVEY_PATH, "r", encoding="utf-8") as f:
    data = json.load(f)

# 1. Complete Monster Inventory from monster.zip
monster_zip = data["zip_archives"].get("Characters_角色人物/monster.zip")
monsters_catalog = defaultdict(dict)
if monster_zip:
    for p in monster_zip["png_files"]:
        parts = p["name"].split("/")
        if len(parts) >= 2:
            monster_name = parts[1]
            anim_file = parts[2] if len(parts) > 2 else parts[1]
            w, h = p["dims"] if p["dims"] else (0, 0)
            # detect frame count from dims or filename
            # filename often has (WxH) e.g. "Hit 1 (36x30).png"
            monsters_catalog[monster_name][anim_file] = {
                "dims": (w, h),
                "size": p["size"]
            }

print("=== MONSTER TYPES & ANIMATIONS ===")
for m_name, anims in sorted(monsters_catalog.items()):
    print(f"Monster: {m_name} ({len(anims)} animation files)")
    for a_name, info in sorted(anims.items()):
        print(f"  - {a_name}: {info['dims']}")

# 2. Complete Main Characters from IconsPropsMonsters.zip
ui_zip = data["zip_archives"].get("UI_Elements_界面元素/IconsPropsMonsters.zip")
main_chars = defaultdict(dict)
if ui_zip:
    for p in ui_zip["png_files"]:
        if "Main Characters" in p["name"]:
            parts = p["name"].split("/")
            # e.g. IconsPropsMonsters/Main Characters/Ninja Frog/Idle (32x32).png
            if len(parts) >= 4:
                char_name = parts[2]
                anim_file = parts[3]
                main_chars[char_name][anim_file] = p["dims"]
            elif len(parts) == 3:
                main_chars["General"][parts[2]] = p["dims"]

print("\n=== MAIN CHARACTERS IN ICONSPROPSMONSTERS ===")
for c_name, anims in sorted(main_chars.items()):
    print(f"Character: {c_name} ({len(anims)} animation files)")
    for a_name, dims in sorted(anims.items()):
        print(f"  - {a_name}: {dims}")

# 3. 2D Pixel Dungeon Asset Pack Character & Monsters
dungeon_zip = data["zip_archives"].get("Asset_Packs_素材套图/2D Pixel Dungeon Asset Pack.zip")
dungeon_chars = defaultdict(list)
dungeon_tiles = []
if dungeon_zip:
    for p in dungeon_zip["png_files"]:
        name = p["name"]
        if "Character_animation" in name or "character and tileset" in name:
            dungeon_chars[os.path.dirname(name)].append((os.path.basename(name), p["dims"]))
        elif "tileset" in name.lower() or "dungeon" in name.lower():
            dungeon_tiles.append((name, p["dims"]))

print("\n=== 2D PIXEL DUNGEON CHARACTER & TILES ===")
for folder, files in sorted(dungeon_chars.items()):
    print(f"Folder: {folder} ({len(files)} files) e.g.: {files[0]}")

# 4. FarmLife Animations and Actions
farmlife_zip = None
for k in data["zip_archives"]:
    if "FarmLife" in k:
        farmlife_zip = data["zip_archives"][k]
        break

farmlife_actions = []
farmlife_props = []
if farmlife_zip:
    for p in farmlife_zip["png_files"]:
        name = os.path.basename(p["name"])
        if "_strip" in name:
            farmlife_actions.append((name, p["dims"]))
        else:
            farmlife_props.append((name, p["dims"]))

print(f"\n=== FARMLIFE ACTIONS ({len(farmlife_actions)}) & PROPS ({len(farmlife_props)}) ===")
for act, dims in sorted(farmlife_actions):
    print(f"  Action strip: {act} -> dims={dims}")

# 5. UI Elements breakdown
print("\n=== UI ELEMENTS IN ICONSPROPSMONSTERS ===")
if ui_zip:
    menu_buttons = []
    traps = []
    items = []
    for p in ui_zip["png_files"]:
        name = p["name"]
        if "Menu" in name:
            menu_buttons.append((os.path.basename(name), p["dims"]))
        elif "Traps" in name:
            traps.append((os.path.basename(name), p["dims"]))
        elif "Items" in name:
            items.append((os.path.basename(name), p["dims"]))
    print(f"Menu buttons & UI icons ({len(menu_buttons)}):")
    for b, dims in sorted(menu_buttons)[:20]:
        print(f"  Button: {b} -> {dims}")
    print(f"Traps ({len(traps)}): e.g. {traps[:5]}")
    print(f"Items/pickups ({len(items)}): e.g. {items[:5]}")

# 6. Tilesets and Environment
print("\n=== ENVIRONMENT TILESETS SUMMARY ===")
print("1. Sandstone Dungeons:")
sandstone_zip = data["zip_archives"].get("Buildings_建筑场景/Tiles-SandstoneDungeons.zip")
if sandstone_zip:
    for p in sandstone_zip["png_files"]:
        print(f"   - {p['name']}: {p['dims']}")

print("2. Basement of a Thief:")
thief_zip = data["zip_archives"].get("Asset_Packs_素材套图/Basement of a Thief.zip")
if thief_zip:
    for p in thief_zip["png_files"]:
        print(f"   - {p['name']}: {p['dims']}")

print("3. CleanCity:")
cleancity_zip = data["zip_archives"].get("Asset_Packs_素材套图/CleanCity.zip")
if cleancity_zip:
    print(f"   Total tiles: {len(cleancity_zip['png_files'])}")
    # check RPGMaker sets vs tilemap
    for p in cleancity_zip["png_files"]:
        if "Tilemap" in p["name"] or "Example" in p["name"] or "RPGMaker" in p["name"]:
            print(f"   - {p['name']}: {p['dims']}")

print("4. Standalone terrain:")
for sf in data["standalone_files"]:
    if "Terrain" in sf["path"] or "Interior" in sf["path"]:
        print(f"   - {sf['path']}: {sf['dims']}")
