# PitHub 🏁

A live Formula 1 hub — championship standings, race calendar, driver
comparisons, a paddock quiz, and a championship predictor, all powered by
**live data** from the free [Jolpica F1 API](https://jolpi.ca) (no API key
required).

## Why it's always current

Nothing in this app is hardcoded to a season. Every request uses the API's
`current` keyword (see `js/api.js`), so when a new F1 season starts, PitHub
automatically shows the new calendar, grid, and standings — no code change,
no redeploy needed. Every page fetches fresh on load; nothing is cached to
disk, so points/pole/winner data is never stale.

## Features

| # | Feature | File(s) |
|---|---|---|
| 01 | Live championship standings (drivers + constructors), with team badges | `js/standings.js` |
| 02 | Auto-updating race calendar with a "Next Up" badge | `js/calendar.js` |
| 03 | Circuit detail modal: real track shape, Google Maps link, full session timing (Practice → Qualifying → Race) in your local time | `js/race-detail.js` |
| 04 | Head-to-head driver comparison (current grid) | `js/compare.js` |
| 05 | Drivers Arena — every driver in F1 history, from a bundled dataset, searchable/filterable | `js/drivers-arena.js` |
| 06 | Paddock quiz generated from the live grid | `js/quiz.js` |
| 07 | Championship predictor (real FIA points rules) | `js/predictor.js` |
| — | Home hero: countdown to next race, live top-5 ticker, last race facts (winner / pole / fastest lap) | `js/main.js` |

## About photos, logos, and circuit diagrams

A few deliberate choices worth knowing about if you extend this:

- **Driver photos**: no real photos are bundled (they're copyrighted images
  of public figures). Every driver — in Standings and the Drivers Arena —
  shows a generated "identicon" avatar by default, and automatically
  switches to a real photo the moment you add one to
  `assets/drivers/<id>.jpg`. See `assets/drivers/README.md`.
- **Team badges**: not the real trademarked team logos — just an original
  colored badge using each team's real color + abbreviation.
- **Circuit shapes**: real track outlines, bundled in `assets/circuits/`,
  sourced from the MIT-licensed [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits)
  dataset (built from OpenStreetMap geometry — not F1's official artwork).
  See `assets/circuits/ATTRIBUTION.md`. Circuits not in that 40-track
  dataset fall back to a generic decorative track icon.

## Project structure

```
pithub/
  index.html          # all sections/views in one page (hash-routed nav)
  css/style.css        # design system + all styling
  js/
    api.js             # shared live-data layer (Jolpica fetch wrappers)
    main.js             # nav routing + home hero (countdown/ticker/facts)
    standings.js
    calendar.js
    compare.js
    quiz.js
    predictor.js
  README.md
```

## Running it locally

No build step, no dependencies — it's plain HTML/CSS/JS. Just serve the
folder over HTTP (fetch calls need http/https, not `file://`):

```bash
cd pithub
python3 -m http.server 8080
# then open http://localhost:8080
```

Or open the folder with the VS Code "Live Server" extension.

## Data source & attribution

All data comes from the free, keyless [Jolpica F1 API](https://jolpi.ca),
the community-maintained successor to the Ergast API. It's rate-limited but
public — fine for personal/portfolio use. PitHub is a fan project and is not
affiliated with Formula 1®.

## Ideas to extend it

- Add sprint-race points to the predictor for weekends with a sprint
- Add career-long stats to Compare (currently shows current-season only)
- Push notifications / a browser notification when the countdown hits zero
- A dark/light theme toggle
- Persist quiz high scores in `localStorage`

## Pushing to GitHub

```bash
cd pithub
git init
git add .
git commit -m "Build PitHub: live F1 hub"
git branch -M main
git remote add origin https://github.com/<your-username>/pithub.git
git push -u origin main
```
