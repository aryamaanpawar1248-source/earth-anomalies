# Earth Anomalies

An evidence-led atlas of unusual places, landforms, structures and satellite-image finds.

## Live site
https://earth-anomalies.vercel.app/

## Current prototype
- Interactive Leaflet map with OpenStreetMap tiles
- Search by name, country, category, evidence status and coordinates
- Country and evidence-status filters
- Six discovery categories
- One-click Google Earth location links
- Source links on researched records
- Community-submitted leads are visibly labelled as unverified
- 18 starter records, including six dark-history and abandoned-place entries

## Data and research policy
r/GoogleEarthFinds is a useful discovery-lead source. Its posts and comments are not treated as proof. Each lead must be checked against independent sources before its description or interpretation is presented as established fact. Reddit-derived leads retain a link to the originating post.

Evidence labels distinguish documented sites, accepted natural explanations, disputed interpretations, imagery uncertainty and unverified community leads. Satellite imagery is not live, may combine different capture dates, and can contain stitching or perspective artefacts.

## Dark-history additions\n- Pripyat — International Atomic Energy Agency\n- Centralia Mine Fire — Pennsylvania Department of Environmental Protection\n- Poveglia Island — Visit Venice (including clarification of modern folklore)\n- Island of the Dolls — UNESCO context for Xochimilco\n- Kolmanskop — Visit Namibia\n- Oradour-sur-Glane — United States Holocaust Memorial Museum\n\n## Current source examples
- Blythe Intaglios — US Bureau of Land Management: https://www.blm.gov/visit/blythe-intaglios
- Mount Mabu — NASA Earth Observatory: https://science.nasa.gov/earth/earth-observatory/mount-mabu-mozambique-36501/
- Hickman Crater — Impact Earth database: https://impact.uwo.ca/impact-craters/map/?crater_id=203
- New Britain circular lake — community lead from r/GoogleEarthFinds: https://www.reddit.com/r/GoogleEarthFinds/comments/1ybshjl/found_this_little_crater_lake_in_the_middle_of/

## Run locally
Open `index.html` in a modern browser. An internet connection is required for Leaflet and map tiles.

## Publishing
The repository is connected to Vercel. Commits to the default branch trigger production deployments automatically.

## Roadmap
- Systematically review subreddit posts and comments for candidate finds
- Verify coordinates, imagery dates and interpretations
- Add individual detail pages, images and historical imagery notes
- Expand source citations and confidence notes
- Add community submission and moderation workflows


## Investigation lenses
The homepage now has a second, independent filter row:
- **Dark history** — places tied to documented disasters, displacement or violent history.
- **Unsettling locations** — places whose appearance, atmosphere or associated folklore attracts attention; folklore is not presented as proof.
- **Unexplained claims** — disputed or unresolved interpretations that require further verification.
- **Restricted locations** — hazardous, exclusion-zone or controlled-access sites; inclusion is not an invitation to visit.

Lenses are editorial groupings and do not replace the primary category or evidence-status label. Current assignments are conservative and limited to records with a clear fit.
