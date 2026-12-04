// ============================================================
// teammate.js — Feature 06: Teammate Battle
// Fetches all race + qualifying results for the current season
// and computes intra-team head-to-head records.
// ============================================================

function initTeammate() {
  loadTeammateBattle();
}

async function loadTeammateBattle() {
  const grid = document.getElementById('teammateGrid');
  try {
    const [standings, races] = await Promise.all([
      PitHubAPI.getDriverStandings(),
      PitHubAPI.getSeasonRaces(),
    ]);

    const now = new Date();
    const pastRaces = races.filter(r => new Date(`${r.date}T${r.time || '00:00:00Z'}`) < now).slice(0, 20);

    if (!pastRaces.length) {
      grid.innerHTML = '<p class="loading-text">No race results yet this season.</p>';
      return;
    }

    // Group drivers by constructor
    const teams = {};
    standings.forEach(d => {
      const cid = d.Constructors[0]?.constructorId;
      const cname = d.Constructors[0]?.name || cid;
      if (!teams[cid]) teams[cid] = { name: cname, drivers: [] };
      teams[cid].drivers.push(d);
    });

    // Fetch all race + quali results in parallel
    const [raceResults, qualiResults] = await Promise.all([
      Promise.all(pastRaces.map(r =>
        fetch(`https://api.jolpi.ca/ergast/f1/current/${r.round}/results.json`)
          .then(res => res.json()).catch(() => null)
      )),
      Promise.all(pastRaces.map(r =>
        fetch(`https://api.jolpi.ca/ergast/f1/current/${r.round}/qualifying.json`)
          .then(res => res.json()).catch(() => null)
      )),
    ]);

    // For each team with 2 drivers, count head-to-head
    const teamBattles = Object.values(teams).filter(t => t.drivers.length === 2).map(team => {
      const [dA, dB] = team.drivers;
      const idA = dA.Driver.driverId, idB = dB.Driver.driverId;
      let raceA = 0, raceB = 0, qualiA = 0, qualiB = 0;

      raceResults.forEach(raceData => {
        const results = raceData?.MRData?.RaceTable?.Races?.[0]?.Results || [];
        const posA = results.find(r => r.Driver.driverId === idA)?.position;
        const posB = results.find(r => r.Driver.driverId === idB)?.position;
        if (posA && posB) {
          parseInt(posA) < parseInt(posB) ? raceA++ : raceB++;
        }
      });

      qualiResults.forEach(qualiData => {
        const results = qualiData?.MRData?.RaceTable?.Races?.[0]?.QualifyingResults || [];
        const posA = results.find(r => r.Driver.driverId === idA)?.position;
        const posB = results.find(r => r.Driver.driverId === idB)?.position;
        if (posA && posB) {
          parseInt(posA) < parseInt(posB) ? qualiA++ : qualiB++;
        }
      });

      const colorA = PitHubAPI.teamColor(dA.Constructors[0]?.constructorId);
      return { team, dA, dB, raceA, raceB, qualiA, qualiB, colorA };
    });

    grid.innerHTML = teamBattles.map(({ team, dA, dB, raceA, raceB, qualiA, qualiB, colorA }) => {
      const nameA = `${dA.Driver.givenName} ${dA.Driver.familyName}`;
      const nameB = `${dB.Driver.givenName} ${dB.Driver.familyName}`;
      const raceTotal = raceA + raceB || 1;
      const qualiTotal = qualiA + qualiB || 1;

      return `
        <div class="teammate-card" style="--team-color:${colorA}">
          <div class="teammate-team-name">${team.name}</div>

          <div class="teammate-names">
            <span class="${raceA > raceB ? 'is-winning' : ''}">${nameA}</span>
            <span class="vs">vs</span>
            <span class="${raceB > raceA ? 'is-winning' : ''}">${nameB}</span>
          </div>

          <div class="h2h-section">
            <p class="h2h-label">Race Head-to-Head</p>
            <div class="h2h-bar-row">
              <span class="h2h-score">${raceA}</span>
              <div class="h2h-bar">
                <div class="h2h-fill h2h-fill-a" style="width:${(raceA/raceTotal*100).toFixed(0)}%"></div>
                <div class="h2h-fill h2h-fill-b" style="width:${(raceB/raceTotal*100).toFixed(0)}%"></div>
              </div>
              <span class="h2h-score">${raceB}</span>
            </div>
          </div>

          <div class="h2h-section">
            <p class="h2h-label">Qualifying Head-to-Head</p>
            <div class="h2h-bar-row">
              <span class="h2h-score">${qualiA}</span>
              <div class="h2h-bar">
                <div class="h2h-fill h2h-fill-a" style="width:${(qualiA/qualiTotal*100).toFixed(0)}%"></div>
                <div class="h2h-fill h2h-fill-b" style="width:${(qualiB/qualiTotal*100).toFixed(0)}%"></div>
              </div>
              <span class="h2h-score">${qualiB}</span>
            </div>
          </div>
        </div>`;
    }).join('');

    // Add to search index
    addToSearchIndex(Object.values(teams).map(t => ({
      type: 'Team', label: t.name, action: 'nav', value: 'teammate'
    })));

  } catch (err) {
    grid.innerHTML = '<p class="loading-text">Could not load teammate data. Please refresh.</p>';
    console.error(err);
  }
}
