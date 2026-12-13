# Interactive Population Change Map of Türkiye (2007–2025)

A static Leaflet web map for the GeoWeb (KGM/GW) semester project at the University of West Bohemia. It visualizes population change in all 81 Turkish provinces and all 973 districts between any two available ADNKS years from 2007 through 2025.

**Live application:** https://emreddl.github.io/turkey-population-map/  
**Source repository:** https://github.com/emreddl/turkey-population-map

## Course submission alignment

This project is prepared for **KGM/GW – GeoWeb** at the University of West Bohemia (Západočeská univerzita v Plzni), Faculty of Applied Sciences, Department of Geomatics. The official semestral-project brief requires a running web-map demo, spatial datasets from different sources, appropriate cartographic visualisation, interactive functionality, and 3–5 A4 pages documenting the problem, technology and solution.

- The running demo is published at the live-application link above.
- TÜİK population data, OSM-derived administrative boundaries and Natural Earth context provide documented spatial sources.
- Fixed thematic classes, graduated colour values, labels, scale information and explicit legends provide the cartographic treatment.
- Search, period selection, layer switching, province/district drill-down, hover details, charts and exports provide interaction.
- `draft-report.pdf` is a three-page A4 draft covering the problem, technology, implementation, validation and limitations.

The remaining administrative requirement is mentor review followed by lecturer acceptance (double OK). The official brief states that mentor approval must be obtained at least three days before the examination date: https://courseware.zcu.cz/portal/studium/courseware/kgm/gw/samostatna-prace.html

## Run locally

Open `index.html` directly in a browser, or run it through a local HTTP server:

```bash
cd turkey-population-map
python3 -m http.server 8000
```

Open `http://localhost:8000` in a browser. If that port is already occupied, use another port such as `8765` and open the matching address. Population, administrative data, and the Natural Earth background are stored locally. Leaflet and Chart.js are stored in `lib/`. After changing any of the three source data files, regenerate the browser bundle with `node scripts/bundle_data.js`.

The local background uses nearby land geometry and subtle country borders from Natural Earth's detailed 1:10m country dataset. Background outlines near Türkiye are clipped to prevent doubled borders; the province layer is drawn above them. To regenerate the background, run `node scripts/prepare_world_geography.js /path/to/ne_10m_admin_0_countries.geojson`, followed by `python3 scripts/prepare_world_borders.py` (requires Shapely 2.x).

## What it does

- Renders a local GeoJSON layer of all 81 provinces with permanent province-name labels; supports pan, zoom, hover, click selection, and reset view.
- Lets the user compare any valid pair of years (end year must be later than start year).
- Computes `((end population − start population) / start population) × 100` and the absolute change for each province.
- Offers four mutually exclusive indicator layers from an expandable control on the map: cumulative percentage change, absolute change, compound annualised change, and population density.
- Shows the active layer in a compact map badge, provides metric and population values on hover, and visually subdues unselected areas after a province or district is chosen.
- Uses a consistent visual system for zoom, layer and scale controls, with smooth colour transitions when the active indicator changes.
- Uses fixed change classes. Positive bands are 0–10%, 10–20%, 20–30%, 30–40%, 40–50%, 50–60%, and ≥60%; green gets darker as the increase rises. Negative changes use contrasting red shades.
- Uses graduated green and red classes for absolute population change as well. Province and district views have separate fixed breakpoints so their different population scales remain readable; darker shades indicate a larger gain or loss.
- Provides Turkish-character-aware, case-insensitive province search, selected-province details, and an annual 2007–2025 Chart.js trend line.
- Lets the user open a selected province's district layer without locking the year controls. District colours, summaries, density and exports update for the chosen 2007–2025 period; unavailable pre-creation observations remain grey.
- Switches from provinces to districts when a selected or hovered province occupies enough of the viewport. The threshold is based on province area, with earlier overview-preserving transitions for Ankara and Konya.
- Provides a population-density indicator for both provinces and districts. Density uses the selected end-year population divided by the matching OSM-derived geodesic boundary area in km².
- Shows a metric scale bar and an expandable explanation of formulas and limitations.
- Exports the active province/district table as UTF-8 CSV and a presentation-ready 1600 × 1000 PNG with a title, period, per-area numeric values, indicator explanation, legend and data-source attribution.

## Data and provenance

### Population

