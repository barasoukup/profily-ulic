# Street Profiles

Street cross-sections in one click. Click a street on the map (or search an address) and the app builds its
profile from facade to facade out of open data: surface maps of cities and states, orthophotos and OpenStreetMap.
You can then edit the profile (existing state, proposal, comparison), export it as SVG, PNG or JSON and share it
by a link.

**Live at https://streetspace.eu/profiles/** · Czech: [README.cs.md](README.cs.md)

A link can point to one cut, for example
[Poděbradská, Prague](https://streetspace.eu/profiles/#cut=50.103357,14.517910,-99,22.0,22.0).

## Where it works

One page for all covered places; the place of the cut picks the data sources, the rules (norms, traffic law,
signs) and the illustrations.

- **Europe:** Czechia, Slovakia, Austria, Germany, Switzerland, Liechtenstein, Poland, the Netherlands, Belgium,
  Luxembourg, France, Monaco, Spain, Portugal, Italy, Malta, Cyprus, Slovenia, Estonia, Lithuania, Finland, Denmark.
- **Elsewhere:** Washington, New York, San Francisco, Boston, Toronto, New Zealand.

Each state's sources and rules are described in [docs/countries/](docs/countries/README.md).

## How a profile is made

1. The cut is laid across the street axis from OSM, away from junctions and crossings.
2. **Where a surface map exists** (a city's or state's technical map, vector or raster), the widths of roadway,
   sidewalks, greenery, tram tracks and parking are read from its lines and areas along the cut.
3. **Where none exists**, the edges are found on the orthophoto along the cut, and a small segmentation model
   running in the browser (`app/public/ai/street.onnx`, about 5 MB) tells roadway, sidewalk, greenery and parked cars apart.
4. OSM adds what the surfaces do not say: the kind of street, lanes and their directions, tram, cycle lanes,
   parking, trees, buildings and their floors. A lane count missing in OSM is estimated from the roadway's width.
5. What no data knows is filled in as an estimate (shoulders, legal parking) and marked so in the profile.

The rules in detail: [docs/profile-derivation.md](docs/profile-derivation.md) (Czech).

## Run it locally

You need Node.js 22 or newer and an internet connection.

```bash
node app/server.mjs
```

Then open http://localhost:5173. The local server caches the answers of the map services in `app/cache/`.
OSM comes from the same packed tiles the web uses (on Cloudflare R2), so nothing else has to be built first. To
work offline in Czechia, build the tiles yourself: [docs/osm.md](docs/osm.md). Optional static data (Prague open
data, Brno parking…) are listed in [app/README.md](app/README.md); without them the app estimates more.

Keys for the street panorama (Mapy.com) and a few orthophotos (Denmark, New Zealand) go into
`app/public/config.local.js`, which git ignores; without them those features stay off.

## Tests

```bash
npm install
npm test
```

runs the syntax and import checks, ESLint and the tests in `tests/` (no network, about a minute). The same runs
before every deploy. A change to how profiles are derived is measured on recorded samples:
[docs/measuring.md](docs/measuring.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md): how the code is organised, the rules every change follows, how to add a
text, a switch or a state, and how to measure a change.

## Repository

- `app/public/` – the app (no build step, plain ES modules); `app/public/countries/<ISO>.js` the rules of each state,
  `app/public/towns/` the data sources of cities and regions, `app/public/derive/` the derivation of the profile
- `app/server.mjs` – the local server
- `tests/` – tests, including architecture checks
- `tools/` – building data (OSM tiles, static data) and checks
- `evaluation/` – measurements, A/B tests and their reports
- `logging/` – the log of cuts (Cloudflare Worker and D1)
- `docs/` – documentation by topic, mostly in Czech ([docs/repo-structure.md](docs/repo-structure.md))

## Licence and sources

- Code: MIT, © 2026 Bara Soukup ([LICENSE](LICENSE)).
- Illustrations: © [Streetmix](https://github.com/streetmix/streetmix), CC BY-SA 4.0; the app's own illustrations
  (`app/public/prague/`, vehicles of cities…) MIT like the code.
- Data: © OpenStreetMap contributors (ODbL 1.0); surface maps, orthophotos and other data of cities and states
  under their own terms, read when a street is clicked.
- The app logs only the cuts made and the features used, without IP addresses or cookies
  ([logging/README.md](logging/README.md)).

Everything in detail: [LICENSES-AND-SOURCES.md](LICENSES-AND-SOURCES.md).
