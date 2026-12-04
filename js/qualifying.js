// ============================================================
// qualifying.js — Qualifying Lap Comparison (Standings tab)
// Q1/Q2/Q3 times for the most recent qualifying session, plus a
// bar chart of each driver's gap to pole (in seconds).
// ============================================================

let qualifyingChartInstance = null;
let qualifyingLoaded = false;

function initQualifyingTab() {
  const tab = document.querySelector('[data-tab="qualifying"]');
  if (!tab) return;
  tab.addEventListener('click', () => {
    if (!qualifyingLoaded) loadQualifyingTable();
  });
}

function timeToSeconds(t) {
  if (!t) return null;
  const parts = t.split(':');
  if (parts.length === 2) return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
  return parseFloat(t);
}

async function loadQualifyingTable() {
  const tbody = document.querySelector('#qualifyingTable tbody');
  try {
    const qualiRace = await PitHubAPI.getLastRaceQualifying();
    if (!qualiRace || !qualiRace.QualifyingResults?.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="loading-text">No qualifying data available yet.</td></tr>';
      return;
    }
    qualifyingLoaded = true;

    const results = qualiRace.QualifyingResults;
    const poleTime = timeToSeconds(results[0].Q3 || results[0].Q2 || results[0].Q1);

    tbody.innerHTML = results.map(r => {
      const bestTime = r.Q3 || r.Q2 || r.Q1;
      const bestSec = timeToSeconds(bestTime);
      const gap = poleTime && bestSec ? `+${(bestSec - poleTime).toFixed(3)}s` : (r.position === '1' ? 'POLE' : '—');
      const color = PitHubAPI.teamColor(r.Constructor?.constructorId);
      return `
        <tr>
          <td class="pos-cell">${r.position}</td>
          <td><span class="team-chip"><span class="legend-dot" style="background:${color}"></span>${r.Driver.givenName} ${r.Driver.familyName}</span></td>
          <td>${r.Q1 || '—'}</td>
          <td>${r.Q2 || '—'}</td>
          <td>${r.Q3 || '—'}</td>
          <td class="${r.position === '1' ? 'pts-cell' : ''}">${gap}</td>
        </tr>`;
    }).join('');

    const chartData = results.filter(r => timeToSeconds(r.Q3 || r.Q2 || r.Q1)).map(r => ({
      name: `${r.Driver.familyName}`,
      gap: timeToSeconds(r.Q3 || r.Q2 || r.Q1) - poleTime,
      color: PitHubAPI.teamColor(r.Constructor?.constructorId),
    }));

    const ctx = document.getElementById('qualifyingChart');
    if (qualifyingChartInstance) qualifyingChartInstance.destroy();
    qualifyingChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: chartData.map(d => d.name),
        datasets: [{
          label: 'Gap to Pole (s)',
          data: chartData.map(d => d.gap),
          backgroundColor: chartData.map((d, i) => i === 0 ? '#FFD400' : d.color),
          borderRadius: 4,
        }],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#8D97A5', font: { size: 9 }, maxRotation: 60 }, grid: { display: false } },
          y: { ticks: { color: '#8D97A5', font: { family: 'Space Mono', size: 10 } }, grid: { color: 'rgba(255,255,255,0.05)' } },
        },
      },
    });

  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="6" class="loading-text">Could not load qualifying data.</td></tr>';
    console.error(err);
  }
}
