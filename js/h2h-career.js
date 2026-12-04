// ============================================================
// h2h-career.js — All-Time Career Comparison (Compare section)
// Extends the season-only Compare cards with true all-time career
// totals for both selected drivers, cross-referenced by name from
// the bundled historical dataset (same lookup driver-detail.js
// uses for the profile modal's "All-Time Career Record").
// ============================================================

function initH2HCareer() {
  // No init work needed — triggered by compare.js on every selection
  // change via renderH2HCareer(). Function exists so main.js's boot
  // call doesn't error even before a comparison has been made.
}

async function renderH2HCareer(driverA, driverB) {
  const wrap = document.getElementById('h2hCareerWrap');
  const grid = document.getElementById('h2hCareerGrid');
  if (!wrap || !grid) return;

  const nameA = `${driverA.Driver.givenName} ${driverA.Driver.familyName}`;
  const nameB = `${driverB.Driver.givenName} ${driverB.Driver.familyName}`;

  grid.innerHTML = '<p class="loading-text">Loading career records…</p>';
  wrap.style.display = 'block';

  try {
    const [recordA, recordB] = await Promise.all([
      PitHubAPI.findAllTimeStats(nameA),
      PitHubAPI.findAllTimeStats(nameB),
    ]);

    if (!recordA || !recordB) {
      grid.innerHTML = '<p class="loading-text">Career records not found for one or both drivers.</p>';
      return;
    }

    const colorA = PitHubAPI.teamColor(driverA.Constructors[0]?.constructorId);
    const colorB = PitHubAPI.teamColor(driverB.Constructors[0]?.constructorId);
    const winPctA = recordA.starts > 0 ? ((recordA.wins / recordA.starts) * 100).toFixed(1) : '0.0';
    const winPctB = recordB.starts > 0 ? ((recordB.wins / recordB.starts) * 100).toFixed(1) : '0.0';

    const rows = [
      { label: 'Career Starts', a: recordA.starts, b: recordB.starts },
      { label: 'Career Wins', a: recordA.wins, b: recordB.wins },
      { label: 'Podiums', a: recordA.podiums, b: recordB.podiums },
      { label: 'Poles', a: recordA.poles, b: recordB.poles },
      { label: 'Win %', a: `${winPctA}%`, b: `${winPctB}%` },
      { label: 'Championships', a: recordA.championships, b: recordB.championships },
      { label: 'Career Points', a: Math.round(recordA.points), b: Math.round(recordB.points) },
    ];

    grid.innerHTML = `
      <div class="h2h-career-table">
        <div class="h2h-career-header">
          <span style="color:${colorA}">${nameA}</span>
          <span></span>
          <span style="color:${colorB}">${nameB}</span>
        </div>
        ${rows.map(r => {
          const numA = parseFloat(r.a) || 0;
          const numB = parseFloat(r.b) || 0;
          return `
            <div class="h2h-career-row">
              <span class="${numA > numB ? 'is-better' : ''}">${r.a}</span>
              <span class="h2h-career-label">${r.label}</span>
              <span class="${numB > numA ? 'is-better' : ''}">${r.b}</span>
            </div>`;
        }).join('')}
      </div>`;
  } catch (err) {
    grid.innerHTML = '<p class="loading-text">Could not load career records.</p>';
    console.error(err);
  }
}
