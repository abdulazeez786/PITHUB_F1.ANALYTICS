// ============================================================
// compare.js
// FEATURE 03 — Compare Drivers
// Pulls the live current-season standings so the dropdown and
// the stats it compares are always the current grid.
// ============================================================

let compareStandings = [];

function initCompare() {
  loadCompareData();

  document.getElementById('driverSelectA').addEventListener('change', renderCompare);
  document.getElementById('driverSelectB').addEventListener('change', renderCompare);
}

async function loadCompareData() {
  const selectA = document.getElementById('driverSelectA');
  const selectB = document.getElementById('driverSelectB');

  try {
    compareStandings = await PitHubAPI.getDriverStandings();

    const options = compareStandings
      .map(
        (d) =>
          `<option value="${d.Driver.driverId}">${d.Driver.givenName} ${d.Driver.familyName}</option>`
      )
      .join('');

    selectA.innerHTML = options;
    selectB.innerHTML = options;

    // Default to comparing P1 vs P2 so something is shown immediately.
    if (compareStandings.length > 1) {
      selectB.selectedIndex = 1;
    }

    renderCompare();
  } catch (err) {
    selectA.innerHTML = '<option>Could not load drivers</option>';
    selectB.innerHTML = '<option>Could not load drivers</option>';
    console.error(err);
  }
}

function findDriver(driverId) {
  return compareStandings.find((d) => d.Driver.driverId === driverId);
}

function buildCompareCard(driver) {
  if (!driver) return '<p class="loading-text">Driver not found.</p>';

  const constructorId = driver.Constructors[0]?.constructorId;
  const color = PitHubAPI.teamColor(constructorId);

  return `
    <div class="compare-card" style="--team-color:${color}">
      <h3>${driver.Driver.givenName} ${driver.Driver.familyName}</h3>
      <p class="compare-team">
        ${PitHubAPI.teamBadgeHtml(constructorId, driver.Constructors[0]?.name, 22)}
        ${driver.Constructors[0]?.name || '—'}
      </p>

      <div class="compare-stat"><span>Championship Position</span><span>P${driver.position}</span></div>
      <div class="compare-stat"><span>Points</span><span>${driver.points}</span></div>
      <div class="compare-stat"><span>Wins</span><span>${driver.wins}</span></div>
      <div class="compare-stat"><span>Nationality</span><span>${driver.Driver.nationality}</span></div>
      <div class="compare-stat"><span>Car Number</span><span>#${driver.Driver.permanentNumber || '—'}</span></div>
    </div>`;
}

function renderCompare() {
  const idA = document.getElementById('driverSelectA').value;
  const idB = document.getElementById('driverSelectB').value;
  const grid = document.getElementById('compareGrid');

  if (!idA || !idB) return;

  const driverA = findDriver(idA);
  const driverB = findDriver(idB);

  grid.innerHTML = buildCompareCard(driverA) + buildCompareCard(driverB);

  if (driverA && driverB && typeof renderH2HCareer === 'function') {
    renderH2HCareer(driverA, driverB);
  }
}
