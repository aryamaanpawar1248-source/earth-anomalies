import fs from 'node:fs';
import assert from 'node:assert/strict';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const fail = (message) => { throw new Error(message); };
const pass = (message) => console.log('PASS', message);

// Document structure and script syntax.
assert.equal((html.match(/<style\b/gi) || []).length, (html.match(/<\/style>/gi) || []).length, 'Unbalanced style tags');
assert.equal((html.match(/<script\b/gi) || []).length, (html.match(/<\/script>/gi) || []).length, 'Unbalanced script tags');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]).filter(source => source.trim());
assert.ok(scripts.length, 'No inline application script found');
for (const [index, source] of scripts.entries()) {
  try { new Function(source); } catch (error) { fail('Inline script ' + (index + 1) + ' has a syntax error: ' + error.message); }
}
pass('HTML style/script tags are balanced and inline JavaScript parses');

// IDs and direct DOM references.
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
assert.deepEqual(duplicates, [], 'Duplicate HTML IDs: ' + duplicates.join(', '));
const idSet = new Set(ids);
const domReferences = [...html.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map(match => match[1]);
const missing = [...new Set(domReferences.filter(id => !idSet.has(id)))];
assert.deepEqual(missing, [], 'getElementById references without matching HTML IDs: ' + missing.join(', '));
pass('HTML IDs are unique and direct DOM references resolve');

// Parse the static discovery catalogue without executing the application.
const declaration = html.indexOf('const places=');
assert.ok(declaration >= 0, 'Discovery catalogue declaration is missing');
const arrayStart = html.indexOf('[', declaration);
const arrayEnd = html.indexOf('];', arrayStart);
assert.ok(arrayStart >= 0 && arrayEnd > arrayStart, 'Could not locate the end of the discovery catalogue');
let places;
try { places = new Function('return (' + html.slice(arrayStart, arrayEnd + 1) + ')')(); }
catch (error) { fail('Discovery catalogue cannot be parsed: ' + error.message); }
assert.ok(Array.isArray(places) && places.length > 0, 'Discovery catalogue is empty or invalid');
const placeIds = places.map(place => String(place.id));
assert.equal(new Set(placeIds).size, placeIds.length, 'Discovery IDs must be unique');
for (const place of places) {
  assert.ok(place.name && place.country && place.cat && place.desc, 'Discovery ' + place.id + ' is missing a required field');
  assert.ok(Number.isFinite(place.lat) && Math.abs(place.lat) <= 90, 'Discovery ' + place.id + ' has invalid latitude');
  assert.ok(Number.isFinite(place.lon) && Math.abs(place.lon) <= 180, 'Discovery ' + place.id + ' has invalid longitude');
  for (const key of ['photo', 'photoSource', 'source']) {
    if (place[key]) assert.match(place[key], /^https?:\/\//i, 'Discovery ' + place.id + ' has an invalid ' + key + ' URL');
  }
}
pass('All ' + places.length + ' discoveries have unique IDs, required fields and valid coordinates/URLs');

// Research dossier and chronology completeness. These objects are embedded as
// literals so this audit checks the actual catalogue data without running UI code.
function extractObjectLiteral(name) {
  const declaration = html.indexOf('const ' + name + '=');
  const spacedDeclaration = html.indexOf('const ' + name + ' =');
  const at = declaration >= 0 ? declaration : spacedDeclaration;
  assert.ok(at >= 0, name + ' declaration is missing');
  const start = html.indexOf('{', at);
  assert.ok(start >= 0, name + ' object is missing');
  let depth = 0, quote = null, escaped = false;
  for (let i = start; i < html.length; i++) {
    const char = html[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') { quote = char; continue; }
    if (char === '{') depth++;
    if (char === '}' && --depth === 0) {
      return new Function('return (' + html.slice(start, i + 1) + ')')();
    }
  }
  fail('Could not parse ' + name + ' object');
}
function applyObjectAssignment(target, name) {
  const marker = 'Object.assign(' + name + ',';
  let searchFrom = 0;
  while (true) {
    const at = html.indexOf(marker, searchFrom);
    if (at < 0) break;
    const start = html.indexOf('{', at);
    let depth = 0, inString = false, escaped = false;
    let parsedEnd = -1;
    for (let i = start; i < html.length; i++) {
      const char = html[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === '"') inString = false;
        continue;
      }
      if (char === '"') { inString = true; continue; }
      if (char === '{') depth++;
      if (char === '}' && --depth === 0) { parsedEnd = i; break; }
    }
    if (parsedEnd < 0) fail('Could not parse ' + name + ' extension');
    Object.assign(target, new Function('return (' + html.slice(start, parsedEnd + 1) + ')')());
    searchFrom = parsedEnd + 1;
  }
  return target;
}
const researchNotes = applyObjectAssignment(extractObjectLiteral('researchNotes'), 'researchNotes');
const historyData = applyObjectAssignment(extractObjectLiteral('historyData'), 'historyData');
for (const place of places) {
  const profile = researchNotes[place.id] || place.research;
  assert.ok(profile, 'Discovery ' + place.id + ' has no research dossier');
  for (const field of ['history', 'satellite', 'explanation', 'claims']) {
    assert.ok(typeof profile[field] === 'string' && profile[field].trim(), 'Discovery ' + place.id + ' is missing dossier field ' + field);
  }
  assert.ok(Array.isArray(profile.sources) && profile.sources.length, 'Discovery ' + place.id + ' has no research sources');
  for (const source of profile.sources) {
    assert.ok(Array.isArray(source) && source.length >= 2 && /^https?:\/\//i.test(source[1]), 'Discovery ' + place.id + ' has an invalid research source');
  }
  assert.ok(Array.isArray(historyData[place.id]) && historyData[place.id].length, 'Discovery ' + place.id + ' has no historical timeline');
}
assert.equal(places.length, 164, 'Expected 164 catalogue entries after the latest expansion');
for (const id of ['146','147','148','149','150','151','152','153','154','155','156','157','158','159','160','161','162','163','164']) {
  assert.ok(researchNotes[id] && historyData[id], 'New discovery ' + id + ' is missing its research profile or timeline');
}
pass('All ' + places.length + ' discoveries have complete research dossiers, valid source URLs and historical timelines');

// Nearby discovery distances must use the place-to-place helper, not the
// four-coordinate search-radius overload declared elsewhere in the app.
assert.match(html, /function discoveryDistanceKm\(a,b\)/, 'Nearby discovery distance helper is missing');
assert.match(html, /distance:discoveryDistanceKm\(place,p\)/, 'Nearby investigations use the wrong distance helper');
assert.equal((html.match(/function distanceKm\s*\(/g) || []).length, 1, 'Ambiguous duplicate distanceKm declarations remain');
pass('Nearby discovery distance calculations use the correct helper');
const distanceFunctionSource = html.match(/function discoveryDistanceKm\(a,b\)\s*\{[\s\S]*?\n\}/);
assert.ok(distanceFunctionSource, 'Could not extract nearby distance helper for a runtime test');
const calculateDiscoveryDistance = new Function(distanceFunctionSource[0] + '; return discoveryDistanceKm;')();
assert.equal(calculateDiscoveryDistance({lat: 48.8566, lon: 2.3522}, {lat: 48.8566, lon: 2.3522}), 0, 'Same-location distance should be zero');
const parisToLondon = calculateDiscoveryDistance({lat: 48.8566, lon: 2.3522}, {lat: 51.5074, lon: -0.1278});
assert.ok(Math.abs(parisToLondon - 344) < 3, 'Paris–London distance should be approximately 344 km; got ' + parisToLondon);
pass('Nearby distance helper passes same-point and known-distance runtime tests');

// Critical user journeys and resilience safeguards.
for (const id of ['globeNav', 'archiveNav', 'savedNav', 'submitNav', 'globe', 'archiveView', 'submitView', 'communitySubmissionForm', 'historyTrack', 'globeInfo']) {
  assert.ok(idSet.has(id), 'Required interface element is missing: ' + id);
}
assert.match(html, /\.onPointClick\(p=>\{if\(p&&p\.isCluster\)\{showDiscoveryCluster\(p\);return\}showDiscovery\(p\)\}\)/, 'Native globe point selection and cluster handler is missing');
assert.match(html, /function clusterDiscoveries\(data,altitude\)/, 'Zoom-aware discovery clustering is missing');
assert.match(html, /function openEvidenceViewer\(img\)/, 'Immersive evidence viewer is missing');
assert.match(html, /function nearbyInvestigations\(place\)/, 'Nearby discovery lookup is missing');
assert.match(html, /function relatedInvestigations\(place\)/, 'Related investigation lookup is missing');
assert.ok(html.includes('data-archive-collection="recent"') && html.includes('data-archive-collection="unresolved"'), 'Archive discovery collections are missing');
assert.ok(html.includes('id="archiveSort"'), 'Archive sorting control is missing');
assert.match(html, /globeControls\.touches\.ONE=0;globeControls\.touches\.TWO=2/, 'Touch gesture mapping is missing');
assert.match(html, /pointer: coarse.*?rotateSpeed=touchFirstGlobe\?0\.9/s, 'Touch-first tablets are not given responsive globe rotation');
assert.match(html, /pointer: coarse.*?touchFirstGlobe\?1\.5:1\.85/s, 'Touch-first tablets are not given a bounded WebGL pixel ratio');
assert.match(html, /Math\.max\(0\.2,1\.25\*zoomScale\)/, 'Discovery pins lack a minimum selectable radius at close zoom');
assert.match(html, /\.htmlElementsData\(\[\]\)/, 'Ordinary discovery pins should not use overlay hit targets');
assert.match(html, /globe-shell::after/, 'Orbital starfield layer is missing');
assert.match(html, /prefers-reduced-motion/, 'Reduced-motion support is missing');
// Responsive compatibility safeguards for narrow phones, tablets and landscape touch screens.
assert.match(html, /name="viewport" content="width=device-width,initial-scale=1"/, 'Responsive viewport metadata is missing');
for (const breakpoint of ['max-width:390px', 'max-width:560px', 'max-width:600px', 'max-width:650px', 'max-width:900px', 'max-width:1100px']) {
  assert.ok(html.includes('@media(' + breakpoint + ')'), 'Responsive breakpoint is missing: ' + breakpoint);
}
assert.match(html, /max-height:calc\(100dvh - 14px\)/, 'Evidence viewer does not account for dynamic mobile viewport height');
assert.match(html, /env\(safe-area-inset-top\)/, 'Evidence viewer does not account for device safe areas');
assert.match(html, /evidence-viewer-stage\.compare\{grid-template-columns:1fr\}/, 'Evidence comparison does not collapse to one column on phones');
assert.match(html, /submit-form input[^}]*font-size:16px|submit-form input[^}]*font-size:\s*16px/, 'Mobile form fields may trigger iOS focus zoom');
assert.match(html, /pointer:coarse/, 'Touch-device control sizing is missing');
assert.match(html, /orientation:landscape\) and \(max-height:500px\) and \(pointer:coarse\)/, 'Short landscape touch-screen layout is missing');
assert.match(html, /orientationchange',resizeGlobe/, 'Globe does not remeasure after device orientation changes');
assert.match(html, /new ResizeObserver\(resizeGlobe\)/, 'Globe does not observe container-size changes such as iPad split view');
assert.match(html, /getBoundingClientRect\(\);[\s\S]*?globe\.width\(width\)\.height\(height\)/, 'Globe resize does not use its measured container dimensions');
assert.equal((html.match(/<button\b(?![^>]*\btype\s*=)[^>]*>/gi) || []).length, 0, 'Every button must declare an explicit type');
pass('Responsive viewport, breakpoints, safe areas, touch targets and mobile viewer safeguards are present');
assert.match(html, /archiveView\.hidden=!\(next==='archive'\|\|next==='saved'\)/, 'Archive view visibility guard is missing');
pass('Globe, navigation, history, submission and accessibility safeguards are present');

// Search interface hierarchy: common filters stay visible; specialist filters are disclosed on demand.
assert.match(html, /class="toolbar search-primary"/, 'Primary search controls are missing');
for (const id of ['mainCategory','status','mainAdvancedFilters','mainLens','archiveSearch','archiveCategory','archiveStatus','archiveCountry','archiveContinent','archiveHemisphere','archiveEnvironment','archiveEvidence']) {
  assert.ok(idSet.has(id), 'Search interface control is missing: ' + id);
}
assert.match(html, /<details class="search-advanced" id="mainAdvancedFilters">/, 'Globe search advanced filters are not progressively disclosed');
assert.match(html, /<details class="archive-advanced">/, 'Archive advanced filters are not progressively disclosed');
assert.match(html, /mainCategory\.addEventListener\('change'/, 'Main category dropdown is not wired to filtering');
assert.match(html, /mainLens\.addEventListener\('change'/, 'Main investigation lens dropdown is not wired to filtering');
assert.doesNotMatch(html, /id="filters"|id="lenses"/, 'Legacy category or lens chip groups remain in the search interface');
assert.match(html, /\.search-primary\{display:grid/, 'Simplified primary search layout is missing');
assert.match(html, /\.archive-advanced-grid\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/, 'Archive advanced filters lack a structured grid');
assert.match(html, /@media\(max-width:520px\)[\s\S]*?\.search-advanced-grid,.archive-advanced-grid\{grid-template-columns:1fr\}/, 'Advanced search controls do not stack on narrow phones');
pass('Simplified search hierarchy, advanced filter disclosure and responsive layouts are present');

// Global chronological timeline explorer.
for (const id of ['timelineNav','globalTimelineView','globalTimelineSearch','globalTimelinePeriod','globalTimelineCategory','globalTimelineCountry','globalTimelineSort','globalTimelineList','globalTimelineReset','globalTimelineTotal','globalTimelineCoverage','globalTimelineCount']) {
  assert.ok(idSet.has(id), 'Global timeline UI element is missing: ' + id);
}
assert.match(html, /timelineNav\.addEventListener\('click',\(\)=>switchMainView\('timeline'\)\)/, 'Timeline navigation is not wired');
assert.match(html, /view==='timeline'\?'timeline'/, 'Main view switch does not recognise the timeline view');
assert.match(html, /Object\.entries\(historyData\|\|\{\}\)/, 'Global timeline does not aggregate the existing history data');
assert.match(html, /\[globalTimelineSearch,globalTimelinePeriod,globalTimelineCategory,globalTimelineCountry,globalTimelineSort\]\.forEach\(control=>control\.addEventListener/, 'Timeline search and filters are not wired');
assert.match(html, /data-timeline-place/, 'Timeline events do not provide a location jump action');
assert.match(html, /Timeline data for '\+covered\+' of '\+places\.length\+' locations/, 'Timeline coverage is not disclosed');
const timelineParserSource = scripts.join('\n').match(/function timelineApproxYear\(label\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(timelineParserSource, 'Timeline date parser is missing');
const timelineApproxYear = new Function(timelineParserSource + '; return timelineApproxYear;')();
assert.equal(timelineApproxYear('1 July 1941'), 1941, 'Full dates should sort by their year, not day');
assert.equal(timelineApproxYear('4th century onward'), 350, 'Century dates should use an approximate midpoint');
assert.equal(timelineApproxYear('9th–10th centuries'), 900, 'Century ranges should use an approximate midpoint');
assert.equal(timelineApproxYear('c. 500 BCE–500 CE'), -500, 'BCE dates should sort before CE dates');
assert.equal(timelineApproxYear('~100 million years ago'), -100000000, 'Geological timescales should remain ancient');
assert.equal(timelineApproxYear('~5,000 years ago'), new Date().getFullYear() - 5000, 'Relative dates should use the current year');
assert.equal(timelineApproxYear('Modern era'), null, 'Broad era labels must not be assigned fabricated exact years');
pass('Global timeline navigation, filters, location jumps and approximate chronology are validated');

console.log('\nAll stability checks passed.');
