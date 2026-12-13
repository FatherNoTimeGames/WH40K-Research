# Project status

**Milestone** Editable galactic schematic and reading guide

**Phase** Initial atlas and Heresy audiobook setup

- **Confirmed.** Build the schematic from editable research records. Use Black Librarium’s *Spoiler-Free Reading Order* v3.0 as the Heresy route guide. Prefer in-universe chronology between eligible works and allow detours by character or Legion.
- **Confirmed.** Answers draw on books the reader has explicitly finished. Future recommendations can name billed factions and cast as metadata. The site gates its default lore by finished works.
- **Confirmed reading checkpoint.** Finished *Horus Rising* and *False Gods*. *Galaxy in Flames* is in progress with about 30 minutes left. This is the repo baseline. The browser can store newer local progress.
- **Confirmed.** The *Horus Rising* recap has ten book-specific character entries. The Characters index gives general summaries and Legion affiliations, and links to dedicated character subpages with histories and sourced quotes. The same individual portrait appears in both views.
- **Provisional.** Galaxy, planet and site positions are schematic. The first timeline is a small sample from the two completed books. Early branch metadata covers the first five novels and three short-story paths verified on the chart.
- **Open.** The proposed five-event Isstvan sequence is awaiting a scope decision. No dated Isstvan event records have been added. Verify Davin’s detailed geography and novel chapter locators.
- **Deferred.** Full reading paths beyond the opening branches, complete Legion rosters, full map coverage, and later eras.
- **Known limitations.** Progress overrides are local to a browser. Published editions can place the same short story in multiple collections. The placement and audio edition should be checked before adding each new story.
- **Next task.** After the reader finishes *Galaxy in Flames*, update the baseline and verify the next batch of chart edges and citations.

## Consistency audit

The foundation commit carries a `Research-Audit` trailer. Check the audit distance at each commit and run a full audit every 20 commits or at a major milestone.

```sh
audit_commit=$(git log -1 --format=%H --grep='^Research-Audit: ')
git rev-list --count "${audit_commit}..HEAD"
```
