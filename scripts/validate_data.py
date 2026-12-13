#!/usr/bin/env python3
"""Lightweight integrity checks for the browser-ready local data files."""
import json
import sys
from pathlib import Path


ROOT = Path(__file__).parents[1]
DATA = ROOT / "data"


def fail(message):
    print(f"FAIL: {message}", file=sys.stderr)
    raise SystemExit(1)


def rings(geometry):
    if geometry["type"] == "Polygon":
        yield from geometry["coordinates"]
    elif geometry["type"] == "MultiPolygon":
        for polygon in geometry["coordinates"]:
            yield from polygon
    else:
        fail(f"Unexpected geometry type {geometry['type']}")


def main():
    population = json.loads((DATA / "population-2007-2025.json").read_text(encoding="utf-8"))
    boundaries = json.loads((DATA / "provinces.geojson").read_text(encoding="utf-8"))
    districts = json.loads((DATA / "districts-2007-2025.geojson").read_text(encoding="utf-8"))
    density_areas = json.loads((DATA / "density-areas.json").read_text(encoding="utf-8"))
    expected_years = list(range(2007, 2026))
    if population.get("years") != expected_years:
        fail("Expected the complete 2007–2025 year sequence")
    provinces = population.get("provinces", {})
    if len(provinces) != 81:
        fail(f"Expected 81 population provinces, got {len(provinces)}")
    for code, item in provinces.items():
        if not (len(code) == 2 and code.isdigit()):
            fail(f"Invalid code {code}")
        values = item.get("values", [])
        if len(values) != 19 or any(type(v) is not int or v <= 0 for v in values):
            fail(f"Invalid annual values for {code}")
    # Publicly reported TÜİK reference values provide a basic guard against a
    # shifted column or a malformed source file.
    checks = {("34", 0): 12573836, ("34", 18): 15754053, ("06", 18): 5910320}
    for (code, index), expected in checks.items():
        if provinces[code]["values"][index] != expected:
            fail(f"Reference value mismatch for {code}, index {index}")
    features = boundaries.get("features", [])
    codes = [feature.get("properties", {}).get("code") for feature in features]
    if len(features) != 81 or len(set(codes)) != 81 or set(codes) != set(provinces):
        fail("The 81 boundary codes must exactly match population codes")
    for feature in features:
        count = 0
        for ring in rings(feature["geometry"]):
            if len(ring) < 4 or ring[0] != ring[-1]:
                fail(f"Invalid or unclosed ring in {feature['properties']['code']}")
            for lon, lat in ring:
                if not (20 < lon < 50 and 34 < lat < 44):
                    fail(f"Out-of-range EPSG:4326 coordinate in {feature['properties']['code']}")
                count += 1
        if not count:
            fail(f"Empty geometry in {feature['properties']['code']}")
    if districts.get("metadata", {}).get("years") != expected_years:
        fail("Expected 2007–2025 district coverage")
    district_features = districts.get("features", [])
    district_codes = set()
    district_count_by_province = {code: 0 for code in provinces}
    if len(district_features) != 973:
        fail(f"Expected 973 districts, got {len(district_features)}")
    for feature in district_features:
        props = feature.get("properties", {})
        code = props.get("code")
        province_code = props.get("provinceCode")
        values = props.get("values", [])
        if not isinstance(code, str) or code in district_codes or province_code not in provinces:
            fail("District codes must be unique and belong to a known province")
        if not isinstance(props.get("name"), str) or len(values) != 19 or any(value is not None and (type(value) is not int or value <= 0) for value in values):
            fail(f"Invalid district data for {code}")
        if any(type(value) is not int or value <= 0 for value in values[-2:]):
            fail(f"District {code} must include complete 2024–2025 values")
        district_codes.add(code)
        district_count_by_province[province_code] += 1
        count = 0
        for ring in rings(feature["geometry"]):
            if len(ring) < 4 or ring[0] != ring[-1]:
                fail(f"Invalid or unclosed district ring in {code}")
            count += len(ring)
        if not count:
            fail(f"Empty district geometry in {code}")
    if any(not count for count in district_count_by_province.values()):
        fail("Every province must include at least one district")
    province_areas = density_areas.get("provinces", {})
    district_areas = density_areas.get("districts", {})
    if set(province_areas) != set(provinces) or set(district_areas) != district_codes:
        fail("Density areas must exactly cover all province and district codes")
    if any(type(area) not in (int, float) or area <= 0 for area in [*province_areas.values(), *district_areas.values()]):
        fail("Density areas must be positive numbers")
    populated = sum(value is not None for feature in district_features for value in feature["properties"]["values"])
    print(f"PASS: 81 provinces × 19 years and 973 districts with {populated} published TÜİK ADNKS district-year values, matching local geometries")


if __name__ == "__main__":
    main()
