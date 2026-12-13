import { mountMap } from './map.js';

const get = id => document.getElementById(id);
const views = {
  timeline: ['Chronology', 'Explore events in the order they happened.'],
  map: ['Galactic map', 'Choose a world to see its events and related profiles.'],
  characters: ['Characters', 'Follow affiliations and actions across the timeline.'],
  legions: ['Legions', 'Follow commanders, campaigns, and allegiances.'],
  reading: ['Reading guide', 'Follow the opening novels or choose a side story.']
};
const options = [['unread', 'Unread'], ['listening', 'Listening'], ['finished', 'Finished']];
const activeFilters = {};
const storageKey = 'wh40k-atlas-progress-v1';
let catalog;
let records;
let progress;
let map;
let readingMode = 'route';

function el(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function link(value, url) {
  const a = el('a', '', value);
  a.href = url;
  return a;
}

function slug(view, id) {
  return '#' + view + (id ? '/' + id : '');
}

function available(record) {
  return get('spoilers').checked || !record.revealAfter || finished(record.revealAfter);
}

function finished(id) {
  return progress[id] === 'finished';
}

function citations(items) {
  const details = el('details', 'refs');
  const list = el('ul');
  for (const item of items) {
    const source = records.sources.get(item.source);
    if (!available(source)) {
      if (item.status) list.append(el('li', '', item.status + '.'));
      continue;
    }
    const row = el('li');
    row.append(link(source.title, source.url));
    row.append(' · ' + item.locator + (source.consulted ? ' · ' + source.consulted : '') + (item.status ? ' · ' + item.status : ''));
    list.append(row);
  }
  if (!list.childElementCount) return el('span');
  details.append(el('summary', '', 'Sources'), list);
  return details;
}

function pills(items, view) {
  const holder = el('div', 'pills');
  for (const item of items.filter(available)) holder.append(link(item.name, slug(view, item.id)));
  return holder;
}

function selection(labelText, entries, value, onChange) {
  const label = el('label', 'status-label', labelText);
  const select = el('select');
  for (const [key, name] of entries) {
    const option = el('option', '', name);
    option.value = key;
    select.append(option);
  }
  select.value = value;
  select.addEventListener('change', () => onChange(select.value));
  label.append(select);
  return label;
}

function section(parent, name, items, view) {
  const visible = items.filter(available);
  if (!visible.length) return;
  const list = el('ul', 'related');
  for (const item of visible) {
    const row = el('li');
    row.append(link(item.name, slug(view, item.id)));
    list.append(row);
  }
  parent.append(el('h3', '', name), list);
}

function ancestry(place) {
  const items = [place];
  while (place.parent) {
    place = records.places.get(place.parent);
    items.push(place);
  }
  return items;
}

function eventsForPlace(place) {
  return catalog.events.filter(event => ancestry(records.places.get(event.place)).includes(place));
}

function eventRow(event, selected) {
  const row = el('article', 'row');
  const name = el('h2');
  const target = link(event.name, slug('timeline', event.id));
  if (selected) target.setAttribute('aria-current', 'true');
  name.append(target);
  row.append(el('div', 'kicker', event.date.label + ' · ' + event.date.kind), name, el('p', '', event.summary));
  return row;
}

function eventPanel(event) {
  const place = records.places.get(event.place);
  const panel = el('article', 'panel');
  panel.append(el('div', 'kicker', event.date.label + ' · ' + event.date.kind), el('h2', '', event.name));
  if (available(place)) {
    const situation = el('p');
    situation.append(link(ancestry(place).reverse().map(item => item.name).join(' / '), slug('map', place.id)));
    panel.append(situation);
  }
  panel.append(el('p', '', event.summary), el('h3', '', 'Why it mattered'), el('p', '', event.significance));
  panel.append(pills(event.characters.map(id => records.characters.get(id)), 'characters'));
  panel.append(pills(event.legions.map(id => records.legions.get(id)), 'legions'));
  panel.append(citations(event.citations));
  return panel;
}

function timeline(id) {
  const filterBar = el('div', 'filters');
  const layout = el('div', 'grid');
  const list = el('div', 'rows');
  const selected = records.events.get(id);
  const definitions = [
    ['Era', 'era', catalog.eras, (event, key) => event.era === key],
    ['Campaign', 'campaign', catalog.campaigns, (event, key) => event.campaign === key],
    ['Planet', 'planet', catalog.places.filter(place => place.kind === 'planet'), (event, key) =>
      ancestry(records.places.get(event.place)).some(place => place.id === key)],
    ['Character', 'character', catalog.characters, (event, key) => event.characters.includes(key)],
    ['Legion', 'legion', catalog.legions, (event, key) => event.legions.includes(key)]
  ];

  function updateList() {
    const matches = catalog.events.filter(event => available(event) && definitions.every(([, key, , test]) =>
      !activeFilters[key] || test(event, activeFilters[key])));
    list.replaceChildren(...matches.sort((a, b) => a.order - b.order).map(event => eventRow(event, event === selected)));
    if (!matches.length) list.append(el('p', 'panel', 'No events match these filters.'));
  }

  for (const [label, key, items] of definitions) {
    const entries = [['', 'All ' + (key === 'campaign' ? 'campaigns' : key === 'character' ? 'characters' : key + 's')]];
    entries.push(...items.filter(available).map(item => [item.id, item.name]));
    if (!entries.some(([value]) => value === activeFilters[key])) delete activeFilters[key];
    filterBar.append(selection(label, entries, activeFilters[key] || '', value => {
      activeFilters[key] = value;
      updateList();
    }));
  }
  updateList();
  layout.append(list);
  if (selected && available(selected)) layout.append(eventPanel(selected));
  else layout.classList.remove('grid');
  get('content').append(filterBar, layout);
}

function mapPoint(place) {
  if (!place.pin) return null;
  const parent = place.parent ? records.places.get(place.parent) : records.systems.get(place.system);
  const origin = place.parent ? mapPoint(parent) : parent?.pin;
  return origin ? place.pin.map((value, index) => value + origin[index]) : null;
}

function placePanel(place) {
  const box = el('article', 'panel');
  if (!place || !available(place)) {
    box.append(el('h2', '', 'World details'), el('p', 'muted', 'Select a marker or search for a place.'));
    return box;
  }
  const sourcePlace = ancestry(place).at(-1);
  const system = records.systems.get(sourcePlace.system);
  const events = eventsForPlace(place).filter(available).sort((a, b) => a.order - b.order);
  const participants = key => [...new Set(events.flatMap(event => event[key]))].map(id => records[key].get(id));
  box.append(el('div', 'kicker', [system?.name, mapPoint(place) ? 'Schematic position' : 'Unplaced'].filter(Boolean).join(' · ')));
  box.append(el('h2', '', place.name), el('p', '', place.summary));
  if (place.parent) section(box, 'Part of', [records.places.get(place.parent)], 'map');
  section(box, 'Local sites', catalog.places.filter(item => item.parent === place.id), 'map');
  section(box, 'Timeline', events, 'timeline');
  section(box, 'Characters', participants('characters'), 'characters');
  section(box, 'Legions', participants('legions'), 'legions');
  if (system && available(system) && !place.parent) {
    section(box, 'Other planets in ' + system.name, catalog.places.filter(item => item.system === system.id && item !== place), 'map');
  }
  box.append(citations([...place.citations, ...(system?.citations ?? [])]));
  return box;
}

function galacticMap(id) {
  const selected = records.places.get(id);
  const places = catalog.places.filter(available);
  const layout = el('div', 'grid map-layout');
  const panel = el('div', 'panel map-panel');
  const header = el('div', 'map-head');
  const controls = el('div', 'map-controls');
  const buttons = { out: el('button', '', '−'), in: el('button', '', '+'), reset: el('button', '', 'Fit map') };
  buttons.out.setAttribute('aria-label', 'Zoom out');
  buttons.in.setAttribute('aria-label', 'Zoom in');
  controls.append(buttons.out, buttons.in, buttons.reset);
  header.append(el('strong', '', 'Milky Way schematic'), controls);

  const viewport = el('div', 'viewport');
  viewport.tabIndex = 0;
  viewport.setAttribute('role', 'region');
  viewport.setAttribute('aria-label', 'Interactive galactic schematic');
  viewport.setAttribute('aria-describedby', 'map-instructions');
  const canvas = el('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const layer = el('div', 'pins');
  viewport.append(canvas, layer);
  const note = el('p', 'muted map-note', 'Drag or pinch to explore. Dashed markers show schematic positions. Unplaced worlds stay searchable.');
  note.id = 'map-instructions';
  panel.append(header, viewport, note);
  layout.append(panel, placePanel(selected));

  const directory = el('section', 'panel directory');
  const heading = el('h2', '', 'Find a place');
  heading.id = 'place-heading';
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Planet, system, or site';
  search.setAttribute('aria-labelledby', heading.id);
  const list = el('div', 'rows');
  function populateDirectory() {
    const query = search.value.trim().toLowerCase();
    const matches = places.filter(place => {
      const system = records.systems.get(ancestry(place).at(-1).system);
      return [place.name, ...place.aliases, system?.name ?? ''].some(name => name.toLowerCase().includes(query));
    });
    list.replaceChildren(...matches.map(place => {
      const row = el('div', 'row');
      row.append(link(place.name, slug('map', place.id)), el('div', 'muted', mapPoint(place) ? place.kind : place.kind + ' · unplaced'));
      return row;
    }));
    if (!matches.length) list.append(el('p', 'muted', 'No matching locations.'));
  }
  search.addEventListener('input', populateDirectory);
  populateDirectory();
  directory.append(heading, search, list);
  get('content').append(layout, directory);

  const markers = places.filter(place => mapPoint(place)).map(place => {
    const button = el('button', 'pin' + (place.parent ? ' secondary' : '') + (mapPoint(place)[0] > 680 ? ' edge' : ''));
    button.setAttribute('aria-pressed', String(place === selected));
    const dot = el('span', 'marker');
    dot.setAttribute('aria-hidden', 'true');
    button.append(dot, el('span', 'pin-label', place.name));
    button.addEventListener('click', () => {
      if (place === selected) map.locate(mapPoint(place));
      else location.hash = slug('map', place.id);
    });
    layer.append(button);
    const systemPlaces = places.filter(item => item.system === place.system && place.system);
    return { button, point: mapPoint(place), system: Boolean(place.parent || systemPlaces.indexOf(place) > 0) };
  });
  map = mountMap(viewport, canvas, buttons);
  map.setMarkers(markers);
  if (selected && available(selected) && mapPoint(selected)) map.locate(mapPoint(selected));
}

function artwork(id) {
  const art = records.artwork.get(id);
  const figure = el('figure', 'artwork');
  const image = el('img');
  image.alt = art.alt;
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => { image.hidden = true; });
  image.src = art.url;

  const caption = el('figcaption', 'muted');
  caption.append(link(art.name, art.sourceUrl), ' · ' + art.credit);
  figure.append(image, caption);
  return figure;
}

function profiles(view, id) {
  const entries = catalog[view].filter(available);
  const layout = el('div', 'grid');
  const list = el('div', 'rows');
  for (const entry of entries) {
    const row = el('article', 'row');
    const title = el('h2');
    const profileLink = link(entry.name, slug(view, entry.id));
    if (id === entry.id) profileLink.setAttribute('aria-current', 'true');
    title.append(profileLink);
    row.append(title, el('p', 'muted', entry.summary));
    list.append(row);
  }
  layout.append(list);
  const active = entries.find(item => item.id === id);
  if (active) {
    const box = el('article', 'panel');
    if (active.number) box.append(el('div', 'kicker', active.number + ' Legion'));
    box.append(el('h2', '', active.name));
    if (active.role) box.append(el('p', 'kicker', active.role));
    if (active.artwork) box.append(artwork(active.artwork));
    box.append(el('p', '', active.summary));
    if (active.affiliations) section(box, 'Affiliations', active.affiliations.map(key => records.legions.get(key)), 'legions');
    if (active.commanders) section(box, 'Commanders', active.commanders.map(key => records.characters.get(key)), 'characters');
    if (active.homeworlds) section(box, 'Homeworlds', active.homeworlds.map(key => records.places.get(key)), 'map');
    if (active.allegiance) box.append(el('h3', '', 'Allegiance'), el('p', '', active.allegiance));
    const events = catalog.events.filter(event => available(event) && event[view].includes(active.id)).sort((a, b) => a.order - b.order);
    section(box, 'Timeline', events, 'timeline');
    section(box, 'Locations', [...new Set(events.map(event => records.places.get(event.place)))], 'map');
    box.append(citations(active.citations));
    layout.append(box);
  } else layout.classList.remove('grid');
  get('content').append(layout);
}

function bookRecap(work, content) {
  const back = el('p', 'section-title');
  back.append(link('Reading guide', slug('reading')));
  content.append(back);
  if (!finished(work.id) && !get('spoilers').checked) {
    content.append(el('p', 'panel', 'Mark this book finished to open the recap.'));
    return;
  }

  const plot = el('div', 'rows');
  for (const entry of work.recap) {
    const row = el('article', 'row');
    row.append(el('h2', '', entry.title), el('p', '', entry.body), citations(entry.citations));
    plot.append(row);
  }
  content.append(plot);

  const characters = work.characters.map(id => records.characters.get(id)).filter(available);
  content.append(el('h2', 'section-title', 'Characters'));
  const art = el('div', 'book-gallery');
  for (const id of new Set(characters.map(character => character.artwork).filter(Boolean))) {
    art.append(artwork(id));
  }
  if (art.childElementCount) content.append(art);

  const rows = el('div', 'rows');
  for (const character of characters) {
    const card = el('article', 'row');
    const title = el('h3');
    title.append(link(character.name, slug('characters', character.id)));
    card.append(title, el('p', 'kicker', character.role), el('p', '', character.summary), citations(character.citations));
    rows.append(card);
  }
  content.append(rows);
}

function reading(id) {
  const content = get('content');
  const book = records.works.get(id);
  if (book?.recap) {
    bookRecap(book, content);
    return;
  }
  const modeBar = el('div', 'filters');
  modeBar.append(selection('View', [['route', 'Reading route'], ['publication', 'First publication']], readingMode, value => {
    readingMode = value;
    render();
    get('content').querySelector('select').focus();
  }));
  content.append(modeBar);

  function bookRow(work) {
    const row = el('article', 'row book-row');
    const body = el('div');
    const collection = work.collection ? work.type + ' in #' + work.number + ' · ' + work.collection : 'Book #' + work.number;
    const series = records.series.get(work.series);
    body.append(el('div', 'kicker', series.name + ' · ' + collection), el('h2', '', work.name));
    if (work.focus) body.append(el('p', '', work.focus));
    const after = work.after.filter(key => !finished(key)).map(key => records.works.get(key).name);
    const detail = readingMode === 'publication' ? String(work.year ?? 'First publication year to verify') : work.chronology;
    body.append(el('p', 'muted', [detail, work.audio ? 'Audiobook available' : '', after.length ? 'Listen after ' + after.join(', ') : ''].filter(Boolean).join(' · ')));
    if (work.recap && (finished(work.id) || get('spoilers').checked)) {
      const actions = el('p');
      actions.append(link('Recap and characters', slug('reading', work.id)));
      body.append(actions);
    }
    if (finished(work.id)) {
      const source = records.sources.get(work.source);
      body.append(link('Publisher record', source.url));
      if (work.audioSource) {
        body.append(' · ', link('Audiobook collection', records.sources.get(work.audioSource).url));
      }
    }
    const state = selection('Progress', options, progress[work.id] || 'unread', value => {
      progress[work.id] = value;
      try { localStorage.setItem(storageKey, JSON.stringify(progress)); } catch {}
      render();
      get('content').querySelector('select[data-work="' + work.id + '"]')?.focus();
    });
    state.querySelector('select').dataset.work = work.id;
    row.append(body, state);
    return row;
  }

  function books(name, works) {
    if (!works.length) return;
    const rows = el('div', 'rows');
    rows.append(...works.map(bookRow));
    content.append(el('h2', 'section-title', name), rows);
  }

  if (readingMode === 'publication') {
    const sorted = [...catalog.works].sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || a.number - b.number);
    books('Publication order', sorted);
  } else {
    const ready = work => work.after.every(finished);
    const opening = catalog.works.filter(work => work.route === 'opening');
    const branches = catalog.works.filter(work => work.route === 'branch');
    const chronology = (a, b) => a.chronologyOrder - b.chronologyOrder;
    const current = opening.filter(work => !finished(work.id) && ready(work)).sort(chronology);
    books('Continue', current);
    books('Available side stories', branches.filter(work => ready(work) && !finished(work.id)).sort(chronology));
    books('Opening route', opening.filter(work => !current.includes(work)).sort(chronology));
    books('Later side stories', branches.filter(work => !ready(work) && !finished(work.id)).sort(chronology));
    books('Finished side stories', branches.filter(work => finished(work.id)).sort(chronology));
  }
  const source = records.sources.get('black-librarium');
  const note = el('p', 'muted section-title');
  note.append(link('Black Librarium chart', source.url), ' · Full chart with later storyline names');
  content.append(note);
}

