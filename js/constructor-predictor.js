// ============================================================
// constructor-predictor.js — Constructor Championship Simulator
// Same idea as the driver Predictor, but assign hypothetical
// finishes to both cars per team and see the constructors'
// table shift using real FIA points rules.
// ============================================================

let constructorPredictorStandings = [];
let constructorPredictorDrivers = [];
const constructorPicks = {}; // driverId -> position

async function initConstructorPredictor() {
  initPredictorTabs();
  const wrap = document.getElementById('constructorPredictorForm');
  if (!wrap) return;
  try {
    const [teamStandings, driverStandings] = await Promise.all([
      PitHubAPI.getConstructorStandings(),
      PitHubAPI.getDriverStandings(),
    ]);
    constructorPredictorStandings = teamStandings;
    constructorPredictorDrivers = driverStandings;

    wrap.innerHTML = teamStandings.map(team => {
      const teamDrivers = driverStandings.filter(d => d.Constructors[0]?.constructorId === team.Constructor.constructorId);
      const color = PitHubAPI.teamColor(team.Constructor.constructorId);
      return `
        <div class="cpredictor-team-block" style="--team-color:${color}">
          <p class="cpredictor-team-name">${team.Constructor.name}</p>
          ${teamDrivers.map(d => `
            <div class="predictor-row" style="--team-color:${color}">
              <span class="pr-name">${d.Driver.givenName} ${d.Driver.familyName}</span>
              <select data-driver-id="${d.Driver.driverId}" class="cpredictor-select">
                <option value="">—</option>
                ${Array.from({ length: driverStandings.length }, (_, i) => i + 1).map(pos => `<option value="${pos}">P${pos}</option>`).join('')}
              </select>
            </div>`).join('')}
        </div>`;
    }).join('');

    wrap.querySelectorAll('.cpredictor-select').forEach(sel => sel.addEventListener('change', handleConstructorPredictorChange));
    renderConstructorProjection();
  } catch (err) {
    wrap.innerHTML = '<p class="loading-text">Could not load constructor data. Please refresh.</p>';
    console.error(err);
  }
}

function initPredictorTabs() {
  const tabs = document.querySelectorAll('#predictorTabs .tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      document.getElementById('driverPredictorPanel').classList.toggle('is-active', tab.dataset.ptab === 'drivers');
      document.getElementById('constructorPredictorPanel').classList.toggle('is-active', tab.dataset.ptab === 'constructors');
    });
  });
}

function handleConstructorPredictorChange(e) {
  const driverId = e.target.dataset.driverId;
  const value = e.target.value;
  if (value) {
    Object.keys(constructorPicks).forEach(id => {
      if (id !== driverId && constructorPicks[id] === value) {
        constructorPicks[id] = '';
        const other = document.querySelector(`.cpredictor-select[data-driver-id="${id}"]`);
        if (other) other.value = '';
      }
    });
  }
  constructorPicks[driverId] = value;
  renderConstructorProjection();
}

function renderConstructorProjection() {
  const tbody = document.querySelector('#constructorPredictorTable tbody');
  if (!tbody) return;
  const pointsForPosition = pos => PitHubAPI.POINTS_TABLE[pos - 1] || 0;

  const projected = constructorPredictorStandings.map(team => {
    const teamDrivers = constructorPredictorDrivers.filter(d => d.Constructors[0]?.constructorId === team.Constructor.constructorId);
    const bonus = teamDrivers.reduce((sum, d) => {
      const pick = constructorPicks[d.Driver.driverId];
      return sum + (pick ? pointsForPosition(Number(pick)) : 0);
    }, 0);
    return {
      name: team.Constructor.name,
      color: PitHubAPI.teamColor(team.Constructor.constructorId),
      current: Number(team.points),
      bonus,
      projected: Number(team.points) + bonus,
    };
  });

  projected.sort((a, b) => b.projected - a.projected);

  tbody.innerHTML = projected.map((p, i) => `
    <tr>
      <td class="pos-cell">${i + 1}</td>
      <td><span class="team-chip"><span class="legend-dot" style="background:${p.color}"></span>${p.name}</span></td>
      <td>${p.current}</td>
      <td class="${p.bonus > 0 ? 'diff-pos' : 'diff-flat'}">${p.bonus > 0 ? '+' + p.bonus : '—'}</td>
      <td class="pts-cell">${p.projected}</td>
    </tr>`).join('');
}
