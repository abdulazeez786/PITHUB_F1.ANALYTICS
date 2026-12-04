// ============================================================
// main.js — App shell: navigation, home section, boot sequence
// ============================================================

// ---------------- Navigation ----------------
function initNav() {
  const views = document.querySelectorAll('.view');
  const navToggle = document.getElementById('navToggle');
  const nav = document.getElementById('mainNav');

  function showView(id) {
    views.forEach(v => v.classList.toggle('is-active', v.id === id));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.toggle('is-active', l.dataset.nav === id));
    nav.classList.remove('is-open');
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    // Lazy-init the map only once it's actually visible (Leaflet needs
    // a visible container to size itself correctly).
    if (id === 'map') initWorldMap();
  }

  function route() {
    const id = (location.hash || '#home').slice(1);
    const valid = document.getElementById(id) ? id : 'home';
    showView(valid);
  }

  window.addEventListener('hashchange', route);
  navToggle.addEventListener('click', () => nav.classList.toggle('is-open'));
  document.querySelectorAll('[data-nav-link]').forEach(el => {
    el.addEventListener('click', e => { e.preventDefault(); location.hash = `#${el.dataset.navLink}`; });
  });
  route();
}

// ---------------- Season pill ----------------
function initSeasonPill() {
  document.getElementById('liveSeasonLabel').textContent = `${PitHubAPI.seasonYear()} Season · Live`;
}

// ---------------- Countdown ----------------
let countdownTimer = null;
function startCountdown(targetDate) {
  const els = {
    d: document.getElementById('cdDays'), h: document.getElementById('cdHours'),
    m: document.getElementById('cdMins'), s: document.getElementById('cdSecs'),
  };
  function tick() {
    const diff = targetDate - new Date();
    if (diff <= 0) {
      Object.values(els).forEach(e => e.textContent = '00');
      clearInterval(countdownTimer); return;
    }
    const totalSecs = Math.floor(diff / 1000);
    els.d.textContent = String(Math.floor(totalSecs / 86400)).padStart(2, '0');
    els.h.textContent = String(Math.floor((totalSecs % 86400) / 3600)).padStart(2, '0');
    els.m.textContent = String(Math.floor((totalSecs % 3600) / 60)).padStart(2, '0');
    els.s.textContent = String(totalSecs % 60).padStart(2, '0');
  }
  tick(); clearInterval(countdownTimer); countdownTimer = setInterval(tick, 1000);
}

// ---------------- Home: next race ----------------
async function loadNextRace() {
  try {
    const races = await PitHubAPI.getSeasonRaces();
    const upcoming = PitHubAPI.nextRace(races);
    if (!upcoming) {
      document.getElementById('nextRaceName').textContent = 'Season complete';
      document.getElementById('nextRaceCircuit').textContent = 'See you next year 🏁';
      return;
    }
    document.getElementById('nextRaceName').textContent = upcoming.raceName;
    document.getElementById('nextRaceCircuit').textContent =
      `${upcoming.Circuit.circuitName} · ${upcoming.Circuit.Location.locality}, ${upcoming.Circuit.Location.country}`;
    startCountdown(new Date(`${upcoming.date}T${upcoming.time || '00:00:00Z'}`));
  } catch (err) {
    document.getElementById('nextRaceName').textContent = 'Unable to load';
    console.error(err);
  }
}

// ---------------- Home: ticker ----------------
async function loadHomeTicker() {
  const el = document.getElementById('homeTicker');
  try {
    const standings = await PitHubAPI.getDriverStandings();
    el.innerHTML = standings.slice(0, 5).map(d => {
      const constructorId = d.Constructors[0]?.constructorId;
      const color = PitHubAPI.teamColor(constructorId);
      const code = d.Driver.code || d.Driver.familyName.slice(0, 3).toUpperCase();
      return `
        <div class="ticker-item" style="--team-color:${color}">
          <span class="ticker-pos">P${d.position}</span>
          <span class="ticker-code">${code}</span>
          <span class="ticker-pts">${d.points} PTS</span>
        </div>`;
    }).join('');
  } catch (err) {
    el.innerHTML = '<p class="loading-text">Could not load standings.</p>';
  }
}