`data/population-2007-2025.json` contains 1,539 values (81 provinces × 19 calendar years). The delivered copy was prepared on **2026-11-24** from the `nufus/gostergeler.json` publication of [topografya/veri](https://github.com/topografya/veri), which documents its series as a derivative of the TÜİK Data Portal bulk-download table **DF_ADNKS_T16 / T16**.

The source attribution to use is: **“Source: Turkish Statistical Institute (TÜİK), Address-Based Population Registration System (ADNKS).”** The upstream project records the portal, table name and original CSV collection. This project validates coverage, uniqueness, positive values, joins and selected reference values. The direct-raw workflow below is intentionally separate, so the delivered derivative is not misrepresented as a newly downloaded official file.

### Direct official TÜİK raw-data workflow

TÜİK's official Data Portal confirms annual ADNKS data from 2007 onward and publication at province/district administrative levels. Download the semicolon-delimited **DF_ADNKS_T16** CSV and, for district data, **DF_ADNKS_T22** CSV from [TÜİK Bulk Download](https://veriportali.tuik.gov.tr/tr/bulk-download). Then run:

```bash
python3 scripts/prepare_tuik_raw.py \
  --t16 /path/to/TRDF_ADNKS_T16....csv \
  --t22 /path/to/TRDF_ADNKS_T22....csv
node scripts/bundle_data.js
python3 scripts/validate_data.py
```

`prepare_tuik_raw.py` rejects unrecognised CSV headers, incomplete 2007–2025 province coverage, and incomplete 973-district joins. It records the exact raw input filenames in output metadata. Omitting `--t22` rebuilds province population only.

### District population and boundaries

`data/districts-2007-2025.geojson` contains **973 districts and 18,251 published district-year values**. The historical series is attributed to TÜİK ADNKS (CIP/MEDAS) and is published with methodology and source notes by [TurkiyeMap](https://turkiyemap.org/en/sources). The overlapping 2024–2025 observations were checked exactly against the existing TÜİK T22/T38 derivative from `topografya/veri`. Nulls are kept where a district has no published value, commonly before its establishment; values are never estimated.

District geometries come from the matching simplified `topografya/veri` boundary layer. They are OSM-derived, WGS84 geometries under ODbL 1.0, not official cadastral boundaries. The same current geometry is used for every year, so the map must not be read as a historical-boundary reconstruction.

To recreate the local district layer after downloading the same two upstream files:

```bash
python3 scripts/prepare_district_data.py \
  --population-source /path/to/gostergeler.json \
  --boundary-source /path/to/ilce-sade.topo.json
node scripts/prepare_district_history.js
```

### Boundaries

`data/provinces.geojson` is a browser-ready conversion of `topografya/veri`’s simplified provincial topology. It has 81 WGS84 / EPSG:4326 Polygon or MultiPolygon features and joins using the stable two-digit province (`il_kodu`) code, never a name-only join. The boundary source is derived from **© OpenStreetMap contributors**, licensed under **ODbL 1.0**. It is current, simplified, non-official administrative geometry; historical administrative boundaries are not reconstructed.

## Reproducibility and validation

The source files used for the delivered data were downloaded from the documented upstream distribution. To rebuild the two browser files after obtaining the same sources:

```bash
python3 scripts/prepare_data.py \
  --population-source /path/to/gostergeler.json \
  --boundary-source /path/to/il-sade.topo.json
python3 scripts/validate_data.py
```

`prepare_data.py` decodes the provincial source TopoJSON locally and rejects non-2007–2025 series, invalid annual values, duplicates, and mismatched code sets. `prepare_district_data.py` builds the current two-year geometry/statistics snapshot. `prepare_district_history.js` joins the 2007–2025 CIP/MEDAS series and refuses to write if any 2024–2025 value differs from that snapshot. `validate_data.py` checks the delivered files and reports:

```text
PASS: 81 provinces × 19 years and 973 districts with 18251 published TÜİK ADNKS district-year values, matching local geometries
```

The latest tests loaded the live GitHub Pages application in Chromium, Firefox and WebKit. Desktop Chromium confirmed layer switching, İstanbul search and details; Firefox confirmed Ankara search and all 81 labels; 390 × 844 mobile Chromium and WebKit confirmed responsive stacking, map controls, layer switching, 81 labels and no horizontal overflow. All tested engines reported zero console errors.

## Files

```text
index.html                     Single-page application shell
style.css                      Responsive interface styles
app.js                         Map, calculation, interaction, and chart logic
data/provinces.geojson         81 local provincial geometries (EPSG:4326)
data/population-2007-2025.json Local ADNKS population series
data/districts-2007-2025.geojson Local TÜİK ADNKS district series and district geometries
data/density-areas.json         Province and district areas used for density calculations
lib/                           Vendored Leaflet 1.9.4 and Chart.js 4.4.7
scripts/prepare_data.py        Reproducible data conversion
scripts/prepare_district_data.py Reproducible district-data conversion
scripts/prepare_district_history.js Reproducible district-history join and cross-check
scripts/prepare_tuik_raw.py    Direct official TÜİK T16/T22 CSV conversion
scripts/validate_data.py       Dataset integrity test
draft-report.pdf               Submission-ready draft copy of the project report
```

## Main limitations

- Population change is descriptive. It must not be interpreted as being caused entirely by migration.
- The map compares recorded population values, not annual growth rates or predictive estimates.
- The same current boundary layer is used for every year. It cannot represent historic administrative-boundary changes.
- The checked-in population copy remains the documented derivative unless the direct raw-data workflow is executed with official TÜİK CSV downloads; metadata distinguishes the two cases.

## Licences

Application code is supplied for the course project. Leaflet is BSD-2-Clause and Chart.js is MIT (their distributed files retain their licence notices). Boundary data: © OpenStreetMap contributors, ODbL 1.0. Population attribution: TÜİK ADNKS, as stated above.
