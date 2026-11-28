# Interactive Population Map of Türkiye (2007–2025)

**DRAFT · Semestral project documentation · 28 November 2026**

**Student:** Emre Deliosmanoglu  
**Student number:** A26B0019PI  
**University:** University of West Bohemia (Západočeská univerzita v Plzni)  
**Faculty / department:** Faculty of Applied Sciences · Department of Geomatics  
**Course:** KGM/GW · GeoWeb  
**Course guarantor:** Ing. Michal Kepka, Ph.D.

**Live application:** https://emreddl.github.io/turkey-population-map/  
**Source repository:** https://github.com/emreddl/turkey-population-map

## 1. Purpose and research questions

This client-side Web GIS compares recorded population across all 81 provinces of Türkiye and provides a 973-district drill-down for 2024–2025. It addresses three questions: where population increased or declined, how the answer changes with the chosen time period and indicator, and how population is distributed relative to mapped area. The application is deliberately static: HTML, CSS, JavaScript, Leaflet, Chart.js and local data files are sufficient, so no API key, database or runtime statistical service is required.

The interface offers cumulative percentage change, absolute population change, compound annualised change and population density as mutually exclusive layers in an expandable map control. A compact badge identifies the active layer, hover cards expose the current value and population, and non-selected areas are visually subdued after selection. Search, automatic scale-dependent district switching, charts, a scale bar, methodology notes, and CSV/PNG export support both exploration and presentation.

The official KGM/GW semestral-project brief requires a running web-map demo, spatial data from different sources, appropriate cartographic methods, interactive features and 3–5 A4 pages describing the problem, technology and solution. This project and document are structured to provide those deliverables.

## 2. Data sources and reproducibility

Population values are attributed to the Turkish Statistical Institute (TÜİK), Address-Based Population Registration System (ADNKS). Provincial data cover every year from 2007 through 2025: 81 × 19 = **1,539 values**. District data contain **973 districts × two years** (2024 and 2025). TÜİK’s official metadata states that ADNKS has annual data from 2007 onward and is published at administrative levels including province and district.

The checked-in population files were built from the documented `topografya/veri` publication, which identifies the official bulk tables **DF_ADNKS_T16** (province/age/sex population) and **DF_ADNKS_T22** (province/district centre, town and village population). The project does not misrepresent this delivered derivative as a fresh official download.

For direct reproducibility, `scripts/prepare_tuik_raw.py` accepts the official semicolon-delimited T16 and T22 CSV exports downloaded from the TÜİK Bulk Download portal. It verifies expected headers, complete 2007–2025 coverage, 81 provinces and a complete 973-district join; output metadata records the exact raw filenames. `scripts/validate_data.py` then checks ranges, positive values, geometry closure, code equality and selected reference observations. The browser bundle is regenerated with `node scripts/bundle_data.js`.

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

The user first chooses a start and end year. Invalid pairs are rejected. The expandable Layers control is positioned over the map; its radio options guarantee that only one indicator can be active. A badge and sidebar summary retain the active context while the control is closed. Changing a layer redraws the map with a short colour transition without changing the period or selected place. District mode is fixed to 2024–2025 because those are the local district years; returning or zooming out restores the province map.

Turkish-aware search normalises case and diacritics while preserving correct display spelling. Selecting a province shows both population values, absolute and cumulative change, annualised change, and a full 2007–2025 trend chart. Selecting a district shows the equivalent 2024–2025 summary. The density value appears when density is the active indicator.

CSV export contains every feature in the active layer with level, province, district, years, populations, absolute change, cumulative and annualised percentages, area, and density. UTF-8 BOM encoding preserves Turkish characters in spreadsheet applications. PNG export projects the active geometries directly into a fixed 1600 × 1000 presentation layout. Every province or district label includes its numeric value for the active indicator. The layout also includes a title, selected period, indicator explanation, matching legend and source attribution, while omitting interactive controls that would not be meaningful in a static figure.

## 5. Verification and results

The final dataset validation passed: **81 provinces × 19 years and 973 districts × two years**, with matching local geometries and complete area coverage. JavaScript syntax and the official-CSV preparation script were checked locally.

Browser tests used the live GitHub Pages deployment in Chromium, Firefox and WebKit. Desktop Chromium confirmed all 81 province labels, the four map layers, İstanbul search and density details. Firefox confirmed all labels and Ankara search. Mobile Chromium and WebKit at 390 × 844 confirmed responsive stacking, usable layer controls, correct 405-pixel map height and no horizontal overflow; WebKit also switched to the absolute-change layer successfully. All tested engines reported zero console errors. CSV files were downloaded and inspected in both province and district modes; the district export retained names such as İstanbul and Adalar. PNG export produced a valid, correctly aligned 1600 × 1000 RGBA image with per-area numeric values, an explanatory legend and a source note.

The default İstanbul 2007–2025 result provides a calculation check: 12,573,836 to 15,754,053, an absolute change of +3,180,217, cumulative change of +25.29%, and annualised change of +1.26% per year.

## 6. Limitations and conclusion

Recorded population change does not by itself identify migration, births, deaths or registration effects. The same contemporary OSM-derived geometry is used across all years. Density depends on those mapped areas, and fixed classes trade local contrast for cross-period comparability. District time analysis is limited to 2024–2025 in the delivered local source.

Within these limits, the application demonstrates a defensible Web GIS workflow: explicit provenance, reproducible raw-data support, validated joins, multiple interpretable indicator layers, scale-aware interaction and reusable outputs. Its local-first architecture is portable for classroom assessment while the methodology panel and report make assumptions visible instead of hiding them.

The running demo and three-page documentation satisfy the technical submission format stated in the public KGM/GW brief. Formal completion still requires project-mentor review at least three days before the examination and subsequent lecturer acceptance; these approvals are administrative steps outside the application itself.

## References

1. Türkiye İstatistik Kurumu (TÜİK), ADNKS Data Browser and Bulk Download: https://veriportali.tuik.gov.tr/tr/databrowser/tuik/TR,DF_ADNKS_T27,1.1 and https://veriportali.tuik.gov.tr/tr/bulk-download (accessed 26 November 2026).
2. topografya/veri, population indicators and administrative topology: https://github.com/topografya/veri.
3. OpenStreetMap contributors, Open Database License 1.0: https://opendatacommons.org/licenses/odbl/1-0/.
4. Natural Earth, Admin 0 Countries, 1:10m cultural vectors: https://www.naturalearthdata.com/.
5. University of West Bohemia, KGM/GW GeoWeb semestral-project requirements: https://courseware.zcu.cz/portal/studium/courseware/kgm/gw/samostatna-prace.html.
