#!/usr/bin/env python3
"""Remove background borders near the local Türkiye outline.

Run after prepare_world_geography.js; requires Shapely 2.x. The Natural Earth
land polygons remain unchanged. Only their background outlines are clipped.
"""
import json
from pathlib import Path

from shapely import make_valid
from shapely.geometry import mapping, shape
from shapely.ops import unary_union

root = Path(__file__).resolve().parents[1]
data = root / "data"
prefix = "window.worldGeography = "
text = (data / "world-geography.js").read_text(encoding="utf-8")
if not text.startswith(prefix) or not text.rstrip().endswith(";"):
    raise ValueError("Unexpected world-geography.js format")
world = json.loads(text[len(prefix):].rstrip().removesuffix(";"))
provinces = json.loads((data / "provinces.geojson").read_text(encoding="utf-8"))
turkey = unary_union([make_valid(shape(feature["geometry"])) for feature in provinces["features"]])
# The sources use different coastlines. A small geographic margin avoids
# showing the lower-resolution outline alongside the province-derived border.
mask = turkey.buffer(0.08)
features = []
for feature in world["features"]:
    if feature["properties"].get("countryCode") == "TUR":
        continue
    boundary = make_valid(shape(feature["geometry"])).boundary.difference(mask)
    if not boundary.is_empty:
        features.append({"type": "Feature", "properties": {}, "geometry": mapping(boundary)})
result = {"type": "FeatureCollection", "features": features}
(data / "world-borders.js").write_text("window.worldBorders = " + json.dumps(result, separators=(",", ":")) + ";\n", encoding="utf-8")
