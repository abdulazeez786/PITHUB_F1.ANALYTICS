// ============================================================
// standings-chart.js — Feature 02: Season Points History Chart
// Builds a multi-line Chart.js chart showing each driver's
// cumulative points race-by-race across the current season.
// Uses the Jolpica per-round results endpoint to reconstruct
// the championship progression.
// ============================================================

let standingsChartInstance = null;

async function initStandingsChart() {
  const canvas = document.getElementById('homeStandingsChart');
  if (!canvas) return;

  try {
    const [races, standingsData] = await Promise.all([
      PitHubAPI.getSeasonRaces(),
      PitHubAPI.getDriverStandings(),
    ]);

    // Only past races have results
    const now = new Date();
    const pastRaces = races.filter(r => new Date(`${r.date}T${r.time || '00:00:00Z'}`) < now);
    if (pastRaces.length === 0) {
      canvas.parentElement.innerHTML = '<p class="loading-text">No race results yet this season.</p>';
      return;
    }

    // Fetch results for each past race in parallel (cap at 20 to avoid rate limiting).
    // Also fetch sprint results — sprint weekends award separate points that the
    // main results.json endpoint does NOT include, and skipping them was why this
    // chart's totals didn't match the real Standings table (which pulls from
    // Jolpica's authoritative driverStandings.json, sprint points included).
    const capped = pastRaces.slice(0, 20);
    const [results, sprintResults] = await Promise.all([
      Promise.all(
        capped.map(r =>
          fetch(`https://api.jolpi.ca/ergast/f1/current/${r.round}/results.json`)
            .then(res => res.json())
            .catch(() => null)
        )
      ),
      Promise.all(
        capped.map(r =>
          fetch(`https://api.jolpi.ca/ergast/f1/current/${r.round}/sprint.json`)
            .then(res => res.json())
            .catch(() => null)
        )
      ),
    ]);

    // Top 5 drivers by current standings to keep chart readable
    const top5 = standingsData.slice(0, 5);
    const labels = capped.map(r => r.raceName.replace(' Grand Prix', ' GP'));

    // Build cumulative points per driver per race (race + sprint combined)
    const datasets = top5.map(standing => {
      const driverId = standing.Driver.driverId;
      const color = PitHubAPI.teamColor(standing.Constructors[0]?.constructorId);
      let cumulative = 0;
      const data = capped.map((race, i) => {
        const raceData = results[i];
        const sprintData = sprintResults[i];

        const raceResults = raceData?.MRData?.RaceTable?.Races?.[0]?.Results || [];
        const racePoints = raceResults.find(r => r.Driver.driverId === driverId)?.points;

        const sprintRaceResults = sprintData?.MRData?.RaceTable?.Races?.[0]?.SprintResults || [];
        const sprintPoints = sprintRaceResults.find(r => r.Driver.driverId === driverId)?.points;

        cumulative += parseFloat(racePoints || 0) + parseFloat(sprintPoints || 0);
        return cumulative;
      });
      return {
        label: `${standing.Driver.givenName} ${standing.Driver.familyName}`,
        data,
        borderColor: color,
        backgroundColor: color + '22',
        borderWidth: 2.5,
        pointRadius: 3,
        tension: 0.3,
        fill: false,
      };
    });

    const isDark = document.documentElement.dataset.theme !== 'light';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    const textColor = isDark ? '#8D97A5' : '#566072';
    const isNarrow = canvas.parentElement.clientWidth < 500;

    if (standingsChartInstance) standingsChartInstance.destroy();

    standingsChartInstance = new Chart(canvas, {
      type: 'line',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: isNarrow ? 'bottom' : 'top',
            labels: {
              color: textColor,
              font: { family: 'Space Mono', size: isNarrow ? 9 : 11 },
              boxWidth: isNarrow ? 8 : 12,
              padding: isNarrow ? 8 : 10,
            }
          },
          tooltip: { backgroundColor: '#171C23', borderColor: '#262E38', borderWidth: 1 }
        },
        scales: {
          x: {
            ticks: { color: textColor, font: { size: 10 }, maxRotation: 45 },
            grid: { color: gridColor }
          },
          y: {
            ticks: { color: textColor, font: { family: 'Space Mono', size: 10 } },
            grid: { color: gridColor }
          }
        }
      }
    });
  } catch (err) {
    console.error('Chart error:', err);
    canvas.parentElement.innerHTML = '<p class="loading-text">Could not load season chart.</p>';
  }
}

// Also build a single-driver mini chart for the profile modal
async function buildDriverSeasonChart(driverId) {
  const wrap = document.getElementById('driverSeasonChartWrap');
  const canvas = document.getElementById('driverSeasonChart');
  wrap.style.display = 'none';

  try {
    const races = await PitHubAPI.getSeasonRaces();
    const now = new Date();
    const pastRaces = races.filter(r => new Date(`${r.date}T${r.time || '00:00:00Z'}`) < now).slice(0, 20);
    if (!pastRaces.length) return;

    const results = await Promise.all(
      pastRaces.map(r =>
        fetch(`https://api.jolpi.ca/ergast/f1/current/${r.round}/results.json`)
          .then(res => res.json()).catch(() => null)
      )
    );

    const labels = pastRaces.map(r => r.raceName.replace(' Grand Prix', ' GP'));
    const positions = results.map(raceData => {
      const raceResults = raceData?.MRData?.RaceTable?.Races?.[0]?.Results || [];
      const found = raceResults.find(r => r.Driver.driverId === driverId);
      return found ? parseInt(found.position) : null;
    });

    if (positions.every(p => p === null)) return;

    const existingChart = Chart.getChart(canvas);
    if (existingChart) existingChart.destroy();

    new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Finish Position',
          data: positions,
          backgroundColor: positions.map(p => p === 1 ? '#FFD400' : p <= 3 ? '#9B4DFF' : p <= 10 ? '#00D26A33' : '#566072'),
          borderRadius: 4,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: {
            reverse: true,
            min: 1,
            ticks: { stepSize: 1, color: '#8D97A5', font: { size: 9 } },
            grid: { color: 'rgba(255,255,255,0.05)' }
          },
          x: {
            ticks: { color: '#8D97A5', font: { size: 9 }, maxRotation: 45 }
          }
        }
      }
    });

    wrap.style.display = 'block';
  } catch (err) {
    console.error('Driver chart error:', err);
  }
}
