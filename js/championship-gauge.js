// ============================================================
// championship-gauge.js — Championship Battle Gauge
// Compares the top 2 drivers in the standings: points gap,
// races remaining, max points still available, and what each
// needs to seal the title. Shown as a Home page widget.
// ============================================================

function initChampionshipGauge() {
  loadChampionshipGauge();
}

async function loadChampionshipGauge() {
  const wrap = document.getElementById('championshipGauge');
  if (!wrap) return;
  try {
    const [standings, races] = await Promise.all([
      PitHubAPI.getDriverStandings(),
      PitHubAPI.getSeasonRaces(),
    ]);

    if (standings.length < 2) { wrap.innerHTML = ''; return; }

    const [p1, p2] = standings;
    const now = new Date();
    const remaining = races.filter(r => new Date(`${r.date}T${r.time || '00:00:00Z'}`) > now);
    const sprintCount = races.filter(r => r.Sprint).length > 0
      ? remaining.filter(r => r.Sprint).length : 0;

    // Standard race win = 25pts (+1 fastest lap possible), sprint win = 8pts.
    // Simplified, clearly-labeled estimate — not an official FIA calculation.
    const maxPerRace = 26;
    const maxPerSprint = 8;
    const maxRemaining = remaining.length * maxPerRace + sprintCount * maxPerSprint;
    const gap = parseFloat(p1.points) - parseFloat(p2.points);
    const isDecided = remaining.length === 0;
    const p2StillAlive = gap < maxRemaining;

    const color1 = PitHubAPI.teamColor(p1.Constructors[0]?.constructorId);
    const color2 = PitHubAPI.teamColor(p2.Constructors[0]?.constructorId);
    const leaderPct = gap === 0 ? 50 : Math.min(85, 50 + (gap / (maxRemaining || 1)) * 35);

    wrap.innerHTML = `
      <div class="gauge-card">
        <div class="gauge-header">
          <div class="gauge-driver" style="--team-color:${color1}">
            <span class="gauge-name">${p1.Driver.givenName} ${p1.Driver.familyName}</span>
            <span class="gauge-points">${p1.points} pts</span>
          </div>
          <span class="gauge-gap">${gap.toFixed(0)} pt gap</span>
          <div class="gauge-driver gauge-driver-right" style="--team-color:${color2}">
            <span class="gauge-name">${p2.Driver.givenName} ${p2.Driver.familyName}</span>
            <span class="gauge-points">${p2.points} pts</span>
          </div>
        </div>
        <div class="gauge-bar">
          <div class="gauge-bar-fill-1" style="width:${leaderPct}%;background:${color1}"></div>
          <div class="gauge-bar-fill-2" style="width:${100 - leaderPct}%;background:${color2}"></div>
        </div>
        <p class="gauge-footnote">
          ${isDecided
            ? '🏆 Season complete — championship decided.'
            : p2StillAlive
              ? `${remaining.length} race${remaining.length === 1 ? '' : 's'} remaining · up to ~${maxRemaining} points still available · title still mathematically open`
              : `${p1.Driver.familyName} cannot be caught — championship mathematically won.`
          }
        </p>
      </div>`;
  } catch (err) {
    wrap.innerHTML = '';
    console.error('Championship gauge error:', err);
  }
}