function updateProgress() {
  const listening = catalog.works.find(work => progress[work.id] === 'listening');
  const total = catalog.works.filter(work => finished(work.id)).length;
  get('progress').textContent = listening ? 'Listening to ' + listening.name : total + ' finished';
}

function render() {
  const [name, id] = location.hash.slice(1).split('/');
  const view = Object.hasOwn(views, name) ? name : 'timeline';
  const [title, intro] = views[view];
  const book = view === 'reading' ? records.works.get(id) : undefined;
  get('title').textContent = book?.recap ? book.name : title;
  get('intro').textContent = book?.recap ? records.series.get(book.series).name + ' · Book ' + book.number : intro;
  for (const item of document.querySelectorAll('[data-view]')) {
    if (item.dataset.view === view) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  map?.dispose();
  map = undefined;
  get('content').replaceChildren();
  updateProgress();
  if (view === 'timeline') timeline(id);
  else if (view === 'map') galacticMap(id);
  else if (view === 'reading') reading(id);
  else profiles(view, id);
}

try {
  const response = await fetch('data/catalog.json');
  if (!response.ok) throw new Error('Catalog request failed.');
  catalog = await response.json();
  records = Object.fromEntries(Object.entries(catalog).filter(([, value]) => Array.isArray(value)).map(([key, value]) =>
    [key, new Map(value.map(item => [item.id, item]))]));
  let stored;
  try { stored = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  progress = { ...catalog.progress };
  for (const [id, value] of Object.entries(stored ?? {})) {
    if (records.works.has(id) && options.some(([status]) => status === value)) progress[id] = value;
  }
  get('content').hidden = false;
  render();
  get('loading').hidden = true;
  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    get('workspace').focus();
  });
  window.addEventListener('hashchange', event => {
    const from = new URL(event.oldURL).hash.split('/')[0];
    const to = new URL(event.newURL).hash.split('/')[0];
    render();
    if (from !== to || to === '#reading') window.scrollTo(0, 0);
  });
  get('spoilers').addEventListener('change', render);
} catch (error) {
  get('loading').textContent = 'The atlas could not load. Refresh to try again.';
  console.error(error);
}
