// ============================================================
// predictor.js
// FEATURE 05 — Championship Predictor
// Lets the user assign a hypothetical finishing position to each
// current driver for "the next race" and recalculates projected
// standings using the real FIA points table (live current points
// as the starting base — never hardcoded).
// ============================================================

let predictorStandings = [];
const predictorPicks = {}; // driverId -> chosen finishing position (or '' for none)

function initPredictor() {
  loadPredictorGrid();
}

async function loadPredictorGrid() {
  const form = document.getElementById('predictorForm');
  try {
    predictorStandings = await PitHubAPI.getDriverStandings();

    form.innerHTML = predictorStandings
      .map((d) => {
        const color = PitHubAPI.teamColor(d.Constructors[0]?.constructorId);
        return `
          <div class="predictor-row" style="--team-color:${color}">
            <span class="pr-name">${d.Driver.givenName} ${d.Driver.familyName}</span>
            <select data-driver-id="${d.Driver.driverId}" class="predictor-select">
              <option value="">—</option>
              ${Array.from({ length: predictorStandings.length }, (_, i) => i + 1)
                .map((pos) => `<option value="${pos}">P${pos}</option>`)
                .join('')}
            </select>
          </div>`;
      })
      .join('');

    form.querySelectorAll('.predictor-select').forEach((select) => {
      select.addEventListener('change', handlePredictorChange);
    });

    renderProjectedTable(); // show baseline (current) standings immediately
  } catch (err) {
    form.innerHTML = '<p class="loading-text">Could not load the current grid. Please refresh.</p>';
    console.error(err);
  }
}

function handlePredictorChange(e) {
  const driverId = e.target.dataset.driverId;
  const value = e.target.value;

  // Prevent two drivers from being assigned the same finishing position.
  if (value) {
    Object.keys(predictorPicks).forEach((id) => {
      if (id !== driverId && predictorPicks[id] === value) {
        predictorPicks[id] = '';
        const otherSelect = document.querySelector(`.predictor-select[data-driver-id="${id}"]`);
        if (otherSelect) otherSelect.value = '';
      }
    });
  }

  predictorPicks[driverId] = value;
  renderProjectedTable();
}

function renderProjectedTable() {
  const tbody = document.querySelector('#predictorTable tbody');
  const pointsForPosition = (pos) => PitHubAPI.POINTS_TABLE[pos - 1] || 0;

  const projected = predictorStandings.map((d) => {
    const pick = predictorPicks[d.Driver.driverId];
    const bonusPoints = pick ? pointsForPosition(Number(pick)) : 0;
    return {
      name: `${d.Driver.givenName} ${d.Driver.familyName}`,
      current: Number(d.points),
      bonus: bonusPoints,
      projected: Number(d.points) + bonusPoints,
    };
  });

  projected.sort((a, b) => b.projected - a.projected);

  tbody.innerHTML = projected
    .map((p, i) => {
      const diffClass = p.bonus > 0 ? 'diff-pos' : 'diff-flat';
      return `
        <tr>
          <td class="pos-cell">${i + 1}</td>
          <td>${p.name}</td>
          <td>${p.current}</td>
          <td class="${diffClass}">${p.bonus > 0 ? '+' + p.bonus : '—'}</td>
          <td class="pts-cell">${p.projected}</td>
        </tr>`;
    })
    .join('');
}
