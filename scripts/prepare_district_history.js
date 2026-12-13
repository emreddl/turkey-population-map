#!/usr/bin/env node
/*
 * Extend the current district geometry with the 2007–2025 TÜİK ADNKS
 * district series published by TurkiyeMap from CIP/MEDAS.
 *
 * The script deliberately checks the overlapping 2024–2025 values against
 * the existing TÜİK T22/T38 snapshot before writing anything.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const outputPath = path.join(root, 'data', 'districts-2007-2025.geojson');
const snapshotPath = path.join(root, 'data', 'districts-2024-2025.geojson');
const years = Array.from({ length: 19 }, (_, index) => 2007 + index);
const baseUrl = 'https://turkiyemap.org';

function plain(value) {
  return value
    .replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ').replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#([0-9]+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function key(value) {
  return value.trim().toLocaleLowerCase('tr-TR').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9çğıöşü]/g, '');
}

async function get(url, attempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': 'turkey-population-map-data-preparation/1.0' } });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return await response.text();
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, attempt * 300));
    }
  }
  throw new Error(`Could not fetch ${url}: ${lastError.message}`);
}

function parseDistrictPage(html, url) {
  const title = html.match(/<title>(.*?) \((.*?)\) nüfusu/i);
  if (!title) throw new Error(`District title not found: ${url}`);
  const heading = html.match(/<h2[^>]*>Nüfus 2007–2025<\/h2>/i);
  const marker = heading?.index ?? -1;
  if (marker < 0) throw new Error(`Population series not found: ${url}`);
  const section = html.slice(marker, html.indexOf('</section>', marker));
  const valuesByYear = new Map();
  const pattern = /<td class="sayi">(20\d{2})<\/td><td class="s text-right">([0-9.]+)<\/td>/g;
  for (const match of section.matchAll(pattern)) valuesByYear.set(Number(match[1]), Number(match[2].replace(/\./g, '')));
  if (!valuesByYear.has(2024) || !valuesByYear.has(2025)) throw new Error(`Incomplete recent series: ${url}`);
  return {
    provinceName: plain(title[2]),
    districtName: plain(title[1]),
    values: years.map(year => valuesByYear.get(year) ?? null),
    url
  };
}

async function pooled(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
      if ((index + 1) % 100 === 0) process.stdout.write(`Fetched ${index + 1}/${items.length}\n`);
    }
  }
  await Promise.all(Array.from({ length: limit }, run));
  return results;
}

async function main() {
  const sourcePath = fs.existsSync(outputPath) ? outputPath : snapshotPath;
  const data = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  const sitemap = await get(`${baseUrl}/sitemap.xml`);
  const provinceUrls = [...new Set([...sitemap.matchAll(/<loc>(https:\/\/turkiyemap\.org\/il\/[^/<]+)<\/loc>/g)].map(match => match[1]))];
  if (provinceUrls.length !== 81) throw new Error(`Expected 81 province pages, found ${provinceUrls.length}`);
  const provincePages = await pooled(provinceUrls, 8, async url => ({ url, html: await get(url) }));
  const districtUrls = [...new Set(provincePages.flatMap(({ html }) => [...html.matchAll(/href="(\/il\/[^/"?#]+\/[^/"?#]+)"/g)].map(match => `${baseUrl}${match[1]}`)))];
  if (districtUrls.length !== 973) throw new Error(`Expected 973 district pages, found ${districtUrls.length}`);
  const series = await pooled(districtUrls, 10, async url => parseDistrictPage(await get(url), url));
  const lookup = new Map(series.map(item => [`${key(item.provinceName)}|${key(item.districtName)}`, item]));
  const unmatched = [];
  for (const feature of data.features) {
    const props = feature.properties;
    const item = lookup.get(`${key(props.provinceName)}|${key(props.name)}`);
    if (!item) { unmatched.push(`${props.provinceName}/${props.name}`); continue; }
    const old = props.values.length === 2 ? props.values : props.values.slice(-2);
    if (item.values[17] !== old[0] || item.values[18] !== old[1]) {
      throw new Error(`2024–2025 cross-check failed for ${props.provinceName}/${props.name}: ${item.values.slice(-2)} != ${old}`);
    }
    props.values = item.values;
  }
  if (unmatched.length) throw new Error(`Unmatched districts (${unmatched.length}): ${unmatched.join(', ')}`);
  data.metadata = {
    title: 'Türkiye district population, 2007–2025',
    years,
    populationSource: 'Türkiye Statistical Institute (TÜİK), ADNKS district population (CIP/MEDAS)',
    populationPortal: 'https://biruni.tuik.gov.tr/medas',
    publishedDerivative: 'https://turkiyemap.org/en/sources (TÜİK ADNKS CIP/MEDAS series)',
    recentCrossCheck: '2024–2025 values cross-checked against TÜİK T22/T38 via topografya/veri',
    boundarySource: data.metadata.boundarySource,
    boundaryLicense: data.metadata.boundaryLicense,
    boundaryLimitation: data.metadata.boundaryLimitation,
    historyLimitation: 'Current district geometries are used for every year; null values remain for years before a district has a published series.'
  };
  fs.writeFileSync(outputPath, `${JSON.stringify(data)}\n`);
  const populated = data.features.reduce((sum, feature) => sum + feature.properties.values.filter(Number.isFinite).length, 0);
  console.log(`Wrote ${outputPath}: ${data.features.length} districts, ${populated} published district-year values.`);
}

main().catch(error => { console.error(error.stack || error.message); process.exit(1); });
