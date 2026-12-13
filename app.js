/* Global L and Chart are supplied by the local, vendored library files. */
(async function () {
  'use strict';
  const COLORS = [
    { max: -10, color: '#c43d4d', label: '< −10%' },
    { max: 0, color: '#f1c6ca', label: '−10% to < 0%' },
    { max: 10, color: '#edf5e9', label: '0% to < 10%' },
    { max: 20, color: '#c9e6bd', label: '10% to < 20%' },
    { max: 30, color: '#98cf8a', label: '20% to < 30%' },
    { max: 40, color: '#63ad62', label: '30% to < 40%' },
    { max: 50, color: '#398445', label: '40% to < 50%' },
    { max: 60, color: '#1d6333', label: '50% to < 60%' },
    { max: Infinity, color: '#0b4020', label: '≥ 60%' }
  ];
  const DENSITY_COLORS = [
    { max: 25, color: '#edf5e9', label: '< 25' },
    { max: 50, color: '#d8ebcf', label: '25 to < 50' },
    { max: 100, color: '#b9dda9', label: '50 to < 100' },
    { max: 250, color: '#83c47b', label: '100 to < 250' },
    { max: 500, color: '#4d9c56', label: '250 to < 500' },
    { max: 1000, color: '#24713b', label: '500 to < 1,000' },
    { max: Infinity, color: '#0b4020', label: '≥ 1,000' }
  ];
  const ABSOLUTE_PROVINCE_COLORS = [
    { max: -50000, color: '#7a1022', label: '< −50,000' },
    { max: -25000, color: '#a82336', label: '−50,000 to < −25,000' },
    { max: -10000, color: '#c43d4d', label: '−25,000 to < −10,000' },
    { max: -2500, color: '#df7c87', label: '−10,000 to < −2,500' },
    { max: 0, color: '#f1c6ca', label: '−2,500 to < 0' },
    { max: 2500, color: '#edf5e9', label: '0 to < 2,500' },
    { max: 10000, color: '#c9e6bd', label: '2,500 to < 10,000' },
    { max: 25000, color: '#98cf8a', label: '10,000 to < 25,000' },
    { max: 100000, color: '#63ad62', label: '25,000 to < 100,000' },
    { max: 500000, color: '#398445', label: '100,000 to < 500,000' },
    { max: Infinity, color: '#0b4020', label: '≥ 500,000' }
  ];
  const ABSOLUTE_DISTRICT_COLORS = [
    { max: -10000, color: '#7a1022', label: '< −10,000' },
    { max: -2500, color: '#a82336', label: '−10,000 to < −2,500' },
    { max: -1000, color: '#c43d4d', label: '−2,500 to < −1,000' },
    { max: -250, color: '#df7c87', label: '−1,000 to < −250' },
    { max: 0, color: '#f1c6ca', label: '−250 to < 0' },
    { max: 250, color: '#edf5e9', label: '0 to < 250' },
    { max: 1000, color: '#c9e6bd', label: '250 to < 1,000' },
    { max: 2500, color: '#98cf8a', label: '1,000 to < 2,500' },
    { max: 10000, color: '#63ad62', label: '2,500 to < 10,000' },
    { max: Infinity, color: '#0b4020', label: '≥ 10,000' }
  ];
  const ANNUALISED_COLORS = [
    { max: -1, color: '#b72f43', label: '< −1%' },
    { max: 0, color: '#efc0c6', label: '−1% to < 0%' },
    { max: 0.5, color: '#edf5e9', label: '0% to < 0.5%' },
    { max: 1, color: '#b9dda9', label: '0.5% to < 1%' },
    { max: 2, color: '#63ad62', label: '1% to < 2%' },
    { max: Infinity, color: '#0b4020', label: '≥ 2%' }
  ];
  const NO_DATA = '#9ba6af';
  const GEOGRAPHY_LABELS = [
    ['GREECE', 39.0, 22.6], ['BULGARIA', 42.7, 25.2], ['GEORGIA', 42.1, 43.7],
    ['ARMENIA', 40.3, 44.9], ['AZERBAIJAN', 40.4, 47.5], ['IRAN', 36.4, 47.5],
    ['IRAQ', 35.3, 43.8], ['SYRIA', 35.1, 38.4], ['CYPRUS', 35.0, 33.2],
    ['Black Sea', 43.0, 34.5], ['Mediterranean Sea', 34.5, 31.0], ['Aegean Sea', 38.0, 25.2], ['Sea of Marmara', 40.72, 28.0]
  ];
  const elements = {
    start: document.querySelector('#start-year'), end: document.querySelector('#end-year'),
    error: document.querySelector('#period-error'), search: document.querySelector('#province-search'),
    options: document.querySelector('#province-options'), details: document.querySelector('#province-details'),
    legend: document.querySelector('#legend'), legendHeading: document.querySelector('#legend-heading'), legendHelper: document.querySelector('#legend-helper'), viewSummary: document.querySelector('#view-summary'),
    exportCsv: document.querySelector('#export-csv'), exportPng: document.querySelector('#export-png'),
    reset: document.querySelector('#reset-view'), back: document.querySelector('#back-to-provinces'),
    searchButton: document.querySelector('#search-button'), status: document.querySelector('#map-status')
  };
  let population, districts, densityAreas, years, districtYears, provinceLayer, districtLayer, selectionOutline, hoverOutline, map, trendChart, activeLayerBadge, hoverInfoElement;
  let selectedCode = null, selectedDistrictCode = null, hoveredProvinceCode = null, initialBounds, viewMode = 'provinces';
  let indicator = 'percent', districtFitInProgress = false;
  const provinceAreas = new Map();
  let largestProvinceArea = 0;

  function number(value) { return new Intl.NumberFormat('en-US').format(value); }
  function signedNumber(value) { return `${value >= 0 ? '+' : '−'}${number(Math.abs(value))}`; }
  function percent(value) { return `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(2)}%`; }
  function normalized(value) { return value.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function selectedYears() { return [Number(elements.start.value), Number(elements.end.value)]; }
  function valuesForPeriod(values, timeline) {
    const [start, end] = selectedYears();
    const from = timeline.indexOf(start); const to = timeline.indexOf(end);
    if (from < 0 || to < 0) return null;
    const startValue = values[from], endValue = values[to];
    if (!Number.isFinite(startValue) || !Number.isFinite(endValue) || startValue <= 0) return null;
    const difference = endValue - startValue;
    const span = end - start;
    return { start: startValue, end: endValue, difference, percent: difference / startValue * 100, annualized: (Math.pow(endValue / startValue, 1 / span) - 1) * 100 };
  }
  function provinceStats(code) { return valuesForPeriod(population.provinces[code].values, years); }
  function districtStats(feature) { return valuesForPeriod(feature.properties.values, districtYears); }
  function statsForFeature(feature) {
    return viewMode === 'districts' ? districtStats(feature) : provinceStats(feature.properties.code);
  }
  function activeLayer() { return viewMode === 'districts' ? districtLayer : provinceLayer; }
  function densityForFeature(feature) {
    const summary = statsForFeature(feature);
    const code = feature.properties.code;
    const area = viewMode === 'districts' ? densityAreas.districts[code] : densityAreas.provinces[code];
    if (!summary || !Number.isFinite(area) || area <= 0) return null;
    return summary.end / area;
  }
  function indicatorConfig() {
    const configs = {
      percent: { heading: 'Population change (%)', helper: 'Cumulative change over the selected period.', palette: COLORS },
      absolute: { heading: 'Absolute population change', helper: 'Green shows population gain, red shows loss; darker shades mean a larger absolute change.', palette: viewMode === 'districts' ? ABSOLUTE_DISTRICT_COLORS : ABSOLUTE_PROVINCE_COLORS },
      annualized: { heading: 'Annualised change (% per year)', helper: 'Compound annual rate, comparable across periods of different length.', palette: ANNUALISED_COLORS },
      density: { heading: 'Population density (people/km²)', helper: 'Selected end-year population per km².', palette: DENSITY_COLORS }
    };
    return configs[indicator];
  }
  function indicatorValue(feature) {
    if (indicator === 'density') return densityForFeature(feature);
    const summary = statsForFeature(feature);
    if (indicator === 'absolute') return summary?.difference;
    return summary?.[indicator];
  }
  function showHover(feature) {
    const selected = viewMode === 'districts' ? selectedDistrictCode : selectedCode;
    hoverOutline.clearLayers();
    if (feature.properties.code !== selected) hoverOutline.addData(feature);
    updateHoverInfo(feature);
  }
  function clearHover() {
    hoverOutline.clearLayers();
    if (hoverInfoElement) hoverInfoElement.classList.remove('visible');
  }
  function updateHoverInfo(feature) {
    if (!hoverInfoElement) return;
    const summary = statsForFeature(feature);
    if (!summary) { hoverInfoElement.classList.remove('visible'); return; }
    const name = feature.properties.name;
    const [start, end] = selectedYears();
    let metric;
    if (indicator === 'density') metric = `${number(Math.round(densityForFeature(feature)))} people/km²`;
    else if (indicator === 'absolute') metric = signedNumber(summary.difference);
    else if (indicator === 'annualized') metric = `${percent(summary.annualized)} per year`;
    else metric = percent(summary.percent);
    hoverInfoElement.innerHTML = `<strong>${name}</strong><span>${start} → ${end}</span><span>${indicatorConfig().heading}: <b>${metric}</b></span><span>Population (${end}): ${number(summary.end)}</span>`;
    hoverInfoElement.classList.add('visible');
  }
  function colorFor(value, palette) { if (!Number.isFinite(value)) return NO_DATA; return palette.find(item => value < item.max || item.max === Infinity).color; }
  function baseStyle(feature) {
    const config = indicatorConfig();
    const selected = viewMode === 'districts' ? selectedDistrictCode : selectedCode;
    const dimmed = Boolean(selected) && feature.properties.code !== selected;
    return { className: 'thematic-shape', color: '#fff', weight: viewMode === 'districts' ? .8 : 1, opacity: dimmed ? .68 : 1, fillColor: colorFor(indicatorValue(feature), config.palette), fillOpacity: dimmed ? .52 : 1 };
  }
  function updateViewSummary() {
    const [start, end] = selectedYears();
    const count = viewMode === 'districts' ? districts.features.filter(feature => feature.properties.provinceCode === selectedCode).length : 81;
    const unit = viewMode === 'districts' ? 'districts' : 'provinces';
    elements.viewSummary.textContent = `${start}–${end} · ${count} ${unit} · ${indicatorConfig().heading}`;
    if (activeLayerBadge) activeLayerBadge.textContent = indicatorConfig().heading;
  }
  function updateLegend() {
    const config = indicatorConfig();
    elements.legendHeading.textContent = config.heading;
    elements.legendHelper.textContent = config.helper;
    elements.legend.innerHTML = `${config.palette.map(item => `<div class="legend-row"><span class="swatch" style="background:${item.color}"></span>${item.label}</div>`).join('')}<div class="legend-row"><span class="swatch" style="background:${NO_DATA}"></span>No data</div>`;
    updateViewSummary();
  }
  function createIndicatorControl() {
    const choices = [
      ['percent', 'Cumulative change (%)'],
      ['absolute', 'Absolute population change'],
      ['annualized', 'Annualised change (% per year)'],
      ['density', 'Population density (people/km²)']
    ];
    const control = L.control({ position: 'topright' });
    control.onAdd = () => {
      const container = L.DomUtil.create('div', 'indicator-control leaflet-control');
      container.innerHTML = `<button class="indicator-control-toggle" type="button" aria-expanded="false" aria-label="Open map layers" title="Map layers"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5-9-5Zm-7.3 9L12 16l7.3-4M4.7 16 12 20l7.3-4"/></svg><span class="visually-hidden">Layers</span></button><div class="indicator-control-panel" role="radiogroup" aria-label="Map indicator layers"><p class="indicator-control-title">Map layer</p>${choices.map(([value, label]) => `<label class="indicator-control-option"><input type="radio" name="map-indicator" value="${value}"${value === indicator ? ' checked' : ''}><span>${label}</span></label>`).join('')}</div>`;
      const toggle = container.querySelector('.indicator-control-toggle');
      toggle.addEventListener('click', () => {
        const open = container.classList.toggle('open');
        if (activeLayerBadge) activeLayerBadge.classList.toggle('control-hidden', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', `${open ? 'Close' : 'Open'} map layers`);
      });
      container.querySelectorAll('input[name="map-indicator"]').forEach(input => input.addEventListener('change', event => {
        indicator = event.target.value;
        updateLegend(); updateMap();
      }));
      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.disableScrollPropagation(container);
      return container;
    };
    control.addTo(map);
  }
  function createIndicatorBadge() {
    const control = L.control({ position: 'topright' });
    control.onAdd = () => {
      activeLayerBadge = L.DomUtil.create('div', 'active-layer-badge leaflet-control');
      activeLayerBadge.textContent = indicatorConfig().heading;
      return activeLayerBadge;
    };
    control.addTo(map);
  }
  function createHoverInfoControl() {
    const control = L.control({ position: 'topleft' });
    control.onAdd = () => {
      hoverInfoElement = L.DomUtil.create('div', 'hover-info-control leaflet-control');
      hoverInfoElement.setAttribute('aria-live', 'polite');
      return hoverInfoElement;
    };
    control.addTo(map);
  }
  function validPeriod() {
    const [start, end] = selectedYears();
    const valid = end > start;
    elements.error.textContent = valid ? '' : 'End year must be later than start year.';
    return valid;
  }
  function updateMap() {
    const layer = activeLayer();
    if (!validPeriod() || !layer) return;
    clearHover();
    let selectedLayer = null;
    layer.eachLayer(item => {
      const isSelected = viewMode === 'districts' ? item.feature.properties.code === selectedDistrictCode : item.feature.properties.code === selectedCode;
      item.setStyle(baseStyle(item.feature));
      if (isSelected) selectedLayer = item;
    });
    selectionOutline.clearLayers();
    if (selectedLayer) selectionOutline.addData(selectedLayer.feature);
    updateViewSummary();
    updateDetails();
  }
  function updateDetails() {
    if (!selectedCode || !validPeriod()) return;
    if (viewMode === 'districts') { updateDistrictDetails(); return; }
    const province = population.provinces[selectedCode]; const summary = provinceStats(selectedCode);
    if (!summary) { elements.details.textContent = 'No data available for this province and period.'; return; }
    const trend = summary.difference === 0 ? '' : (summary.difference > 0 ? 'positive' : 'negative');
    const densityRow = indicator === 'density' ? `<dt>Density (${elements.end.value})</dt><dd>${number(Math.round(summary.end / densityAreas.provinces[selectedCode]))} people/km²</dd>` : '';
    elements.details.innerHTML = `<h3 class="details-name">${province.name}</h3><dl class="details-grid"><dt>Population (${elements.start.value})</dt><dd>${number(summary.start)}</dd><dt>Population (${elements.end.value})</dt><dd>${number(summary.end)}</dd>${densityRow}<dt>Absolute change</dt><dd class="${trend}">${signedNumber(summary.difference)}</dd><dt>Cumulative change</dt><dd class="${trend}">${percent(summary.percent)}</dd><dt>Annualised change</dt><dd class="${trend}">${percent(summary.annualized)}</dd></dl><button id="show-districts" class="button district-button" type="button">Show districts</button>`;
    updateChart(province.name, province.values, years);
  }
  function updateDistrictDetails() {
    const selected = districtLayer.getLayers().find(layer => layer.feature.properties.code === selectedDistrictCode);
    if (!selected) { elements.details.textContent = 'Click a district to inspect its population change for the selected period.'; return; }
    const district = selected.feature.properties; const summary = districtStats(selected.feature);
    if (!summary) { elements.details.textContent = `No district data are available for ${elements.start.value}–${elements.end.value}.`; return; }
    const trend = summary.difference === 0 ? '' : (summary.difference > 0 ? 'positive' : 'negative');
    const densityRow = indicator === 'density' ? `<dt>Density (${elements.end.value})</dt><dd>${number(Math.round(summary.end / densityAreas.districts[district.code]))} people/km²</dd>` : '';
    elements.details.innerHTML = `<h3 class="details-name">${district.name}</h3><p class="helper">${district.provinceName} province · TÜİK district data</p><dl class="details-grid"><dt>Population (${elements.start.value})</dt><dd>${number(summary.start)}</dd><dt>Population (${elements.end.value})</dt><dd>${number(summary.end)}</dd>${densityRow}<dt>Absolute change</dt><dd class="${trend}">${signedNumber(summary.difference)}</dd><dt>Cumulative change</dt><dd class="${trend}">${percent(summary.percent)}</dd><dt>Annualised change</dt><dd class="${trend}">${percent(summary.annualized)}</dd></dl>`;
    updateChart(district.name, district.values, districtYears);
  }
  function updateChart(name, values, timeline) {
    const ctx = document.querySelector('#trend-chart');
    if (trendChart) trendChart.destroy();
    trendChart = new Chart(ctx, { type: 'line', data: { labels: timeline, datasets: [{ label: `${name} population`, data: values, borderColor: '#146c94', backgroundColor: 'rgba(20,108,148,.12)', borderWidth: 2, pointRadius: 2, pointHoverRadius: 4, fill: true, tension: .2 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => ` ${number(context.parsed.y)} people` } } }, scales: { x: { ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 7, font: { size: 10 } }, grid: { display: false } }, y: { ticks: { callback: value => Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value), font: { size: 10 } }, grid: { color: '#e5ebee' } } } } });
  }
  function selectProvince(code, zoom) {
    if (viewMode === 'districts') returnToProvinces(false);
    hoveredProvinceCode = null;
    selectedCode = code; updateMap();
    const layer = provinceLayer.getLayers().find(item => item.feature.properties.code === code);
    if (zoom && layer) map.fitBounds(layer.getBounds(), { padding: [28, 28], maxZoom: 7 });
    else autoShowDistricts();
  }
  function searchProvince() {
    const query = normalized(elements.search.value.trim());
    if (!query) return;
    const exact = Object.entries(population.provinces).find(([, province]) => normalized(province.name) === query);
    const match = exact || Object.entries(population.provinces).find(([, province]) => normalized(province.name).includes(query));
    if (!match) { elements.error.textContent = 'No matching province found.'; return; }
    elements.error.textContent = ''; elements.search.value = match[1].name; selectProvince(match[0], true);
  }
  function showDistricts(code, fitView = true) {
    selectedCode = code; selectedDistrictCode = null; viewMode = 'districts';
    hoveredProvinceCode = null;
    selectionOutline.clearLayers(); hoverOutline.clearLayers();
    if (trendChart) { trendChart.destroy(); trendChart = null; }
    provinceLayer.remove();
    districtLayer = L.geoJSON(districts, { filter: feature => feature.properties.provinceCode === code, style: baseStyle, onEachFeature: (feature, layer) => {
      layer.bindTooltip(feature.properties.name, { permanent: true, direction: 'center', className: 'district-label', interactive: false, opacity: 1 });
      layer.on({ mouseover() { showHover(feature); }, mouseout() { clearHover(); }, click() { selectedDistrictCode = feature.properties.code; updateMap(); } });
    } }).addTo(map);
    elements.back.classList.remove('is-hidden'); updateLegend();
    if (fitView) {
      districtFitInProgress = true;
      map.once('moveend', () => { districtFitInProgress = false; });
      map.fitBounds(districtLayer.getBounds(), { padding: [28, 28], maxZoom: 9 });
    }
    elements.details.textContent = 'Click a district to inspect its population change for the selected period.'; updateMap();
  }
  function returnToProvinces(zoom = true) {
    if (viewMode !== 'districts') return;
    map.removeLayer(districtLayer); districtLayer = null; selectedDistrictCode = null; viewMode = 'provinces'; provinceLayer.addTo(map);
    clearHover();
    elements.back.classList.add('is-hidden'); updateLegend();
    if (zoom) map.fitBounds(initialBounds, { padding: [18, 18] });
    updateMap();
  }
  function csvCell(value) { return `"${String(value ?? '').replace(/"/g, '""')}"`; }
  function downloadBlob(blob, filename) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportCsv() {
    if (!validPeriod()) return;
    const [start, end] = selectedYears();
    const headers = ['level', 'province', 'district', 'start_year', 'end_year', 'start_population', 'end_population', 'absolute_change', 'cumulative_change_percent', 'annualised_change_percent', 'area_km2', 'density_people_per_km2'];
    const rows = activeLayer().getLayers().map(layer => {
      const feature = layer.feature, stats = statsForFeature(feature), code = feature.properties.code;
      const isDistrict = viewMode === 'districts';
      const area = isDistrict ? densityAreas.districts[code] : densityAreas.provinces[code];
      return [isDistrict ? 'district' : 'province', isDistrict ? feature.properties.provinceName : feature.properties.name, isDistrict ? feature.properties.name : '', start, end, stats?.start, stats?.end, stats?.difference, stats?.percent.toFixed(4), stats?.annualized.toFixed(4), area?.toFixed(2), stats && area ? (stats.end / area).toFixed(2) : ''];
    });
    const csv = [headers, ...rows].map(row => row.map(csvCell).join(',')).join('\n');
    downloadBlob(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }), `turkiye-${viewMode}-${start}-${end}.csv`);
  }
  function escapeXml(value) {
    return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]);
  }
  function geometryPath(geometry, project) {
    const line = coordinates => coordinates.map(([lon, lat], index) => {
      const point = project(lat, lon);
      return `${index ? 'L' : 'M'}${point.x.toFixed(1)},${point.y.toFixed(1)}`;
    }).join(' ');
    if (geometry.type === 'LineString') return line(geometry.coordinates);
    if (geometry.type === 'MultiLineString') return geometry.coordinates.map(line).join(' ');
    if (geometry.type === 'Polygon') return geometry.coordinates.map(ring => `${line(ring)} Z`).join(' ');
    if (geometry.type === 'MultiPolygon') return geometry.coordinates.flatMap(polygon => polygon.map(ring => `${line(ring)} Z`)).join(' ');
    return '';
  }
  function exportDescription() {
    if (indicator === 'density') return 'Colour and numeric labels show end-year population per square kilometre; darker green means greater density.';
    if (indicator === 'absolute') return 'Colour and numeric labels show the population gained or lost between the selected years; darker green or red means a larger absolute change.';
    if (indicator === 'annualized') return 'Colour and numeric labels show the compound average population change per year.';
    return 'Colour and numeric labels show cumulative population change; green indicates growth and red indicates decline.';
  }
  function exportMetric(feature) {
    const summary = statsForFeature(feature);
    if (!summary) return 'No data';
    if (indicator === 'density') {
      const value = densityForFeature(feature);
      return Number.isFinite(value) ? `${number(Math.round(value))}/km²` : 'No data';
    }
    if (indicator === 'absolute') return signedNumber(summary.difference);
    if (indicator === 'annualized') return `${percent(summary.annualized)}/yr`;
    return percent(summary.percent);
  }
  function wrappedSvgText(value, x, y, maxCharacters = 34, lineHeight = 24) {
    const lines = [];
    value.split(/\s+/).forEach(word => {
      const last = lines[lines.length - 1];
      if (!last || `${last} ${word}`.length > maxCharacters) lines.push(word);
      else lines[lines.length - 1] = `${last} ${word}`;
    });
    return `<text class="panel-copy" x="${x}" y="${y}">${lines.map((line, index) => `<tspan x="${x}" dy="${index ? lineHeight : 0}">${escapeXml(line)}</tspan>`).join('')}</text>`;
  }
  function createExportSvg() {
    const width = 1600, height = 1000, headerHeight = 126, footerHeight = 54;
    const panelWidth = 330, mapWidth = width - panelWidth, mapHeight = height - headerHeight - footerHeight;
    const mapSize = map.getSize();
    const project = (lat, lon) => {
      const point = map.latLngToContainerPoint([lat, lon]);
      return { x: point.x / mapSize.x * mapWidth, y: headerHeight + point.y / mapSize.y * mapHeight };
    };
    const featurePaths = window.worldGeography.features.map(feature => `<path d="${geometryPath(feature.geometry, project)}"/>`).join('');
    const borderPaths = window.worldBorders.features.map(feature => `<path d="${geometryPath(feature.geometry, project)}"/>`).join('');
    const layers = activeLayer().getLayers();
    const thematicPaths = layers.map(layer => {
      const style = baseStyle(layer.feature);
      return `<path d="${geometryPath(layer.feature.geometry, project)}" fill="${style.fillColor}" fill-opacity="${style.fillOpacity}" stroke="#fff" stroke-width="1.4"/>`;
    }).join('');
    const activeLabels = layers.map(layer => {
      const center = layer.getCenter ? layer.getCenter() : layer.getBounds().getCenter();
      const point = project(center.lat, center.lng);
      const x = point.x.toFixed(1), y = point.y.toFixed(1);
      return `<text class="area-label" x="${x}" y="${y}"><tspan class="area-name" x="${x}" y="${y}">${escapeXml(layer.feature.properties.name)}</tspan><tspan class="area-value" x="${x}" dy="15">${escapeXml(exportMetric(layer.feature))}</tspan></text>`;
    }).join('');
    const contextLabels = GEOGRAPHY_LABELS.map(([name, lat, lon]) => {
      const point = project(lat, lon);
      return `<text class="context-label" x="${point.x.toFixed(1)}" y="${point.y.toFixed(1)}">${escapeXml(name)}</text>`;
    }).join('');
    const selected = layers.find(layer => layer.feature.properties.code === (viewMode === 'districts' ? selectedDistrictCode : selectedCode));
    const selectedPath = selected ? `<path class="selected-outline" d="${geometryPath(selected.feature.geometry, project)}"/>` : '';
    const [start, end] = selectedYears();
    const config = indicatorConfig();
    const level = viewMode === 'districts' ? `${population.provinces[selectedCode].name} districts` : '81 provinces';
    const legendRows = [...config.palette, { color: NO_DATA, label: 'No data' }].map((item, index) => {
      const y = 370 + index * 48;
      return `<rect x="1310" y="${y - 18}" width="25" height="25" rx="3" fill="${item.color}" stroke="#6d7b85" stroke-width="1"/><text class="legend-row" x="1348" y="${y}">${escapeXml(item.label)}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <style>
        text{font-family:Inter,Arial,sans-serif;fill:#152437}.title{font-size:38px;font-weight:800;fill:#f8fbfd}.subtitle{font-size:20px;fill:#d7e4ec}.meta{font-size:17px;font-weight:700;fill:#b9d7e8;letter-spacing:.5px}.area-label{text-anchor:middle;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}.area-name{font-size:${viewMode === 'districts' ? 12 : 14}px;font-weight:800}.area-value{font-size:${viewMode === 'districts' ? 10 : 12}px;font-weight:800;fill:#0c405d}.context-label{font-size:15px;font-weight:700;text-anchor:middle;fill:#6f8388;letter-spacing:1px;opacity:.74}.panel-title{font-size:24px;font-weight:800}.panel-copy{font-size:16px;fill:#4e6070}.legend-row{font-size:17px;fill:#34495a}.source{font-size:14px;fill:#607083}.selected-outline{fill:none;stroke:#000;stroke-width:4;stroke-linejoin:round}.world{fill:#e7ede5}.borders{fill:none;stroke:#879c96;stroke-width:1.2;opacity:.9}
      </style>
      <defs><clipPath id="map-clip"><rect x="0" y="${headerHeight}" width="${mapWidth}" height="${mapHeight}"/></clipPath></defs>
      <rect width="${width}" height="${height}" fill="#fff"/>
      <rect width="${width}" height="${headerHeight}" fill="#10263b"/>
      <text class="title" x="46" y="58" fill="#f8fbfd">Türkiye population map</text>
      <text class="subtitle" x="46" y="94">${escapeXml(config.heading)} · ${start}–${end} · ${escapeXml(level)}</text>
      <text class="meta" x="1554" y="74" text-anchor="end">TÜİK ADNKS</text>
      <g clip-path="url(#map-clip)"><rect x="0" y="${headerHeight}" width="${mapWidth}" height="${mapHeight}" fill="#dce8ec"/><g class="world">${featurePaths}</g><g class="borders">${borderPaths}</g>${thematicPaths}${selectedPath}${contextLabels}${activeLabels}</g>
      <rect x="${mapWidth}" y="${headerHeight}" width="${panelWidth}" height="${mapHeight}" fill="#f8fafb"/>
      <line x1="${mapWidth}" y1="${headerHeight}" x2="${mapWidth}" y2="${height - footerHeight}" stroke="#dce3e9"/>
      <text class="panel-title" x="1310" y="184">What this map shows</text>
      ${wrappedSvgText(exportDescription(), 1310, 218)}
      <text class="panel-title" x="1310" y="332">Legend</text>${legendRows}
      <rect x="0" y="${height - footerHeight}" width="${width}" height="${footerHeight}" fill="#fff"/>
      <line x1="0" y1="${height - footerHeight}" x2="${width}" y2="${height - footerHeight}" stroke="#dce3e9"/>
      <text class="source" x="46" y="979">Population: TÜİK ADNKS · Boundaries: topografya/veri / © OpenStreetMap contributors · Context geography: Natural Earth</text>
    </svg>`;
  }
  async function exportPng() {
    elements.exportPng.disabled = true; elements.exportPng.textContent = 'Preparing…';
    try {
      const svg = createExportSvg();
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
      const image = new Image();
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url; });
      const canvas = document.createElement('canvas'); canvas.width = 1600; canvas.height = 1000;
      canvas.getContext('2d').drawImage(image, 0, 0); URL.revokeObjectURL(url);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      downloadBlob(blob, `turkiye-population-map-report-${elements.start.value}-${elements.end.value}.png`);
    } catch (error) { elements.error.textContent = `PNG export failed: ${error.message}`; }
    finally { elements.exportPng.disabled = false; elements.exportPng.textContent = 'Download PNG'; }
  }
  // Measure the visible polygon area in screen pixels, including holes and islands.
  function visibleRingArea(ring, width, height) {
    let points = ring.map(([lon, lat]) => map.latLngToContainerPoint([lat, lon]));
    const edges = [
      { inside: p => p.x >= 0, intersect: (a, b) => ({ x: 0, y: a.y + (b.y - a.y) * (0 - a.x) / (b.x - a.x) }) },
      { inside: p => p.x <= width, intersect: (a, b) => ({ x: width, y: a.y + (b.y - a.y) * (width - a.x) / (b.x - a.x) }) },
      { inside: p => p.y >= 0, intersect: (a, b) => ({ y: 0, x: a.x + (b.x - a.x) * (0 - a.y) / (b.y - a.y) }) },
      { inside: p => p.y <= height, intersect: (a, b) => ({ y: height, x: a.x + (b.x - a.x) * (height - a.y) / (b.y - a.y) }) }
    ];
    for (const edge of edges) {
      if (!points.length) break;
      const clipped = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[(i + points.length - 1) % points.length], b = points[i];
        const insideA = edge.inside(a), insideB = edge.inside(b);
        if (insideA !== insideB) clipped.push(edge.intersect(a, b));
        if (insideB) clipped.push(b);
      }
      points = clipped;
    }
    return Math.abs(points.reduce((sum, p, i) => {
      const next = points[(i + 1) % points.length];
      return sum + p.x * next.y - next.x * p.y;
    }, 0)) / 2;
  }
  // Approximate geographic area from the province geometry, corrected for latitude.
  // The ratio between provinces is what matters; no official km² value is implied.
  function geographicRingArea(ring) {
    let twiceArea = 0, latitudeSum = 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const [lon, lat] = ring[i], [nextLon, nextLat] = ring[i + 1];
      twiceArea += lon * nextLat - nextLon * lat;
      latitudeSum += lat;
    }
    const meanLatitude = latitudeSum / Math.max(1, ring.length - 1);
    return Math.abs(twiceArea) / 2 * Math.cos(meanLatitude * Math.PI / 180);
  }
  function geographicArea(geometry) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    return polygons.reduce((total, polygon) => total + geographicRingArea(polygon[0]) - polygon.slice(1).reduce((holes, ring) => holes + geographicRingArea(ring), 0), 0);
  }
  function districtThreshold(code) {
    // A square-root scale keeps small provinces reachable while preventing
    // tiny visible fragments from triggering a transition (2.5%–20%).
    const ratio = Math.max(0, (provinceAreas.get(code) || 0) / largestProvinceArea);
    const calculated = Math.max(0.025, Math.min(0.2, 0.2 * Math.sqrt(ratio)));
    // The two largest inland provinces otherwise fill the viewport before all
    // their districts can be seen together. Their earlier thresholds preserve
    // the same area-based rule while keeping the district overview usable.
    const largeProvinceThresholds = { '06': 0.12, '42': 0.11 };
    return largeProvinceThresholds[code] ?? calculated;
  }
  function visibleProvinceArea(layer, size) {
    const geometry = layer.feature.geometry;
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    return polygons.reduce((total, polygon) => total + visibleRingArea(polygon[0], size.x, size.y) - polygon.slice(1).reduce((holes, ring) => holes + visibleRingArea(ring, size.x, size.y), 0), 0);
  }
  function autoShowDistricts() {
    const size = map.getSize();
    // A bounding rectangle alone can include sea outside the actual coastline.
    // If the entire country leaves the viewport, recenter on its nearest boundary point.
    let visibleCountry = false, nearestPoint = null, nearestDistance = Infinity;
    const screenCenter = size.divideBy(2);
    for (const layer of provinceLayer.getLayers()) {
      const geometry = layer.feature.geometry;
      const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
      for (const polygon of polygons) {
        if (!visibleCountry && visibleRingArea(polygon[0], size.x, size.y) > 0) visibleCountry = true;
        if (!visibleCountry) for (const [lon, lat] of polygon[0]) {
          const pixel = map.latLngToContainerPoint([lat, lon]);
          const distance = pixel.distanceTo(screenCenter);
          if (distance < nearestDistance) { nearestDistance = distance; nearestPoint = [lat, lon]; }
        }
      }
    }
    if (!visibleCountry && nearestPoint) {
      map.panTo(nearestPoint, { animate: false });
      return;
    }
    if (viewMode === 'districts') {
      if (districtFitInProgress) return;
      const province = provinceLayer.getLayers().find(layer => layer.feature.properties.code === selectedCode);
      if (!province) return;
      const area = visibleProvinceArea(province, size);
      if (area < size.x * size.y * districtThreshold(selectedCode)) returnToProvinces(false);
      return;
    }
    // Keep an explicit selection stable during animated zooms; if it is not
    // ready to switch, the province under the pointer may still trigger it.
    const candidateCodes = [...new Set([selectedCode, hoveredProvinceCode].filter(Boolean))];
    const match = candidateCodes.map(code => provinceLayer.getLayers().find(layer => layer.feature.properties.code === code))
      .find(layer => layer && visibleProvinceArea(layer, size) > size.x * size.y * districtThreshold(layer.feature.properties.code));
    if (match) showDistricts(match.feature.properties.code, false);
  }
  function updateMinimumZoom() {
    // At the minimum scale the country can be at most 15% narrower than the map.
    const west = map.project([0, initialBounds.getWest()], 0).x;
    const east = map.project([0, initialBounds.getEast()], 0).x;
    const widthAtZoomZero = east - west;
    const minZoom = Math.log2(map.getSize().x / (widthAtZoomZero * 1.15));
    map.setMinZoom(minZoom);
  }
  function initializeMap(boundaries) {
    map = L.map('map', {
      zoomControl: true,
      maxZoom: 10,
      maxBoundsViscosity: 1,
      // A single canvas is considerably smoother than hundreds of SVG paths
      // while zooming. Selection and hover outlines remain SVG for crisp edges.
      preferCanvas: true
    });
    map.createPane('geographyLabels');
    map.getPane('geographyLabels').style.zIndex = '420';
    map.getPane('geographyLabels').style.pointerEvents = 'none';
    L.geoJSON(window.worldGeography, {
      interactive: false,
      style: { stroke: false, fillColor: '#e7ede5', fillOpacity: 1 }
    }).addTo(map);
    L.geoJSON(window.worldBorders, {
      interactive: false,
      style: { color: '#879c96', weight: 1.1, opacity: .85, fill: false }
    }).addTo(map);
    GEOGRAPHY_LABELS.forEach(([name, lat, lon]) => L.marker([lat, lon], {
      pane: 'geographyLabels', interactive: false,
      icon: L.divIcon({ className: 'geography-label', html: name, iconSize: [130, 24], iconAnchor: [65, 12] })
    }).addTo(map));
    map.createPane('selectionOutline');
    map.getPane('selectionOutline').style.zIndex = '450';
    map.getPane('selectionOutline').style.pointerEvents = 'none';
    map.createPane('hoverOutline');
    map.getPane('hoverOutline').style.zIndex = '440';
    map.getPane('hoverOutline').style.pointerEvents = 'none';
    hoverOutline = L.geoJSON(null, {
      pane: 'hoverOutline',
      renderer: L.svg({ pane: 'hoverOutline' }),
      interactive: false,
      style: { color: '#294b61', weight: 2, opacity: 1, fill: false, lineCap: 'round', lineJoin: 'round' }
    }).addTo(map);
    selectionOutline = L.geoJSON(null, {
      pane: 'selectionOutline',
      renderer: L.svg({ pane: 'selectionOutline' }),
      interactive: false,
      style: { color: '#000000', weight: 3, opacity: 1, fill: false, lineCap: 'round', lineJoin: 'round' }
    }).addTo(map);
    provinceLayer = L.geoJSON(boundaries, { style: baseStyle, onEachFeature: (feature, layer) => {
      const area = geographicArea(feature.geometry);
      provinceAreas.set(feature.properties.code, area);
      largestProvinceArea = Math.max(largestProvinceArea, area);
      layer.bindTooltip(feature.properties.name, { permanent: true, direction: 'center', className: 'province-label', interactive: false, opacity: 1 });
      layer.on({
        mouseover() {
          hoveredProvinceCode = feature.properties.code;
          showHover(feature);
          // Avoid replacing the canvas layer during Leaflet's pointer event.
          requestAnimationFrame(() => { if (viewMode === 'provinces' && hoveredProvinceCode === feature.properties.code) autoShowDistricts(); });
        },
        mouseout() {
          if (hoveredProvinceCode === feature.properties.code) hoveredProvinceCode = null;
          clearHover();
        },
        click() { selectProvince(feature.properties.code, false); }
      });
    } }).addTo(map);
    initialBounds = provinceLayer.getBounds();
    map.setMaxBounds(initialBounds);
    updateMinimumZoom();
    map.fitBounds(initialBounds, { padding: [18, 18] });
    L.control.scale({ imperial: false, maxWidth: 130 }).addTo(map);
    createIndicatorControl();
    createIndicatorBadge();
    createHoverInfoControl();
    map.on('moveend', autoShowDistricts);
    map.on('resize', updateMinimumZoom);
    map.attributionControl.setPrefix(false).addAttribution('Geography: Natural Earth; boundaries: © OpenStreetMap contributors / topografya/veri');
  }
  function populateControls() {
    years.forEach(year => { elements.start.add(new Option(year, year)); elements.end.add(new Option(year, year)); });
    elements.start.value = 2007; elements.end.value = 2025;
    Object.values(population.provinces).sort((a, b) => a.name.localeCompare(b.name, 'tr')).forEach(province => elements.options.append(new Option(province.name, province.name)));
    updateLegend();
    elements.start.addEventListener('change', updateMap); elements.end.addEventListener('change', updateMap);
    elements.exportCsv.addEventListener('click', exportCsv); elements.exportPng.addEventListener('click', exportPng);
    elements.searchButton.addEventListener('click', searchProvince); elements.search.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); searchProvince(); } });
    elements.reset.addEventListener('click', () => { map.fitBounds(viewMode === 'districts' ? districtLayer.getBounds() : initialBounds, { padding: [18, 18] }); });
    elements.back.addEventListener('click', () => returnToProvinces());
    elements.details.addEventListener('click', event => { if (event.target.closest('#show-districts')) showDistricts(selectedCode); });
  }
  try {
    if (!window.mapLocalData) throw new Error('Local data file data/local-data.js could not be loaded.');
    const { boundaries, population: populationData, districts: districtData, densityAreas: densityAreaData } = window.mapLocalData;
    population = populationData; districts = districtData; densityAreas = densityAreaData; years = population.years; districtYears = districts.metadata.years;
    if (boundaries.features.length !== 81 || Object.keys(population.provinces).length !== 81 || years.length !== 19 || districts.features.length !== 973 || districtYears.join(',') !== years.join(',') || Object.keys(densityAreas.provinces).length !== 81 || Object.keys(densityAreas.districts).length !== 973) throw new Error('The local dataset failed its expected coverage check.');
    populateControls(); initializeMap(boundaries); elements.status.textContent = '81 provinces · 973 districts · ADNKS population comparison'; elements.status.classList.add('ready');
  } catch (error) { console.error(error); elements.status.textContent = `Could not start map: ${error.message}`; }
}());
