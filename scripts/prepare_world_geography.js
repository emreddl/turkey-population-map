// Prepare local Natural Earth 1:10m land geometry around Türkiye.
const fs = require('fs');
const path = require('path');
const sourcePath = process.argv[2];
if (!sourcePath) throw new Error('Usage: node scripts/prepare_world_geography.js /path/to/ne_10m_admin_0_countries.geojson');
const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
if (!source.features.some(feature => feature.properties.ADM0_A3 === 'TUR')) throw new Error('Türkiye is missing from the source');
const features = [];
for (const feature of source.features) {
  const geometry = feature.geometry;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const nearby = polygons.filter(polygon => {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of polygon[0]) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    return minX <= 52 && maxX >= 18 && minY <= 48 && maxY >= 28;
  });
  if (nearby.length) features.push({ type: 'Feature', properties: { countryCode: feature.properties.ADM0_A3 }, geometry: { type: 'MultiPolygon', coordinates: nearby } });
}
const output = { type: 'FeatureCollection', features };
fs.writeFileSync(path.join(__dirname, '..', 'data', 'world-geography.js'), `window.worldGeography = ${JSON.stringify(output)};\n`);
