// ============================================================
// strategy-simulator.js — Tire Strategy Simulator
// A simplified degradation model (not real telemetry — labeled
// clearly) so users can compare hypothetical stint plans.
// Lets you build a 1-3 stop strategy and see estimated total
// race time relative to a baseline.
// ============================================================

const TIRE_COMPOUNDS = {
  soft:   { label: 'Soft',   color: '#E10600', pace: 0,    degPerLap: 0.08 },
  medium: { label: 'Medium', color: '#FFD400', pace: 0.4,  degPerLap: 0.05 },
  hard:   { label: 'Hard',   color: '#8D97A5', pace: 0.8,  degPerLap: 0.03 },
};

const RACE_LAPS_DEFAULT = 58; // typical F1 race distance
const PIT_LOSS_SECONDS = 22;  // rough average pit lane time loss

let strategyStints = [{ compound: 'medium', laps: 29 }, { compound: 'hard', laps: 29 }];

function initStrategySimulator() {
  const wrap = document.getElementById('strategyContent');
  if (!wrap) return;
  renderStrategyBuilder();
}

function addStrategyStint() {
  if (strategyStints.length >= 4) return;
  strategyStints.push({ compound: 'medium', laps: 15 });
  renderStrategyBuilder();
}

function removeStrategyStint(index) {
  if (strategyStints.length <= 1) return;
  strategyStints.splice(index, 1);
  renderStrategyBuilder();
}

function updateStrategyStint(index, field, value) {
  strategyStints[index][field] = field === 'laps' ? Math.max(1, parseInt(value) || 1) : value;
  renderStrategyBuilder();
}

// Simplified per-stint time cost: base pace offset + cumulative degradation
// as the stint goes on. This is a rough educational model, not real timing.
function calculateStintTime(compound, laps) {
  const tire = TIRE_COMPOUNDS[compound];
  let total = 0;
  for (let lap = 1; lap <= laps; lap++) {
    total += tire.pace + tire.degPerLap * lap;
  }
  return total;
}

function calculateStrategyTotal() {
  const totalLaps = strategyStints.reduce((sum, s) => sum + s.laps, 0);
  const stintTime = strategyStints.reduce((sum, s) => sum + calculateStintTime(s.compound, s.laps), 0);
  const pitStops = strategyStints.length - 1;
  const pitTime = pitStops * PIT_LOSS_SECONDS;
  return { totalLaps, stintTime, pitTime, total: stintTime + pitTime, pitStops };
}

function renderStrategyBuilder() {
  const wrap = document.getElementById('strategyContent');
  const result = calculateStrategyTotal();
  const lapsWarning = result.totalLaps !== RACE_LAPS_DEFAULT
    ? `<p class="strategy-warning">⚠️ Stints total ${result.totalLaps} laps (race distance assumed: ${RACE_LAPS_DEFAULT})</p>` : '';

  wrap.innerHTML = `
    <p class="section-desc" style="margin-bottom:16px">Build a stint plan below. This uses a simplified degradation
      model for illustration — not real car telemetry — to compare strategy trade-offs.</p>

    <div class="strategy-stints" id="strategyStintsList">
      ${strategyStints.map((s, i) => `
        <div class="strategy-stint-row">
          <span class="strategy-stint-num">Stint ${i + 1}</span>
          <select class="select strategy-compound-select" data-index="${i}" style="border-left:4px solid ${TIRE_COMPOUNDS[s.compound].color}">
            ${Object.entries(TIRE_COMPOUNDS).map(([key, t]) => `<option value="${key}" ${s.compound === key ? 'selected' : ''}>${t.label}</option>`).join('')}
          </select>
          <input type="number" class="select strategy-laps-input" data-index="${i}" value="${s.laps}" min="1" max="70" style="max-width:90px" />
          <span class="strategy-laps-label">laps</span>
          ${strategyStints.length > 1 ? `<button class="strategy-remove-btn" data-index="${i}">✕</button>` : ''}
        </div>`).join('')}
    </div>

    ${strategyStints.length < 4 ? '<button class="btn btn-ghost" id="strategyAddBtn" style="margin-top:12px">+ Add Stint</button>' : ''}
    ${lapsWarning}

    <div class="strategy-result">
      <div class="strategy-result-item"><span>${result.pitStops}</span><label>Pit Stop${result.pitStops === 1 ? '' : 's'}</label></div>
      <div class="strategy-result-item"><span>${result.pitTime.toFixed(0)}s</span><label>Pit Time Lost</label></div>
      <div class="strategy-result-item strategy-result-total"><span>${formatRaceTime(result.total)}</span><label>Est. Total Time</label></div>
    </div>

    <div class="strategy-tire-bar">
      ${strategyStints.map(s => `<div class="strategy-tire-segment" style="flex:${s.laps};background:${TIRE_COMPOUNDS[s.compound].color}" title="${TIRE_COMPOUNDS[s.compound].label} · ${s.laps} laps"></div>`).join('')}
    </div>`;

  wrap.querySelectorAll('.strategy-compound-select').forEach(el =>
    el.addEventListener('change', () => updateStrategyStint(parseInt(el.dataset.index), 'compound', el.value)));
  wrap.querySelectorAll('.strategy-laps-input').forEach(el =>
    el.addEventListener('input', () => updateStrategyStint(parseInt(el.dataset.index), 'laps', el.value)));
  wrap.querySelectorAll('.strategy-remove-btn').forEach(el =>
    el.addEventListener('click', () => removeStrategyStint(parseInt(el.dataset.index))));
  const addBtn = document.getElementById('strategyAddBtn');
  if (addBtn) addBtn.addEventListener('click', addStrategyStint);
}

function formatRaceTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.round(totalSeconds % 60);
  return h > 0 ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`;
}
