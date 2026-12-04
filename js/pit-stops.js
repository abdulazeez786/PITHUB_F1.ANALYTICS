// ============================================================
// pit-stops.js — Feature: Pit Stop Analyzer
// Pit stop times for the most recent completed race — table +
// mini bar chart of stop durations, fastest highlighted.
// ============================================================

let pitStopChartInstance = null;

function initPitStops() {
  loadPitStops();
}

async function loadPitStops() {
  const container = document.getElementById('pitStopContent');
  if (!container) return;

  try {
    const races = await PitHubAPI.getSeasonRaces();
    const lastRace = PitHubAPI.lastCompletedRound(races);

    if (!lastRace) {
      container.innerHTML = '<p class="loading-text">No completed races yet this season.</p>';
      return;
    }

    const [pitStops, standings] = await Promise.all([
      PitHubAPI.getPitStops(lastRace.round),
      PitHubAPI.getDriverStandings(),
    ]);

    if (!pitStops || !pitStops.length) {
      container.innerHTML = `
        <p class="loading-text">No pit stop data published yet for ${lastRace.raceName}. This can lag behind
        the race result itself — try again in a little while, or use the ↻ refresh on Home once data is live.</p>`;
      return;
    }

    // Enrich with driver name + team color; skip any malformed entries
    // instead of letting one bad row break the whole page.
    const enriched = pitStops
      .map(p => {
        const durationSec = parseFloat(p.duration);
        if (!p.driverId || Number.isNaN(durationSec)) return null;
        const standing = standings.find(s => s.Driver.driverId === p.driverId);
        const name = standing ? `${standing.Driver.givenName} ${standing.Driver.familyName}` : p.driverId;
        const color = standing ? PitHubAPI.teamColor(standing.Constructors[0]?.constructorId) : '#8D97A5';
        return { ...p, name, color, durationSec };
      })
      .filter(Boolean);

    if (!enriched.length) {
      container.innerHTML = '<p class="loading-text">Pit stop data for this race was incomplete. Please refresh.</p>';
      return;
    }

    const fastest = enriched.reduce((a, b) => (a.durationSec < b.durationSec ? a : b));
    const sorted = [...enriched].sort((a, b) => a.durationSec - b.durationSec);

    container.innerHTML = `
      <p class="section-desc" style="margin-bottom:20px">Showing pit stops from <strong>${lastRace.raceName}</strong> (Round ${lastRace.round}, most recent completed race).</p>
      <div class="pitstop-fastest-banner">
        🏆 Fastest Pit Stop: <strong>${fastest.name}</strong> — <span class="pitstop-fastest-time">${fastest.duration}s</span> (Lap ${fastest.lap})
      </div>
      <div class="chart-container pitstop-chart-container" style="margin-bottom:24px; height:${Math.max(220, sorted.length * 26)}px">
        <canvas id="pitStopChart"></canvas>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Driver</th><th>Lap</th><th>Stop #</th><th>Duration</th></tr></thead>
          <tbody>
            ${sorted.map(p => `
              <tr>
                <td><span class="team-chip"><span class="legend-dot" style="background:${p.color}"></span>${p.name}</span></td>
                <td>${p.lap}</td>
                <td>${p.stop}</td>
                <td class="${p === fastest ? 'pts-cell' : ''}">${p.duration}s</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;

    const ctx = document.getElementById('pitStopChart');
    if (pitStopChartInstance) pitStopChartInstance.destroy();

    if (typeof Chart === 'undefined') {
      console.error('Chart.js failed to load — pit stop chart skipped, table still shown.');
      return;
    }

    pitStopChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: sorted.map(p => p.name),
        datasets: [{
          data: sorted.map(p => p.durationSec),
          backgroundColor: sorted.map(p => p === fastest ? '#FFD400' : p.color),
          borderRadius: 4,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#8D97A5', font: { family: 'Space Mono', size: 10 } }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { ticks: { color: '#8D97A5', font: { size: 10 } }, grid: { display: false } },
        },
      },
    });

  } catch (err) {
    container.innerHTML = '<p class="loading-text">Could not load pit stop data. Please refresh.</p>';
    console.error('Pit stop analyzer error:', err);
  }
}
