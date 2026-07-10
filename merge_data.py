"""
merge_data.py
─────────────────────────────────────────────────────────────────
Run this ONCE to merge all your separate mood JSON files into one
master file that Next.js can serve.

Usage:
  python merge_data.py

Input:  data/lucknow_*.json   (your existing files)
Output: public/data/lucknow_ALL_MOODS.json

Then start the app:  npm run dev
"""

import json
import os
import glob

INPUT_DIR  = "data"          # your existing data folder
OUTPUT_DIR = "public/data"   # Next.js serves /public as static files
OUTPUT_FILE = os.path.join(OUTPUT_DIR, "lucknow_ALL_MOODS.json")

os.makedirs(OUTPUT_DIR, exist_ok=True)

all_places = {}   # keyed by place_id to deduplicate

files = glob.glob(os.path.join(INPUT_DIR, "lucknow_*.json"))
files = [f for f in files if "ALL_MOODS" not in f]   # skip existing master

print(f"Found {len(files)} files to merge\n")

for fpath in sorted(files):
    fname = os.path.basename(fpath)
    with open(fpath, encoding="utf-8") as f:
        try:
            places = json.load(f)
        except json.JSONDecodeError:
            print(f"  [!] Skipping {fname} — invalid JSON")
            continue

    added = 0
    for p in places:
        pid = p.get("place_id") or p.get("Place Id")
        if not pid:
            continue

        # Normalize field names (handle old format if any)
        if "Place Id" in p:
            p["place_id"]     = p.pop("Place Id", None)
            p["name"]         = p.pop("Name", None)
            p["types"]        = p.pop("Category/Type", "").split(", ") if isinstance(p.get("Category/Type"), str) else []
            p["rating"]       = p.pop("Rating", None)
            p["rating_count"] = p.pop("Total Review Count", None)
            p["price_level"]  = p.pop("Price Range", None)
            p["opening_hours"]= p.pop("Opening Hours", None)
            p["address"]      = p.pop("Address", None)
            p["latitude"]     = p.pop("Latitude", None)
            p["longitude"]    = p.pop("Longitude", None)

        # Add is_active default
        p.setdefault("is_active", True)

        # Only add if not already present (first write wins — preserves mood tag)
        if pid not in all_places:
            all_places[pid] = p
            added += 1

    print(f"  {fname:<55} +{added:>4} places")

master = list(all_places.values())

with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
    json.dump(master, f, ensure_ascii=False, indent=2)

print(f"\n✓ Merged {len(master)} unique places → {OUTPUT_FILE}")
print(f"\nNow run:  npm run dev")
