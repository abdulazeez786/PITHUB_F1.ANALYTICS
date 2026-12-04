// ============================================================
// fantasy.js — Fantasy Points Calculator
// Pick 5 drivers + 2 constructors within a budget derived from
// current standings; score = actual season points scored so far.
// All client-side, using already-loaded live data.
// ============================================================

const FANTASY_BUDGET = 100;
let fantasyDrivers = [];
let fantasyConstructors = [];
let fantasyPicks = { drivers: [], constructors: [] };

function initFantasy() {
  loadFantasyData();
}

function driverCost(points, maxPoints) {
  return Math.round(5 + (points / (maxPoints || 1)) * 25);
}

async function loadFantasyData() {
  const wrap = document.getElementById('fantasyContent');
  if (!wrap) return;
  try {
    const [driverStandings, constructorStandings] = await Promise.all([
      PitHubAPI.getDriverStandings(),
      PitHubAPI.getConstructorStandings(),
    ]);

    const maxDriverPts = Math.max(...driverStandings.map(d => parseFloat(d.points)), 1);
    const maxTeamPts = Math.max(...constructorStandings.map(c => parseFloat(c.points)), 1);

    fantasyDrivers = driverStandings.map(d => ({
      id: d.Driver.driverId,
      name: `${d.Driver.givenName} ${d.Driver.familyName}`,
      points: parseFloat(d.points),
      cost: driverCost(parseFloat(d.points), maxDriverPts),
      color: PitHubAPI.teamColor(d.Constructors[0]?.constructorId),
    }));

    fantasyConstructors = constructorStandings.map(c => ({
      id: c.Constructor.constructorId,
      name: c.Constructor.name,
      points: parseFloat(c.points),
      cost: driverCost(parseFloat(c.points), maxTeamPts),
      color: PitHubAPI.teamColor(c.Constructor.constructorId),
    }));

    wrap.innerHTML = `
      <div class="fantasy-budget-bar" id="fantasyBudgetBar"></div>
      <p class="section-eyebrow" style="margin-top:20px">Pick 5 Drivers</p>
      <div class="fantasy-grid" id="fantasyDriversGrid"></div>
      <p class="section-eyebrow" style="margin-top:24px">Pick 2 Constructors</p>
      <div class="fantasy-grid" id="fantasyConstructorsGrid"></div>`;

    renderFantasyBuilder();
  } catch (err) {
    wrap.innerHTML = '<p class="loading-text">Could not load fantasy data. Please refresh.</p>';
    console.error(err);
  }
}

function fantasySpent() {
  const dCost = fantasyPicks.drivers.reduce((sum, id) => sum + (fantasyDrivers.find(d => d.id === id)?.cost || 0), 0);
  const cCost = fantasyPicks.constructors.reduce((sum, id) => sum + (fantasyConstructors.find(c => c.id === id)?.cost || 0), 0);
  return dCost + cCost;
}

function fantasyScore() {
  const dPts = fantasyPicks.drivers.reduce((sum, id) => sum + (fantasyDrivers.find(d => d.id === id)?.points || 0), 0);
  const cPts = fantasyPicks.constructors.reduce((sum, id) => sum + (fantasyConstructors.find(c => c.id === id)?.points || 0), 0);
  return dPts + cPts;
}

function toggleFantasyPick(type, id) {
  const list = fantasyPicks[type];
  const max = type === 'drivers' ? 5 : 2;
  const idx = list.indexOf(id);
  if (idx > -1) {
    list.splice(idx, 1);
  } else {
    if (list.length >= max) return;
    const item = (type === 'drivers' ? fantasyDrivers : fantasyConstructors).find(x => x.id === id);
    if (fantasySpent() + item.cost > FANTASY_BUDGET) return;
    list.push(id);
  }
  renderFantasyBuilder();
}

function renderFantasyBuilder() {
  const budgetBar = document.getElementById('fantasyBudgetBar');
  const driversGrid = document.getElementById('fantasyDriversGrid');
  const constructorsGrid = document.getElementById('fantasyConstructorsGrid');
  if (!budgetBar) return;

  const spent = fantasySpent();
  const remaining = FANTASY_BUDGET - spent;
  const score = fantasyScore();

  budgetBar.innerHTML = `
    <span>Budget: <strong style="color:${remaining < 0 ? 'var(--red)' : 'var(--green)'}">${remaining}</strong> / ${FANTASY_BUDGET} credits remaining</span>
    <span>Team Score: <strong style="color:var(--purple)">${score.toFixed(0)} pts</strong></span>`;

  driversGrid.innerHTML = fantasyDrivers.map(d => `
    <button class="fantasy-pick ${fantasyPicks.drivers.includes(d.id) ? 'is-picked' : ''}"
      style="--team-color:${d.color}" data-type="drivers" data-id="${d.id}">
      <span class="fantasy-pick-name">${d.name}</span>
      <span class="fantasy-pick-meta">${d.points} pts · ${d.cost}cr</span>
    </button>`).join('');

  constructorsGrid.innerHTML = fantasyConstructors.map(c => `
    <button class="fantasy-pick ${fantasyPicks.constructors.includes(c.id) ? 'is-picked' : ''}"
      style="--team-color:${c.color}" data-type="constructors" data-id="${c.id}">
      <span class="fantasy-pick-name">${c.name}</span>
      <span class="fantasy-pick-meta">${c.points} pts · ${c.cost}cr</span>
    </button>`).join('');

  document.querySelectorAll('.fantasy-pick').forEach(btn => {
    btn.addEventListener('click', () => toggleFantasyPick(btn.dataset.type, btn.dataset.id));
  });
}
