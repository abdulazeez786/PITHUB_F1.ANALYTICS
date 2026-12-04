// ============================================================
// top-ticker.js — Compact Live Info Strip (header)
// Fills the space between the logo and the icon controls with a
// quick-glance summary: championship leader, next race countdown,
// last race winner. Reuses data already fetched elsewhere — no
// extra API calls of its own.
// ============================================================

function initTopTicker() {
  loadTopTicker();
}

async function loadTopTicker() {
  const el = document.getElementById('topTicker');
  if (!el) return;

  try {
    const [standings, races, lastRace] = await Promise.all([
      PitHubAPI.getDriverStandings(),
      PitHubAPI.getSeasonRaces(),
      PitHubAPI.getLastRaceResults(),
    ]);

    const leader = standings[0];
    const upcoming = PitHubAPI.nextRace(races);
    const winner = lastRace?.Results?.[0];

    const parts = [];

    if (leader) {
      parts.push(`🏆 P1: <strong>${leader.Driver.familyName}</strong> (${leader.points} pts)`);
    }
    if (upcoming) {
      const diffDays = Math.ceil((new Date(`${upcoming.date}T${upcoming.time || '00:00:00Z'}`) - new Date()) / 86400000);
      const when = diffDays > 0 ? `in ${diffDays}d` : diffDays === 0 ? 'today' : 'now';
      parts.push(`🏁 Next: <strong>${upcoming.raceName.replace(' Grand Prix', ' GP')}</strong> ${when}`);
    }
    if (winner) {
      parts.push(`🥇 Last Winner: <strong>${winner.Driver.familyName}</strong>`);
    }

    if (!parts.length) { el.innerHTML = ''; return; }

    el.innerHTML = parts.map(p => `<span class="top-ticker-item">${p}</span>`).join('<span class="top-ticker-dot">·</span>');
  } catch (err) {
    el.innerHTML = '';
    console.error('Top ticker error:', err);
  }
}
