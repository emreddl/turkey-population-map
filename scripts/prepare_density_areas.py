#!/usr/bin/env python3
"""Extract province and district areas for the map's density layer."""
import argparse
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--population-source", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path(__file__).parents[1] / "data" / "density-areas.json")
    args = parser.parse_args()
    source = json.loads(args.population_source.read_text(encoding="utf-8-sig"))
    provinces = {}
    districts = {}
    for province in source["iller"]:
        code = str(province["kod"]).zfill(2)
        area = province.get("alan_km2")
        if not isinstance(area, (int, float)) or area <= 0:
            raise ValueError(f"Invalid province area for {code}")
        provinces[code] = area
        for district in province["ilceler"]:
            district_area = district.get("alan_km2")
            osm_id = district.get("osm_id")
            if not isinstance(district_area, (int, float)) or district_area <= 0 or not isinstance(osm_id, int):
                raise ValueError(f"Invalid district area in {code}: {district.get('ad')}")
            districts[f"{code}-{osm_id}"] = district_area
    if len(provinces) != 81 or len(districts) != 973:
        raise ValueError(f"Expected 81 provinces and 973 districts, got {len(provinces)} and {len(districts)}")
    output = {
        "metadata": {
            "unit": "km²",
            "source": "topografya/veri, geodesic areas of OSM-derived province and district boundaries",
            "calculation": "density = selected population / matching boundary area",
        },
        "provinces": provinces,
        "districts": districts,
    }
    args.output.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Prepared density areas for {len(provinces)} provinces and {len(districts)} districts")


if __name__ == "__main__":
    main()
