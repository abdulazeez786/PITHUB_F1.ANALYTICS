// ============================================================
// api.js
// Shared live-data layer. Every function here hits the Jolpica
// F1 API (free, no key required) directly — nothing is cached
// to disk and no season number is ever hardcoded, so the app
// automatically rolls over to the next season on its own.
// ============================================================

const PitHubAPI = (() => {
  const BASE = 'https://api.jolpi.ca/ergast/f1';

  // Always resolve the season via the "current" keyword instead
  // of a fixed year, so the app never needs a code change.
  const SEASON = 'current';

  // Approximate 2025/26-era team colors, used for chips/bars.
  // Falls back to a neutral grey for any constructor not listed.
  const TEAM_COLORS = {
    red_bull: '#3671C6',
    ferrari: '#E8002D',
    mercedes: '#27F4D2',
    mclaren: '#FF8000',
    aston_martin: '#229971',
    alpine: '#FF87BC',
    williams: '#64C4FF',
    rb: '#6692FF',
    racing_bulls: '#6692FF',
    sauber: '#52E252',
    kick_sauber: '#52E252',
    haas: '#B6BABD',
  };

  // Real FIA points table for a standard Grand Prix (top 10).
  const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

  async function fetchJson(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`API request failed: ${res.status}`);
    return res.json();
  }

  // Short, original abbreviations for team badges — not the real team
  // logos (those are trademarked), just a colored badge + initials.
  const TEAM_ABBR = {
    red_bull: 'RBR',
    ferrari: 'FER',
    mercedes: 'MER',
    mclaren: 'MCL',
    aston_martin: 'AMR',
    alpine: 'ALP',
    williams: 'WIL',
    rb: 'VRB',
    racing_bulls: 'VRB',
    sauber: 'SAU',
    kick_sauber: 'SAU',
    haas: 'HAS',
  };

  function teamColor(constructorId) {
    return TEAM_COLORS[constructorId] || '#8D97A5';
  }

  function teamAbbr(constructorId, fallbackName) {
    if (TEAM_ABBR[constructorId]) return TEAM_ABBR[constructorId];
    return (fallbackName || constructorId || '???').slice(0, 3).toUpperCase();
  }

  // ---------------- Team badge ----------------
  // An original colored badge (not the real trademarked team logo).
  function teamBadgeHtml(constructorId, constructorName, size = 28) {
    const color = teamColor(constructorId);
    const abbr = teamAbbr(constructorId, constructorName);
    return `
      <span class="team-badge" style="--badge-size:${size}px;--team-color:${color}">${abbr}</span>`;
  }

  // ---------------- Deterministic driver identicon ----------------
  // A unique abstract geometric pattern per driver, generated from their
  // driverId — gives every racer a distinct visual "face card" without
  // depicting any real person. Automatically replaced by a real photo if
  // one is supplied at assets/drivers/<driverId>.jpg.
  function hashSeed(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = (h << 5) - h + str.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  function identiconSvg(driverId, color, size = 64) {
    const seed = hashSeed(driverId || 'driver');
    const cols = 5;
    const rows = 5;
    const cell = size / cols;
    let rects = '';
    // Mirror left half onto right half for a symmetric badge-like pattern.
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < Math.ceil(cols / 2); x++) {
        const bit = (seed >> (y * 3 + x)) & 1;
        if (!bit) continue;
        const mirroredX = cols - 1 - x;
        rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" />`;
        if (mirroredX !== x) {
          rects += `<rect x="${mirroredX * cell}" y="${y * cell}" width="${cell}" height="${cell}" />`;
        }
      }
    }
    return `
      <svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" fill="${color}">
        <rect x="0" y="0" width="${size}" height="${size}" fill="none" />
        ${rects}
      </svg>`;
  }

  function driverPhotoHtml(driver, color, size = 40) {
    return photoCardHtml(driver.driverId, `${driver.givenName} ${driver.familyName}`, color, size);
  }

  // Generic version: works for any driver id + display name, so the same
  // photo-slot system covers both the live current grid and the
  // historical Drivers Arena dataset.
  function photoCardHtml(id, displayName, color, size = 40) {
    const src = `assets/drivers/${id}.jpg`;
    return `
      <span class="driver-photo" style="--photo-size:${size}px;--team-color:${color}">
        <img src="${src}" alt="${displayName}"
             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
        <span class="driver-photo-fallback" style="display:none">${identiconSvg(id, color, size)}</span>
      </span>`;
  }

  // ---------------- Race session labels ----------------
  // Ordered list of every session key Jolpica may return for a round.
  // Not every race has every session (sprint weekends differ), so callers
  // should only render the ones actually present on that race object.
  const SESSION_KEYS = [
    { key: 'FirstPractice', label: 'Practice 1' },
    { key: 'SecondPractice', label: 'Practice 2' },
    { key: 'ThirdPractice', label: 'Practice 3' },
    { key: 'SprintQualifying', label: 'Sprint Qualifying' },
    { key: 'Sprint', label: 'Sprint' },
    { key: 'Qualifying', label: 'Qualifying' },
  ];


  // ---------------- Standings ----------------
  async function getDriverStandings() {
    const data = await fetchJson(`${BASE}/${SEASON}/driverStandings.json`);
    const list = data.MRData.StandingsTable.StandingsLists;
    return list.length ? list[0].DriverStandings : [];
  }

  async function getConstructorStandings() {
    const data = await fetchJson(`${BASE}/${SEASON}/constructorStandings.json`);
    const list = data.MRData.StandingsTable.StandingsLists;
    return list.length ? list[0].ConstructorStandings : [];
  }

  // ---------------- Podium counts ----------------
  // The standings endpoint only gives wins/points, not podiums — so this
  // fetches every completed race's top-3 for the season and tallies them.
  // Fetched in small concurrent batches (not all at once) because Jolpica
  // rate-limits bursts of parallel requests; firing them all at once was
  // silently failing every request, which is why podiums showed 0 for
  // every driver. Cached per session once it succeeds.
  let podiumCountsCache = null;
  let podiumCountsCacheTime = 0;
  const PODIUM_CACHE_TTL_MS = 5 * 60 * 1000; // 5 min — keeps data fresh through a live session

  async function fetchWithRetry(url, attempts = 2) {
    for (let i = 0; i < attempts; i++) {
      try {
        const res = await fetch(url);
        if (res.ok) return res.json();
      } catch (e) { /* retry */ }
      await new Promise((r) => setTimeout(r, 250 * (i + 1)));
    }
    return null;
  }

  async function getSeasonPodiumCounts(forceRefresh = false) {
    const fresh = podiumCountsCache && (Date.now() - podiumCountsCacheTime) < PODIUM_CACHE_TTL_MS;
    if (fresh && !forceRefresh) return podiumCountsCache;

    const races = await getSeasonRaces();
    const completed = races.filter((r) => raceStatus(r) === 'completed');
    if (!completed.length) {
      podiumCountsCache = {};
      podiumCountsCacheTime = Date.now();
      return podiumCountsCache;
    }

    // Small concurrent batches instead of one giant Promise.all burst.
    const BATCH_SIZE = 4;
    const responses = [];
    for (let i = 0; i < completed.length; i += BATCH_SIZE) {
      const batch = completed.slice(i, i + BATCH_SIZE);
      const batchResults = await Promise.all(
        batch.map((r) => fetchWithRetry(`${BASE}/${SEASON}/${r.round}/results.json?limit=3`))
      );
      responses.push(...batchResults);
      if (i + BATCH_SIZE < completed.length) await new Promise((r) => setTimeout(r, 200));
    }

    const succeeded = responses.filter(Boolean).length;
    if (succeeded === 0) {
      // Every request failed (e.g. network/rate-limit issue) — don't cache
      // a false "everyone has 0 podiums" result. Let the caller know.
      throw new Error('Could not fetch podium data — all requests failed.');
    }

    const counts = {};
    responses.forEach((data) => {
      const race = data?.MRData?.RaceTable?.Races?.[0];
      if (!race) return;
      (race.Results || []).slice(0, 3).forEach((res) => {
        const id = res.Driver.driverId;
        counts[id] = (counts[id] || 0) + 1;
      });
    });

    podiumCountsCache = counts;
    podiumCountsCacheTime = Date.now();
    return counts;
  }

  // ---------------- Calendar ----------------
  async function getSeasonRaces() {
    const data = await fetchJson(`${BASE}/${SEASON}.json`);
    return data.MRData.RaceTable.Races;
  }

  // ---------------- Drivers (grid list) ----------------
  async function getCurrentDrivers() {
    const data = await fetchJson(`${BASE}/${SEASON}/drivers.json`);
    return data.MRData.DriverTable.Drivers;
  }

  // ---------------- Last race result + pole/winner ----------------
  async function getLastRaceResults() {
    const data = await fetchJson(`${BASE}/${SEASON}/last/results.json`);
    const races = data.MRData.RaceTable.Races;
    return races.length ? races[0] : null;
  }

  async function getLastRaceQualifying() {
    const data = await fetchJson(`${BASE}/${SEASON}/last/qualifying.json`);
    const races = data.MRData.RaceTable.Races;
    return races.length ? races[0] : null;
  }

  // ---------------- Helpers ----------------
  function nextRace(races) {
    const now = new Date();
    return races.find((r) => new Date(`${r.date}T${r.time || '00:00:00Z'}`) > now) || null;
  }

  // Race weekend status: 'upcoming' | 'live' | 'completed'. "Live" spans
  // from the first known session of the weekend through ~3hrs after the
  // race start (long enough to cover the race + slight overrun).
  function raceStatus(race) {
    const now = new Date();
    const raceStart = new Date(`${race.date}T${race.time || '00:00:00Z'}`);
    const raceEnd = new Date(raceStart.getTime() + 3 * 60 * 60 * 1000);

    const sessionDates = SESSION_KEYS.map(({ key }) => race[key])
      .filter(Boolean)
      .map((s) => new Date(`${s.date}T${s.time || '00:00:00Z'}`));
    const weekendStart = sessionDates.length ? new Date(Math.min(...sessionDates)) : raceStart;

    if (now < weekendStart) return 'upcoming';
    if (now >= weekendStart && now <= raceEnd) return 'live';
    return 'completed';
  }

  function lastCompletedRound(races) {
    const now = new Date();
    const completed = races.filter((r) => raceStatus(r) === 'completed');
    return completed.length ? completed[completed.length - 1] : null;
  }

  function seasonYear() {
    return new Date().getFullYear();
  }

  // ---------------- Pit stops ----------------
  async function getPitStops(round) {
    // Retries on failure — pit stops was failing outright on transient
    // rate-limit responses (the app fires many parallel requests at page
    // load), while other endpoints like podium counts already had retry
    // logic. This brings it in line with that same resilience pattern.
    const data = await fetchWithRetry(`${BASE}/${SEASON}/${round}/pitstops.json?limit=100`, 3);
    if (!data) throw new Error('Could not fetch pit stop data after retries.');
    const races = data.MRData.RaceTable.Races;
    return races.length ? races[0].PitStops : [];
  }

  // ---------------- Lap-by-lap positions (for Race Replay) ----------------
  async function getRaceLaps(round) {
    // Jolpica paginates laps at 30/request; pull enough pages to cover a
    // full race (rarely exceeds ~90 laps for any circuit).
    let laps = [];
    let offset = 0;
    const limit = 30;
    for (let i = 0; i < 4; i++) {
      const data = await fetchJson(`${BASE}/${SEASON}/${round}/laps.json?limit=${limit}&offset=${offset}`);
      const race = data.MRData.RaceTable.Races[0];
      if (!race || !race.Laps || !race.Laps.length) break;
      laps = laps.concat(race.Laps);
      offset += limit;
      if (race.Laps.length < limit) break;
    }
    return laps;
  }

  // ---------------- Qualifying (any round) ----------------
  async function getQualifying(round) {
    const data = await fetchJson(`${BASE}/${SEASON}/${round}/qualifying.json`);
    const races = data.MRData.RaceTable.Races;
    return races.length ? races[0] : null;
  }

  // ---------------- All-time career stats (bundled dataset lookup) ----------------
  // Cross-references a live driver against the bundled all-time drivers
  // dataset (assets/drivers-data.json) so current-grid drivers can show
  // real career totals (starts, wins, podiums, poles, win %), not just
  // this-season numbers. Matched by normalized full name.
  let _allTimeDriversCache = null;
  async function getAllTimeDriversDataset() {
    if (_allTimeDriversCache) return _allTimeDriversCache;
    const res = await fetch('assets/drivers-data.json');
    _allTimeDriversCache = await res.json();
    return _allTimeDriversCache;
  }

  function normalizeName(name) {
    return (name || '').toLowerCase().replace(/[^a-z\s]/g, '').trim();
  }

  async function findAllTimeStats(fullName) {
    const dataset = await getAllTimeDriversDataset();
    const target = normalizeName(fullName);
    return dataset.find((d) => normalizeName(d.name) === target) || null;
  }

  return {
    BASE,
    SEASON,
    teamColor,
    teamAbbr,
    teamBadgeHtml,
    driverPhotoHtml,
    photoCardHtml,
    identiconSvg,
    SESSION_KEYS,
    POINTS_TABLE,
    getDriverStandings,
    getConstructorStandings,
    getSeasonPodiumCounts,
    getSeasonRaces,
    getCurrentDrivers,
    getLastRaceResults,
    getLastRaceQualifying,
    getPitStops,
    getRaceLaps,
    getQualifying,
    getAllTimeDriversDataset,
    findAllTimeStats,
    raceStatus,
    lastCompletedRound,
    nextRace,
    seasonYear,
  };
})();
