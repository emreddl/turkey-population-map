#!/usr/bin/env python3
"""Make a local 2024–2025 district layer from the documented TÜİK derivative.

Population values originate in TÜİK ADNKS tables T22/T38. Geometry comes from
topografya/veri's OSM-derived TopoJSON and is deliberately kept separate from
the official statistics provenance.
"""
import argparse
import json
import unicodedata
from pathlib import Path


def topology_arc(topology, arc_index):
    reverse = arc_index < 0
    raw = topology["arcs"][~arc_index if reverse else arc_index]
    scale = topology["transform"]["scale"]
    translate = topology["transform"]["translate"]
    x = y = 0
    positions = []
    for dx, dy in raw:
        x += dx
        y += dy
        positions.append([x * scale[0] + translate[0], y * scale[1] + translate[1]])
    return list(reversed(positions)) if reverse else positions


def join_arcs(topology, arc_indexes):
    ring = []
    for index in arc_indexes:
        arc = topology_arc(topology, index)
        ring.extend(arc if not ring else arc[1:])
    return ring


def to_geometry(topology, geometry):
    if geometry["type"] == "Polygon":
        return {"type": "Polygon", "coordinates": [join_arcs(topology, ring) for ring in geometry["arcs"]]}
    if geometry["type"] == "MultiPolygon":
        return {"type": "MultiPolygon", "coordinates": [[join_arcs(topology, ring) for ring in polygon] for polygon in geometry["arcs"]]}
    raise ValueError(f"Unsupported geometry: {geometry['type']}")


def normalized(value):
    """Normalise spelling differences while retaining the province join key."""
    value = value.replace("ı", "i").replace("İ", "I")
    value = unicodedata.normalize("NFD", value.casefold())
    return "".join(character for character in value if character.isalnum() and not unicodedata.combining(character))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--population-source", type=Path, required=True)
    parser.add_argument("--boundary-source", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path(__file__).parents[1] / "data" / "districts-2024-2025.geojson")
    args = parser.parse_args()

    population = json.loads(args.population_source.read_text(encoding="utf-8-sig"))
    topology = json.loads(args.boundary_source.read_text(encoding="utf-8"))
    years = population.get("ilce_yillari")
    if years != [2024, 2025]:
        raise ValueError(f"Unexpected district years: {years}")

    district_values = {}
    for province in population["iller"]:
        province_code = str(province["kod"]).zfill(2)
        for district in province["ilceler"]:
            key = (province_code, normalized(district["ad"]))
            values = district["n"]
            if key in district_values or len(values) != 2 or any(type(value) is not int or value <= 0 for value in values):
                raise ValueError(f"Invalid district population series for {key}")
            district_values[key] = values

    geometries = topology["objects"]["ilce"]["geometries"]
    features = []
    seen = set()
    for geometry in geometries:
        props = geometry["properties"]
        province_code = str(props["il_kodu"]).zfill(2)
        key = (province_code, normalized(props["ilce_adi"]))
        if key not in district_values:
            province_prefix = normalized(props["il_adi"])
            candidates = [candidate for candidate in district_values if candidate[0] == province_code and candidate[1].startswith(province_prefix) and candidate[1][len(province_prefix):] == key[1]]
            if len(candidates) == 1:
                key = candidates[0]
        if key not in district_values or key in seen:
            raise ValueError(f"Could not uniquely join district boundary: {key}")
        seen.add(key)
        features.append({
            "type": "Feature",
            "properties": {
                "code": f"{province_code}-{props['osm_id']}",
                "provinceCode": province_code,
                "provinceName": props["il_adi"],
                "name": props["ilce_adi"],
                "values": district_values[key],
            },
            "geometry": to_geometry(topology, geometry),
        })
    if len(features) != 973 or seen != set(district_values):
        raise ValueError(f"Expected a complete 973-district join, got {len(features)} boundaries and {len(seen)} joins")

    output = {
        "type": "FeatureCollection",
        "metadata": {
            "title": "Türkiye district population, 2024–2025",
            "years": years,
            "populationSource": "Türkiye Statistical Institute (TÜİK), Address-Based Population Registration System (ADNKS), tables T22 and T38",
            "populationPortal": "https://veriportali.tuik.gov.tr/tr/bulk-download",
            "publishedDerivative": "https://github.com/topografya/veri (nufus/gostergeler.json)",
            "boundarySource": "topografya/veri, derived from OpenStreetMap administrative boundaries",
            "boundaryLicense": "© OpenStreetMap contributors, ODbL 1.0",
            "boundaryLimitation": "Current, simplified, OSM-derived district boundaries; not official cadastral geometry.",
        },
        "features": features,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Prepared {len(features)} districts × {len(years)} years")


if __name__ == "__main__":
    main()
