// Bundle local JSON as a script so the map also works when opened via file://.
const fs = require('fs');
const path = require('path');
const data = path.join(__dirname, '..', 'data');
const read = name => JSON.parse(fs.readFileSync(path.join(data, name), 'utf8'));
const bundle = {
  boundaries: read('provinces.geojson'),
  population: read('population-2007-2025.json'),
  districts: read('districts-2024-2025.geojson'),
  densityAreas: read('density-areas.json')
};
fs.writeFileSync(path.join(data, 'local-data.js'), `window.mapLocalData = ${JSON.stringify(bundle)};\n`);
