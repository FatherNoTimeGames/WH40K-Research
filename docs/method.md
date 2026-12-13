# Research method

Start with [project status](status.md), then update the relevant record in [the catalog](data/catalog.json). Use stable IDs and link related records by ID. The timeline, map, and profiles resolve those links from the same data.

## Sources

Cite a work and its chapter, section or page for the claim it supports. Record the material consulted, including official extract, publisher synopsis, campaign supplement, or fan reference. For conflicting accounts, preserve both claims, locators, and date labels. A fan reference can locate material and identify work awaiting verification.

Book recaps use the work’s `recap` and `characters` fields. The recap opens after the work is marked finished. Each work’s character entry gives that book’s blurb and citations.

Character profiles have a setting-focused summary, a role, Legion links when applicable, and one individual portrait. Add history and verified quotes with their own citations and `revealAfter` gates as the reading guide expands. The character index uses the general summary. The character subpage keeps history, quotations, and related records together.

The `artwork` register credits the artist or publisher and keeps a source link for published art. When using a generated depiction, label it as interpretive and store the web asset under `docs/assets/portraits/`. Artwork supports visual identification independently of the claims.

## Chronology and spoilers

Each event has an era, campaign, place, short summary and significance, and linked characters and Legions. Store the supported relative order in `order`, separate from the date label and its certainty. Date labels can be exact, approximate, relative, disputed, or unknown. Where ordering remains uncertain, retain the uncertainty in the label and document the placement in its citations. Start with event, profile and place records in the reader’s completed works. When a record contains future context, set `revealAfter` to the relevant work. If details unfold across several works, add separately gated records or claims. Apply the gate to a linked source when its title or landing page reveals later story details.

[Reading and publication order](reading.md) are maintained separately from the event chronology. On resuming research, use the reading checkpoint in the status page. If a question needs information beyond it, ask for the last completed work or use the reader’s stated cutoff.

## Map edits

- A system's `pin` is an editable point in a normalized 1000 × 620 galaxy view, with the origin at the upper left. Cite the spatial evidence and record its precision. The initial layout draws on the Sol System context from Warhammer Community and the Isstvan regional description in *The Horus Heresy Book Four: Conquest*, p. 49. Davin’s system reference is provisional.
- A planet's `pin` is an offset from its system. For a moon or site, use a parent place and an optional offset from that place. Store a place with no supported plot position as `null`. It stays in search and can carry events. The galaxy artwork is drawn locally. It gives the catalog visual context and its lines have no lore meaning.
- Store sector or Segmentum membership as sourced research when supported. A schematic pin does not establish jurisdiction, scale, travel time, or exact galactic location.

Run `node scripts/validate.mjs`, check links and affected views, and verify the pushed revision. Record milestone audits with a `Research-Audit` commit trailer.
