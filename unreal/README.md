# Neon Rift 3D — Twilight Sanctuary (Unreal Engine 5.4+ Starter Project)

This folder contains a standalone **Unreal Engine 5.4+** C++ starter project and Blender-authored **Wuthering Waves / Genshin Twilight Sanctuary** environment pack, plus the hand-authored Blender VFX flipbooks from `art/vfx/`.

> **Note:** UE5 cannot be compiled or packaged in headless cloud VMs. Open and compile this project locally on your PC (Windows/macOS/Linux with UE 5.4+ and a DX12/Vulkan GPU).

## Prerequisites
- **Unreal Engine 5.4+** (Epic Games Launcher)
- **Visual Studio 2022** with *Game development with C++* (Windows) or **Xcode** (macOS)
- Optional: **Blender 4.0+** to tweak and re-export `../art/environment/twilight_sanctuary.blend`

## Quick Start (Build & Assemble the Sanctuary Map)
1. **Generate project files & compile C++**:
   - Windows: Right-click `NeonRiftUE.uproject` → *Generate Visual Studio project files*, open `NeonRiftUE.sln`, build **Development Editor | Win64**.
   - Launch `NeonRiftUE.uproject` in UE 5.4+.
2. **Run the 1-click Twilight Sanctuary importer & level builder**:
   - In the UE5 Editor, open **Tools → Execute Python Script…** and select `Scripts/setup_twilight_sanctuary.py` (or run `py "Scripts/setup_twilight_sanctuary.py"` in the **Output Log** set to Python).
   - This imports all **9 Nanite-enabled FBX meshes**, **21 seamless 1024×1024 PBR textures** (converting OpenGL normals with `flip_green_channel = True`), and **7 VFX flipbooks**, builds & assigns all PBR/VFX materials, and generates `/Game/Maps/L_TwilightSanctuary` with Lumen GI/Reflections, SkyAtmosphere, VolumetricCloud, Volumetric Fog, golden-hour lighting, flickering lanterns, and hovering floating ruins.
3. **Press Play (PIE)** to run around the sanctuary deck immediately!

## Controls
- **Move**: `W` `A` `S` `D`
- **Camera**: Mouse
- **Impulse-Glide Dodge**: `Left Shift` or `Space` (`1450 → 650 cm/s` over `0.28s`)
- **6-Step Sword Combo**: `Left Mouse` or `J` (buffered)
- **Instant Parry Guard (`0.22s` window)**: `Right Mouse`, `L`, or `F`

## Key Files
- `NeonRiftUE.uproject` — UE 5.4+ descriptor (`EnhancedInput`, `PythonScriptPlugin`, `EditorScriptingUtilities`, `Niagara`)
- `Config/DefaultEngine.ini` — Lumen GI/Reflections, Virtual Shadow Maps, Nanite, Volumetric Clouds/Fog
- `Source/NeonRiftUE/` — `ANeonRiftGameMode`, `ANeonRiftCharacter` (Impulse-Glide Dodge, Turn Banking, 6-step buffered sword combo, Parry Guard, Blueprint VFX hooks), `ASanctuaryFloatingActor`, `ATwilightAtmosphereController`
- `Scripts/setup_twilight_sanctuary.py` — Automated asset importer, material builder & level assembler
- `RawAssets/Environment/TwilightSanctuary/` — 9 modular `.fbx` + `.glb` assets, `TwilightSanctuary_Full.glb`, and 21 seamless 1024×1024 PBR PNGs
- `RawAssets/VFX/` — 7 hand-authored Blender flipbooks (`slash_swoosh`, `impact_star`, `shock_ring`, `halo_glint`, `dust_puff`, `spark_streak`, `trail_streak`)

## Editing the Environment in Blender
Open `../art/environment/twilight_sanctuary.blend` in Blender 4.0+ to tweak geometry or layout, or regenerate assets headless:
```bash
blender -b --factory-startup --python art/environment/generate_sanctuary_textures.py -- \
    unreal/RawAssets/Environment/TwilightSanctuary/Textures
blender -b --factory-startup --python art/environment/author_twilight_sanctuary.py -- \
    unreal/RawAssets/Environment/TwilightSanctuary art/environment/twilight_sanctuary.blend /tmp/renders
```
Then re-run `Scripts/setup_twilight_sanctuary.py` inside UE5.
