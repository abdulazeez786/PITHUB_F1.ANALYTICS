// ============================================================
// favorites.js — Feature 08: Favorites / Watch List
// Star any driver or constructor to pin them. Stored in
// localStorage. Shows a slide-in panel from the nav.
// ============================================================

let favorites = JSON.parse(localStorage.getItem('pithub-favorites') || '{}');
// shape: { "driver:hamilton": { type, id, label, color }, ... }

function initFavorites() {
  const btn = document.getElementById('favoritesBtn');
  const panel = document.getElementById('favoritesPanel');
  const closeBtn = document.getElementById('favoritesPanelClose');

  btn.addEventListener('click', () => {
    panel.classList.toggle('is-open');
    renderFavoritesPanel();
  });
  closeBtn.addEventListener('click', () => panel.classList.remove('is-open'));

  document.addEventListener('click', (e) => {
    if (!panel.contains(e.target) && e.target !== btn) {
      panel.classList.remove('is-open');
    }
  });

  updateFavBtn();
}

function saveFavorites() {
  localStorage.setItem('pithub-favorites', JSON.stringify(favorites));
}

function toggleFavorite(key, meta) {
  if (favorites[key]) {
    delete favorites[key];
  } else {
    favorites[key] = meta;
  }
  saveFavorites();
  updateFavBtn();
  renderFavoritesPanel();
}

function isFavorite(key) {
  return !!favorites[key];
}

function updateFavBtn() {
  const count = Object.keys(favorites).length;
  document.getElementById('favoritesBtn').textContent = count > 0 ? `⭐${count}` : '⭐';
}

function renderFavoritesPanel() {
  const list = document.getElementById('favoritesList');
  const items = Object.entries(favorites);
  if (!items.length) {
    list.innerHTML = '<p class="loading-text">No favorites yet — star a driver or circuit!</p>';
    return;
  }
  list.innerHTML = items.map(([key, meta]) => `
    <div class="fav-item" style="--team-color:${meta.color || '#9B4DFF'}">
      <span class="fav-label">${meta.label}</span>
      <span class="fav-type">${meta.type}</span>
      <button class="fav-remove" data-key="${key}">✕</button>
    </div>`).join('');

  list.querySelectorAll('.fav-remove').forEach((btn) => {
    btn.addEventListener('click', () => {
      delete favorites[btn.dataset.key];
      saveFavorites();
      updateFavBtn();
      renderFavoritesPanel();
    });
  });
}

// Called from driver-detail modal
function setDriverModalFavButton(driverId, label, color) {
  const btn = document.getElementById('driverFavBtn');
  const key = `driver:${driverId}`;
  btn.textContent = isFavorite(key) ? '★ Unfavorite' : '⭐ Favorite';
  btn.onclick = () => {
    toggleFavorite(key, { type: 'Driver', id: driverId, label, color });
    btn.textContent = isFavorite(key) ? '★ Unfavorite' : '⭐ Favorite';
  };
}
