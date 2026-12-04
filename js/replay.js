// ============================================================
// replay.js — Race Replay Visualizer
// Lap-by-lap position chart for the most recently completed race,
// animated via a Play button. Uses Jolpica's /laps.json endpoint.
// ============================================================

let replayChartInstance = null;
let replayTimer = null;
let replayLapData = [];
let replayDrivers = [];
let replayCurrentLap = 0;

function initReplay() {
  loadReplayData();
}

async function loadReplayData() {
  const wrap = document.getElementById('replayContent');
  if (!wrap) return;
  try {
    const lastRace = await PitHubAPI.getLastRaceResults();
    if (!lastRace) {
      wrap.innerHTML = '<p class="loading-text">No completed race yet this season.</p>';
      return;
    }

    const round = lastRace.round;
    const res = await fetch(`https://api.jolpi.ca/ergast/f1/current/${round}/laps.json?limit=100`);
    const data = await res.json();
    const laps = data.MRData?.RaceTable?.Races?.[0]?.Laps || [];

    if (!laps.length) {
      wrap.innerHTML = '<p class="loading-text">Lap data not available for this race.</p>';
      return;
    }

    replayLapData = laps;
    const driverIds = new Set();
    laps.forEach(l => l.Timings.forEach(t => driverIds.add(t.driverId)));
    replayDrivers = lastRace.Results
      .filter(r => driverIds.has(r.Driver.driverId))
      .map(r => ({
        id: r.Driver.driverId,
        code: r.Driver.code || r.Driver.familyName.slice(0, 3).toUpperCase(),
        color: PitHubAPI.teamColor(r.Constructor.constructorId),
      }));

    wrap.innerHTML = `
      <p class="section-desc" style="margin-bottom:16px">${lastRace.raceName} — ${lastRace.Circuit.circuitName}</p>
      <div class="replay-controls">
        <button class="btn btn-primary" id="replayPlayBtn">▶ Play</button>
        <button class="btn btn-ghost" id="replayResetBtn">↻ Reset</button>
        <select id="replaySpeed" class="select" style="max-width:160px">
          <option value="600">Slow</option>
          <option value="300" selected>Normal</option>
          <option value="120">Fast</option>
        </select>
        <span class="replay-lap-label" id="replayLapLabel">Lap 0 / ${laps.length}</span>
      </div>
      <div class="replay-chart-wrap"><canvas id="replayChart" height="280"></canvas></div>`;

    buildReplayChart();
    initReplayControls();
  } catch (err) {
    wrap.innerHTML = '<p class="loading-text">Could not load race replay data.</p>';
    console.error(err);
  }
}

function buildReplayChart() {
  const canvas = document.getElementById('replayChart');
  if (!canvas) return;
  if (replayChartInstance) replayChartInstance.destroy();

  const datasets = replayDrivers.map(d => ({
    label: d.code,
    data: [],
    borderColor: d.color,
    backgroundColor: d.color,
    borderWidth: 2,
    pointRadius: 0,
    tension: 0,
  }));

  replayChartInstance = new Chart(canvas, {
    type: 'line',
    data: { labels: [], datasets },
    options: {
      responsive: true,
      animation: false,
      interaction: { mode: 'nearest', intersect: false },
      plugins: {
        legend: { labels: { color: '#8D97A5', font: { family: 'Space Mono', size: 9 }, boxWidth: 10 } },
        tooltip: { backgroundColor: '#171C23', borderColor: '#262E38', borderWidth: 1 },
      },
      scales: {
        x: { title: { display: true, text: 'Lap', color: '#8D97A5' }, ticks: { color: '#8D97A5', font: { size: 9 } }, grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { reverse: true, min: 1, max: replayDrivers.length, ticks: { stepSize: 1, color: '#8D97A5', font: { size: 9 } }, title: { display: true, text: 'Position', color: '#8D97A5' }, grid: { color: 'rgba(255,255,255,0.05)' } },
      },
    },
  });

  replayCurrentLap = 0;
  updateReplayLapLabel();
}

function updateReplayLapLabel() {
  const label = document.getElementById('replayLapLabel');
  if (label) label.textContent = `Lap ${replayCurrentLap} / ${replayLapData.length}`;
}

function replayStep() {
  if (replayCurrentLap >= replayLapData.length) {
    clearInterval(replayTimer);
    replayTimer = null;
    const btn = document.getElementById('replayPlayBtn');
    if (btn) btn.textContent = '▶ Replay';
    return;
  }
  const lap = replayLapData[replayCurrentLap];
  replayChartInstance.data.labels.push(lap.number);
  replayChartInstance.data.datasets.forEach(ds => {
    const driverId = replayDrivers.find(d => d.code === ds.label)?.id;
    const timing = lap.Timings.find(t => t.driverId === driverId);
    ds.data.push(timing ? parseInt(timing.position) : null);
  });
  replayChartInstance.update('none');
  replayCurrentLap++;
  updateReplayLapLabel();
}

function initReplayControls() {
  const playBtn = document.getElementById('replayPlayBtn');
  const resetBtn = document.getElementById('replayResetBtn');
  const speedSelect = document.getElementById('replaySpeed');
  if (!playBtn) return;

  playBtn.addEventListener('click', () => {
    if (replayTimer) {
      clearInterval(replayTimer);
      replayTimer = null;
      playBtn.textContent = '▶ Play';
      return;
    }
    if (replayCurrentLap >= replayLapData.length) buildReplayChart();
    replayTimer = setInterval(replayStep, parseInt(speedSelect.value));
    playBtn.textContent = '⏸ Pause';
  });

  resetBtn.addEventListener('click', () => {
    clearInterval(replayTimer);
    replayTimer = null;
    playBtn.textContent = '▶ Play';
    buildReplayChart();
  });
}
