import os
import sys
import zipfile
import json
from collections import defaultdict

if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

SURVEY_PATH = r"c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_survey_repo_1\survey_data.json"
REPO_DIR = r"c:\Users\HP\Downloads\neon-rift\scratch\PixelSRPG-Forge"

with open(SURVEY_PATH, "r", encoding="utf-8") as f:
    data = json.load(f)

print("=== 1. STANDALONE FILES ===")
for sf in data["standalone_files"]:
    print(f"  {sf['path']} - {sf['size']} bytes - dims: {sf.get('dims')}")

print("\n=== 2. AUDIO SEARCH IN REPO ===")
audio_found = []
for root, dirs, files in os.walk(REPO_DIR):
    for file in files:
        if file.lower().endswith(('.wav', '.mp3', '.ogg', '.flac', '.aac', '.m4a')):
            audio_found.append(os.path.join(root, file))
print(f"Direct audio files found in repo: {len(audio_found)}")
print(f"Audio files found inside ZIPs: {len(data['all_audio'])}")

print("\n=== 3. MONSTER.ZIP DETAILS ===")
monster_zip = data["zip_archives"].get("Characters_角色人物/monster.zip")
if monster_zip:
    monsters_by_folder = defaultdict(list)
    for p in monster_zip["png_files"]:
        parts = p["name"].split("/")
        category = parts[1] if len(parts) > 1 else "root"
        monsters_by_folder[category].append(p)
    for cat, pngs in monsters_by_folder.items():
        print(f"  Monster: {cat} ({len(pngs)} animations/sprites)")
        for p in pngs:
            print(f"    - {os.path.basename(p['name'])}: dims={p['dims']}, size={p['size']}")

print("\n=== 4. 2D PIXEL DUNGEON ASSET PACK DETAILS ===")
dungeon_zip = data["zip_archives"].get("Asset_Packs_素材套图/2D Pixel Dungeon Asset Pack.zip")
if dungeon_zip:
    dungeon_by_folder = defaultdict(list)
    for p in dungeon_zip["png_files"]:
        parts = p["name"].split("/")
        top = parts[1] if len(parts) > 1 else parts[0]
        sub = parts[2] if len(parts) > 2 else ""
        dungeon_by_folder[f"{top}/{sub}"].append(p)
    for cat, pngs in dungeon_by_folder.items():
        print(f"  Folder: {cat} ({len(pngs)} files)")
        for p in pngs[:3]:
            print(f"    - {os.path.basename(p['name'])}: dims={p['dims']}")
        if len(pngs) > 3:
            print(f"    ... and {len(pngs) - 3} more")

print("\n=== 5. TILES-SANDSTONEDUNGEONS DETAILS ===")
sandstone_zip = data["zip_archives"].get("Buildings_建筑场景/Tiles-SandstoneDungeons.zip")
if sandstone_zip:
    for p in sandstone_zip["png_files"]:
        print(f"  {p['name']}: dims={p['dims']}, size={p['size']}")

print("\n=== 6. BASEMENT OF A THIEF DETAILS ===")
thief_zip = data["zip_archives"].get("Asset_Packs_素材套图/Basement of a Thief.zip")
if thief_zip:
    for p in thief_zip["png_files"]:
        print(f"  {p['name']}: dims={p['dims']}, size={p['size']}")

print("\n=== 7. CLEANCITY DETAILS ===")
cleancity_zip = data["zip_archives"].get("Asset_Packs_素材套图/CleanCity.zip")
if cleancity_zip:
    city_by_top = defaultdict(list)
    for p in cleancity_zip["png_files"]:
        parts = p["name"].split("/")
        top = parts[0] if len(parts) > 0 else "root"
        city_by_top[top].append(p)
    for cat, pngs in city_by_top.items():
        print(f"  Category: {cat} ({len(pngs)} files) - e.g. dims: {pngs[0]['dims']}")

print("\n=== 8. FARMLIFE DETAILS ===")
farmlife_zip = data["zip_archives"].get("Asset_Packs_素材套图/\u200bFarmLife.zip") or data["zip_archives"].get("Asset_Packs_素材套图/​FarmLife.zip")
if not farmlife_zip:
    # try matching key containing FarmLife
    for k in data["zip_archives"]:
        if "FarmLife" in k:
            farmlife_zip = data["zip_archives"][k]
            break
if farmlife_zip:
    print(f"  FarmLife PNGs: {len(farmlife_zip['png_files'])}")
    for p in farmlife_zip["png_files"][:10]:
        print(f"    - {os.path.basename(p['name'])}: dims={p['dims']}")

print("\n=== 9. UI_ELEMENTS / ICONSPROPSMONSTERS DETAILS ===")
ui_zip = data["zip_archives"].get("UI_Elements_界面元素/IconsPropsMonsters.zip")
if ui_zip:
    ui_by_folder = defaultdict(list)
    for p in ui_zip["png_files"]:
        parts = p["name"].split("/")
        top = parts[1] if len(parts) > 1 else parts[0]
        ui_by_folder[top].append(p)
    for cat, pngs in ui_by_folder.items():
        print(f"  UI Folder: {cat} ({len(pngs)} files)")
        for p in pngs[:4]:
            print(f"    - {os.path.basename(p['name'])}: dims={p['dims']}")

print("\n=== 10. WEAPONS AND SKILL ICONS SAMPLES ===")
weapons_zip = data["zip_archives"].get("Weapons_武器装备/weapons-MapleStory.zip")
if weapons_zip:
    print(f"  MapleStory Weapons total: {len(weapons_zip['png_files'])}")
    dims_set = set(tuple(p['dims']) for p in weapons_zip['png_files'] if p['dims'])
    print(f"  Weapon dimensions set: {dims_set}")

skills_zip = data["zip_archives"].get("Skill_Icons_技能图标/Skill_Icons-MapleStory.zip")
if skills_zip:
    print(f"  MapleStory Skills total: {len(skills_zip['png_files'])}")
    dims_set = set(tuple(p['dims']) for p in skills_zip['png_files'] if p['dims'])
    print(f"  Skill icon dimensions set: {dims_set}")

print("\n=== 11. OTHER 31,000+ ICONS BREAKDOWN ===")
other_zip = None
for k in data["zip_archives"]:
    if "31000" in k or "xs004" in k:
        other_zip = data["zip_archives"][k]
        break
if other_zip:
    top_categories = defaultdict(int)
    for p in other_zip["png_files"]:
        parts = p["name"].split("/")
        top = parts[1] if len(parts) > 1 else parts[0]
        top_categories[top] += 1
    for cat, count in sorted(top_categories.items(), key=lambda x: -x[1])[:10]:
        print(f"  {cat}: {count} icons")
