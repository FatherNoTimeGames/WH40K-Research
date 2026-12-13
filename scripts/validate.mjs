import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const catalog = JSON.parse(read('docs/data/catalog.json'));
const index = new Map();
const text = value => typeof value === 'string' && value.trim().length > 0;

for (const [collection, items] of Object.entries(catalog)) {
  if (!Array.isArray(items)) continue;
  const indexed = new Map();
  for (const item of items) {
    assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert(!indexed.has(item.id), `Duplicate ID in ${collection}: ${item.id}`);
    assert(text(item.name ?? item.title), `Missing name: ${item.id}`);
    indexed.set(item.id, item);
  }
  index.set(collection, indexed);
}
function reference(collection, id, context) {
  assert(index.get(collection)?.has(id), `Missing ${collection} record ${id} from ${context}`);
  return index.get(collection).get(id);
}

function validateCitations(citations, id) {
  for (const { source, locator } of citations) {
    reference('sources', source, id);
    assert(text(locator), `Missing source locator in ${id}`);
  }
}

for (const items of index.values()) {
  for (const item of items.values()) {
    if (item.revealAfter) reference('works', item.revealAfter, item.id);
    validateCitations(item.citations ?? [], item.id);
  }
}
for (const source of catalog.sources) assert.equal(new URL(source.url).protocol, 'https:');
for (const art of catalog.artwork ?? []) {
  assert(text(art.credit) && text(art.alt), `Incomplete artwork credit: ${art.id}`);
  if (art.url.startsWith('assets/portraits/')) {
    assert(existsSync(new URL('docs/' + art.url, root)), `Missing local portrait: ${art.id}`);
  } else {
    assert.equal(new URL(art.url).protocol, 'https:');
    assert(text(art.sourceUrl), `Missing art source: ${art.id}`);
  }
  if (art.sourceUrl) assert.equal(new URL(art.sourceUrl).protocol, 'https:');
}
for (const [id, status] of Object.entries(catalog.progress)) {
  reference('works', id, 'reading baseline');
  assert(['unread', 'listening', 'finished'].includes(status), `Invalid status: ${id}`);
}
function pin(point, label) {
  assert(point === null || (point.length === 2 && point.every(Number.isFinite)), `Invalid map pin: ${label}`);
}
function pointFor(place, seen = new Set()) {
  assert(!seen.has(place.id), `Place hierarchy cycle: ${place.id}`);
  seen.add(place.id);
  assert(!(place.parent && place.system), `Place has two immediate containers: ${place.id}`);
  const origin = place.parent ? pointFor(reference('places', place.parent, place.id), seen) :
    place.system ? reference('systems', place.system, place.id).pin : null;
  return origin && place.pin ? place.pin.map((offset, i) => origin[i] + offset) : null;
}
for (const system of catalog.systems) {
  pin(system.pin, system.id);
  assert(system.citations.length, `Missing system citations: ${system.id}`);
}
for (const place of catalog.places) {
  pin(place.pin, place.id);
  assert(place.citations.length, `Missing place citations: ${place.id}`);
  const point = pointFor(place);
  if (place.pin) {
    assert(point && point[0] > 0 && point[0] < 1000 && point[1] > 0 && point[1] < 620,
      `Map point requires an ancestor within bounds: ${place.id}`);
  }
}

const sequence = new Set();
for (const event of catalog.events) {
  reference('eras', event.era, event.id);
  reference('campaigns', event.campaign, event.id);
  reference('places', event.place, event.id);
  for (const id of event.characters) reference('characters', id, event.id);
  for (const id of event.legions) reference('legions', id, event.id);
  assert(Number.isFinite(event.order) && !sequence.has(event.order), `Invalid chronology order: ${event.id}`);
  sequence.add(event.order);
  assert(['exact', 'approximate', 'relative', 'disputed', 'unknown'].includes(event.date.kind));
  assert(text(event.date.label) && text(event.significance) && event.citations.length, `Incomplete timeline record: ${event.id}`);
  assert(event.revealAfter, `Missing spoiler gate: ${event.id}`);
}
const portraits = new Set();
for (const character of catalog.characters) {
  for (const id of character.affiliations) reference('legions', id, character.id);
  assert(text(character.role) && text(character.summary) && character.citations.length, `Incomplete character: ${character.id}`);
  const art = reference('artwork', character.artwork, character.id);
  assert(!portraits.has(art.url), `Shared portrait: ${character.id}`);
  portraits.add(art.url);
  assert(character.history.length, `Missing history: ${character.id}`);
  for (const entry of character.history) {
    assert(text(entry.title) && text(entry.body) && entry.citations.length, `Incomplete history item: ${character.id}`);
    reference('works', entry.revealAfter, character.id);
    validateCitations(entry.citations, character.id);
  }
  for (const quote of character.quotes ?? []) {
    assert(text(quote.text), `Empty quote: ${character.id}`);
    reference('works', quote.revealAfter, character.id);
    validateCitations([quote], character.id);
  }
}
for (const legion of catalog.legions) {
  for (const id of legion.commanders) reference('characters', id, legion.id);
  for (const id of legion.homeworlds ?? []) reference('places', id, legion.id);
  assert(legion.citations.length, `Missing Legion citations: ${legion.id}`);
}

function validateRoute(work, ancestors = new Set()) {
  assert(!ancestors.has(work.id), `Reading dependency cycle at ${work.id}`);
  const next = new Set([...ancestors, work.id]);
  for (const prerequisite of work.after) validateRoute(reference('works', prerequisite, work.id), next);
}
for (const work of catalog.works) {
  reference('series', work.series, work.id);
  reference('sources', work.source, work.id);
  if (work.audioSource) reference('sources', work.audioSource, work.id);
  assert(Number.isFinite(work.chronologyOrder) && text(work.chronology), `Missing work chronology: ${work.id}`);
  validateRoute(work);
  for (const [id, name] of Object.entries(work.legionNames ?? {})) {
    reference('legions', id, work.id);
    assert(text(name), `Missing Legion name for ${id} in ${work.id}`);
  }
  if (!work.recap) continue;
  assert(work.recap.length && work.characters.length, `Incomplete recap: ${work.id}`);
  for (const entry of work.characters) {
    const character = reference('characters', entry.id, work.id);
    assert(text(entry.blurb) && entry.blurb !== character.summary && entry.citations.length, `Missing independent book blurb: ${entry.id}`);
    validateCitations(entry.citations, work.id);
  }
  for (const entry of work.recap) {
    assert(text(entry.title) && text(entry.body) && entry.citations.length, `Incomplete recap entry: ${work.id}`);
    validateCitations(entry.citations, work.id);
  }
}

for (const name of ['README.md', 'docs/index.md', 'docs/status.md', 'docs/method.md', 'docs/reading.md']) {
  for (const [, url] of read(name).matchAll(/\]\(([^)]+)\)/g)) {
    if (!url.startsWith('https:')) assert(existsSync(new URL(url, new URL(name, root))), `Broken link in ${name}: ${url}`);
  }
}
for (const [, url] of read('docs/index.html').matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (!url.startsWith('https:') && !url.startsWith('#')) assert(existsSync(new URL('docs/' + url, root)), `Missing page asset: ${url}`);
}
console.log(`Verified ${catalog.places.length} places, ${catalog.events.length} events, ${catalog.characters.length} character profiles and portraits, ${catalog.works.length} works, sources, and reading dependencies.`);
