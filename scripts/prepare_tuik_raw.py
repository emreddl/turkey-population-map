#!/usr/bin/env python3
"""Build application population files from official TÜİK ADNKS bulk CSVs.

Download T16 (required) and T22 (optional) as CSV from
https://veriportali.tuik.gov.tr/tr/bulk-download. The script never downloads
or silently substitutes a third-party derivative: its inputs must be the
semicolon-delimited official export files.
"""
import argparse
import csv
import json
import re
import unicodedata
from pathlib import Path


def norm(value):
    value = value.replace("İ", "i").replace("I", "ı").casefold()
    value = unicodedata.normalize("NFKD", value)
    return re.sub(r"[^a-z0-9ı]", "", "".join(c for c in value if not unicodedata.combining(c))).replace("ı", "i")


def read_tuik(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.reader(stream, delimiter=";"))
    if not rows:
        raise ValueError(f"Empty CSV: {path}")
    headers = [re.sub(r"\s*\(.*\)$", "", value).strip() for value in rows[0]]
    required = {"Zaman", "İkamet edilen yer", "Gözlem"}
    if not required.issubset(headers):
        raise ValueError(f"{path.name} is not a recognised TÜİK ADNKS bulk CSV")
    return [dict(zip(headers, row)) for row in rows[1:] if row]


def integer(value):
    return int(value.replace(".", "").replace(" ", ""))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--t16", type=Path, required=True, help="Official DF_ADNKS_T16 CSV")
    parser.add_argument("--t22", type=Path, help="Official DF_ADNKS_T22 CSV (enables district output)")
    parser.add_argument("--data-dir", type=Path, default=Path(__file__).parents[1] / "data")
    args = parser.parse_args()

    current = json.loads((args.data_dir / "population-2007-2025.json").read_text(encoding="utf-8"))
    name_to_code = {norm(value["name"]): code for code, value in current["provinces"].items()}
    values = {code: {} for code in name_to_code.values()}
    for row in read_tuik(args.t16):
        if row.get("Cinsiyet") != "Toplam" or row.get("Yaş Grubu") != "Toplam":
            continue
        code = name_to_code.get(norm(row["İkamet edilen yer"]))
        if code:
            values[code][int(row["Zaman"])] = integer(row["Gözlem"])
    years = sorted(set.intersection(*(set(series) for series in values.values())))
    if years != list(range(2007, 2026)):
        raise ValueError(f"Official T16 coverage is incomplete: {years}")
    output = {
        "metadata": {
            "title": "Türkiye provincial population, 2007–2025",
            "source": "Türkiye Statistical Institute (TÜİK), ADNKS official bulk CSV",
            "sourcePortal": "https://veriportali.tuik.gov.tr/tr/bulk-download",
            "sourceTable": "DF_ADNKS_T16",
            "rawInput": args.t16.name,
            "referenceYears": "2007–2025",
        },
        "years": years,
        "provinces": {code: {"name": current["provinces"][code]["name"], "values": [values[code][year] for year in years]} for code in sorted(values)},
    }
    (args.data_dir / "population-2007-2025.json").write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    if args.t22:
        district_path = args.data_dir / "districts-2007-2025.geojson"
        districts = json.loads(district_path.read_text(encoding="utf-8"))
        district_years = districts["metadata"]["years"]
        year_indexes = {year: district_years.index(year) for year in (2024, 2025)}
        by_province = {}
        for feature in districts["features"]:
            by_province.setdefault(feature["properties"]["provinceCode"], {})[norm(feature["properties"]["name"])] = feature
        ordered_names = []
        rows = read_tuik(args.t22)
        for row in rows:
            name = row["İkamet edilen yer"]
            if name not in ordered_names:
                ordered_names.append(name)
        province = None
        owner = {}
        for name in ordered_names:
            code = name_to_code.get(norm(name))
            if code and name not in owner:
                province = code
            elif province:
                owner[name] = province
        totals = {}
        for row in rows:
            if row.get("Yerleşim Yeri türü") != "Toplam" or row["Zaman"] not in ("2024", "2025"):
                continue
            name = row["İkamet edilen yer"]
            if name in owner:
                totals.setdefault((owner[name], norm(name)), {})[int(row["Zaman"])] = integer(row["Gözlem"])
        manual_names = {
            ("Çanakkale", "Çanakkale Merkez"): "Çanakkale", ("Uşak", "Uşak Merkez"): "Uşak",
            ("Amasya", "Amasya Merkez"): "Amasya", ("Tokat", "Tokat Merkez"): "Tokat",
            ("Iğdır", "Iğdır Merkez"): "Iğdır", ("Siirt", "Siirt Merkez"): "Siirt",
            ("Kırıkkale", "Balışeyh"): "Balışıh", ("Yozgat", "Sarıkaya"): "Sarıkaya Deresi",
            ("Ağrı", "Patnos"): "Panos", ("Tunceli", "Nazımiye"): "Nazmiye",
        }
        aliases = {(name_to_code[norm(province)], norm(tuik)): norm(osm) for (province, tuik), osm in manual_names.items()}
        matched = 0
        for (code, name), series in totals.items():
            candidates = by_province[code]
            feature = candidates.get(name) or candidates.get(aliases.get((code, name), ""))
            if not feature and name.startswith(norm(current["provinces"][code]["name"])):
                feature = candidates.get(name[len(norm(current["provinces"][code]["name"])):])
            if feature and set(series) == {2024, 2025}:
                for year in (2024, 2025):
                    feature["properties"]["values"][year_indexes[year]] = series[year]
                matched += 1
        if matched != 973:
            raise ValueError(f"Official T22 joined {matched}/973 districts; output was not written")
        districts["metadata"]["populationSource"] = "Türkiye Statistical Institute (TÜİK), ADNKS official bulk CSV, DF_ADNKS_T22"
        districts["metadata"]["rawInput"] = args.t22.name
        districts["metadata"]["recentCrossCheck"] = "2024–2025 values refreshed from TÜİK official bulk CSV, DF_ADNKS_T22"
        district_path.write_text(json.dumps(districts, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Prepared official TÜİK raw CSV output: 81 provinces × {len(years)} years" + (" and refreshed 973 districts for 2024–2025" if args.t22 else ""))


if __name__ == "__main__":
    main()
