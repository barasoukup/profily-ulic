// What the width rules of every state share (rules.js and the states' modules in countries/): the classes of
// streets and the number of a width. No import of city.js (city.js imports the states).
import { num } from "./i18n.js";

// A width in the rules' warnings: metres, or what draw/svg.js sets (feet when the profile shows feet, Fable's review of
// 2. 12. 2026), as this module may not import city.js.
let widthText = (v) => `${num(v)} m`;
export const fmt = (v) => widthText(v);
export const setWidthText = (f) => { widthText = f; };
// A lane only for turning: its arrows have no "through" (Fable 2. 12. 2026: Colombo Street's "left;through" lanes were
// judged as turning lanes). The norms of a turning lane are for these only.
export const turnOnly = (s) => !!s?.turn && !String(s.turn).split(";").some((v) => v === "through" || v === "none" || v === "");

// A driving lane by the class of the street (Prague: TSK's class, derive.js classGroup, as the functional group of
// ČSN 73 6110; Bára 10. 11. 2026). ČSN 73 6110 (after ČVUT FD): group A 3.50 m, B 3.00–3.25 m, C 2.75–3.00 m;
// Manuál C.2: a basic lane 3.00 m in important streets, 2 × 2.75 m (2 × 2.50 m at low volumes) in calm streets.
// Zákon 13/1997 Sb. § 6 and its decree: MK I is a rapid or a collector road (A or B), MK II a collector or service
// road; TSK does not say which, so MK I and II take group B and only motorways group A.
export const GROUP = { motorway: "A", local1: "B", local2: "B", road1: "B", road2: "B", local3: "C", road3: "C", local4: "D" };
