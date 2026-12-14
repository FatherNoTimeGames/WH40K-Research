# Project status

**Milestone** Editable galactic schematic and reading guide

**Phase** Initial atlas and Heresy audiobook setup

- **Confirmed.** Build the schematic from editable research records. Use Black Librarium’s *Spoiler-Free Reading Order* v3.0 as the Heresy route guide. Prefer in-universe chronology between eligible works and allow detours by character or Legion.
- **Confirmed.** Answers draw on books the reader has explicitly finished. Future recommendations can name billed factions and cast as metadata. The site gates its default lore by finished works.
- **Confirmed reading checkpoint.** Finished *Horus Rising*, *False Gods*, and *Galaxy in Flames*. Listening to the opening of *The Flight of the Eisenstein*. This is the repo baseline. The browser can store newer local progress.
- **Confirmed.** The opening trilogy has chapter-cited recaps with book-specific blurbs and fifteen linked character profiles. The Characters index gives general summaries and Legion affiliations, and links to dedicated character subpages with histories and sourced quotes. The same individual portrait appears in both views.
- **Confirmed recap scope.** The Davin recap traces Horus’s grievances and choice. The Isstvan III recap opens with the Legion and Mournival allegiances, then follows the surface and fleet plot threads through the end of Book 3.
- **Confirmed.** The Allegiances tab tracks ten story moments, with the opening scene of *The Flight of the Eisenstein* available while listening. It shows Legion colours, changes of side, and confirmed deaths at the relevant moments. The atlas displays credited portraits and omits images recorded as AI-generated.
- **Provisional.** Galaxy, planet and site positions are schematic. The first timeline is a small sample from Books 1 and 2. Early branch metadata covers the first five novels and three short-story paths verified on the chart.
- **Open.** The proposed five-event Isstvan sequence is awaiting a scope decision. No dated Isstvan event records have been added. Verify Davin’s detailed geography and novel chapter locators.
- **Deferred.** Full reading paths beyond the opening branches, complete Legion rosters, full map coverage, and later eras.
- **Known limitations.** Progress overrides are local to a browser. Published editions can place the same short story in multiple collections. The placement and audio edition should be checked before adding each new story.
- **Next task.** After the reader confirms the next completed work, update the checkpoint and expand the next batch of book and character records.

## Consistency audit

The opening trilogy audit covers source and catalog links, both new recaps, all fifteen character profiles, the spoiler cutoff, map and timeline navigation, and reading progress. The audit commit carries a `Research-Audit` trailer. Check the audit distance at each commit and run a full audit every 20 commits or at a major milestone.

```sh
audit_commit=$(git log -1 --format=%H --grep='^Research-Audit: ')
git rev-list --count "${audit_commit}..HEAD"
```
