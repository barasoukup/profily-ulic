// Australia's part of the app, loaded by late.js (Bára 17. 12. 2026: so far Melbourne): the state AU and its sources put into the
// registries the rest of the app reads (countries/index.js, towns/index.js, profile.js), as oceania.js does New Zealand's. Importing
// it is enough for a script in Node; the borders come by takeRegion (or city.js addStates, loadTowns).
import AU from "./countries/AU.js";
import * as australia from "./towns/australia.js";
import { addCountries } from "./countries/index.js";
import { addTowns } from "./towns/index.js";
import { addArt } from "./profile.js";
import { addStates, loadTowns } from "./city.js";

addCountries({ AU });
addTowns({ australia });
addArt(AU.art);
export function takeRegion(states, ...towns) {
  addStates(states);
  for (const t of towns) loadTowns(t);
}
