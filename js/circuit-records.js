// ============================================================
// circuit-records.js — Feature 07: Circuit Records
// For every circuit on the current calendar, fetches fastest lap
// record, all-time race winners, and first GP year from Jolpica.
// ============================================================

function initCircuitRecords() {
  loadCircuitRecords();
}

async function loadCircuitRecords() {
  const grid = document.getElementById('circuitRecordsGrid');
  try {
    const races = await PitHubAPI.getSeasonRaces();

    grid.innerHTML = '<p class="loading-text">Fetching records for all circuits…</p>';

    // Fetch circuit info + winner history for each in parallel
    const records = await Promise.all(races.map(async race => {
      const circuitId = race.Circuit.circuitId;
      try {
        const [lapData, winnerData] = await Promise.all([
          fetch(`https://api.jolpi.ca/ergast/f1/circuits/${circuitId}/fastest/1/results.json?limit=1`)
            .then(r => r.json()).catch(() => null),
          fetch(`https://api.jolpi.ca/ergast/f1/circuits/${circuitId}/results/1.json?limit=100`)
            .then(r => r.json()).catch(() => null),
        ]);

        const fastestRace = lapData?.MRData?.RaceTable?.Races?.[0];
        const fastestResult = fastestRace?.Results?.[0];
        const fastestLap = fastestResult?.FastestLap;

        const allWinners = winnerData?.MRData?.RaceTable?.Races || [];
        const firstGP = allWinners.length ? allWinners[0].season : '—';

        // Count wins per driver
        const winCounts = {};
        allWinners.forEach(r => {
          const name = `${r.Results?.[0]?.Driver?.givenName} ${r.Results?.[0]?.Driver?.familyName}`;
          winCounts[name] = (winCounts[name] || 0) + 1;
        });
        const mostWins = Object.entries(winCounts).sort((a, b) => b[1] - a[1])[0];

        return {
          race, circuitId, firstGP, totalRaces: allWinners.length,
          mostWinsDriver: mostWins?.[0] || '—',
          mostWinsCount: mostWins?.[1] || 0,
          lapRecordDriver: fastestResult
            ? `${fastestResult.Driver.givenName} ${fastestResult.Driver.familyName}`
            : '—',
          lapRecordTime: fastestLap?.Time?.time || '—',
          lapRecordYear: fastestRace?.season || '—',
        };
      } catch {
        return { race, circuitId, error: true };
      }
    }));

    grid.innerHTML = records.map(rec => {
      if (rec.error) return '';
      const { race, firstGP, totalRaces, mostWinsDriver, mostWinsCount,
              lapRecordDriver, lapRecordTime, lapRecordYear } = rec;

      return `
        <div class="circuit-record-card">
          <div class="circuit-record-header">
            <div class="race-track" id="crtrack-${race.round}" style="height:100px;max-width:160px;flex:0 0 160px"></div>
            <div>
              <h3 class="circuit-record-name">${race.Circuit.circuitName}</h3>
              <p class="circuit-record-loc">${race.Circuit.Location.locality}, ${race.Circuit.Location.country}</p>
              <span class="difficulty-badge" id="difficulty-${race.round}">Rating…</span>
            </div>
          </div>
          <div class="circuit-record-stats">
            <div class="circuit-stat"><span>${firstGP}</span><label>First GP</label></div>
            <div class="circuit-stat"><span>${totalRaces}</span><label>Total Races</label></div>
            <div class="circuit-stat"><span class="circuit-stat-name">${mostWinsDriver}</span><label>Most Wins (${mostWinsCount})</label></div>
            <div class="circuit-stat"><span>${lapRecordTime}</span><label>Lap Record</label></div>
            <div class="circuit-stat"><span class="circuit-stat-name">${lapRecordDriver}</span><label>Record Holder</label></div>
            <div class="circuit-stat"><span>${lapRecordYear}</span><label>Record Year</label></div>
          </div>
        </div>`;
    }).join('');

    // Render track shapes for all circuit record cards
    races.forEach(race => {
      const container = document.getElementById(`crtrack-${race.round}`);
      const badge = document.getElementById(`difficulty-${race.round}`);
      if (container) {
        renderCircuitVisual(race.Circuit.circuitId, container, (turnCount) => {
          if (!badge) return;
          if (turnCount === null) { badge.textContent = ''; return; }
          const rating = trackDifficultyRating(turnCount);
          badge.textContent = `${rating.label} · ${turnCount} turns`;
          badge.className = `difficulty-badge ${rating.cls}`;
        });
      }
    });

    // Add to search index
    addToSearchIndex(races.map(r => ({
      type: 'Circuit', label: r.Circuit.circuitName, action: 'nav', value: 'circuits'
    })));

  } catch (err) {
    grid.innerHTML = '<p class="loading-text">Could not load circuit records. Please refresh.</p>';
    console.error(err);
  }
}
