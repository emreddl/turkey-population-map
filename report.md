# Interactive Population Map of Türkiye (2007–2025)

**DRAFT · Semestral project documentation · 13 December 2026**

**Student:** Emre Deliosmanoglu  
**Student number:** A26B0019PI  
**University:** University of West Bohemia (Západočeská univerzita v Plzni)  
**Faculty / department:** Faculty of Applied Sciences · Department of Geomatics  
**Course:** KGM/GW · GeoWeb  
**Course guarantor:** Ing. Michal Kepka, Ph.D.

**Live application:** https://emreddl.github.io/turkey-population-map/  
**Source repository:** https://github.com/emreddl/turkey-population-map

## 1. Purpose and research questions

This client-side Web GIS compares recorded population across all 81 provinces and 973 districts of Türkiye from 2007 to 2025. It addresses three questions: where population increased or declined, how the answer changes with the chosen time period and indicator, and how population is distributed relative to mapped area. The application is deliberately static: HTML, CSS, JavaScript, Leaflet, Chart.js and local data files are sufficient, so no API key, database or runtime statistical service is required.

The interface offers cumulative percentage change, absolute population change, compound annualised change and population density as mutually exclusive layers in an expandable map control. A compact badge identifies the active layer, hover cards expose the current value and population, and non-selected areas are visually subdued after selection. Search, automatic scale-dependent district switching, charts, a scale bar, methodology notes, and CSV/PNG export support both exploration and presentation.

The official KGM/GW semestral-project brief requires a running web-map demo, spatial data from different sources, appropriate cartographic methods, interactive features and 3–5 A4 pages describing the problem, technology and solution. This project and document are structured to provide those deliverables.

## 2. Data sources and reproducibility

Population values are attributed to the Turkish Statistical Institute (TÜİK), Address-Based Population Registration System (ADNKS). Provincial data cover every year from 2007 through 2025: 81 × 19 = **1,539 values**. The district layer contains **973 districts and 18,251 published district-year values** for the same period. Districts established after 2007 retain nulls for unavailable earlier years rather than estimates.

The provincial file and 2024–2025 district snapshot were built from the documented `topografya/veri` publication, which identifies the official bulk tables **DF_ADNKS_T16** and **DF_ADNKS_T22**. District history is attributed to TÜİK ADNKS (CIP/MEDAS) and published by TurkiyeMap with source and methodology notes. The application cross-checks every overlapping 2024–2025 district value against the independent snapshot and does not represent either derivative as a fresh official download.

For reproducibility, `scripts/prepare_district_history.js` rebuilds the historical join and stops if any overlapping 2024–2025 observation differs. `scripts/prepare_tuik_raw.py` accepts official semicolon-delimited T16 and T22 CSV exports and can refresh the province series and the two latest district years. `scripts/validate_data.py` checks ranges, null handling, geometry closure, code equality and selected reference observations. The browser bundle is regenerated with `node scripts/bundle_data.js`.

Province and district geometries are current simplified WGS84 boundaries from `topografya/veri`, derived from OpenStreetMap and licensed under ODbL 1.0. They are not official cadastral boundaries and do not reconstruct historical boundary changes. Country context uses a local Natural Earth 1:10m extract; surrounding country and sea labels are English, while Türkiye’s province and district names remain Turkish.

## 3. Measures and cartographic design

For start population P0, end population P1 and elapsed years n:

- **Cumulative change (%)** = (P1 − P0) / P0 × 100
- **Absolute change** = P1 − P0
- **Annualised change (%/year)** = ((P1 / P0)^(1/n) − 1) × 100
- **Density (people/km²)** = P1 / mapped polygon area

Annualised change makes periods of different lengths more comparable. Density uses geodesic area calculated from the OSM-derived polygons, including their geometry conventions; it is therefore an analytical estimate rather than an official TÜİK area statistic.

Fixed classes are used so each colour retains its meaning when the user changes time or indicator. Decline is red. Positive change and density use progressively darker green. Missing or invalid data are grey. The selected feature is drawn once in a separate SVG pane with a consistent black outline, avoiding doubled shared-boundary strokes. Province and district names are permanent labels.

