// ============================================================
// career-timeline.js
// Builds a horizontal, color-coded timeline of every team a
// driver has raced for, year by year. Uses the driver's full
// Jolpica results history, grouped by season.
// ============================================================

async function buildCareerTimeline(driverId, fallbackColor) {
  const wrap = document.getElementById('driverCareerTimelineWrap');
  const container = document.getElementById('driverCareerTimeline');
  wrap.style.display = 'none';

  try {
    const res = await fetch(`${PitHubAPI.BASE}/drivers/${driverId}/results.json?limit=1000`);
    const data = await res.json();
    const races = data.MRData?.RaceTable?.Races || [];

    if (!races.length) return; // driverId didn't resolve (e.g. historical CSV slug) — fail quietly

    // Group by season, take the constructor from the first race that season
    const bySeason = {};
    races.forEach(r => {
      if (!bySeason[r.season]) {
        bySeason[r.season] = {
          season: r.season,
          constructor: r.Results?.[0]?.Constructor?.name || 'Unknown',
          constructorId: r.Results?.[0]?.Constructor?.constructorId,
          races: 0,
          wins: 0,
        };
      }
      bySeason[r.season].races += 1;
      if (r.Results?.[0]?.position === '1') bySeason[r.season].wins += 1;
    });

    const seasons = Object.values(bySeason).sort((a, b) => a.season - b.season);
    if (!seasons.length) return;

    container.innerHTML = `
      <div class="timeline-track">
        ${seasons.map(s => {
          const color = PitHubAPI.teamColor(s.constructorId) || fallbackColor;
          return `
            <div class="timeline-year" style="--team-color:${color}" title="${s.constructor} — ${s.races} races, ${s.wins} wins">
              <div class="timeline-bar"></div>
              <span class="timeline-year-label">${s.season}</span>
              <span class="timeline-team-label">${s.constructor}</span>
            </div>`;
        }).join('')}
      </div>`;

    wrap.style.display = 'block';
  } catch (err) {
    console.error('Career timeline error:', err);
  }
}
