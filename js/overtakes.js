// ============================================================
// overtakes.js — Overtakes Tracker
// Counts position gains lap-by-lap for the most recent race,
// reusing the same /laps.json data the Replay feature uses.
// Approximate (doesn't distinguish pit-cycle shuffles from real
// on-track passes) — labeled clearly in the UI.
// ============================================================

function initOvertakes() {
  loadOvertakes();
}

async function loadOvertakes() {
  const wrap = document.getElementById('overtakesContent');
  if (!wrap) return;
  try {
    const lastRace = await PitHubAPI.getLastRaceResults();
    if (!lastRace) {
      wrap.innerHTML = '<p class="loading-text">No completed race yet this season.</p>';
      return;
    }

    const laps = await PitHubAPI.getRaceLaps(lastRace.round);
    if (!laps.length) {
      wrap.innerHTML = '<p class="loading-text">Lap data not available for this race yet.</p>';
      return;
    }

    // Track each driver's position lap-to-lap; count every improvement.
    const overtakeCounts = {};
    const lastPosition = {};

    laps.forEach(lap => {
      lap.Timings.forEach(t => {
        const pos = parseInt(t.position);
        if (lastPosition[t.driverId] !== undefined && pos < lastPosition[t.driverId]) {
          overtakeCounts[t.driverId] = (overtakeCounts[t.driverId] || 0) + (lastPosition[t.driverId] - pos);
        }
        lastPosition[t.driverId] = pos;
      });
    });

    const ranked = Object.entries(overtakeCounts)
      .map(([driverId, count]) => {
        const result = lastRace.Results.find(r => r.Driver.driverId === driverId);
        return {
          driverId, count,
          name: result ? `${result.Driver.givenName} ${result.Driver.familyName}` : driverId,
          color: result ? PitHubAPI.teamColor(result.Constructor.constructorId) : '#8D97A5',
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    if (!ranked.length) {
      wrap.innerHTML = '<p class="loading-text">No position changes detected for this race.</p>';
      return;
    }

    const maxCount = ranked[0].count || 1;

    wrap.innerHTML = `
      <p class="section-desc" style="margin-bottom:16px">${lastRace.raceName} — position gains recorded lap-by-lap (approximate; includes pit-cycle shuffles, not just on-track passes).</p>
      <div class="overtakes-list">
        ${ranked.map((r, i) => `
          <div class="overtakes-row">
            <span class="overtakes-rank">${i + 1}</span>
            <span class="overtakes-name" style="color:${r.color}">${r.name}</span>
            <div class="overtakes-bar-wrap">
              <div class="overtakes-bar" style="width:${(r.count / maxCount * 100).toFixed(0)}%;background:${r.color}"></div>
            </div>
            <span class="overtakes-count">${r.count}</span>
          </div>`).join('')}
      </div>`;
  } catch (err) {
    wrap.innerHTML = '<p class="loading-text">Could not load overtakes data. Please refresh.</p>';
    console.error('Overtakes error:', err);
  }
}
