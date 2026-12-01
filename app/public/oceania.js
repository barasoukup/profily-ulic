// Oceania's part of the app, loaded by late.js (Bára 1. 12. 2026: New Zealand, as far from Europe as North America, so a visitor of
// Europe loads none of it): the state NZ and its sources put into the registries the rest of the app reads (countries/index.js,
// towns/index.js, profile.js). Importing it is enough for a script in Node; the borders come by takeRegion (or city.js addStates,
// loadTowns).
import NZ from "./countries/NZ.js";
import * as newzealand from "./towns/newzealand.js";
import { addCountries } from "./countries/index.js";
import { addTowns } from "./towns/index.js";
import { addArt } from "./profile.js";
import { addStates, loadTowns } from "./city.js";

addCountries({ NZ });
addTowns({ new_zealand: newzealand });
addArt(NZ.art);
export function takeRegion(states, ...towns) {
  addStates(states);
  for (const t of towns) loadTowns(t);
}
