// ============================================================
// drivers-arena.js
// A card for every driver in F1 history, sourced from a bundled
// dataset (assets/drivers-data.json, converted from the supplied
// CSV). Each card gets a photo slot — a generated identicon by
// default, upgrading automatically to a real photo if one is
// added at assets/drivers/<id>.jpg.
// ============================================================

let allDrivers = [];
let driversFilter = 'all';
let driversSearchTerm = '';

// A rotating palette so historical drivers (with no live team-color
// data) still get a distinct, consistent card color.
const CARD_PALETTE = ['#9B4DFF', '#00D26A', '#E10600', '#FFD400', '#3671C6', '#FF8000', '#52E252', '#64C4FF'];

function colorForDriver(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return CARD_PALETTE[h % CARD_PALETTE.length];
}

function initDriversArena() {
  loadDriversData();

  document.getElementById('driversSearch').addEventListener('input', (e) => {
    driversSearchTerm = e.target.value.trim().toLowerCase();
    renderDriversGrid();
  });

  document.querySelectorAll('#driversFilterTabs .tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#driversFilterTabs .tab').forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      driversFilter = tab.dataset.filter;
      renderDriversGrid();
    });
  });
}

async function loadDriversData() {
  const grid = document.getElementById('driversGrid');
  try {
    const res = await fetch('assets/drivers-data.json');
    if (!res.ok) throw new Error('Could not load drivers dataset');
    allDrivers = await res.json();
    renderDriversGrid();
  } catch (err) {
    grid.innerHTML = '<p class="loading-text">Could not load the drivers dataset. Please refresh.</p>';
    console.error(err);
  }
}

function getFilteredDrivers() {
  let list = allDrivers;

  if (driversFilter === 'active') list = list.filter((d) => d.active);
  if (driversFilter === 'champion') list = list.filter((d) => d.champion);

  if (driversSearchTerm) {
    list = list.filter((d) => d.name.toLowerCase().includes(driversSearchTerm));
  }

  return [...list].sort((a, b) => b.points - a.points || b.wins - a.wins);
}

function renderDriversGrid() {
  const grid = document.getElementById('driversGrid');
  const countEl = document.getElementById('driversCount');
  const list = getFilteredDrivers();

  countEl.textContent = `${list.length} driver${list.length === 1 ? '' : 's'}`;

  if (!list.length) {
    grid.innerHTML = '<p class="loading-text">No drivers match that search.</p>';
    return;
  }

  // Cap render count for very broad views so the page stays snappy;
  // searching or filtering narrows it down naturally.
  const capped = list.slice(0, 120);

  grid.innerHTML = capped
    .map((d) => {
      const color = colorForDriver(d.id);
      return `
        <div class="driver-card" style="--team-color:${color}" data-driver-id="${d.id}" tabindex="0" role="button" aria-label="View profile for ${d.name}">
          ${d.champion ? '<span class="driver-card-badge">🏆 Champion</span>' : ''}
          ${PitHubAPI.photoCardHtml(d.id, d.name, color, 64)}
          <h3 class="driver-card-name">${d.name}</h3>
          <p class="driver-card-nat">${d.nationality}${d.active ? ' · <span class="is-live-tag">Current Grid</span>' : ''}</p>

          <div class="driver-card-stats">
            <div><span>${d.wins}</span><label>Wins</label></div>
            <div><span>${d.podiums}</span><label>Podiums</label></div>
            <div><span>${d.poles}</span><label>Poles</label></div>
            <div><span>${Math.round(d.points)}</span><label>Points</label></div>
          </div>
        </div>`;
    })
    .join('');

  grid.querySelectorAll('.driver-card').forEach((card) => {
    const activate = () => {
      const d = capped.find((x) => x.id === card.dataset.driverId);
      if (!d) return;
      const color = colorForDriver(d.id);
      openDriverDetail({
        id: d.id,
        name: d.name,
        subtitle: `${d.nationality}${d.active ? ' · Current Grid' : ''}${d.champion ? ' · Champion' : ''}`,
        color,
        isLive: d.active,
        stats: [
          { label: 'Championships', value: d.championships },
          { label: 'Wins', value: d.wins },
          { label: 'Podiums', value: d.podiums },
          { label: 'Poles', value: d.poles },
          { label: 'Fastest Laps', value: d.fastestLaps },
          { label: 'Points', value: Math.round(d.points) },
          { label: 'Race Entries', value: d.entries },
          { label: 'Years Active', value: d.yearsActive },
        ],
      });
    };
    card.addEventListener('click', activate);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
    });
  });

  if (list.length > capped.length) {
    grid.insertAdjacentHTML(
      'beforeend',
      `<p class="loading-text" style="grid-column:1/-1">Showing top ${capped.length} of ${list.length} — refine your search to narrow further.</p>`
    );
  }
}
