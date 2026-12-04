// ============================================================
// driver-detail.js — Driver Profile Modal
// Shows: photo, this-season stats, all-time career record (Starts,
// Wins, Podiums, Poles, Win %) cross-referenced from the bundled
// all-time dataset, a career timeline, a season results chart,
// a share-card button, and a favorite button.
// ============================================================

function initDriverDetailModal() {
  document.getElementById('driverModalCloseBtn').addEventListener('click', closeDriverModal);
  document.getElementById('driverModalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'driverModalOverlay') closeDriverModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDriverModal();
  });
  initShareCard();
}

function closeDriverModal() {
  document.getElementById('driverModalOverlay').classList.remove('is-open');
  document.getElementById('driverSeasonChartWrap').style.display = 'none';
  document.getElementById('driverAllTimeStats').style.display = 'none';
  document.getElementById('driverCareerTimelineWrap').style.display = 'none';
}

async function openDriverDetail(profile) {
  document.getElementById('driverModalPhoto').innerHTML = PitHubAPI.photoCardHtml(
    profile.id, profile.name, profile.color, 120
  );
  document.getElementById('driverModalSubtitle').textContent = profile.subtitle || '';
  document.getElementById('driverModalName').textContent = profile.name;
  document.getElementById('driverModalStats').innerHTML = profile.stats
    .map(s => `<div class="driver-modal-stat"><span>${s.value}</span><label>${s.label}</label></div>`)
    .join('');

  document.getElementById('driverModalOverlay').classList.add('is-open');
  setDriverModalFavButton(profile.id, profile.name, profile.color);

  // All-time career stats (cross-referenced from bundled dataset by name,
  // so even live-grid drivers show real career totals, not just this
  // season's numbers).
  const allTimeWrap = document.getElementById('driverAllTimeStats');
  const allTimeGrid = document.getElementById('driverAllTimeStatsGrid');
  allTimeWrap.style.display = 'none';
  try {
    const record = await PitHubAPI.findAllTimeStats(profile.name);
    if (record) {
      const winPct = record.starts > 0 ? ((record.wins / record.starts) * 100).toFixed(1) : '0.0';
      allTimeGrid.innerHTML = [
        { label: 'Career Starts', value: record.starts },
        { label: 'Career Wins', value: record.wins },
        { label: 'Podiums', value: record.podiums },
        { label: 'Poles', value: record.poles },
        { label: 'Win %', value: `${winPct}%` },
        { label: 'Championships', value: record.championships },
      ].map(s => `<div class="driver-modal-stat"><span>${s.value}</span><label>${s.label}</label></div>`).join('');
      allTimeWrap.style.display = 'block';
    }
  } catch (err) { console.error('All-time stats error:', err); }

  // Season results chart (live drivers only — needs a real driverId)
  if (profile.isLive && profile.id) {
    buildDriverSeasonChart(profile.id);
  } else {
    document.getElementById('driverSeasonChartWrap').style.display = 'none';
  }

  // Career timeline (works for any driver with a Jolpica driverId)
  if (profile.id) {
    buildCareerTimeline(profile.id, profile.color);
  }
}
