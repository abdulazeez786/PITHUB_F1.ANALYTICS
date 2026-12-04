# Driver photos

The Driver Standings table shows a colored initials badge for each driver
by default — no real photos ship with this app, since they're copyrighted,
licensed images of public figures and can't be sourced or bundled here.

**To show real photos instead:** add an image file to this folder named
after the driver's Jolpica `driverId`, e.g.:

```
assets/drivers/max_verstappen.jpg
assets/drivers/norris.jpg
assets/drivers/leclerc.jpg
```

The Standings table will pick it up automatically the next time the page
loads — no code changes needed. If a file is missing for a given driver,
the initials badge is shown instead, so the table always looks complete
either way.

## Finding each driver's exact `driverId`

Open this URL in your browser (or your dev tools' Network tab while on the
Standings page):

```
https://api.jolpi.ca/ergast/f1/current/driverStandings.json
```

Each driver entry has a `"driverId"` field — use that exact string as your
filename (e.g. `driverId: "max_verstappen"` → `max_verstappen.jpg`).

## Where to source images you're allowed to use

- **Wikimedia Commons** (commons.wikimedia.org) has a number of
  freely-licensed F1 driver photos — check each image's specific license
  (many require attribution) before using it.
- Your own photos, or images you've separately licensed.

Recommended: square-ish images, at least 200×200px, cropped to the face —
they're displayed as circular badges.