// ---------------- Home: last race ----------------
async function loadLastRaceFacts() {
  const grid = document.getElementById('lastRaceGrid');
  try {
    const [resultRace, qualiRace] = await Promise.all([
      PitHubAPI.getLastRaceResults(),
      PitHubAPI.getLastRaceQualifying(),
    ]);
    const winner = resultRace?.Results?.[0];
    const pole = qualiRace?.QualifyingResults?.[0];
    const fastestLapEntry = resultRace?.Results?.find(r => r.FastestLap && r.FastestLap.rank === '1');

    const cards = [
      { label: 'Race Winner', value: winner ? `${winner.Driver.givenName} ${winner.Driver.familyName}` : '—', sub: winner?.Constructor.name || resultRace?.raceName || '', cls: '' },
      { label: 'Pole Position', value: pole ? `${pole.Driver.givenName} ${pole.Driver.familyName}` : '—', sub: pole ? (pole.Q3 || pole.Q2 || pole.Q1 || '') : '', cls: 'is-purple' },
      { label: 'Fastest Lap', value: fastestLapEntry ? `${fastestLapEntry.Driver.givenName} ${fastestLapEntry.Driver.familyName}` : '—', sub: fastestLapEntry?.FastestLap.Time.time || '', cls: 'is-green' },
      { label: 'Race', value: resultRace ? resultRace.raceName : '—', sub: resultRace?.Circuit.circuitName || '', cls: '' },
    ];
    grid.innerHTML = cards.map(c => `
      <div class="fact-card ${c.cls}">
        <p class="fact-label">${c.label}</p>
        <p class="fact-value">${c.value}</p>
        <p class="fact-sub">${c.sub}</p>
      </div>`).join('');
  } catch (err) {
    grid.innerHTML = '<p class="loading-text">Could not load last race result.</p>';
    console.error(err);
  }
}

// ---------------- Live data sync (Fix: points update lag) ----------------
// Everything already fetches fresh on load (no caching layer at all), but
// the *source* API itself can lag 30-90 min after a race while it
// finalizes official results — that's outside this app's control. This
// gives the person an explicit "last synced" timestamp plus a one-click
// way to force a fresh pull without a full page reload.
function initSyncControls() {
  const btn = document.getElementById('refreshStandingsBtn');
  const label = document.getElementById('lastSyncedLabel');
  if (!btn) return;

  function markSynced() {
    label.textContent = `Synced ${new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
  }

  async function fullRefresh() {
    btn.disabled = true;
    label.textContent = 'Syncing…';
    await Promise.allSettled([
      loadHomeTicker(),
      loadLastRaceFacts(),
      loadDriverStandingsTable(),
      loadConstructorStandingsTable(),
      PitHubAPI.getSeasonPodiumCounts(true), // force-refresh, bypasses the 5-min cache
      loadChampionshipGauge(),
      typeof loadNews === 'function' ? loadNews() : Promise.resolve(),
      typeof loadRaceCalendar === 'function' ? loadRaceCalendar() : Promise.resolve(),
    ]);
    markSynced();
    btn.disabled = false;
  }

  btn.addEventListener('click', fullRefresh);
  markSynced();

  // This is a live-data app — standings, results, and news genuinely
  // change throughout a race weekend. Rather than only updating on a
  // manual click, quietly re-sync every 3 minutes while the tab is open
  // and visible, so the numbers on screen don't go stale during a session.
  setInterval(() => {
    if (document.visibilityState === 'visible') fullRefresh();
  }, 3 * 60 * 1000);
}

// ---------------- Boot ----------------
document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initSeasonPill();
  initTopTicker();
  initTheme();
  initSearch();
  initFavorites();
  initNotifications();

  // Home
  loadNextRace();
  loadHomeTicker();
  loadLastRaceFacts();
  initSyncControls();

  // All feature sections. The heaviest ones (each firing 20-50+ parallel
  // requests: season chart, teammate battle, circuit records) are staggered
  // slightly so they don't all burst-fire in the same instant and collide
  // with Jolpica's rate limiting — that collision is what was causing
  // features like Pit Stops to intermittently fail to load.
  initDriverDetailModal();
  initStandings();
  initQualifyingTab();
  initDriversArena();
  initCalendar();
  initNews();
  initWatchLive();
  initCompare();
  initH2HCareer();
  initFantasy();
  initStrategySimulator();
  initRadioQuotes();
  initDriverNumbers();
  initConstructorPredictor();
  initChampionshipGauge();
  initWeatherWidget();

  setTimeout(initStandingsChart, 200);
  setTimeout(initPitStops, 500);
  setTimeout(initTeammate, 900);
  setTimeout(initCircuitRecords, 1500);
  setTimeout(initReplay, 2200);
  setTimeout(initOvertakes, 2800);
  initOnThisDay();
  initExportPdf();
  initPWA();
  initGame();
  initQuiz();
  initPredictor();
});
