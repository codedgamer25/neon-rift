import os
import sys
import zipfile
import struct
import json

if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')
if sys.stderr.encoding != 'utf-8':
    sys.stderr.reconfigure(encoding='utf-8')

REPO_DIR = r"c:\Users\HP\Downloads\neon-rift\scratch\PixelSRPG-Forge"
OUT_DIR = r"c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_survey_repo_1"

def get_png_dims_from_bytes(data):
    if len(data) >= 24 and data.startswith(b'\x89PNG\r\n\x1a\n'):
        w, h = struct.unpack('>II', data[16:24])
        return w, h
    return None

results = {
    "standalone_files": [],
    "zip_archives": {},
    "all_audio": []
}

# 1. Inspect standalone files
for root, dirs, files in os.walk(REPO_DIR):
    if ".git" in root or ".idea" in root:
        continue
    for f in files:
        fpath = os.path.join(root, f)
        relpath = os.path.relpath(fpath, REPO_DIR)
        ext = os.path.splitext(f)[1].lower()
        size = os.path.getsize(fpath)
        
        if ext == ".png":
            with open(fpath, "rb") as fp:
                dims = get_png_dims_from_bytes(fp.read(32))
            results["standalone_files"].append({
                "path": relpath.replace("\\", "/"),
                "size": size,
                "dims": dims
            })
        elif ext != ".zip":
            results["standalone_files"].append({
                "path": relpath.replace("\\", "/"),
                "size": size,
                "type": ext
            })

# 2. Inspect ZIP archives
for root, dirs, files in os.walk(REPO_DIR):
    if ".git" in root or ".idea" in root:
        continue
    for f in files:
        if f.lower().endswith(".zip"):
            zip_path = os.path.join(root, f)
            rel_zip = os.path.relpath(zip_path, REPO_DIR).replace("\\", "/")
            print(f"Inspecting {rel_zip} ({os.path.getsize(zip_path)} bytes)...")
            
            archive_data = {
                "zip_path": rel_zip,
                "size_bytes": os.path.getsize(zip_path),
                "total_entries": 0,
                "extensions": {},
                "png_files": [],
                "audio_files": [],
                "doc_files": [],
                "other_files": []
            }
            
            try:
                with zipfile.ZipFile(zip_path, 'r') as zf:
                    infolist = zf.infolist()
                    archive_data["total_entries"] = len(infolist)
                    
                    for info in infolist:
                        if info.is_dir():
                            continue
                        # Handle potential filename encoding issues in zip
                        name = info.filename
                        try:
                            # If cp437 encoded by zip tool
                            name_utf8 = name.encode('cp437').decode('utf-8')
                            name = name_utf8
                        except Exception:
                            try:
                                name_gbk = name.encode('cp437').decode('gbk')
                                name = name_gbk
                            except Exception:
                                pass
                                
                        ext = os.path.splitext(name)[1].lower()
                        archive_data["extensions"][ext] = archive_data["extensions"].get(ext, 0) + 1
                        
                        dims = None
                        if ext == ".png":
                            try:
                                with zf.open(info) as zf_entry:
                                    header = zf_entry.read(32)
                                    dims = get_png_dims_from_bytes(header)
                            except Exception:
                                pass
                            archive_data["png_files"].append({
                                "name": name,
                                "size": info.file_size,
                                "dims": dims
                            })
                        elif ext in [".wav", ".mp3", ".ogg"]:
                            audio_item = {
                                "archive": rel_zip,
                                "name": name,
                                "size": info.file_size,
                                "ext": ext
                            }
                            archive_data["audio_files"].append(audio_item)
                            results["all_audio"].append(audio_item)
                        elif ext in [".txt", ".md", ".json", ".tmx", ".tsx"]:
                            archive_data["doc_files"].append({
                                "name": name,
                                "size": info.file_size
                            })
                        else:
                            archive_data["other_files"].append({
                                "name": name,
                                "size": info.file_size,
                                "ext": ext
                            })
                            
            except Exception as e:
                print(f"Error reading {rel_zip}: {e}")
                archive_data["error"] = str(e)
                
            results["zip_archives"][rel_zip] = archive_data

# Save comprehensive survey
out_path = os.path.join(OUT_DIR, "survey_data.json")
with open(out_path, "w", encoding="utf-8") as out:
    json.dump(results, out, indent=2, ensure_ascii=False)

print(f"Survey finished. Saved to {out_path}")

# Print high-level overview
print("\n--- ARCHIVE SUMMARY ---")
for k, v in results["zip_archives"].items():
    print(f"\nArchive: {k} ({v['size_bytes']:,} bytes)")
    print(f"  Total Entries: {v['total_entries']}")
    print(f"  Extensions: {v['extensions']}")
    print(f"  PNG count: {len(v['png_files'])}, Audio count: {len(v['audio_files'])}, Doc count: {len(v['doc_files'])}, Other: {len(v['other_files'])}")
    if v['audio_files']:
        for a in v['audio_files'][:5]:
            print(f"    Audio sample: {a['name']}")
    if v['png_files']:
        for p in v['png_files'][:5]:
            print(f"    PNG sample: {p['name']} dims={p['dims']}")
