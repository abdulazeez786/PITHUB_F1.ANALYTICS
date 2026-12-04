// ============================================================
// standings.js — Feature 01: Championship Standings
// Clickable rows open driver profile modal with season chart.
// Star button adds driver to favorites.
// ============================================================

function initStandings() {
  initStandingsTabs();
  loadDriverStandingsTable();
  loadConstructorStandingsTable();
}

function initStandingsTabs() {
  const tabs = document.querySelectorAll('#standingsTabs .tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      document.getElementById('driversStandingsPanel').classList.toggle('is-active', tab.dataset.tab === 'drivers');
      document.getElementById('constructorsStandingsPanel').classList.toggle('is-active', tab.dataset.tab === 'constructors');
      document.getElementById('qualifyingStandingsPanel').classList.toggle('is-active', tab.dataset.tab === 'qualifying');
    });
  });
}

async function loadDriverStandingsTable() {
  const tbody = document.querySelector('#driversTable tbody');
  try {
    const standings = await PitHubAPI.getDriverStandings();

    // Show the table immediately with wins; backfill podiums once computed
    // (it requires fetching every completed race's top-3, so it's async).
    tbody.innerHTML = standings.map(d => {
      const constructorId = d.Constructors[0]?.constructorId;
      const color = PitHubAPI.teamColor(constructorId);
      const favKey = `driver:${d.Driver.driverId}`;
      return `
        <tr class="driver-row" data-driver-id="${d.Driver.driverId}" tabindex="0" role="button" aria-label="View profile for ${d.Driver.givenName} ${d.Driver.familyName}">
          <td class="pos-cell">${d.position}</td>
          <td>
            <span class="name-with-photo">
              ${PitHubAPI.driverPhotoHtml(d.Driver, color, 34)}
              ${d.Driver.givenName} ${d.Driver.familyName}
            </span>
          </td>
          <td><span class="team-chip">${PitHubAPI.teamBadgeHtml(constructorId, d.Constructors[0]?.name, 26)} ${d.Constructors[0]?.name || '—'}</span></td>
          <td class="pts-cell">${d.points}</td>
          <td>${d.wins}</td>
          <td class="podiums-cell" id="podiums-${d.Driver.driverId}">…</td>
          <td><button class="fav-star" data-key="${favKey}" title="Favorite">☆</button></td>
        </tr>`;
    }).join('');

    // Register search index
    addToSearchIndex(standings.map(d => ({
      type: 'Driver',
      label: `${d.Driver.givenName} ${d.Driver.familyName}`,
      action: 'driver',
      value: d.Driver.driverId,
    })));

    // Backfill podium counts (computed from completed race results).
    PitHubAPI.getSeasonPodiumCounts().then(counts => {
      standings.forEach(d => {
        const cell = document.getElementById(`podiums-${d.Driver.driverId}`);
        if (cell) cell.textContent = counts[d.Driver.driverId] || 0;
      });
    }).catch(() => {
      standings.forEach(d => {
        const cell = document.getElementById(`podiums-${d.Driver.driverId}`);
        if (cell) cell.textContent = '—';
      });
    });

    tbody.querySelectorAll('.driver-row').forEach(row => {
      const activate = async (e) => {
        if (e.target.classList.contains('fav-star')) return;
        const driver = standings.find(d => d.Driver.driverId === row.dataset.driverId);
        if (!driver) return;
        const constructorId = driver.Constructors[0]?.constructorId;
        const podiumCounts = await PitHubAPI.getSeasonPodiumCounts().catch(() => ({}));
        openDriverDetail({
          id: driver.Driver.driverId,
          name: `${driver.Driver.givenName} ${driver.Driver.familyName}`,
          subtitle: driver.Constructors[0]?.name || '',
          color: PitHubAPI.teamColor(constructorId),
          isLive: true,
          stats: [
            { label: 'Position', value: `P${driver.position}` },
            { label: 'Points',   value: driver.points },
            { label: 'Wins',     value: driver.wins },
            { label: 'Podiums',  value: podiumCounts[driver.Driver.driverId] || 0 },
            { label: 'Nationality', value: driver.Driver.nationality },
            { label: 'Car #',    value: driver.Driver.permanentNumber || '—' },
          ],
        });
      };
      row.addEventListener('click', activate);
      row.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(e); }
      });
    });

    tbody.querySelectorAll('.fav-star').forEach(btn => {
      updateStarBtn(btn);
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const key = btn.dataset.key;
        const row = btn.closest('tr');
        const driver = standings.find(d => `driver:${d.Driver.driverId}` === key);
        if (!driver) return;
        const color = PitHubAPI.teamColor(driver.Constructors[0]?.constructorId);
        toggleFavorite(key, {
          type: 'Driver',
          id: driver.Driver.driverId,
          label: `${driver.Driver.givenName} ${driver.Driver.familyName}`,
          color,
        });
        updateStarBtn(btn);
      });
    });

  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="loading-text">Could not load standings.</td></tr>';
    console.error(err);
  }
}

function updateStarBtn(btn) {
  btn.textContent = isFavorite(btn.dataset.key) ? '★' : '☆';
  btn.style.color = isFavorite(btn.dataset.key) ? '#FFD400' : '';
}

async function loadConstructorStandingsTable() {
  const tbody = document.querySelector('#constructorsTable tbody');
  try {
    const standings = await PitHubAPI.getConstructorStandings();
    tbody.innerHTML = standings.map(c => {
      const color = PitHubAPI.teamColor(c.Constructor.constructorId);
      const favKey = `constructor:${c.Constructor.constructorId}`;
      return `
        <tr>
          <td class="pos-cell">${c.position}</td>
          <td><span class="team-chip">${PitHubAPI.teamBadgeHtml(c.Constructor.constructorId, c.Constructor.name, 26)} ${c.Constructor.name}</span></td>
          <td class="pts-cell">${c.points}</td>
          <td>${c.wins}</td>
          <td><button class="fav-star" data-key="${favKey}" data-label="${c.Constructor.name}" data-color="${color}" title="Favorite">☆</button></td>
        </tr>`;
    }).join('');

    tbody.querySelectorAll('.fav-star').forEach(btn => {
      updateStarBtn(btn);
      btn.addEventListener('click', () => {
        toggleFavorite(btn.dataset.key, {
          type: 'Team', label: btn.dataset.label, color: btn.dataset.color
        });
        updateStarBtn(btn);
      });
    });
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="5" class="loading-text">Could not load standings.</td></tr>';
    console.error(err);
  }
}