The surrounding geography is visually subordinate: land and country borders are present for orientation, but are muted and non-interactive. Türkiye stays within the allowed map bounds. A metric scale bar communicates scale; zoom-dependent district switching uses each selected or hovered province’s area relative to its visible screen area so small provinces remain reachable without forcing every province to meet one fixed 20% threshold.

![Application overview](report-map-screenshot.png)

*Figure 1. Default 2007–2025 view with local data, permanent Turkish province labels, fixed legend, map-layer control and export tools.*

## 4. Interaction and analysis workflow

The user first chooses a start and end year. Invalid pairs are rejected. The controls remain active in district mode, so district colours, details, density and exports update immediately for the selected period. The expandable Layers control is positioned over the map; its radio options guarantee that only one indicator can be active. A badge and sidebar summary retain the active context while the control is closed. Returning or zooming out restores the province map.

Turkish-aware search normalises case and diacritics while preserving correct display spelling. Selecting a province or district shows both population values, absolute and cumulative change, annualised change, and a full 2007–2025 trend chart. The density value appears when density is the active indicator. Automatic district switching uses area-based thresholds; Ankara and Konya transition earlier so their complete district overviews remain visible on a full-screen map.

CSV export contains every feature in the active layer with level, province, district, years, populations, absolute change, cumulative and annualised percentages, area, and density. UTF-8 BOM encoding preserves Turkish characters in spreadsheet applications. PNG export projects the active geometries directly into a fixed 1600 × 1000 presentation layout. Every province or district label includes its numeric value for the active indicator. The layout also includes a title, selected period, indicator explanation, matching legend and source attribution, while omitting interactive controls that would not be meaningful in a static figure.

## 5. Verification and results

The final dataset validation passed: **81 provinces × 19 years and 973 districts with 18,251 published district-year values**, with matching local geometries and complete area coverage. JavaScript syntax and the preparation scripts were checked locally.

Browser tests used Chromium at a 1440 × 900 viewport for the latest interaction changes. Searching Ankara and zooming one level opened its 25-district overview; the year controls remained enabled and changed the district comparison from 2007–2025 to 2010–2020 without leaving district mode. Konya also transitions at an overview-preserving scale. Existing desktop and mobile checks cover the four layers, 81 labels, responsive stacking, search and exports. All tested flows reported zero console errors.

The default İstanbul 2007–2025 result provides a calculation check: 12,573,836 to 15,754,053, an absolute change of +3,180,217, cumulative change of +25.29%, and annualised change of +1.26% per year.

## 6. Limitations and conclusion

Recorded population change does not by itself identify migration, births, deaths or registration effects. The same contemporary OSM-derived geometry is used across all years, so historical district values are not a reconstruction of past boundaries. Density depends on those mapped areas, and fixed classes trade local contrast for cross-period comparability. Grey districts indicate an unavailable observation rather than a zero population.

Within these limits, the application demonstrates a defensible Web GIS workflow: explicit provenance, reproducible raw-data support, validated joins, multiple interpretable indicator layers, scale-aware interaction and reusable outputs. Its local-first architecture is portable for classroom assessment while the methodology panel and report make assumptions visible instead of hiding them.

The running demo and three-page documentation satisfy the technical submission format stated in the public KGM/GW brief. Formal completion still requires project-mentor review at least three days before the examination and subsequent lecturer acceptance; these approvals are administrative steps outside the application itself.

## References

1. Türkiye İstatistik Kurumu (TÜİK), ADNKS Data Browser and Bulk Download: https://veriportali.tuik.gov.tr/tr/databrowser/tuik/TR,DF_ADNKS_T27,1.1 and https://veriportali.tuik.gov.tr/tr/bulk-download (accessed 26 November 2026).
2. topografya/veri, population indicators and administrative topology: https://github.com/topografya/veri.
3. OpenStreetMap contributors, Open Database License 1.0: https://opendatacommons.org/licenses/odbl/1-0/.
4. Natural Earth, Admin 0 Countries, 1:10m cultural vectors: https://www.naturalearthdata.com/.
5. University of West Bohemia, KGM/GW GeoWeb semestral-project requirements: https://courseware.zcu.cz/portal/studium/courseware/kgm/gw/samostatna-prace.html.
6. TurkiyeMap, TÜİK ADNKS district-series sources and methodology: https://turkiyemap.org/en/sources and https://turkiyemap.org/en/methodology.
