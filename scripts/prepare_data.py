#!/usr/bin/env python3
"""Prepare the application's two local datasets from the documented source files.

Input files are the published topografya/veri files named in README.md.  Its
population file is produced from TÜİK's ADNKS bulk-download table T16 and its
province topology is derived from OpenStreetMap.  This script deliberately
does not fetch data: downloads are an explicit, reproducible preparation step.
"""
import argparse
import json
from datetime import date
from pathlib import Path


def topology_arc(topology, arc_index):
    """Decode one delta-encoded TopoJSON arc into EPSG:4326 positions."""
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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--population-source", type=Path, required=True)
    parser.add_argument("--boundary-source", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path(__file__).parents[1] / "data")
    args = parser.parse_args()
    pop_source = json.loads(args.population_source.read_text(encoding="utf-8"))
    topology = json.loads(args.boundary_source.read_text(encoding="utf-8"))

    years = pop_source["yillar"]
    if years != list(range(2007, 2026)):
        raise ValueError(f"Unexpected annual coverage: {years}")
    provinces = {}
    for item in pop_source["iller"]:
        code = str(item["kod"]).zfill(2)
        values = item["nufus"]
        if len(values) != 19 or any(not isinstance(value, int) or value <= 0 for value in values):
            raise ValueError(f"Invalid population series for {code}")
        if code in provinces:
            raise ValueError(f"Duplicate province code: {code}")
        provinces[code] = {"name": item["ad"], "values": values}

    objects = topology["objects"]["il"]["geometries"]
    features = []
    for item in objects:
        props = item["properties"]
        code = str(props["il_kodu"]).zfill(2)
        features.append({
            "type": "Feature",
            "properties": {"code": code, "name": props["il_adi"]},
            "geometry": to_geometry(topology, item),
        })

    boundary_codes = {feature["properties"]["code"] for feature in features}
    if len(features) != 81 or len(boundary_codes) != 81 or boundary_codes != set(provinces):
        raise ValueError("Population and boundary province codes do not form the same 81-item set")

    args.output.mkdir(parents=True, exist_ok=True)
    population = {
        "metadata": {
            "title": "Türkiye provincial population, 2007–2025",
            "source": "Türkiye Statistical Institute (TÜİK), Address-Based Population Registration System (ADNKS)",
            "sourcePortal": "https://veriportali.tuik.gov.tr/tr/bulk-download",
            "sourceTable": "DF_ADNKS_T16 / T16: Population by province, age group and sex",
            "publishedDerivative": "https://github.com/topografya/veri (nufus/gostergeler.json)",
            "extracted": "2026-11-24",
            "referenceYears": "2007–2025",
            "verification": "Prepared from the published topografya/veri 2025 TÜİK bulk-download derivative; see README and validate_data.py.",
        },
        "years": years,
        "provinces": provinces,
    }
    boundaries = {
        "type": "FeatureCollection",
        "metadata": {
            "title": "Türkiye provinces (simplified)",
            "crs": "EPSG:4326",
            "source": "topografya/veri, derived from OpenStreetMap administrative boundaries",
            "sourceUrl": "https://github.com/topografya/veri",
            "license": "© OpenStreetMap contributors, ODbL 1.0",
            "limitation": "These are current, non-official OSM-derived boundaries; historical boundaries are not reconstructed.",
        },
        "features": features,
    }
    (args.output / "population-2007-2025.json").write_text(json.dumps(population, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (args.output / "provinces.geojson").write_text(json.dumps(boundaries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Prepared {len(features)} provinces × {len(years)} years on {date.today().isoformat()}")


if __name__ == "__main__":
    main()
